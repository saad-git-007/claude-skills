/* Glass nav kit, behaviour. No dependencies. Pair with glass-nav.css and the markup in demo.html.
   Lifted from the InteliTurf site (inteliturf.netlify.app), where it shipped after measurement at 6× and 10× CPU
   slowdown: about 4 dropped frames per open/close at 10× once the page's other animations were kept idle.
   0. Zoom lock: the page stays at 100% (pinch, double tap, Ctrl/⌘ + wheel, Ctrl/⌘ +/−).
   1. Liquid-glass refraction (Chromium, phone and desktop): one SVG displacement filter per [data-refract] element.
   2. Nav lens: a pill that glides to the link of the section in view; the menu marks the same row.
   3. Drop menu (≤ COLLAPSE): a drop of glass falls from the button below the bar and spreads into the menu. */
(function () {
  'use strict';
  var COLLAPSE = '(max-width: 980px)';          /* keep equal to the CSS breakpoint */
  var root = document.documentElement;
  var mq = function (q) { return window.matchMedia(q); };
  var reduceMotion = mq('(prefers-reduced-motion: reduce)');

  /* ── 0. zoom lock ──────────────────────────────────────────────
     The viewport meta (maximum-scale=1, user-scalable=no) and touch-action on <html> stop pinch and double-tap zoom
     on phones. Safari ignores user-scalable=no, so its gesture events (iOS pinch and the Mac trackpad) are cancelled.
     On desktop, Ctrl/⌘ + wheel (also a trackpad pinch) and Ctrl/⌘ + / − are cancelled. Ctrl/⌘ 0 is left alone: it
     only ever brings a page zoomed earlier back to 100%. Only the first wheel event of a scroll waits on this
     non-passive listener, so scrolling stays smooth. */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
    document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
  });
  addEventListener('wheel', function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_'].indexOf(e.key) > -1) e.preventDefault();
  });

  /* ── 1. liquid glass ───────────────────────────────────────────
     Chromium only: Safari and Firefox don't accept url() in backdrop-filter, and they get the lit-edge frost in the
     CSS instead. Never put [data-refract] on something that animates or resizes every frame: the filter is rebuilt
     on resize, and the refracted backdrop is redrawn whenever anything under it changes. */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var lgDefs = document.getElementById('lg-defs');

  function canRefract() {
    var ua = navigator.userAgentData;
    var chromium = !!(ua && ua.brands && ua.brands.some(function (b) { return /Chromium/i.test(b.brand); }));
    return chromium && CSS.supports('backdrop-filter', 'url(#x)') && !mq('(prefers-reduced-transparency: reduce)').matches;
  }

  /* Displacement map for a rounded rectangle: neutral grey (no shift) in the middle; within `bezel` px of the rim
     each pixel points inward along the edge normal, strongest at the edge, easing to zero (a convex lip). */
  function displacementMap(w, h, r, bezel) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    var img = ctx.createImageData(w, h), d = img.data;
    var hw = w / 2, hh = h / 2, i = 0;
    r = Math.min(r, hw, hh);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++, i += 4) {
        var px = x + 0.5 - hw, py = y + 0.5 - hh;
        var qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
        var ox = Math.max(qx, 0), oy = Math.max(qy, 0);
        var out = Math.sqrt(ox * ox + oy * oy);
        var sd = out + Math.min(Math.max(qx, qy), 0) - r;   /* signed distance, < 0 inside */
        var t = -sd, dx = 0, dy = 0;
        if (t > 0 && t < bezel) {
          var nx, ny;
          if (qx > 0 && qy > 0) { nx = (ox / out) * Math.sign(px); ny = (oy / out) * Math.sign(py); }
          else if (qx > qy) { nx = Math.sign(px); ny = 0; }
          else { nx = 0; ny = Math.sign(py); }
          var k = 1 - t / bezel;
          var m = k * k * (3 - 2 * k);                       /* smoothstep */
          dx = -nx * m; dy = -ny * m;
        }
        d[i] = 128 + dx * 127; d[i + 1] = 128 + dy * 127; d[i + 2] = 128; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function buildFilter(node, id) {
    var rect = node.getBoundingClientRect();
    var w = Math.round(rect.width), h = Math.round(rect.height);
    if (w < 8 || h < 8) return;
    var radius = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 16;
    var key = w + 'x' + h + 'r' + radius;
    if (node.dataset.lgKey === key && document.getElementById(id)) return;   /* same size: keep the filter */
    node.dataset.lgKey = key;
    var bezel = Math.max(10, Math.min(28, Math.min(w, h) * 0.32));
    var scale = Math.round(Math.min(64, bezel * 2.2));
    var old = document.getElementById(id);
    if (old) old.remove();
    var f = svgEl('filter', { id: id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    f.appendChild(svgEl('feImage', { href: displacementMap(w, h, radius, bezel), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }));
    /* slight dispersion: red bends most, blue least, screened back together */
    [['r', 1, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'], ['g', 0.93, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'], ['b', 0.86, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']].forEach(function (c) {
      f.appendChild(svgEl('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: Math.round(scale * c[1]), xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + c[0] }));
      f.appendChild(svgEl('feColorMatrix', { in: 'd' + c[0], type: 'matrix', values: c[2], result: c[0] }));
    });
    f.appendChild(svgEl('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }));
    f.appendChild(svgEl('feBlend', { in: 'rg', in2: 'b', mode: 'screen' }));
    lgDefs.appendChild(f);
    node.style.setProperty('--lg-filter', 'url(#' + id + ')');
  }
  function initGlass() {
    if (!canRefract()) return;
    if (!lgDefs) {
      var holder = svgEl('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false' });
      holder.style.position = 'absolute';
      lgDefs = svgEl('defs', { id: 'lg-defs' });
      holder.appendChild(lgDefs);
      document.body.prepend(holder);
    }
    root.classList.add('lg');
    var ro = new ResizeObserver(function (entries) {
      entries.forEach(function (e) { buildFilter(e.target, e.target.dataset.lgId); });
    });
    document.querySelectorAll('[data-refract]').forEach(function (n, i) { n.dataset.lgId = 'lg-' + i; ro.observe(n); });
  }

  /* ── 2. nav lens (scrollspy) ───────────────────────────────── */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
  var lens = document.querySelector('.nav-lens');
  var menuLinks = Array.prototype.slice.call(document.querySelectorAll('.menu-pop .pop-links a'));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var current = null, ticking = false;
  function placeLens(a) {
    if (!lens) return;
    if (!a) { lens.style.opacity = '0'; return; }
    lens.style.width = a.offsetWidth + 'px';
    lens.style.translate = a.offsetLeft + 'px 0';
    lens.style.opacity = '1';
  }
  function spy() {
    ticking = false;
    var line = innerHeight * 0.38, active = null;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) active = links[i]; });
    if (active === current) return;
    links.forEach(function (a) { a.setAttribute('aria-current', a === active ? 'true' : 'false'); });
    var href = active ? active.getAttribute('href') : null;
    menuLinks.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === href ? 'true' : 'false'); });
    current = active;
    placeLens(active);
  }
  if (links.length) {
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
    addEventListener('resize', function () { placeLens(current); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeLens(current); });
    spy();
  }

  /* ── 3. drop menu ──────────────────────────────────────────────
     The bar stays put, on top and undimmed; its dots fold into a cross. The menu is its own frosted panel, as wide as
     the bar and GAP px below it. Opening: a drop of the same glass swells out of the bar's lower edge under the
     button and falls into a circle the button's size, set into the panel's top-right corner (0 → LAND of the
     timeline); the panel is then revealed from that circle by a clip-path that pours down first and spreads
     sideways after, and finally opens SHADOW px past its box so the shadow grows in (LAND → 1). Closing runs it
     backwards: the panel drains into the circle (0 → DRAINED) and the drop rises back into the bar's edge.
     The drop moves by transform only; the panel by clip-path only, with no refraction filter, so each frame is a
     cheap repaint. Both animations share one clock: turning around mid-way reverses both from where they are. */
  var navBar = document.querySelector('.nav');
  var menuBtn = document.querySelector('.menu-btn');
  var pop = document.querySelector('.menu-pop');
  var drop = document.querySelector('.pop-drop');
  var scrim = document.querySelector('.nav-scrim');
  var collapsed = mq(COLLAPSE);
  var OPEN_MS = 460, CLOSE_MS = 320, SHADOW = 80, GAP = 8;
  var LAND = 0.27, DRAINED = 0.6, EDGE = 0.92, BEAD = 0.34;
  var menuOpen = false, morphs = [], morphDir = '', geo = null;

  /* the circle the panel opens from: the button's size, concentric with the panel's top-right corner */
  function measure() {
    var p = pop.getBoundingClientRect();
    var n = navBar.getBoundingClientRect();
    var d = menuBtn.offsetHeight, R = parseFloat(getComputedStyle(pop).borderTopLeftRadius) || 32;
    var inset = Math.max(0, R - d / 2);
    geo = { t: inset, r: inset, l: p.width - inset - d, b: p.height - inset - d, rad: d / 2, R: R, rise: p.top + inset - n.bottom };
    drop.style.setProperty('--drop-x', (p.right - inset - d).toFixed(1) + 'px');
    drop.style.setProperty('--drop-y', (p.top + inset).toFixed(1) + 'px');
    drop.style.setProperty('--drop-d', d + 'px');
  }
  /* as wide as the bar, GAP px below it */
  function place() {
    var n = navBar.getBoundingClientRect();
    pop.style.setProperty('--pop-x', Math.round(n.left) + 'px');
    pop.style.setProperty('--pop-y', Math.round(n.bottom + GAP) + 'px');
    pop.style.setProperty('--pop-w', Math.round(n.width) + 'px');
    measure();
  }

  var cube = function (t) { return 1 - Math.pow(1 - t, 3); };
  var inout = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; };
  var unit = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var px = function (v) { return (Math.round(v * 10) / 10) + 'px'; };
  /* down/side: 0 = the circle, 1 = the panel; past 0..1 opens beyond the box, concentric, for the shadow */
  function shape(down, side, past) {
    var g = geo;
    if (past > 0) return 'inset(' + px(-SHADOW * past) + ' round ' + px(g.R + SHADOW * past) + ')';
    return 'inset(' + px(g.t * (1 - down)) + ' ' + px(g.r * (1 - side)) + ' ' + px(g.b * (1 - down)) + ' ' +
      px(g.l * (1 - side)) + ' round ' + px(g.rad + (g.R - g.rad) * side) + ')';
  }
  /* nothing: a point at the circle's centre (same number of values as shape(), so it interpolates) */
  function none() {
    var g = geo, h = g.rad;
    return 'inset(' + px(g.t + h) + ' ' + px(g.r + h) + ' ' + px(g.b + h) + ' ' + px(g.l + h) + ' round 0px)';
  }
  /* WAAPI keyframes sampled from two curves: the pour (down) leads, the spread (side) follows */
  function popFrames(open) {
    var k = [], n = 18, i, u;
    if (open) {
      k.push({ offset: 0, clipPath: none() }, { offset: LAND - 0.004, clipPath: none() });
      for (i = 0; i <= n; i++) {
        u = i / n;
        k.push({ offset: LAND + u * (EDGE - LAND), clipPath: shape(cube(u), 0.3 * cube(u) + 0.7 * inout(unit((u - 0.04) / 0.96)), 0) });
      }
      k.push({ offset: 1, clipPath: shape(1, 1, 1) });
    } else {
      k.push({ offset: 0, clipPath: shape(1, 1, 1) });
      for (i = 0; i <= n; i++) {
        u = i / n;
        k.push({ offset: 0.06 + u * (DRAINED - 0.06), clipPath: shape(1 - inout(u), 1 - inout(unit(u / 0.8)), 0) });
      }
      k.push({ offset: DRAINED + 0.004, clipPath: none() }, { offset: 1, clipPath: none() });
    }
    return k;
  }
  /* the drop: y = 0 is a small bead hanging from the bar's lower edge, y = 1 the full circle in place. It swells and
     falls (slow, then fast), stretching a little on the way; on close it rises back and shrinks into the edge. */
  function dropAt(u, y, o) {
    var s = Math.sin(Math.PI * u), k = BEAD + (1 - BEAD) * y;
    return {
      transform: 'translate(0px,' + px(-geo.rise * (1 - y)) + ') scale(' + (k * (1 - 0.07 * s)).toFixed(3) + ',' + (k * (1 + 0.14 * s)).toFixed(3) + ')',
      opacity: o
    };
  }
  function dropFrames(open) {
    var k = [], n = 8, i, u, f;
    if (open) {
      for (i = 0; i <= n; i++) { u = i / n; f = dropAt(u, u * u, unit(u * 4)); f.offset = u * LAND; k.push(f); }
      f = dropAt(0, 1, 0); f.offset = LAND + 0.004; k.push(f);
      f = dropAt(0, 1, 0); f.offset = 1; k.push(f);
    } else {
      f = dropAt(0, 1, 0); f.offset = 0; k.push(f);
      f = dropAt(0, 1, 0); f.offset = DRAINED - 0.002; k.push(f);
      for (i = 0; i <= n; i++) { u = i / n; f = dropAt(u, 1 - inout(u), unit((1 - u) * 4)); f.offset = DRAINED + u * (1 - DRAINED); k.push(f); }
    }
    return k;
  }
  function stop() { morphs.forEach(function (a) { a.cancel(); }); morphs = []; }
  function watch() {
    var lead = morphs[0];
    lead.onfinish = function () {
      if (lead !== morphs[0]) return;
      if (morphDir === 'close') finishClose(); else drop.hidden = true;
    };
  }
  function run(dir) {
    stop();
    morphDir = dir;
    var open = dir === 'open', o = { duration: open ? OPEN_MS : CLOSE_MS, easing: 'linear', fill: 'both' };
    drop.hidden = false;
    morphs = [pop.animate(popFrames(open), o), drop.animate(dropFrames(open), o)];
    watch();
  }
  /* turn the running morph around where it is, at the other direction's tempo */
  function turn(dir) {
    var lead = morphs[0];
    if (!lead || lead.playState !== 'running' || morphDir === dir) return false;
    var rate = lead.playbackRate > 0 ? -(dir === 'close' ? OPEN_MS / CLOSE_MS : CLOSE_MS / OPEN_MS) : 1;
    morphs.forEach(function (a) { a.updatePlaybackRate(rate); });
    morphDir = dir;
    drop.hidden = false;
    watch();
    return true;
  }
  var canMorph = function () { return !reduceMotion.matches && typeof pop.animate === 'function'; };

  function finishClose() {
    if (menuOpen) return;
    pop.classList.remove('closing');
    pop.hidden = true;
    pop.inert = false;
    drop.hidden = true;
    stop();
    morphDir = '';
  }
  function openMenu(fromKeyboard) {
    if (menuOpen || !collapsed.matches) return;
    menuOpen = true;
    var wasHidden = pop.hidden;
    pop.classList.remove('closing');
    pop.inert = false;
    pop.hidden = false;
    pop.classList.add('open');
    root.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Close menu');
    if (wasHidden) place();
    if (canMorph() && !turn('open')) run('open');
    if (fromKeyboard) { var first = pop.querySelector('a'); if (first) first.focus({ preventScroll: true }); }
  }
  function closeMenu(opts) {
    if (!menuOpen) return;
    menuOpen = false;
    pop.classList.remove('open');
    root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    if ((opts && opts.instant) || !canMorph()) { finishClose(); return; }
    pop.inert = true;
    pop.classList.add('closing');
    if (turn('close')) return;
    measure();
    run('close');
  }
  if (navBar && menuBtn && pop && drop) {
    /* e.detail === 0: a keyboard "click", so focus moves into the menu */
    menuBtn.addEventListener('click', function (e) { if (menuOpen) closeMenu(); else openMenu(e.detail === 0); });
    if (scrim) scrim.addEventListener('click', function () { closeMenu(); });
    pop.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    /* the logo and other bar links still work with the menu open, and close it */
    navBar.addEventListener('click', function (e) { if (menuOpen && e.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuOpen) { closeMenu(); menuBtn.focus(); }
    });
    /* tabbing out of the menu closes it */
    pop.addEventListener('focusout', function (e) {
      if (menuOpen && e.relatedTarget && !pop.contains(e.relatedTarget) && e.relatedTarget !== menuBtn) closeMenu();
    });
    var onWide = function () { if (!collapsed.matches) closeMenu({ instant: true }); };
    if (collapsed.addEventListener) collapsed.addEventListener('change', onWide); else collapsed.addListener(onWide);
    addEventListener('resize', function () {
      if (menuOpen && !(morphs[0] && morphs[0].playState === 'running')) { stop(); place(); }
    });
  }

  /* glass last: it measures final layout */
  if (document.readyState === 'complete') initGlass();
  else addEventListener('load', initGlass);
})();
