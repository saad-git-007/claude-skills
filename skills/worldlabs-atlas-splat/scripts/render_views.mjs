// Render the viewer from given camera poses with the UI hidden (Playwright + GPU Chromium).
// usage: node render_views.mjs <tag> <site url>   views.json: [{from:[x,y,z], at:[x,y,z], up:[x,y,z], fov:deg}] in room coordinates
// Needs the viewer to expose window.__dbg = { camera, splats, look } (see main_swap.js); adjust paths and view indices.
import { chromium } from "playwright-core";
import fs from "fs";
const views = JSON.parse(fs.readFileSync("../hr/views.json"));
const [tag, url] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.HOME + "/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome", args: ["--use-angle=vulkan","--enable-gpu","--ignore-gpu-blocklist","--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1 });
await p.goto(url + "?debug"); await p.waitForFunction(() => document.getElementById("loader").classList.contains("done"), null, { timeout: 300000 });
await p.waitForFunction(() => window.__dbg.splats.length < 3 || !window.__dbg.splats[2].parent, null, { timeout: 120000 });
console.log(tag, "splat meshes", await p.evaluate(() => window.__dbg.splats.length));
await p.addStyleTag({ content: "body *{visibility:hidden !important} canvas{visibility:visible !important}" });
for (const i of [0, 1, 2, 3, 5]) {
  await p.evaluate((v) => { const d = window.__dbg; d.camera.up.set(...v.up); d.camera.fov = v.fov; d.camera.aspect = 4/3; d.camera.updateProjectionMatrix(); d.look = { from: v.from, at: v.at }; }, views[i]);
  await p.waitForTimeout(1500); await p.screenshot({ path: `../hr/z${tag}_${i}.png` });
}
await b.close();
