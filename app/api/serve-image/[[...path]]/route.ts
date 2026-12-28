import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const R2_PUBLIC_URL = "https://" + "pub-e458f57e789f402690013152dd27059a" + ".r2.dev";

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

  return NextResponse.redirect(`${R2_PUBLIC_URL}/${key}`, 302);
}
