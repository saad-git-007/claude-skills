/* Scroll rail: replaces the native scrollbar on mouse/trackpad screens (fine pointer, ≥ 720 px) with a glass track,
   a glowing thumb you can drag, a tick per section (hover shows its name, click jumps) and the current section's
   number and name beside the thumb while scrolling. Touch screens keep their native overlay scrollbar; forced
   colours keep the native one too. From the InteliTurf site, where the owner asked for a "futuristic" scrollbar.
   Sections: every element with [data-rail="Name"], in page order. Pair with scroll-rail.css. */
(function () {
  'use strict';
  var root = document.documentElement;
  var mq = function (q) { return window.matchMedia(q); };
  var reduceMotion = mq('(prefers-reduced-motion: reduce)');

  function initRail() {
    if (!mq('(pointer: fine) and (min-width: 720px)').matches || mq('(forced-colors: active)').matches) return;
    var secs = Array.prototype.map.call(document.querySelectorAll('[data-rail]'), function (el) { return { el: el, name: el.dataset.rail }; });
    if (secs.length < 2) return;

    var rail = document.createElement('div');
    rail.className = 'rail';
    rail.setAttribute('aria-hidden', 'true');   /* a pointer convenience; the page still scrolls by keyboard */
    rail.innerHTML = '<div class="rail-track"></div><div class="rail-ticks"></div><div class="rail-thumb"><span class="rail-label"><b></b><span></span></span></div>';
    document.body.appendChild(rail);
    root.classList.add('cs');                    /* hides the native scrollbar (CSS) */

    var thumb = rail.querySelector('.rail-thumb');
    var ticksEl = rail.querySelector('.rail-ticks');
    var labelNum = rail.querySelector('.rail-label b');
    var labelTxt = rail.querySelector('.rail-label > span');
    var trackH = 0, thumbH = 0, maxScroll = 1, ticks = [], raf = 0, idle = 0;
    var navOffset = function () { return parseFloat(getComputedStyle(root).scrollPaddingTop) || 0; };

    function sectionScroll(el) { return Math.min(maxScroll, Math.max(0, el.getBoundingClientRect().top + scrollY - navOffset())); }
    function measure() {
      var docH = root.scrollHeight, vh = innerHeight;
      maxScroll = Math.max(1, docH - vh);
      trackH = rail.clientHeight;
      thumbH = Math.max(44, Math.round(trackH * Math.min(1, vh / docH)));
      thumb.style.height = thumbH + 'px';
      ticksEl.textContent = '';
      ticks = secs.slice(1).map(function (s) {
        var p = sectionScroll(s.el);
        var t = document.createElement('button');
        t.type = 'button'; t.tabIndex = -1; t.className = 'rail-tick';
        t.style.top = Math.round(p / maxScroll * (trackH - thumbH) + thumbH / 2) + 'px';
        t.innerHTML = '<span></span>';
        t.firstChild.textContent = s.name;
        t.addEventListener('click', function (e) { e.stopPropagation(); scrollTo({ top: p, behavior: reduceMotion.matches ? 'auto' : 'smooth' }); });
        t.addEventListener('pointerenter', function () { rail.classList.add('is-hover-tick'); });
        t.addEventListener('pointerleave', function () { rail.classList.remove('is-hover-tick'); });
        ticksEl.appendChild(t);
        return { el: t, p: p };
      });
      update();
    }
    function update() {
      raf = 0;
      var y = Math.min(1, scrollY / maxScroll) * (trackH - thumbH);
      thumb.style.translate = '0 ' + y.toFixed(1) + 'px';
      var line = innerHeight * 0.38, cur = 0;
      secs.forEach(function (s, i) { if (s.el.getBoundingClientRect().top <= line) cur = i; });
      labelNum.textContent = String(cur + 1).padStart(2, '0');
      labelTxt.textContent = secs[cur].name;
      ticks.forEach(function (t) { t.el.classList.toggle('on', t.p <= scrollY + 2); });
    }
    function live() {
      rail.classList.add('is-live');
      clearTimeout(idle);
      idle = setTimeout(function () { rail.classList.remove('is-live'); }, 900);
    }
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); live(); }, { passive: true });
    addEventListener('resize', measure);
    if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); }).observe(document.body);

    thumb.addEventListener('pointerdown', function (e) {        /* drag the thumb */
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      thumb.setPointerCapture(e.pointerId);
      rail.classList.add('is-drag');
      var startY = e.clientY, start = scrollY, ratio = maxScroll / Math.max(1, trackH - thumbH);
      function move(ev) { scrollTo({ top: start + (ev.clientY - startY) * ratio, behavior: 'instant' }); }
      function up() {
        rail.classList.remove('is-drag');
        thumb.removeEventListener('pointermove', move);
        thumb.removeEventListener('pointerup', up);
        thumb.removeEventListener('pointercancel', up);
      }
      thumb.addEventListener('pointermove', move);
      thumb.addEventListener('pointerup', up);
      thumb.addEventListener('pointercancel', up);
    });
    rail.addEventListener('pointerdown', function (e) {          /* click the track to jump there */
      if (e.target !== rail && !e.target.classList.contains('rail-track') && !e.target.classList.contains('rail-ticks')) return;
      var r = rail.getBoundingClientRect();
      var y = e.clientY - r.top - thumbH / 2;
      scrollTo({ top: Math.max(0, Math.min(1, y / Math.max(1, trackH - thumbH))) * maxScroll, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });

    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    addEventListener('load', measure);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initRail); else initRail();
})();
