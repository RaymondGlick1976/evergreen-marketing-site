"use client";
import { Render, type Data } from "@puckeditor/core";
import { config, postConfig } from "@/puck/config";
import { PostsProvider } from "@/components/PostsContext";
import type { PostMeta } from "@/lib/post-types";

// Client component so Puck's config (with block render functions) stays on one side of the
// server/client boundary. Next still pre-renders it to static HTML at build time.
export function PageRender({ data, posts = [], kind = "page" }: { data: Data; posts?: PostMeta[]; kind?: "page" | "post" }) {
  return (
    <PostsProvider value={posts}>
      <Render config={kind === "post" ? postConfig : config} data={data} />
    </PostsProvider>
  );
}
