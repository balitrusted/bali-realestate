import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isValidAdminSession } from "@/lib/auth";
import type { PropertyType } from "@/types/property";
import { getPropertyImageSlug } from "@/lib/imageSeo";

const R2_PUBLIC_URL = "https://" + "pub-e458f57e789f402690013152dd27059a" + ".r2.dev";

interface R2BucketBinding {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | ReadableStream | string,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
}

async function checkAuth() {
  const cookieStore = await cookies();
  return isValidAdminSession(cookieStore.get("admin-auth")?.value);
}

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "File must be an image" }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File size must be less than 10MB" }, { status: 400 });
    }

    const extension =
      (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/i, "") || "jpg";

    const villaNumber = formData.get("villaNumber") as string | null;
    const bedrooms = formData.get("bedrooms");
    const mainArea = formData.get("mainArea") as string | null;
    const subArea = formData.get("subArea") as string | null;
    const typesStr = formData.get("types") as string | null;
    const imageIndexStr = formData.get("imageIndex") as string | null;

    let filename: string;
    if (
      villaNumber != null &&
      mainArea != null &&
      imageIndexStr != null &&
      imageIndexStr !== ""
    ) {
      const propertyContext = {
        villaNumber: villaNumber?.trim() || undefined,
        bedrooms: bedrooms != null ? Number(bedrooms) : 1,
        mainArea: (mainArea?.trim() || "ubud") as import("@/types/property").MainArea,
        subArea: (subArea?.trim() || undefined) as import("@/types/property").SubArea | undefined,
        types: (() => {
          try {
            if (typesStr) return JSON.parse(typesStr) as PropertyType[];
          } catch {
            /* ignore */
          }
          return ["rent"] as PropertyType[];
        })(),
      };
      const imageIndex = parseInt(imageIndexStr, 10) || 0;
      const slug = getPropertyImageSlug(propertyContext, imageIndex);
      filename = `${slug}.${extension}`;
    } else {
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 15);
      filename = `${timestamp}-${randomStr}.${extension}`;
    }

    const key = `properties/${filename}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { env } = await getCloudflareContext({ async: true });
    const bucket = (env as { MEDIA_BUCKET?: R2BucketBinding }).MEDIA_BUCKET;

    if (!bucket) {
      return NextResponse.json({ error: "MEDIA_BUCKET binding is missing" }, { status: 500 });
    }

    await bucket.put(key, bytes, {
      httpMetadata: { contentType: file.type },
    });

    const publicUrl = `${R2_PUBLIC_URL}/${key}`;
    return NextResponse.json({ url: publicUrl, filename });
  } catch (error) {
    console.error("Error uploading file:", error);
    const message = error instanceof Error ? error.message : "Failed to upload file";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
