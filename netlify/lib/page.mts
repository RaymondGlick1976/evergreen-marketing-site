// Plain HTML shell for the order and thank-you pages, in the site's own colors and fonts.
import site from "../../content/site.json" with { type: "json" };

const c = site.theme.colors;

export const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export function page(title: string, body: string, status = 200): Response {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="referrer" content="same-origin"><title>${esc(title)} | ${esc(site.business.name)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=Inter:wght@400;600&display=swap">
<style>
*{box-sizing:border-box}body{margin:0;background:${c.surface};color:${c.text};font:16px/1.6 Inter,system-ui,sans-serif}
h1,h2{font-family:Fraunces,Georgia,serif;line-height:1.2;margin:0}h1{font-size:1.9rem}h2{font-size:1.25rem;margin-top:2rem}
header{background:#fff;border-bottom:1px solid #d7e2d3;padding:1rem 1.25rem;text-align:center}header a{color:${c.text};font:700 1.15rem Fraunces,Georgia,serif;text-decoration:none}
main{max-width:34rem;margin:2.5rem auto;padding:0 1rem}.card{background:#fff;border:1px solid #d7e2d3;border-radius:.9rem;padding:1.75rem;box-shadow:0 6px 24px rgba(22,40,27,.07)}
p{margin:.75rem 0}ul,ol{padding-left:1.25rem;margin:1rem 0}a{color:${c.primary}}
label,legend{font-weight:600}fieldset{border:0;padding:0;margin:1.5rem 0}
.opt{display:flex;gap:.75rem;align-items:center;border:1px solid #c6d5c1;border-radius:.6rem;padding:.8rem 1rem;margin-top:.6rem;font-weight:400;cursor:pointer}.opt:has(:checked){border-color:${c.primary};background:${c.surface}}.opt input{accent-color:${c.primary};width:1.1rem;height:1.1rem}
input:not([type=radio],[type=checkbox]){display:block;width:100%;margin-top:.4rem;padding:.75rem .9rem;border:1px solid #9fb39a;border-radius:.6rem;font:inherit}
.btn{display:block;width:100%;margin-top:1.25rem;padding:.9rem 1.25rem;border:0;border-radius:.6rem;background:${c.primary};color:#fff;font:600 1rem Inter,system-ui,sans-serif;text-align:center;text-decoration:none;cursor:pointer}
.check{display:flex;gap:.7rem;align-items:flex-start;font-weight:400;margin-top:.8rem}.check input{margin-top:.3rem;width:1.1rem;height:1.1rem;flex:none;accent-color:${c.primary}}.note{background:${c.surface};border-radius:.6rem;padding:.9rem 1rem;margin:1rem 0}.rows{list-style:none;padding:0}.rows li{border-top:1px solid #d7e2d3;padding:.8rem 0;overflow-wrap:anywhere}.link{background:none;border:0;padding:0;color:${c.primary};text-decoration:underline;font:inherit;cursor:pointer}
:focus-visible{outline:3px solid ${c.accent};outline-offset:2px}.small{font-size:.875rem;color:#46564a}.err{background:#fdf0ed;border:1px solid #d9a598;border-radius:.6rem;padding:.75rem 1rem}
.price{font:700 2rem Fraunces,Georgia,serif;margin:1rem 0 0}.price span{font:400 1rem Inter,system-ui,sans-serif}
</style></head><body><header><a href="/">${esc(site.business.name)}</a></header><main><div class="card">${body}</div></main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "X-Frame-Options": "DENY" } });
}
