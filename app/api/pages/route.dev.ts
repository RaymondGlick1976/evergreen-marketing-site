// Dev-only API (only compiled by `next dev`, never part of the static export).
import { NextResponse } from "next/server";
import { listPageSlugs, readPage } from "@/lib/pages";

export async function GET() {
  const pages = listPageSlugs().map((slug) => {
    const data = readPage(slug);
    return { slug, title: (data?.root as { props?: { title?: string } } | undefined)?.props?.title ?? slug, blocks: data?.content?.length ?? 0 };
  });
  return NextResponse.json({ pages });
}
