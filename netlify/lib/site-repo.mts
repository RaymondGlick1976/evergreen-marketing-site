// Reads and writes a client's website, which is a GitHub repo made from the Puck site template.
// GITHUB_TOKEN should be a fine-grained token with Contents: read and write on the client repos only.
import { createHash } from "node:crypto";

export type SiteLink = { /** owner/name */ repo: string; branch: string };
/** The website as it is right now: every file's path and git fingerprint. */
export type Snapshot = { commit: string; root: string; files: Map<string, string>; /** The branch doesn't exist yet. */ fresh: boolean };
export interface SiteRepo {
  /** The repo's main branch, or null when the token can't see the repo. */
  mainBranch(repo: string): Promise<string | null>;
  snapshot(site: SiteLink): Promise<Snapshot>;
  read(site: SiteLink, sha: string): Promise<Uint8Array>;
  /** Saves files together as one change, so the website rebuilds once. False if someone else saved first. */
  commit(site: SiteLink, from: Snapshot, files: { path: string; bytes: Uint8Array }[], message: string): Promise<boolean>;
}

/** The test copy of the portal saves here, so trying Publish never changes a live website. */
export const TEST_BRANCH = "portal-test";
export const REPO_NAME = /^[\w.-]{1,100}\/[\w.-]{1,100}$/;
export const blobSha = (bytes: Uint8Array) => createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");

export function siteRepo(token: string | undefined, isProduction: boolean): SiteRepo | null {
  if (!token) return null;
  const call = async (path: string, method = "GET", body?: object) => fetch(`https://api.github.com/repos/${path}`, {
    method, headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "client-portal", ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const get = async (path: string, method?: string, body?: object) => {
    const res = await call(path, method, body);
    if (!res.ok) throw new Error(`GitHub ${res.status} ${method ?? "GET"} ${path.split("?")[0]}`);
    return res.json();
  };
  const target = (s: SiteLink) => (isProduction ? s.branch : TEST_BRANCH);
  const ref = (branch: string) => `heads/${branch.split("/").map(encodeURIComponent).join("/")}`;
  return {
    async mainBranch(repo) {
      const res = await call(repo);
      if (res.status === 404 || res.status === 403) return null;
      if (!res.ok) throw new Error(`GitHub ${res.status} GET ${repo}`);
      return (await res.json()).default_branch;
    },
    async snapshot(s) {
      let res = await call(`${s.repo}/git/ref/${ref(target(s))}`);
      const fresh = res.status === 404 && !isProduction;
      if (fresh) res = await call(`${s.repo}/git/ref/${ref(s.branch)}`);
      if (!res.ok) throw new Error(`GitHub ${res.status} reading ${s.repo}`);
      const commit = (await res.json()).object.sha as string;
      const root = (await get(`${s.repo}/git/commits/${commit}`)).tree.sha as string;
      const tree = await get(`${s.repo}/git/trees/${root}?recursive=1`);
      if (tree.truncated) throw new Error(`${s.repo} has too many files to read`);
      return { commit, root, fresh, files: new Map((tree.tree as { path: string; type: string; sha: string }[]).filter((f) => f.type === "blob").map((f) => [f.path, f.sha])) };
    },
    read: async (s, sha) => new Uint8Array(Buffer.from((await get(`${s.repo}/git/blobs/${sha}`)).content, "base64")),
    async commit(s, from, files, message) {
      const tree = await Promise.all(files.map(async (f) => ({ path: f.path, mode: "100644", type: "blob", sha: (await get(`${s.repo}/git/blobs`, "POST", { encoding: "base64", content: Buffer.from(f.bytes).toString("base64") })).sha })));
      const { sha: next } = await get(`${s.repo}/git/trees`, "POST", { base_tree: from.root, tree });
      const { sha } = await get(`${s.repo}/git/commits`, "POST", { message, tree: next, parents: [from.commit] });
      const res = from.fresh ? await call(`${s.repo}/git/refs`, "POST", { ref: `refs/heads/${target(s)}`, sha }) : await call(`${s.repo}/git/refs/${ref(target(s))}`, "PATCH", { sha, force: false });
      if (res.status === 422 || res.status === 409) return false;
      if (!res.ok) throw new Error(`GitHub ${res.status} saving ${s.repo}`);
      return true;
    },
  };
}

export const readText = async (repo: SiteRepo, site: SiteLink, snap: Snapshot, path: string) => {
  const sha = snap.files.get(path);
  return sha ? new TextDecoder().decode(await repo.read(site, sha)) : null;
};
/** A website made from the template has both of these. */
export const isTemplateSite = (snap: Snapshot) => snap.files.has("content/site.json") && snap.files.has("puck/config.tsx");
