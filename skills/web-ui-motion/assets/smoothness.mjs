// Count dropped frames in an open/close interaction on a throttled phone, the way the InteliTurf menu was tuned.
//   npm i playwright && npx playwright install chromium
//   node smoothness.mjs <url> [cpuRate=6] [openSelector=.menu-btn] [closeSelector=.nav-scrim] [scrollToId]
// Prints per run: frames, p50/p95/max frame interval (ms), frames over 20 ms and 33 ms, long tasks.
// Compare against the previous version served side by side (a copy on another port) at 6× and 10×: absolute
// numbers vary by machine; the difference between versions doesn't. Run headless Chromium; set CHROME to use
// another binary.
import { chromium } from 'playwright';
const [URL, RATE = '6', OPEN = '.menu-btn', CLOSE = '.nav-scrim', SCROLL_ID] = process.argv.slice(2);
if (!URL) { console.error('usage: node smoothness.mjs <url> [cpuRate] [openSel] [closeSel] [scrollToId]'); process.exit(1); }
const RUNS = 4, OPEN_WINDOW = 650, CLOSE_WINDOW = 550;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(1800);
// test with real content under the bar: the cost of glass depends on what is behind it and what else is animating
if (SCROLL_ID) await page.evaluate(id => { document.documentElement.style.scrollBehavior = 'auto'; const s = document.getElementById(id); if (s) scrollTo(0, s.getBoundingClientRect().top + scrollY - 100); }, SCROLL_ID);
await page.waitForTimeout(800);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +RATE });
await page.evaluate(() => {
  window.__rec = ms => new Promise(res => {
    const f = [], lt = []; let on = true;
    const po = new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(Math.round(e.duration))));
    try { po.observe({ type: 'longtask', buffered: false }); } catch (e) {}
    const loop = t => { f.push(t); if (on) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    setTimeout(() => { on = false; po.disconnect(); res({ f, lt }); }, ms);
  });
});
const stats = f => {
  const d = []; for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]);
  d.sort((a, b) => a - b);
  const q = p => +d[Math.min(d.length - 1, Math.floor(d.length * p))].toFixed(1);
  return { frames: f.length, p50: q(.5), p95: q(.95), max: q(1), over20: d.filter(x => x > 20).length, over33: d.filter(x => x > 33).length };
};
const out = { open: [], close: [] };
for (let r = 0; r < RUNS; r++) {
  const a = page.evaluate(ms => window.__rec(ms), OPEN_WINDOW);
  await page.waitForTimeout(40);
  await page.evaluate(s => document.querySelector(s).click(), OPEN);
  const A = await a; out.open.push({ ...stats(A.f), longtasks: A.lt });
  await page.waitForTimeout(300);
  const b = page.evaluate(ms => window.__rec(ms), CLOSE_WINDOW);
  await page.waitForTimeout(40);
  await page.evaluate(s => document.querySelector(s).click(), CLOSE);
  const B = await b; out.close.push({ ...stats(B.f), longtasks: B.lt });
  await page.waitForTimeout(400);
}
console.log(`cpu ×${RATE}  ${URL}`);
for (const k of ['open', 'close']) out[k].forEach((s, i) => console.log(k.padEnd(5), i, JSON.stringify(s)));
if (errors.length) console.log('page errors:', errors);
await browser.close();
