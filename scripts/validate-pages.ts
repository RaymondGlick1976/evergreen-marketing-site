// Checks every content/pages/*.json against the real block config. Run: npm run validate
import fs from "node:fs";
import path from "node:path";
import { config, postConfig } from "../puck/config";

type AnyField = { type: string; options?: { value: unknown }[]; arrayFields?: Record<string, AnyField>; objectFields?: Record<string, AnyField> };
const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
let errors = 0;
let warnings = 0;
const err = (f: string, m: string) => { errors++; console.error(`  ERROR ${f}: ${m}`); };
const warn = (f: string, m: string) => { warnings++; console.warn(`  warn  ${f}: ${m}`); };

function checkValue(file: string, where: string, field: AnyField, value: unknown) {
  switch (field.type) {
    case "text": case "textarea": case "custom":
      if (value !== undefined && typeof value !== "string") err(file, `${where} should be a string`);
      break;
    case "number":
      if (value !== undefined && typeof value !== "number") err(file, `${where} should be a number`);
      break;
    case "select": case "radio":
      if (value !== undefined && !field.options?.some((o) => o.value === value))
        err(file, `${where} = ${JSON.stringify(value)} is not one of ${field.options?.map((o) => JSON.stringify(o.value)).join(", ")}`);
      break;
    case "array":
      // Missing is fine for the Hero's optional checklist (pages saved before it existed)
      if (value === undefined && where.endsWith("(Hero).checklist")) break;
      if (!Array.isArray(value)) { err(file, `${where} should be an array`); break; }
      value.forEach((item, i) => checkObject(file, `${where}[${i}]`, field.arrayFields ?? {}, item));
      break;
    case "object":
      checkObject(file, where, field.objectFields ?? {}, value);
      break;
  }
}
function checkObject(file: string, where: string, fields: Record<string, AnyField>, obj: unknown) {
  if (!obj || typeof obj !== "object") return err(file, `${where} should be an object`);
  for (const k of Object.keys(obj)) if (!(k in fields)) warn(file, `${where}.${k} is not a known field`);
  for (const [k, f] of Object.entries(fields)) checkValue(file, `${where}.${k}`, f, (obj as Record<string, unknown>)[k]);
}

function validateDir(dir: string, config: typeof import("../puck/config").config | typeof postConfig) {
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
if (!files.length) console.log("No files found in", dir);
for (const f of files) {
  console.log(f);
  const slug = f.replace(/\.json$/, "");
  if (!slugRe.test(slug)) err(f, "file name must be lowercase letters, numbers and dashes");
  let data: { content?: { type: string; props?: Record<string, unknown> }[]; root?: { props?: Record<string, unknown> } };
  try { data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) { err(f, `invalid JSON: ${(e as Error).message}`); continue; }
  if (!Array.isArray(data.content)) { err(f, "missing content array"); continue; }
  const rootFields = (config.root?.fields ?? {}) as Record<string, AnyField>;
  checkObject(f, "root.props", rootFields, data.root?.props ?? {});
  if (!data.root?.props?.title) warn(f, "root.props.title is empty (needed for SEO)");
  if (!data.root?.props?.description) warn(f, "root.props.description is empty (needed for SEO)");
  const ids = new Set<string>();
  data.content.forEach((b, i) => {
    const comp = (config.components as Record<string, { fields?: Record<string, AnyField> }>)[b.type];
    const where = `content[${i}] (${b.type})`;
    if (!comp) return err(f, `${where}: unknown block type. Known: ${Object.keys(config.components).join(", ")}`);
    const id = b.props?.id as string | undefined;
    if (!id) err(f, `${where}: props.id is required`);
    else if (ids.has(id)) err(f, `${where}: duplicate id "${id}"`);
    else ids.add(id);
    const { id: _id, ...rest } = b.props ?? {};
    checkObject(f, where, comp.fields ?? {}, rest);
  });
}
console.log(`${files.length} file(s) in ${dir}`);
}

validateDir("content/pages", config);
validateDir("content/posts", postConfig);
console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
