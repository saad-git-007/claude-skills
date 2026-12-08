# Site signatures: scroll stories, looping scenes, hover details, the zoom lock and one domain interaction

These come from the InteliTurf marketing site (inteliturf.netlify.app, a golf-irrigation product). The owner asked
for each of these, and each one shipped after measurement. They make a one-page site feel alive without breaking
the core rules: the base style is the finished state, only transform/opacity/clip move, nothing costs anything off
screen, and reduced motion shows the finished page.

Kits in `../assets/`: `glass-nav/` (bar, menu, refraction, zoom lock; see `glass-menu.md`), `scroll-rail/`,
`card-glow/`, `lawn/`. The step, scene and strip code below is short enough to copy from here.

## Contents
1. Desktop vs phone: what each gets
2. Steps that arrive one by one, light up, and thread together
3. Scenes that loop while in view (and cost nothing off screen)
4. A section that assembles from strips as you scroll
5. Icons that draw in, and a character move on hover (once on touch)
6. Card hover: a neon comet outline and a light that follows the pointer
7. The zoom lock
8. One signature interaction from the product's domain (the lawn)
9. First paint, type (the Timeless font kit), theme and cache-busting details

## 1. Desktop vs phone

| | Desktop (fine pointer, wide) | Phone / tablet (≤ 980 px, touch) |
|---|---|---|
| Nav | glass bar with links and a gliding lens | same bar; links fold into the round glass button and the drop menu |
| Glass | SVG refraction in Chromium; lit-edge frost elsewhere | the same: refraction runs on phones in Chromium too (the owner wanted the phone bar to look like the desktop one) |
| Scrollbar | the glowing scroll rail (≥ 720 px, `pointer: fine`) | native overlay scrollbar |
| Hover details | neon card outline plus a light that trails the pointer, icon moves on hover (`hover: hover` only) | each icon makes its move once after it draws in (`hover: none`); no neon, no light |
| Steps | number · text · scene in three columns | the scene drops under the text (≤ 560 px) and enters upward instead of from the side |
| Zoom | Ctrl/⌘ + wheel and Ctrl/⌘ +/− blocked, Ctrl/⌘ 0 allowed | pinch and double-tap blocked |
| Lawn | grass parts under the mouse, a reading chip follows it | the same under a finger (`touch-action: pan-y` keeps vertical scrolling) |
| Targets | 40 px controls | 44 px controls, 16 px inputs, `100dvh` limits, `overscroll-behavior: contain` in the menu |

## 2. Steps that arrive one by one, light up, and thread together

Markup per step (an `<ol class="steps">` of `<li class="step" data-in>`):
```html
<li class="step" data-in><span class="step-thread" aria-hidden="true"><i></i></span><span class="n">1</span>
  <h3>Scan</h3><p>…</p><div class="scene-tile" aria-hidden="true"><svg class="scene" viewBox="0 0 160 96">…</svg></div></li>
```
Three behaviours, each owned by one mechanism:

- **Arrival (once):** the reveal observer adds `.in` (`threshold .12`, `rootMargin 0 0 -8% 0`, unobserve after).
  A light runs along the step's top rule, the number pops on a small spring, then the title, the text and the scene
  tile follow 90 / 170 / 240 ms later.
- **Lit numbers (both directions):** a number turns green when it passes 60% of the screen and goes grey again above
  it when scrolling back. The newest lit number glows. The observer's zone runs from far above the screen to the
  60% line (`rootMargin: '99999px 0px -40% 0px'`). A number then counts as passed however it got there, even in one
  jump from a menu link. A plain viewport observer misses jumps.
- **The thread:** a 2 px track under each number, filling to the next number as you scroll. Scroll-driven where
  supported (`view-timeline`), otherwise a transition once the next number is lit. JS sizes it from the real
  positions (`--thread-top`/`--thread-end`) on load, when fonts are ready, and on resize.

```css
.step{position:relative}
.step-thread{position:absolute;left:28px;top:var(--thread-top,74px);bottom:calc(-1 * var(--thread-end,18px));width:2px;margin-left:-1px;border-radius:2px;background:var(--line-2);overflow:hidden;pointer-events:none}
.step-thread i{display:block;height:100%;border-radius:inherit;background:linear-gradient(var(--accent),color-mix(in srgb,var(--accent) 50%,var(--water)));transform-origin:50% 0}
.step:last-child .step-thread{display:none}
.step::before{content:"";position:absolute;left:0;right:0;top:-1px;height:1px;pointer-events:none;opacity:0;transform-origin:0 50%;
  background:linear-gradient(90deg,var(--accent),color-mix(in srgb,var(--accent) 40%,transparent) 70%,transparent)}
.step .n{transition:color 420ms var(--ease-out),text-shadow 420ms var(--ease-out)}
@keyframes step-pop{from{scale:.55;translate:0 8px}}
@keyframes step-fade{from{opacity:0}}
@keyframes step-up{from{opacity:0;translate:0 16px}}
@keyframes step-tile{from{opacity:0;translate:28px 0;scale:.94}}
@keyframes step-tile-up{from{opacity:0;translate:0 18px;scale:.96}}
@keyframes rule-sweep{0%{opacity:1;scale:0 1}62%{opacity:1;scale:1 1}100%{opacity:0;scale:1 1}}
@keyframes thread-fill{from{scale:1 0}to{scale:1 1}}
@media (prefers-reduced-motion:no-preference){
  html.js .step:not(.in) > :is(.n,h3,p,.scene-tile){opacity:0}
  html.js .step.in > .n{animation:step-pop 700ms cubic-bezier(.34,1.5,.5,1) backwards,step-fade 280ms var(--ease-out) backwards}
  html.js .step.in > h3{animation:step-up 700ms var(--ease-out) 90ms backwards}
  html.js .step.in > p{animation:step-up 700ms var(--ease-out) 170ms backwards}
  html.js .step.in > .scene-tile{animation:step-tile 820ms var(--ease-out) 240ms backwards}
  html.js .step.in::before{animation:rule-sweep 1200ms var(--ease-io) 60ms backwards}
  html.js .step:not(.on) > .n{color:var(--faint)}
  html.js .step.on:not(:has(+ .step.on)) > .n{text-shadow:0 0 22px color-mix(in srgb,var(--accent) 50%,transparent)}
  html.js .step-thread i{scale:1 0}
  @supports (animation-timeline:view()){
    .step{view-timeline:--step block}
    /* starts as its number crosses 60% of the screen, full as the next one does */
    html.js .step-thread i{animation:thread-fill linear both;animation-timeline:--step;
      animation-range:cover calc(40vh + var(--thread-top,74px)) cover calc(100% - 60vh + var(--thread-end,18px))}
  }
  @supports not (animation-timeline:view()){
    html.js .step-thread i{transition:scale 700ms var(--ease-out)}
    html.js .step:has(+ .step.on) .step-thread i{scale:1 1}
  }
}
@media (prefers-reduced-motion:no-preference) and (max-width:560px){html.js .step.in > .scene-tile{animation-name:step-tile-up}}
```
```js
var steps = [].slice.call(document.querySelectorAll('.step'));
function sizeThreads() {
  steps.forEach(function (s, i) {
    var n = s.querySelector('.n'), next = steps[i + 1] && steps[i + 1].querySelector('.n');
    if (!n) return;
    s.style.setProperty('--thread-top', (n.offsetTop + n.offsetHeight + 8) + 'px');
    if (next) s.style.setProperty('--thread-end', Math.max(0, next.offsetTop - 8) + 'px');
  });
}
sizeThreads(); document.fonts && document.fonts.ready.then(sizeThreads);
addEventListener('resize', function () { requestAnimationFrame(sizeThreads); });
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  var lit = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.parentNode.classList.toggle('on', e.isIntersecting); }); },
    { rootMargin: '99999px 0px -40% 0px' });
  steps.forEach(function (s) { lit.observe(s.querySelector('.n')); });
}
```
Trap: name component classes specifically. The thread was first called `.seg`, which was already the dashboard's
segmented tab control. The tabs shrank to 12 px and broke. Grep the stylesheet for a class name before using it.

## 3. Scenes that loop while in view (and cost nothing off screen)

Each step has a small animated SVG scene (a mower pod scanning dots, a map filling cell by cell, a forecast line
drawing with rain, runtime bars settling, a sprinkler soaking a dry patch). Parts that move carry class `a` and
`--k` for their stagger. The owner first asked for them to animate, then to "continuously animate in loop when in
view". The lifecycle that makes that cheap:

| State | Set by | CSS effect |
|---|---|---|
| (none) | far from view | `animation:none; visibility:hidden`: no animations attached at all |
| `.armed` | within one screen of view | animations attached, paused on their first frame |
| `.play` | ≥ 70% visible | running |
| `.done` | all of the tile's animations finished | released (`animation:none`); parts rest in their base style = the final frame |
| `.out` | after a 1.4 s hold, if still ≥ 25% visible | moving parts fade out (360 ms), then `.play` again from the start |

Off screen, in a hidden tab, or while the menu is open, a finished scene waits on its last frame and resumes when it
can. Measured reason: ~150 attached CSS animations, *even paused*, made every frame of the menu's animation slower
(Chrome's Layerize step): the menu's close dropped about 20 frames at 10× CPU, and about 4 after this change
(`glass-menu.md`).

```css
@media (prefers-reduced-motion:no-preference){
  /* each part's own animation, e.g. */ .sc-dot{animation:pop 320ms var(--ease-out) backwards;animation-delay:calc(200ms + var(--k) * 60ms)}
  html.js .scene-tile:not(.armed) .a{animation:none;visibility:hidden}
  html.js .scene .a{animation-play-state:paused}
  html.js .scene-tile.play .a{animation-play-state:running}
  html.js .scene-tile.done .a{animation:none}
  html.js .scene .a{transition:opacity 360ms var(--ease-out)}
  html.js .scene-tile.out .a{opacity:0}
}
```
```js
var HOLD = 1400, FADE = 360, reduce = matchMedia('(prefers-reduced-motion: reduce)');
function playScene(t) {
  var stamp = String(Date.now());
  t.classList.remove('done', 'out'); t.classList.add('armed', 'play'); t.dataset.t = stamp; t._waiting = false;
  requestAnimationFrame(function () {
    Promise.allSettled(t.getAnimations({ subtree: true }).map(function (a) { return a.finished; })).then(function () {
      if (t.dataset.t !== stamp) return;
      t.classList.add('done');
      if (!reduce.matches) setTimeout(function () { againScene(t, stamp); }, HOLD);
    });
  });
}
function againScene(t, stamp) {
  if (t.dataset.t !== stamp) return;
  if (!t._inView) { t._waiting = true; return; }                       /* the observer resumes it */
  if (document.hidden || document.documentElement.classList.contains('menu-open')) { setTimeout(function () { againScene(t, stamp); }, HOLD); return; }
  t.classList.add('out');
  setTimeout(function () { if (t.dataset.t === stamp) playScene(t); }, FADE);
}
var tiles = document.querySelectorAll('.scene-tile');
if ('IntersectionObserver' in window && !reduce.matches) {
  var arm = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.target.classList.contains('play')) e.target.classList.toggle('armed', e.isIntersecting); }); },
    { rootMargin: '100% 0px 100% 0px' });
  var sio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var t = e.target; t._inView = e.intersectionRatio >= 0.25;
      if (!t.classList.contains('play')) { if (e.intersectionRatio >= 0.7) { playScene(t); arm.unobserve(t); } }
      else if (t._inView && t._waiting) { t._waiting = false; againScene(t, t.dataset.t); }
    });
  }, { threshold: [0, 0.25, 0.7] });
  tiles.forEach(function (t) { arm.observe(t); sio.observe(t); });
} else tiles.forEach(playScene);   /* reduced motion: one pass at 1 ms, final frame */
```
SVG tips: `transform-box:fill-box; transform-origin:center` on parts that scale; `pathLength="1"` plus
`stroke-dasharray:1` and a `stroke-dashoffset` keyframe from 1 for lines that draw; bars grow with `scale:1 var(--from)`
on `transform-origin:50% 100%` and a springy `cubic-bezier(.34,1.45,.5,1)`. Colours come from tokens
(`var(--accent)`, `var(--water)`), so the scenes follow the theme.

## 4. A section that assembles from strips as you scroll

The dashboard's backdrop is cut into six horizontal strips of one image (`background-size:auto 600%`, each strip
offset by `--s`). Alternate strips slide in from opposite sides while the screen shot rises onto them, scrubbed by
scroll where supported and played once otherwise.
```css
.stage{position:relative;isolation:isolate;overflow:hidden}
.stage-strips{position:absolute;inset:0;z-index:-1;display:grid;grid-template-rows:repeat(6,1fr)}
.stage-strips i{--dir:1;background-image:url(topo.jpg);background-size:auto 600%;background-position:50% calc(var(--s) * 20%)}
.stage-strips i:nth-child(odd){--dir:-1}
@keyframes strip{from{translate:calc(var(--dir) * (16% + var(--s) * 3%)) 0;scale:1 .7}}
@keyframes screen-in{from{opacity:0;translate:0 60px;scale:.95}}
@supports (animation-timeline:view()){@media (prefers-reduced-motion:no-preference){
  .stage{view-timeline:--stage block}
  .stage-strips i{animation:strip linear both;animation-timeline:--stage;animation-range:entry 0% cover 40%}
  .stage > .screen{animation:screen-in linear both;animation-timeline:--stage;animation-range:entry 35% cover 46%}
}}
@supports not (animation-timeline:view()){@media (prefers-reduced-motion:no-preference){
  html.js .stage .stage-strips i{transition:translate 1100ms var(--ease-out),scale 1100ms var(--ease-out);transition-delay:calc(var(--s) * 50ms)}
  html.js .stage:not(.in) .stage-strips i{translate:calc(var(--dir) * (16% + var(--s) * 3%)) 0;scale:1 .7}
  html.js .stage > .screen{transition:opacity 800ms var(--ease-out) 420ms,translate 900ms var(--ease-out) 420ms,scale 900ms var(--ease-out) 420ms}
  html.js .stage:not(.in) > .screen{opacity:0;translate:0 60px;scale:.95}
}}
```
Each strip is `<i style="--s:0">` … `--s:5`. The image there was a generated "topographic moisture field", which is
decorative and labelled as such, never presented as real data.

## 5. Icons that draw in, and a character move on hover (once on touch)

Benefit icons pop in on a spring and their strokes draw (`stroke-dasharray:1` with `pathLength="1"` on each
`.m > *`), staggered by card (`--n`). Each icon has one move that matches its meaning: a drop drips, a wave
sways sideways, a clock turns once, a leaf sways from its stem, a phone buzzes, a plug pushes in. With a mouse, the
move plays on card hover, with a ring that expands and fades. On touch screens, each icon makes its move once,
after drawing in, since there is no hover.
```css
.ic-water{--ic-anim:ic-drip} .ic-clock{--ic-anim:ic-spin} .ic-leaf{--ic-anim:ic-sway} .ic-leaf svg{transform-origin:12% 88%}
@keyframes ic-drip{30%{translate:0 -3px;scale:.92 1.08}55%{translate:0 1px;scale:1.08 .92}}
@keyframes ic-spin{to{rotate:360deg}}
@keyframes ic-sway{30%{rotate:-10deg}65%{rotate:6deg}}
@keyframes ic-ring{from{opacity:.55;scale:1}to{opacity:0;scale:1.5}}
.benefit .ic::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 1px currentColor;opacity:0;pointer-events:none}
@media (prefers-reduced-motion:no-preference){
  html.js .benefits.in .ic{animation:ic-pop 620ms cubic-bezier(.34,1.5,.5,1) backwards;animation-delay:calc(220ms + var(--n,0) * 70ms)}
  html.js .benefits.in .ic .m > *{stroke-dasharray:1;animation:draw 900ms var(--ease-io) backwards;animation-delay:calc(300ms + var(--n,0) * 70ms)}
}
@media (prefers-reduced-motion:no-preference) and (hover:hover){
  .benefit:hover .ic svg{animation:var(--ic-anim) 1000ms var(--ease-io)}
  .benefit:hover .ic::after{animation:ic-ring 900ms var(--ease-out)}
}
@media (prefers-reduced-motion:no-preference) and (hover:none){
  html.js .benefits.in .ic svg{animation:var(--ic-anim) 1000ms var(--ease-io) backwards;animation-delay:calc(1250ms + var(--n,0) * 90ms)}
}
```

## 6. Card hover: a neon comet outline and a light that follows the pointer

Kit: `../assets/card-glow/` (`card-glow.css`, `card-glow.js`, `demo.html`). Add class `glow-card` to a card.
Mouse only: on touch, hover fires on tap and sticks, so phones get neither part.

**The outline.** On hover, two lights (water blue and turf green, with a white-hot head) run around the card's rim
twice, then the outline rests aglow. A registered angle property (`@property --neon`) animates a conic gradient,
masked to a 1.5 px ring (`::before`). A soft accent box-shadow (`::after`) is the resting glow. The owner later
asked for the same outline on the image plates ("From scanned points to a prescription"). It works on any rounded
box, including figures with images: add the selector and `position: relative`.

**The light** (the owner asked for "a mouse hover glow on each card like alislam-mcp.org's MCP endpoint card"):
a radial sheen (340 × 240 px, white at 12% on dark, fading out by 70%) sits under the content at `--mx/--my`.
It eases after the pointer: each move restarts a short ease-out, about a 0.6 s `power3` in GSAP's `quickTo`,
which the kit does with an exponential follow (time constant 150 ms) and no library. Decisions behind it:
- **Hover-gated, not page-wide.** That site lights its single card wherever the pointer is on the page (clamped
  just outside the card). With a grid of 11 cards, that would light all of them at once. So the light fades in
  where the pointer enters (no glide in from a stale spot), follows, and fades out where it leaves.
- **A background layer, driven from JS.** Both pseudo-elements already carry the outline. Reveal rules
  (`html.js .reveal-stagger > *{transition:…}`) beat a plain `.card{transition:--glow}` on specificity, which
  silently killed a CSS fade. So the script writes `--mx`, `--my` (px) and `--glow` (0..1), and the layer is
  `radial-gradient(… rgb(226 255 236 / calc(var(--glow,0) * .12)) …), <the card's own gradient>`. At rest
  `--glow` is unset, so nothing changes until the pointer arrives.
- **Light theme:** white light is invisible on white cards, so it's a faint accent tint at 9%. Cards that stay
  dark in the light theme (image plates) keep the dark values (`glow-dark`).
- **Scrolling:** while the page scrolls under a resting pointer, the light is re-aimed so it stays under the
  pointer (a passive scroll listener exists only while a card is hovered).
- **Cost:** the loop runs only while a light moves or fades: 0 rAF calls at rest and with the pointer still.
  With reduced motion the light jumps to the pointer instead of trailing, and the comet doesn't run.
- **Traps:** a `background:` shorthand on the card resets `background-image` and the light vanishes (use
  `background-color`); a card with its own gradient must list it after the light (`--glow-card-bg` in the kit).

Checked in Chromium at 1440 px, in both themes: the light starts at the entry point, lags about 120 px behind a
320 px jump after 60 ms, settles, fades out in about 0.6 s, follows a 40 px scroll exactly, and stays unset after
a phone tap.

## 7. The zoom lock

The owner's standing preference: "don't allow zoom into and out of the site, keep its canvas locked". Use all four
layers on every page, including the 404 and thank-you pages; a missing layer leaks on one browser.

1. `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">`
   This stops Android pinch, and stops iOS zooming into a focused form field.
2. `html{touch-action:pan-x pan-y}`: no pinch and no double-tap zoom in Chromium and Firefox. One-finger scrolling
   still works.
3. Cancel Safari's `gesturestart`/`gesturechange`/`gestureend` (`{passive:false}`). iOS Safari ignores
   `user-scalable=no`, and these events are also a Mac trackpad pinch.
4. Desktop: cancel `wheel` when `ctrlKey` is set (Ctrl/⌘ + wheel, and a trackpad pinch on Chromium) and keydown
   Ctrl/⌘ with `+ = - _`. **Leave Ctrl/⌘ 0 alone**: it only resets a page zoomed earlier back to 100%. Without
   it, a visitor who zoomed before the lock would be stuck.

Code: `glass-nav.js` §0, or this one line for pages without the kit:
```html
<script>(function(){var no=function(e){e.preventDefault()};['gesturestart','gesturechange','gestureend'].forEach(function(t){document.addEventListener(t,no,{passive:false})});addEventListener('wheel',function(e){if(e.ctrlKey)e.preventDefault()},{passive:false});addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&['+','=','-','_'].indexOf(e.key)>-1)e.preventDefault()})})()</script>
```
Limits to tell the owner once: browser-menu zoom and OS accessibility zoom (iOS Zoom, screen magnifiers) still
work, since a page can't block them. Low-vision visitors lose pinch-to-enlarge, so body text should be at least
16-17 px. Verify with `../assets/zoom-check.mjs`, run against an unlocked control page first. The old InteliTurf
build pinched to 5×; the locked one stays at 1×.

## 8. One signature interaction from the product's domain (the lawn)

Each site gets **one** interactive moment that belongs to its subject and nowhere else. On a turf-irrigation site,
it is grass above the footer: it parts under the pointer and springs back, a soil-moisture reading follows the
pointer, and butterflies rise when the grass is disturbed. The footer is styled as the soil it grows from. Kit:
`../assets/lawn/` (`mountLawn(host, {chip})`).

Rules for any signature interaction (the lawn meets all of them):
- **From the domain:** water → ripples under the cursor, solar → light that follows the sun angle, maps → contour
  lines that bend, logistics → a route that draws itself. Decoration only (`aria-hidden`), never the only place
  information lives.
- **Zero cost at rest:** it renders only while something moves and holds no idle `requestAnimationFrame` loop
  (the lawn schedules 0 frames per second when still). One unprompted moment the first time it comes into view
  (a breeze and two butterflies), then it waits for the user.
- **Cheap when running:** a low-power WebGL2 context, a capped device pixel ratio (1.75 on desktop, 2 on phones),
  instance count proportional to width, CPU springs sub-stepped in real time, one draw call.
- **Fallbacks:** reduced motion draws one still frame; no WebGL2 or a lost context swaps in a still image; print
  hides it.
- **Touch:** `touch-action: pan-y` so a finger across it still scrolls the page; `pointerup` from touch counts as
  leaving.
- **Placement:** at the end of the page (footer) or in the hero. Never in the middle of reading. Only one per site.

## 9. First paint, type, theme and cache-busting details

- An inline head script, before the stylesheet, sets `html.js` and the saved theme:
  `(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('x-theme');if(t==='light'||t==='dark')d.dataset.theme=t}catch(e){}})()`.
  Every hidden "from" state is scoped to `html.js`, so the page shows complete content without JS.
- The theme toggle uses the circular View Transition (pattern 5) and updates `<meta name="theme-color">`.
- Preload the two font files used above the fold (`<link rel="preload" as="font" type="font/woff2" crossorigin>`).
- **Type: the Timeless family** (Timeless Serif display with a real italic file for the accented word; Timeless Sans
  for text). Timeless Sans has a `STYL` axis: `"STYL" 100` is its softer "Sans" style for running text, and
  `"STYL" 0` its "Grotesk" style for labels, eyebrows and menu rows. The licence allows embedding and subsetting on
  a site, but **never commit the font files to a public repository or offer them for download**: deploy them
  directly, or keep `assets/fonts/` out of a public git repo. Subset the variable WOFF2s (about 59 / 30 / 98 KB):
  ```bash
  U="U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2032-2033,U+2039-203A,U+2044,U+2070,U+2074,U+20AC,U+2122,U+2190-2193,U+2197,U+2212,U+2215,U+2248,U+2264-2265,U+00D7"
  for pair in "Serif-Text/TimelessSerifVF.woff2:timeless-serif.woff2" "Serif-Text/TimelessSerifItalicVF.woff2:timeless-serif-italic.woff2" "Sans-Grotesk/TimelessSansVF.woff2:timeless-sans.woff2"; do
    pyftsubset "${pair%%:*}" --unicodes="$U" --layout-features='kern,liga,calt,case,tnum,lnum,pnum,frac,ss01,ss02' \
      --flavor=woff2 --output-file="site/assets/fonts/${pair##*:}" --no-hinting --desubroutinize
  done
  ```
  ```css
  @font-face{font-family:"Timeless Serif";src:url(/assets/fonts/timeless-serif.woff2) format("woff2");font-weight:200 700;font-style:normal;font-display:swap}
  @font-face{font-family:"Timeless Serif";src:url(/assets/fonts/timeless-serif-italic.woff2) format("woff2");font-weight:300 700;font-style:italic;font-display:swap}
  @font-face{font-family:"Timeless Sans";src:url(/assets/fonts/timeless-sans.woff2) format("woff2");font-weight:300 800;font-style:normal;font-display:swap}
  /* metric-matched fallbacks so the swap barely shifts layout */
  @font-face{font-family:"Serif Fallback";src:local("Georgia"),local("Times New Roman"),local("Liberation Serif");size-adjust:103%;ascent-override:93%;descent-override:24%;line-gap-override:0%}
  @font-face{font-family:"Sans Fallback";src:local("Arial"),local("Helvetica"),local("Liberation Sans");size-adjust:100%;ascent-override:93%;descent-override:24%;line-gap-override:0%}
  :root{--serif:"Timeless Serif","Serif Fallback",Georgia,serif;--sans:"Timeless Sans","Sans Fallback",system-ui,sans-serif}
  ```
- Version CSS/JS URLs (`site.css?v=11`) and bump them on every deploy. HTML gets `max-age=0`; CSS and JS get
  `max-age=3600, must-revalidate`; fonts and images are immutable. When the owner says "I don't see the change",
  check first whether the change was actually deployed, then whether the version was bumped.
- `scroll-padding-top: calc(var(--nav-h) + 28px)` so anchor jumps land below the floating bar.
- Run `setTimeout`/IO-driven loops only while `!document.hidden`.
