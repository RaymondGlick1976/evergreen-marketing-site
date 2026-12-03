"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { PostMeta } from "@/lib/post-types";

const Ctx = createContext<PostMeta[]>([]);
export const PostsProvider = ({ value, children }: { value: PostMeta[]; children: ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
/** All blog posts (newest first), used by the Blog list block. */
export const usePosts = () => useContext(Ctx);
