import { notFound } from "next/navigation";
import { PuckEditor } from "@/components/PuckEditor";
import { isValidSlug, readPage } from "@/lib/pages";

export const metadata = { title: "Editor", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const data = readPage(slug);
  if (!data) notFound();
  return <PuckEditor slug={slug} initialData={data} />;
}
