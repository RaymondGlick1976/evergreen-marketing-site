// Dev-only API (only compiled by `next dev`, never part of the static export).
import { NextResponse } from "next/server";
import { deletePage, isValidSlug, readPage, writePage } from "@/lib/pages";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  const data = readPage(slug);
  return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function PUT(req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!isValidSlug(slug)) return NextResponse.json({ error: "Slug must be lowercase letters, numbers and dashes" }, { status: 400 });
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.content)) return NextResponse.json({ error: "Body must be Puck data with a content array" }, { status: 400 });
  writePage(slug, { ...body, root: body.root ?? { props: {} } });
  return NextResponse.json({ ok: true, file: `content/pages/${slug}.json` });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!isValidSlug(slug)) return NextResponse.json({ error: "Bad slug" }, { status: 400 });
  deletePage(slug);
  return NextResponse.json({ ok: true });
}
