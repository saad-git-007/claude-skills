// Check the zoom lock: a two-finger pinch, a double tap and a swipe on a phone; Ctrl+wheel and Ctrl +/−/0 and a
// plain wheel on desktop.
//   node zoom-check.mjs <url> [menuButtonSelector]
// Expect: pinch 1, doubleTap 1, swipeScrolls true, desktop wheel/=/- prevented, 0 not prevented, wheelScrolls true.
// Run it once against a page WITHOUT the lock first (the control): the pinch must reach > 1 there, or the test
// isn't testing. Synthetic pinch only works with --enable-gpu-benchmarking (chrome.gpuBenchmarking.pinchBy) or raw
// two-finger Input.dispatchTouchEvent; CDP Input.synthesizePinchGesture does nothing in headless, even on pages
// that can zoom, so a "1" from it proves nothing.
import { chromium } from 'playwright';
const [URL, MENU = '.menu-btn'] = process.argv.slice(2);
if (!URL) { console.error('usage: node zoom-check.mjs <url> [menuSelector]'); process.exit(1); }
const opts = { args: ['--enable-gpu-benchmarking', '--enable-pinch', '--touch-events=enabled'] };
if (process.env.CHROME) opts.executablePath = process.env.CHROME;
const browser = await chromium.launch(opts);
const R = {}, errors = [];
{ // phone
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1200);
  const cdp = await ctx.newCDPSession(page);
  const pts = d => [{ x: 195 - d, y: 420, id: 1 }, { x: 195 + d, y: 420, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(30) });
  for (let d = 34; d <= 150; d += 4) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d) }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(600);
  R.pinch = await page.evaluate(() => +visualViewport.scale.toFixed(2));
  R.pinchBench = await page.evaluate(() => new Promise(res => { if (!window.chrome || !chrome.gpuBenchmarking) return res('n/a'); chrome.gpuBenchmarking.pinchBy(2.5, 195, 420, () => res(+visualViewport.scale.toFixed(2)), 800); }));
  R.doubleTap = await page.evaluate(() => new Promise(res => { if (!window.chrome || !chrome.gpuBenchmarking || !chrome.gpuBenchmarking.tap) return res('n/a'); chrome.gpuBenchmarking.tap(120, 300, () => chrome.gpuBenchmarking.tap(120, 300, () => setTimeout(() => res(+visualViewport.scale.toFixed(2)), 500), 50, 1), 50, 1); }));
  const y0 = await page.evaluate(() => scrollY);
  await page.evaluate(() => new Promise(res => { if (!window.chrome || !chrome.gpuBenchmarking) return res(); chrome.gpuBenchmarking.smoothScrollBy(500, res, 195, 600, 1, 'down', 1200); }));
  await page.waitForTimeout(400);
  R.swipeScrolls = (await page.evaluate(() => scrollY)) > y0;
  if (await page.$(MENU)) { await page.tap(MENU); await page.waitForTimeout(700); R.menuOpens = await page.evaluate(s => document.querySelector(s).getAttribute('aria-expanded') === 'true', MENU); }
  await ctx.close();
}
{ // desktop
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1000);
  await page.evaluate(() => { window.__p = {}; addEventListener('wheel', e => { if (e.ctrlKey) window.__p.wheel = e.defaultPrevented; }); addEventListener('keydown', e => { window.__p['key' + e.key] = e.defaultPrevented; }); });
  await page.mouse.move(600, 400);
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -120);
  await page.keyboard.press('='); await page.keyboard.press('-'); await page.keyboard.press('0');
  await page.keyboard.up('Control'); await page.waitForTimeout(300);
  R.desktopPrevented = await page.evaluate(() => window.__p);
  const y0 = await page.evaluate(() => scrollY); await page.mouse.wheel(0, 600); await page.waitForTimeout(600);
  R.wheelScrolls = (await page.evaluate(() => scrollY)) > y0;
  await ctx.close();
}
console.log(JSON.stringify(R), errors.length ? 'errors: ' + errors.join(' | ') : 'no page errors');
await browser.close();
