// Dev-only API (only compiled by `next dev`, never part of the static export).
import { NextResponse } from "next/server";
import { readSiteSettings, writeSiteSettings } from "@/lib/site-settings";

export async function GET() {
  return NextResponse.json(readSiteSettings());
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Body must be site settings JSON" }, { status: 400 });
  writeSiteSettings(body);
  return NextResponse.json({ ok: true, file: "content/site.json" });
}
