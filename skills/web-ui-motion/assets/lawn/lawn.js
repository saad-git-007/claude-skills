/* The lawn: WebGL2 grass above a dark footer that parts under the pointer and springs back, with a value chip
   that follows the pointer and a few butterflies when the grass is disturbed. From the InteliTurf site (a golf
   irrigation product), where it is the site's one "signature" interaction. No dependencies; pair with lawn.css.

     <div class="lawn" id="lawn" aria-hidden="true">
       <canvas class="lawn-gl"></canvas><div class="lawn-flies"></div>
       <span class="lawn-chip"><i></i>VWC <b>28.1</b>%</span>
     </div>
     <footer class="footer">…</footer>

     mountLawn(document.getElementById('lawn'), { chip: function (x) { return (24 + x % 9).toFixed(1); } });

   Rules it follows (keep them if you change it):
   - It renders only while something moves (springs settling, the breeze, butterflies). No idle loop.
   - One breeze and two butterflies the first time it comes into view, then it waits for the pointer.
   - A low-power WebGL2 context, a capped device pixel ratio, blade count proportional to width.
   - Real time with sub-stepped springs, so a slow frame never turns into slow motion.
   - Reduced motion: drawn once, still. No WebGL2 or a lost context: the .lawn-fallback still image.
   - aria-hidden: it is decoration. Don't put information only here. */
(function () {
  'use strict';
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  function mountLawn(host, opts) {
    opts = opts || {};
    if (!host) return;
    var root = document.documentElement;
    var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    var canvas = host.querySelector('canvas');
    var flies = host.querySelector('.lawn-flies');
    var chip = host.querySelector('.lawn-chip'), chipVal = chip && chip.querySelector('b');
    var gl = null;
    try { gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); } catch (_) {}
    if (!gl) { host.classList.add('lawn-fallback'); return; }

    /* each blade is a tapered strip bent along a circular arc; B is its curvature: base lean + breeze + field */
    var VS = '#version 300 es\n' +
      'layout(location=0) in vec2 aV;layout(location=1) in vec4 aA;layout(location=2) in vec4 aB;\n' +
      'uniform vec2 uRes;uniform float uTime;uniform float uSway;uniform sampler2D uField;uniform int uN;\n' +
      'out float vT;out float vSide;out float vDepth;out float vVar;out float vLit;\n' +
      'float field(float x){float f=clamp(x,0.,1.)*float(uN-1);int i=int(floor(f));int j=min(i+1,uN-1);' +
      'return mix(texelFetch(uField,ivec2(i,0),0).r,texelFetch(uField,ivec2(j,0),0).r,fract(f));}\n' +
      'void main(){\n' +
      ' float t=aV.x,side=aV.y,d=aA.y,h=aA.z,w=aA.w;\n' +
      ' float baseY=uRes.y*(1.-(1.-d)*.27);\n' +
      ' float sway=uSway*.22*sin(uTime*2.1+aB.y+aA.x*11.)*(.6+.4*sin(uTime*.9+aA.x*3.));\n' +
      ' float B=aB.x+sway+field(aA.x)*aB.w;\n' +
      ' float a=B*t;float L=h;vec2 p;\n' +
      ' if(abs(B)<.001){p=vec2(0.,L*t);}else{p=vec2(L/B*(1.-cos(a)),L/B*sin(a));}\n' +
      ' vec2 n=vec2(cos(a),-sin(a));\n' +
      ' float hw=.5*w*pow(1.-t,.85);\n' +
      ' vec2 q=vec2(aA.x*uRes.x+p.x+side*hw*n.x,baseY-(p.y+side*hw*n.y));\n' +
      ' gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.);\n' +
      ' vT=t;vSide=side;vDepth=d;vVar=aB.z;vLit=.5+.5*sin(a+aB.y);\n' +
      '}';
    /* colours: a day palette (light theme) and a night one (dark theme), mixed by uNight */
    var FS = '#version 300 es\nprecision mediump float;\n' +
      'in float vT;in float vSide;in float vDepth;in float vVar;in float vLit;uniform float uNight;out vec4 o;\n' +
      'void main(){\n' +
      ' vec3 root=mix(vec3(.05,.16,.05),vec3(.012,.05,.03),uNight);vec3 mid=mix(vec3(.17,.47,.12),vec3(.05,.22,.11),uNight);\n' +
      ' vec3 tip=mix(vec3(.56,.80,.30),vec3(.38,.80,.52),uNight);vec3 tipY=mix(vec3(.70,.80,.33),vec3(.62,.88,.56),uNight);vec3 tipB=mix(vec3(.36,.68,.32),vec3(.26,.64,.64),uNight);\n' +
      ' vec3 tc=mix(mix(tipB,tip,smoothstep(0.,.5,vVar)),tipY,smoothstep(.62,1.,vVar));\n' +
      ' vec3 c=mix(root,mid,smoothstep(0.,.45,vT));c=mix(c,tc,smoothstep(.35,1.,vT));\n' +
      ' c*=.58+.42*vDepth;\n' +
      ' c*=.86+.22*vLit;\n' +
      ' c*=.9+.1*(1.-abs(vSide));\n' +
      ' o=vec4(c,1.);\n' +
      '}';

    function shader(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (err) { host.classList.add('lawn-fallback'); return; }
    gl.useProgram(prog);
    var U = {};
    ['uRes', 'uTime', 'uSway', 'uField', 'uN', 'uNight'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    /* one blade: a tapered strip, 5 segments; per-instance data: x, depth, height, width | lean, phase, colour, give */
    var SEG = 5, bladeVerts = [];
    for (var i = 0; i < SEG; i++) bladeVerts.push(i / SEG, -1, i / SEG, 1);
    bladeVerts.push(1, 0);
    var NV = SEG * 2 + 1;
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bladeVerts), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1);

    /* the bend field: 1D, one value per column, damped springs on the CPU, uploaded as an R32F texture */
    var N = 192, D = new Float32Array(N), V = new Float32Array(N), T = new Float32Array(N);
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, N, 1, 0, gl.RED, gl.FLOAT, D);
    gl.uniform1i(U.uField, 0); gl.uniform1i(U.uN, N);
    function theme() { gl.uniform1f(U.uNight, root.dataset.theme === 'light' ? 0 : 1); }
    theme();
    new MutationObserver(function () { theme(); if (W) draw(0); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    var W = 0, H = 0, dpr = 1, count = 0;
    function build() {
      var seed = 7;   /* seeded: the same lawn on every visit */
      var rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      count = Math.round(W * (W < 700 ? 3.4 : 3.1));
      var data = new Float32Array(count * 8), blades = [];
      for (var k = 0; k < count; k++) {
        var d = Math.pow(rnd(), .7);
        blades.push([rnd(), d,
          H * (.36 + .5 * rnd()) * (.68 + .32 * d), (3.2 + 3.6 * rnd()) * (.7 + .3 * d),
          (rnd() - .5) * .9 + .06, rnd() * 6.283, rnd(), .7 + .55 * rnd()]);
      }
      blades.sort(function (a, b) { return a[1] - b[1]; });   /* back rows first */
      blades.forEach(function (b, k) { data.set(b, k * 8); });
      gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    }
    function size() {
      var r = host.getBoundingClientRect();
      var w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 2 : 1.75);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      var rebuild = Math.abs(w - W) > 1 || Math.abs(h - H) > 1;
      W = w; H = h;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, W, H);
      if (rebuild) build();
      draw(0);
    }
    var t0 = performance.now(), swayUntil = 0, swayFrom = 0;
    function draw(now) {
      var sway = 0;
      if (now && now < swayUntil) { var x = (now - swayFrom) / (swayUntil - swayFrom); sway = Math.sin(Math.PI * x); }
      gl.uniform1f(U.uTime, ((now || t0) - t0) / 1000);
      gl.uniform1f(U.uSway, sway);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 1, gl.RED, gl.FLOAT, D);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindVertexArray(vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NV, count);
    }

    /* pointer → spring targets: a V opens beside the pointer, wider and stronger the faster it moves */
    var ptr = { in: false, x: 0, y: 0, vx: 0, t: 0 }, raf = 0, last = 0, energy = 0, lastFly = 0, butterflies = [];
    var still = reduceMotion.matches;
    function targets() {
      var R = W < 700 ? 64 : 92;
      for (var k = 0; k < N; k++) T[k] = 0;
      if (!ptr.in) return;
      var top = H * .18, s = clamp((ptr.y - top + 40) / 80, 0, 1);
      if (s <= 0) return;
      var speed = Math.min(Math.abs(ptr.vx) / 1400, .7);
      var amp = 1.35 * s * (.8 + speed);
      for (k = 0; k < N; k++) {
        var dx = ((k + .5) / N * W - ptr.x) / R;
        if (dx > -3 && dx < 3) T[k] = amp * Math.tanh(dx * 6) * Math.exp(-dx * dx * .55);
      }
    }
    function step(now) {
      var dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
      targets();
      var e = 0, sub = Math.max(1, Math.ceil(dt / .012)), h = dt / sub;
      for (var k = 0; k < N; k++) {
        var d = D[k], v = V[k], tk = T[k];
        for (var j = 0; j < sub; j++) { v += (120 * (tk - d) - 10.5 * v) * h; d += v * h; }
        D[k] = d; V[k] = v;
        e += Math.abs(v) + Math.abs(d - tk);
      }
      stepFlies(dt);
      draw(now);
      if (e > .02 || now < swayUntil || butterflies.length) raf = requestAnimationFrame(step);
      else { raf = 0; last = 0; if (!ptr.in) { D.fill(0); V.fill(0); draw(0); } }
    }
    function wake() { if (!raf && !still) raf = requestAnimationFrame(step); }

    /* butterflies: at most six, short-lived, only when the grass is disturbed */
    var KINDS = [['#E9F7EC', '#5E8C6A'], ['#F5DA55', '#B98A16'], ['#93C6F3', '#3B67B0'], ['#B6F0C4', '#2E8A4F']];
    function spawn(x, y) {
      if (!flies || butterflies.length >= 6) return;
      var kind = KINDS[Math.floor(Math.random() * KINDS.length)];
      var el = document.createElement('div'); el.className = 'fly';
      el.innerHTML = '<svg viewBox="0 0 22 18" aria-hidden="true">' +
        '<g class="wing"><path d="M11 10C6 10.5 3 13 4.5 15.5S9.5 14 11 10.5Z" fill="' + kind[1] + '"/><path d="M11 9C8 2 2 0 1.5 3.5S5 9.5 11 10Z" fill="' + kind[0] + '" stroke="' + kind[1] + '" stroke-width=".6"/></g>' +
        '<g class="wing wing-r"><path d="M11 10C16 10.5 19 13 17.5 15.5S12.5 14 11 10.5Z" fill="' + kind[1] + '"/><path d="M11 9C14 2 20 0 20.5 3.5S17 9.5 11 10Z" fill="' + kind[0] + '" stroke="' + kind[1] + '" stroke-width=".6"/></g>' +
        '<path d="M11 5.5v8" stroke="#2b2a22" stroke-width="1.3" stroke-linecap="round"/></svg>';
      flies.appendChild(el);
      var dir = Math.random() < .5 ? -1 : 1;
      butterflies.push({ el: el, x: x, y: y, vx: dir * (30 + Math.random() * 70), vy: -(55 + Math.random() * 45), ph: Math.random() * 6, age: 0, life: 3.2 + Math.random() * 1.6, s: .8 + Math.random() * .45 });
    }
    function stepFlies(dt) {
      for (var k = butterflies.length - 1; k >= 0; k--) {
        var b = butterflies[k];
        b.age += dt; b.ph += dt * 7; b.vy -= 8 * dt;
        b.x += (b.vx + Math.sin(b.ph * .7) * 40) * dt;
        b.y += (b.vy + Math.sin(b.ph) * 60) * dt;
        var fade = Math.min(1, b.age / .25) * Math.min(1, (b.life - b.age) / .6);
        b.el.style.opacity = fade.toFixed(3);
        b.el.style.transform = 'translate3d(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px,0) rotate(' + (b.vx * .15 + Math.sin(b.ph * .5) * 12).toFixed(1) + 'deg) scale(' + b.s + ')';
        if (b.age >= b.life) { b.el.remove(); butterflies.splice(k, 1); }
      }
    }

    function move(e) {
      if (still) return;
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now();
      var inside = x >= 0 && x <= r.width && y >= -40 && y <= r.height;
      if (inside) {
        var dt = Math.max(8, now - (ptr.t || now));
        ptr.vx = ptr.in ? (x - ptr.x) / dt * 1000 : 0;
        energy += Math.abs(x - ptr.x) * (ptr.in ? 1 : 0);
        ptr.in = true; ptr.x = x; ptr.y = y; ptr.t = now;
        host.classList.add('hot');
        if (chip) {
          chip.style.transform = 'translate3d(' + clamp(x + 18, 8, W - 120) + 'px,' + (y - 64) + 'px,0)';
          if (chipVal && opts.chip) chipVal.textContent = opts.chip(x);
        }
        if (energy > 260 && now - lastFly > 650 && y > H * .2) { spawn(x, Math.min(y, H * .55)); energy = 0; lastFly = now; }
        wake();
      } else if (ptr.in) leave();
    }
    function leave() { ptr.in = false; ptr.vx = 0; energy = 0; host.classList.remove('hot'); wake(); }

    host.addEventListener('pointermove', move);
    host.addEventListener('pointerdown', function (e) {
      move(e);
      if (!still) { var r = canvas.getBoundingClientRect(); spawn(e.clientX - r.left, Math.min(e.clientY - r.top, H * .55)); }
    });
    host.addEventListener('pointerleave', leave);
    host.addEventListener('pointercancel', leave);
    host.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') leave(); });

    new ResizeObserver(size).observe(host);
    reduceMotion.addEventListener('change', function () { still = reduceMotion.matches; if (still) leave(); });
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (raf) cancelAnimationFrame(raf); raf = 0; host.classList.add('lawn-fallback'); });

    /* a single breeze (and two butterflies) the first time the lawn comes into view */
    if ('IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        seen.disconnect();
        if (still) return;
        swayFrom = performance.now(); swayUntil = swayFrom + 2600;
        setTimeout(function () { spawn(W * .22, H * .5); }, 500);
        setTimeout(function () { spawn(W * .74, H * .45); }, 1100);
        wake();
      }, { threshold: .6 });
      seen.observe(host);
    }
  }

  window.mountLawn = mountLawn;
})();
