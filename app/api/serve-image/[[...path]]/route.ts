import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

const R2_PUBLIC_URL = "https://" + "pub-e458f57e789f402690013152dd27059a" + ".r2.dev";

interface R2BucketBinding {
  head(key: string): Promise<unknown | null>;
  list(options: { prefix: string; limit?: number }): Promise<{ objects: Array<{ key: string }> }>;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ path?: string[] }> }
) {
  const { path: pathSegments } = await context.params;
  if (!pathSegments?.length) {
    return NextResponse.json({ error: "Path required" }, { status: 400 });
  }

  let key = pathSegments.join("/");
  const q = key.indexOf("?");
  if (q !== -1) key = key.slice(0, q);

  try {
    const { env } = await getCloudflareContext({ async: true });
    const bucket = (env as { MEDIA_BUCKET?: R2BucketBinding }).MEDIA_BUCKET;
    if (bucket) {
      const exact = await bucket.head(key);
      if (exact) {
        return NextResponse.redirect(`${R2_PUBLIC_URL}/${key}`, 302);
      }
      const dot = key.lastIndexOf(".");
      const prefix = dot > 0 ? key.slice(0, dot) : key;
      const listed = await bucket.list({ prefix, limit: 1 });
      const found = listed.objects?.[0]?.key;
      if (found) {
        return NextResponse.redirect(`${R2_PUBLIC_URL}/${found}`, 302);
      }
    }
  } catch {
    /* fallback to direct redirect */
  }

  return NextResponse.redirect(`${R2_PUBLIC_URL}/${key}`, 302);
}
