// Just enough of GitHub's API to publish to, kept in memory. Used by the tests instead of the real one.
import { createHash } from "node:crypto";

const sha = (s: string | Uint8Array) => createHash("sha1").update(s).digest("hex");
export function fakeGithub(repo: string, start: Record<string, string>) {
  const blobs = new Map<string, Uint8Array>(), trees = new Map<string, Record<string, string>>(), commits = new Map<string, { tree: string; message: string }>(), refs = new Map<string, string>();
  const blob = (b: Uint8Array) => { const id = createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex"); blobs.set(id, b); return id; };
  const tree = (files: Record<string, string>) => { const id = sha(JSON.stringify(files)); trees.set(id, files); return id; };
  const commit = (t: string, message: string) => { const id = sha(t + message + commits.size); commits.set(id, { tree: t, message }); return id; };
  refs.set("heads/main", commit(tree(Object.fromEntries(Object.entries(start).map(([p, text]) => [p, blob(new TextEncoder().encode(text))]))), "start"));
  const json = (b: object, status = 200) => Response.json(b, { status });
  const files = (branch: string) => trees.get(commits.get(refs.get(`heads/${branch}`)!)!.tree)!;
  return {
    refs, commits,
    /** What a file says on a branch. */
    text: (path: string, branch = "main") => { const id = files(branch)[path]; return id === undefined ? undefined : new TextDecoder().decode(blobs.get(id)); },
    paths: (branch = "main") => Object.keys(files(branch)),
    /** Someone else saves a file. */
    edit(path: string, text: string) { refs.set("heads/main", commit(tree({ ...files("main"), [path]: blob(new TextEncoder().encode(text)) }), "edit")); },
    fetch: async (url: string, init: RequestInit = {}): Promise<Response> => {
      const path = new URL(url).pathname.replace(/^\/repos\//, ""), method = init.method ?? "GET", body = init.body ? JSON.parse(String(init.body)) : {};
      if (path !== repo && !path.startsWith(`${repo}/`)) return json({}, 404);
      const [, kind = "", rest = ""] = /^\/git\/([a-z]+)\/?(.*)$/.exec(path.slice(repo.length)) ?? [];
      if (!kind) return json({ default_branch: "main" });
      if (method === "GET") {
        if (kind === "ref") return refs.has(rest) ? json({ object: { sha: refs.get(rest) } }) : json({}, 404);
        if (kind === "commits") return json({ tree: { sha: commits.get(rest)!.tree } });
        if (kind === "trees") return json({ truncated: false, tree: Object.entries(trees.get(rest)!).map(([p, id]) => ({ path: p, type: "blob", sha: id })) });
        return json({ content: Buffer.from(blobs.get(rest)!).toString("base64") });
      }
      if (kind === "blobs") return json({ sha: blob(new Uint8Array(Buffer.from(body.content, "base64"))) }, 201);
      if (kind === "trees") return json({ sha: tree({ ...trees.get(body.base_tree), ...Object.fromEntries(body.tree.map((f: { path: string; sha: string }) => [f.path, f.sha])) }) }, 201);
      if (kind === "commits") { const id = commit(body.tree, body.message); parents.set(id, body.parents[0]); return json({ sha: id }, 201); }
      if (method === "POST") { refs.set(body.ref.replace("refs/", ""), body.sha); return json({}, 201); }
      if (parents.get(body.sha) !== refs.get(rest)) return json({}, 422); // Not based on the newest version.
      refs.set(rest, body.sha);
      return json({});
    },
  };
}
const parents = new Map<string, string>();
