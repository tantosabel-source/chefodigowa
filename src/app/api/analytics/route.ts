import { NextResponse } from "next/server";

import { recordVisit } from "@/lib/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AnalyticsRequest = {
  path?: unknown;
  slug?: unknown;
  countVisit?: unknown;
};

export async function POST(request: Request) {
  let body: AnalyticsRequest;
  try {
    body = (await request.json()) as AnalyticsRequest;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const page = typeof body.path === "string" ? body.path.trim() : "";
  if (!page.startsWith("/") || page.startsWith("//") || page.startsWith("/admin") || page.startsWith("/api")) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const slug = typeof body.slug === "string" && /^[a-z0-9-]{1,120}$/.test(body.slug)
    ? body.slug
    : undefined;

  try {
    await recordVisit({
      path: page.slice(0, 200),
      slug,
      countVisit: body.countVisit === true,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
