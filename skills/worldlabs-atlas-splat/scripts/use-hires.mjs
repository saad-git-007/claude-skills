// Close-up areas rebuilt at higher detail (atlas_input/tools/hires_*.py). For each area, copy its patch
// (the room's own splats inside the area box, cut out of the room parts) and its high-detail splat into
// public/splats/ under content-hashed names, and list them in public/hires.json. The viewer loads the patches
// with the room, then swaps each one for its high-detail splat in the background.
// usage: node scripts/use-hires.mjs <name>=<patch.spz>,<hires.spz> [...]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
const args = process.argv.slice(2);
if (!args.length) { console.error("usage: node scripts/use-hires.mjs <name>=<patch.spz>,<hires.spz> [...]"); process.exit(1); }
mkdirSync("public/splats", { recursive: true });
const keep = new Set(); const areas = [];
const put = (prefix, src) => {
  const bytes = readFileSync(src);
  const name = `${prefix}-${createHash("sha256").update(bytes).digest("hex").slice(0, 10)}.spz`;
  if (bytes.length > 25 * 1048576) console.warn(`WARNING: ${src} is over the 25 MiB Cloudflare Pages per-file limit`);
  writeFileSync(`public/splats/${name}`, bytes); keep.add(name);
  console.log(`${src} -> ${name} (${(bytes.length / 1048576).toFixed(1)} MiB)`);
  return `splats/${name}`;
};
for (const a of args) {
  const [name, files] = a.split("="); const [patch, hires] = files.split(",");
  areas.push({ name, patch: put("patch", patch), hires: put("hires", hires) });
}
for (const f of readdirSync("public/splats")) if (/^(patch|hires)-/.test(f) && !keep.has(f)) rmSync(`public/splats/${f}`);
writeFileSync("public/hires.json", JSON.stringify(areas, null, 1) + "\n");
console.log(`public/hires.json: ${areas.length} area(s)`);
