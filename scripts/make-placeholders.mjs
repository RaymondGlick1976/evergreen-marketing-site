// Generates simple SVG placeholder images in /public/images. Replace with real photos any time.
import { writeFileSync } from "node:fs";

const W = 1600, H = 1000;
function doors({ fill, stroke, panel, bg, hardware, shaker }) {
  let out = `<rect width="${W}" height="${H}" fill="${bg}"/>`;
  const cols = 4, rows = 2, mx = 90, my = 90, gap = 24;
  const dw = (W - mx * 2 - gap * (cols - 1)) / cols;
  const dh = (H - my * 2 - gap * (rows - 1)) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = mx + c * (dw + gap), y = my + r * (dh + gap);
    out += `<rect x="${x}" y="${y}" width="${dw}" height="${dh}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    if (shaker) out += `<rect x="${x + 28}" y="${y + 28}" width="${dw - 56}" height="${dh - 56}" fill="${panel}" stroke="${stroke}" stroke-width="2"/>`;
    const hx = c % 2 === 0 ? x + dw - 30 : x + 30;
    out += `<rect x="${hx - 5}" y="${y + dh / 2 - 40}" width="10" height="80" rx="5" fill="${hardware}"/>`;
  }
  return out;
}
function svg(inner, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${inner}` +
    `<text x="50%" y="${H - 28}" text-anchor="middle" font-family="Georgia,serif" font-size="30" fill="#ffffffcc" stroke="#00000033" stroke-width="1">${label} (placeholder - replace with a real photo)</text></svg>`;
}
const files = {
  "before.svg": svg(doors({ fill: "#a8632a", stroke: "#6d3d15", panel: "#965523", bg: "#4a3320", hardware: "#d9b96a", shaker: false }), "Before: dated oak cabinets"),
  "after.svg": svg(doors({ fill: "#f4f1ea", stroke: "#cfc7b8", panel: "#ebe6db", bg: "#d8d2c4", hardware: "#2b2b2b", shaker: true }), "After: white shaker refacing"),
  "hero.svg": svg(doors({ fill: "#3f5a52", stroke: "#2a3f38", panel: "#486a60", bg: "#1f1913", hardware: "#d9b96a", shaker: true }), "Hero"),
};
const palettes = [
  ["#f4f1ea", "#cfc7b8", "#ebe6db", "#cdbfa6", "#2b2b2b", "White shaker"],
  ["#3f5a52", "#2a3f38", "#486a60", "#1f1913", "#d9b96a", "Sage green"],
  ["#1f2d44", "#12192a", "#27385a", "#0e1420", "#d9b96a", "Navy"],
  ["#b9926a", "#8a6a47", "#c3a07b", "#4a3320", "#2b2b2b", "Natural maple"],
  ["#d9d3c6", "#a9a292", "#e1dccf", "#5b5448", "#8b5a2b", "Greige"],
  ["#2b2b2b", "#111111", "#353535", "#6b6b6b", "#d9b96a", "Charcoal"],
];
palettes.forEach(([fill, stroke, panel, bg, hardware, name], i) => {
  files[`gallery-${i + 1}.svg`] = svg(doors({ fill, stroke, panel, bg, hardware, shaker: true }), name);
});
for (const [name, content] of Object.entries(files)) writeFileSync(`public/images/${name}`, content);
console.log("wrote", Object.keys(files).length, "placeholders");
