// Gets pictures ready in the visitor's browser: turns them into WebP or JPG and cuts them to size.
export type ImageSize = { name: string; width: number; height: number };
export type ImageRule = { format: "webp" | "jpeg"; /** Without sizes, the whole picture is kept and only made smaller if its long side is over this. */ longest?: number; sizes?: ImageSize[] };
/** Which part of the picture to keep: 0 is the left or top edge, 100 the right or bottom. */
export type Focus = { x: number; y: number };

/** The part of a picture that fills a size with nothing stretched. */
export function cropBox(width: number, height: number, size: { width: number; height: number }, focus: Focus) {
  const scale = Math.min(width / size.width, height / size.height);
  const w = size.width * scale, h = size.height * scale;
  return { x: ((width - w) * focus.x) / 100, y: ((height - h) * focus.y) / 100, width: w, height: h, tooSmall: scale < 0.8 };
}

export const fitWithin = (width: number, height: number, longest: number) => {
  const scale = Math.min(1, longest / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
};

const slug = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f'\u2019]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** "Front Door.JPG" + "Square post" -> "front-door-square-post-1080x1080.jpg" */
export function fileName(original: string, format: ImageRule["format"], size?: ImageSize): string {
  const base = slug(original.replace(/\.[^.]+$/, "")).slice(0, 80) || "picture";
  return `${base}${size ? `-${slug(size.name)}-${size.width}x${size.height}` : ""}.${format === "webp" ? "webp" : "jpg"}`;
}

/** Whether a description is the 2 to 5 words a good file name needs. */
export const canName = (description: string) => {
  const words = description.trim().split(/\s+/).filter(slug).length;
  return words >= 2 && words <= 5;
};

/** "Oak arched panel door" -> "oak-arched-panel-door.webp". Keeps the size on sized pictures, and numbers a name that's taken. */
export function renamed(current: string, description: string, sizes: ImageSize[] = [], taken: string[] = []): string {
  const ext = /\.[^.]+$/.exec(current)?.[0] ?? "";
  const size = sizes.map((s) => `-${slug(s.name)}-${s.width}x${s.height}${ext}`).find((end) => current.endsWith(end)) ?? ext;
  const base = slug(description).slice(0, 80);
  for (let n = 1; ; n++) {
    const name = `${base}${n > 1 ? `-${n}` : ""}${size}`;
    if (!taken.includes(name)) return name;
  }
}

/** Reads a picture the right way up. Throws "type" when this browser can't open it. */
export async function openImage(file: File): Promise<ImageBitmap> {
  try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("type"); }
}

async function toWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.82));
  if (blob?.type === "image/webp") return blob;
  // Safari can show WebP but not make it, so it loads a small converter.
  const { default: encode } = await import("@jsquash/webp/encode");
  const pixels = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  return new Blob([await encode(pixels, { quality: 82 })], { type: "image/webp" });
}

export async function makeImage(source: ImageBitmap, name: string, rule: ImageRule, size?: ImageSize, focus: Focus = { x: 50, y: 50 }): Promise<File> {
  const canvas = document.createElement("canvas");
  const box = size ? cropBox(source.width, source.height, size, focus) : { x: 0, y: 0, width: source.width, height: source.height };
  Object.assign(canvas, size ? { width: size.width, height: size.height } : fitWithin(source.width, source.height, rule.longest ?? 2400));
  const ctx = canvas.getContext("2d")!;
  // JPG has no see-through parts, so they become white instead of black
  if (rule.format === "jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, box.x, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height);
  const blob = rule.format === "webp" ? await toWebp(canvas) : await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
  if (!blob) throw new Error("type");
  return new File([blob], fileName(name, rule.format, size), { type: blob.type });
}
