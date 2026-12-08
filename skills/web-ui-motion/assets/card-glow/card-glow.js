/* Card glow: a soft light eases after the pointer across a card. From the InteliTurf site (2026), after the
   owner asked for "a mouse hover glow on each card like alislam-mcp.org's MCP endpoint card".
   - The light fades in where the pointer enters, trails it (an eased follow, about a 0.6 s ease-out restarted on
     every move) and fades out where the pointer leaves. While the page scrolls under a resting pointer, it stays
     under the pointer.
   - The loop runs only while a light is moving or fading: 0 rAF calls at rest.
   - Mouse and pen only. Touch screens have no hover, so nothing runs there. With reduced motion the light jumps
     to the pointer instead of trailing it.
   It writes --mx, --my (px) and --glow (0..1) on the card; card-glow.css paints the light from them.
   Auto-starts on every .glow-card. For other cards: cardGlow('.card, .plate') or cardGlow(nodeList). */
(function () {
  'use strict';
  var mq = function (q) { return window.matchMedia(q); };
  var reduceMotion = mq('(prefers-reduced-motion: reduce)');
  var fine = mq('(hover: hover) and (pointer: fine)');
  var MOVE = 150, FADE_IN = 120, FADE_OUT = 200;            // ms time constants
  var lights = new Map(), live = [], raf = 0, last = 0, px = 0, py = 0, cur = null;

  function light(el) {
    var s = lights.get(el);
    if (!s) { s = { el: el, x: 0, y: 0, tx: 0, ty: 0, g: 0, tg: 0, on: false }; lights.set(el, s); }
    return s;
  }
  function aim(s) { var r = s.el.getBoundingClientRect(); s.tx = px - r.left; s.ty = py - r.top; }
  function paint(s) {
    s.el.style.setProperty('--mx', s.x.toFixed(1) + 'px');
    s.el.style.setProperty('--my', s.y.toFixed(1) + 'px');
    s.el.style.setProperty('--glow', s.g.toFixed(3));
  }
  function tick(now) {
    var dt = Math.min(now - last, 64); last = now;
    var still = reduceMotion.matches, km = still ? 1 : 1 - Math.exp(-dt / MOVE);
    for (var i = live.length - 1; i >= 0; i--) {
      var s = live[i], kg = still ? 1 : 1 - Math.exp(-dt / (s.tg ? FADE_IN : FADE_OUT));
      s.x += (s.tx - s.x) * km; s.y += (s.ty - s.y) * km; s.g += (s.tg - s.g) * kg;
      var done = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) < .5 && Math.abs(s.tg - s.g) < .004;
      if (done) { s.x = s.tx; s.y = s.ty; s.g = s.tg; s.on = false; live.splice(i, 1); }
      paint(s);
    }
    raf = live.length ? requestAnimationFrame(tick) : 0;
  }
  function wake(s) {
    if (!s.on) { s.on = true; live.push(s); }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function onScroll() { if (cur) { aim(cur); wake(cur); } }   // the card moves under a resting pointer

  function enter(e) {
    if (e.pointerType === 'touch' || !fine.matches) return;
    var s = light(e.currentTarget);
    cur = s; px = e.clientX; py = e.clientY; aim(s);
    if (s.g < .02) { s.x = s.tx; s.y = s.ty; }               // a fresh light starts where the pointer came in
    s.tg = 1; wake(s);
    addEventListener('scroll', onScroll, { passive: true });
  }
  function move(e) {
    if (!cur || cur.el !== e.currentTarget) return;
    px = e.clientX; py = e.clientY; aim(cur); wake(cur);
  }
  function leave(e) {
    var s = lights.get(e.currentTarget);
    if (!s) return;
    s.tg = 0; wake(s);                                         // fades out where it is
    if (cur === s) { cur = null; removeEventListener('scroll', onScroll); }
  }

  function cardGlow(target) {
    var els = typeof target === 'string' ? document.querySelectorAll(target) : target;
    Array.prototype.forEach.call(els || [], function (el) {
      if (el.dataset.glowOn) return;
      el.dataset.glowOn = '1';
      el.addEventListener('pointerenter', enter);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
    });
  }
  window.cardGlow = cardGlow;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { cardGlow('.glow-card'); });
  else cardGlow('.glow-card');
})();
