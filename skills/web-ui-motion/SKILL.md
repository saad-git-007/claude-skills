---
name: web-ui-motion
description: "Tested motion and layout system for websites and web apps: timing and easing tokens, entrances, View Transitions, drawers, loaders, micro-interactions, reduced motion, layouts for every viewport, UI over a WebGL canvas, motion in live apps that poll or stream (AI chat), and test traps. Ready-made kits: a scroll reveal, a morphing bottom dock, a liquid-glass navbar with SVG refraction and a glass drop menu for phones, a desktop scroll rail, a card hover glow, a WebGL grass footer as a signature interaction, the zoom lock, steps that thread together on scroll, scenes that loop only in view, and scripts that count dropped frames under CPU throttling. Use whenever the user wants animations, transitions, scroll reveals, hover effects, a phone menu, dock or glass navbar, a landing site that feels premium or alive, locked zoom, UI inspiration from component libraries, or has janky motion, layout problems on phones or landscape, or suspiciously green UI tests, even if they don't say \"motion\"."
---

# Web UI motion and layout

Distilled from building a portfolio site with a readable résumé page and a full-screen three.js lab: twelve design
and component sites were reviewed, their techniques ported to plain CSS plus four small React helpers (about 3 KB, no
packages), and the result was tested at many viewport sizes and with reduced motion. The main lesson: good motion is a
small, consistent system with a few rules, not a collection of effects. The details below make it repeatable.

A second project added what a one-off site never shows: an operations dashboard that re-renders every 10 s (map,
3D view, charts) with a streaming AI chat, about 170 browser tests, and phones in daily field use. Its lessons are in
`references/live-app-patterns.md` and `references/testing-motion.md`.

A third project, a one-page product site (InteliTurf, a golf-irrigation product), added the pieces a marketing site
needs to feel crafted on desktop *and* phone. A liquid-glass bar bends the page scrolling under it. On phones a drop
of glass falls from a round button and pours into the menu. The five "how it works" steps arrive one by one, light
up and thread together as you read, and their small scenes loop while on screen. Grass above the footer parts under
the pointer, and zoom is locked. Each piece was tuned with CPU throttling until it held its frames at 10× slowdown.
The kits are in `assets/`; the reasoning is in `references/glass-menu.md` and `references/site-signatures.md`.

## First, decide what motion is for

Motion earns its place when it explains something: where a panel came from, which item is active, that work is
progressing, what the next action is. For each candidate animation, name what it communicates; if the answer is
"it looks cool", it probably belongs in the rejected list below. Also consider the audience: the portfolio's readers
were hiring managers who skim, so scroll hijacking and gimmicks were rejected even though they demo well.

## The rules (why each exists)

1. **The base style is the finished state.** Hidden "from" states live only in keyframes or inside
   `@media (prefers-reduced-motion: no-preference)`. Then reduced motion, old browsers, print and failed JavaScript
   all show a complete interface rather than invisible content.
2. **Entrances use `animation-fill-mode: backwards`, not `forwards`**, and the individual `translate`/`scale`
   properties rather than `transform`. A `forwards` fill or an animated `transform` freezes over the element's own
   hover transform afterwards.
3. **Timing tokens, used everywhere:** press 80-120 ms, hover ~150 ms, state change 200 ms, panels 300-400 ms,
   reveals ~600 ms. Strong ease-out (`cubic-bezier(.16,1,.3,1)`) for entrances; linear only for progress. Exits are
   faster than entrances. These are the values the reviewed sources agree on.
4. **Only transform and opacity animate**, especially over a WebGL canvas. The one exception is `clip-path` to
   reveal a panel, which is a cheap repaint on a plain surface. Animated `filter: blur()`, `backdrop-filter`,
   box-shadow or layout properties are what drop frames, and they compete with a 3D renderer.
5. **Nothing decorative loops by default.** WCAG 2.2.2 requires a pause control for motion longer than five seconds.
   Attention effects run a fixed number of times (two sheen passes, three pings, four pulses) and then rest. A
   loader may loop until loading ends. When the owner *asks* for a loop (InteliTurf's step scenes), loop only while
   the element is on screen: run, hold the final frame ~1.4 s, fade the moving parts, replay. Wait off screen, in a
   hidden tab and under an open menu. Release the animations between runs, and play once under reduced motion
   (`references/site-signatures.md` §3).
6. **Honour `prefers-reduced-motion` in JavaScript too.** View Transitions and requestAnimationFrame effects do not
   check it by themselves.
7. **Progressive enhancement for new platform features** (View Transitions, `@starting-style`,
   `transition-behavior: allow-discrete`, `::details-content`, `interpolate-size`): wrap them in `@supports`, and make
   the fallback the plain, instant version.
8. **Keep the native elements.** `<dialog>` and `<details>` give focus handling and accessibility that library
   replacements reviewed here did worse.
9. **In a live app, nothing replays by accident.** Re-renders, re-applied classes and `display: none` → shown all
   restart CSS animations. Bind entrances to static wrappers or a `.fresh` class that is removed once they have played,
   and pulse on changed *values*, never on render events.
10. **Opaque from the first frame.** A panel, menu or drawer that grows while its content is still transparent shows
   an empty box for 60-90 ms. Reveal with `clip-path` and never fade the shell. Cover late content with a linear veil,
   and film the transition at 0.1× speed before calling it done.
11. **One clock for a multi-part morph.** When two elements move together (a drop and the panel it pours into), give
   them WAAPI animations of the same duration with `easing: 'linear'`, and put the easing in the keyframes, sampled
   from JS curves. They stay locked, and `updatePlaybackRate(-r)` on both turns the morph around mid-way from where
   it is. A second tap never jumps or restarts it.
12. **Count what is attached, not only what moves.** Paused CSS animations still cost every frame of any other
   animation (Chrome's Layerize). About 150 paused SVG animations made the menu drop about 20 frames at 10× CPU.
   Attach them near view and release them when done. And nothing may change under a refracting or frosted bar
   during an animation: its filter is redrawn every frame something behind it changes.
13. **Measure under CPU throttling before calling motion smooth.** Compare against the previous version at 6× and 10×
   (`assets/smoothness.mjs`). A morph that feels fine on a fast laptop dropped 15-20 frames on a throttled phone.
14. **Each site gets one signature interaction from its domain**, and it costs nothing at rest (no idle rAF loop), has
   a still fallback, and is decoration only (`site-signatures.md` §8). Grass that parts under the pointer fits a
   turf product; don't put the same trick on every site.
15. **Zoom is locked on this owner's sites** (their standing request): viewport meta, `touch-action`, Safari
   gesture events and Ctrl/⌘ shortcuts. Ctrl/⌘ 0 stays allowed (`site-signatures.md` §7). Keep body text 16-17 px or
   larger, because pinch-to-enlarge is gone.

## Workflow

1. Read the existing stylesheets (all of them) before adding a rule, and change a value where it is defined rather
   than stacking overrides.
2. Put tokens and every animation in one motion stylesheet loaded last (template: `assets/motion-base.css`), and
   the few JS helpers in one module (`assets/motion-helpers.tsx`: `useReveal`, `Words`, `Scramble`,
   `transitionView`).
3. Pick patterns from `references/patterns.md`; each has its code, when to use it and its trap.
4. For inspiration from third-party libraries, read `references/sources.md` first: which sources are worth it, which
   licences allow reuse, and why porting the technique usually beats installing the library.
5. Check layout at real sizes (`references/layout-and-3d.md`): short laptop windows and landscape phones break more
   often than narrow phones. Automate it (`assets/layout.spec.example.ts`).
6. Before building a new site's look and motion, show 3-4 named visual directions in a private artifact (Claude
   artifacts: `guide` with `intent: "design"`; otherwise a local HTML page plus screenshots). Use the same real
   screen in desktop and phone frames, with the menu style and the signature interaction running live, and make
   the options differ in kind, not shade. Build only the one the owner picks (`web-ui-surfaces`
   `references/process.md`). Phone menu: the **morphing bottom dock** (`references/morphing-menu.md`) suits
   app-like, multi-page sites, with thumb-reach shortcuts. The **glass drop menu** (`references/glass-menu.md`) suits
   sites with a floating glass top bar. Both were asked for by the owner, so when it's unclear, show both in the
   artifact. For a marketing or product site, start from the kits: `assets/glass-nav/` (bar, phone menu, refraction, zoom
   lock; open `demo.html`), `assets/scroll-rail/` (desktop), `assets/lawn/` (pattern for a signature interaction).
   Set type with the owner's licensed Timeless fonts, subset to WOFF2 (`references/site-signatures.md` §9).
7. Test with reduced motion on, and look at the result in a browser. Before trusting a green run, read
   `references/testing-motion.md`: headless Chrome turns off every hover rule, and a skipped browser class can
   still report OK. Send the user screenshots or a short video of
   anything they will judge by eye.
8. For anything that morphs or loops, run `assets/smoothness.mjs` at 6× and 10× against the previous version, and
   `assets/zoom-check.mjs` when the zoom lock is on.

## Rejected, and why (so it doesn't get re-proposed)

- View Transition when *leaving* a view that holds a live WebGL canvas: 1.5-3 s to snapshot, against 21 ms for a
  plain swap. Entering such a view from a plain page is fine.
- Anything that starts a second WebGL context or a permanent animation loop next to a 3D scene: shader backgrounds,
  point-cloud loaders, cursor trails.
- Scroll hijacking (Lenis-style smooth scroll), pinned sections, scroll-scrubbed text: they get in the way of skimming.
- Tilt cards, magnetic buttons, cursor-following borders, gooey effects: per-pointer-move layout reads and SVG
  filters, and a gimmicky tone.
- Blur-in text and letter-by-letter or 3D-flip headlines: animated blur is ruled out over a canvas, and
  per-character spans are noise for screen readers. Word-by-word with `aria-hidden` spans and an `aria-label` is fine.
- Hold-to-confirm, fleeing buttons, marquees: friction, dark-pattern adjacency, endless motion.
- A View Transition for a launcher-to-panel morph over live content: it freezes the map and polling into a snapshot,
  stretches a round button into an ellipse and puts two launchers on screen. Use the clip-path morph instead.
- A spring on a panel's shape (its clip or size): it drags the corner radius around. Springs only on small controls'
  `transform`, and never on opacity, which overshoots past 1 and flickers.
- Fading a drawer or menu panel in: the page ghosts through its rows. Keep it opaque and reveal it with a clip.
- A conic-gradient loading orb: at avatar size its centre reads as a pinwheel seam. Use orbiting radial blobs.
- A phone menu that grows *over* the nav bar from its button: it covers the logo. Open it below the bar, bar-wide.
- A blurred (`backdrop-filter`) bead that starts *behind* the menu button inside a refracting bar: the bar's filter is
  redrawn every frame and the morph drops frames. The drop starts at the bar's lower edge, with no blur.
- A "hole" cut in the page dimmer around the floating bar: it left white corners in the light theme and didn't help.
- Refraction on anything that animates or resizes (the menu panel, the drop): it's rebuilt and redrawn every frame.
- Every-step scroll reveals that replay on scroll-back, or text entrances that loop: the steps' text enters once;
  only the small scenes loop, and only on request.
- Hover-only effects with no touch equivalent: on `hover: none`, play the icon's move once after it draws in.

## Reference files

- `references/scroll-reveal.md`: the exact scroll reveal from the mosque site (files in `assets/scroll-reveal/`:
  head script, deferred script, CSS, demo), wiring, what to reveal and why each value.
- `references/patterns.md`: the pattern catalogue (hero entrance, scroll reveal, growing `<details>`, CTA sheen,
  circular View Transition, drawer dialog, segmented-nav pill, text scramble, honest loader, progress, hotspot ping,
  press and arrow micro-interactions), with code, use and traps.
- `references/sources.md`: the twelve reviewed sites (what each really is, licence, verdict), attribution rules.
- `references/layout-and-3d.md`: no-scroll layouts across viewport heights, the sizes to test, safe areas, content that
  widens phone pages (`1fr`, nowrap, long tokens, scroll traps), and UI over a 3D canvas: projected tags, cards kept on screen, camera flights, scrubbable progress, loading, quality menus.
- `references/live-app-patterns.md`: apps that poll or stream: poll-safe and once-only entrances, the blank-box
  trap, a chat assistant (launcher morph, streaming orb, phase label, Send/Stop with focus handoff, citations, copy),
  exit animations that keep state synchronous, gliding pills, drawers, third-party widgets, timeline zoom, press
  feedback that survives navigation.
- `references/morphing-menu.md`: the exact morphing bottom dock (phone menu) from the mosque website, to rebuild
  identically in new apps: files in `assets/morphing-menu/` (source, pre-built bundle, CSS, theme, demo), markup
  contract, wiring, what the script does, production fixes, and a Playwright check. Keep the credit to Danny Williams.
- `references/testing-motion.md`: browser-test traps (tests that pass without testing, tests that fail at random,
  seeing native popups and blank frames, reaching real phone widths).
- `references/theme-example.md`: the "liquid glass" cobalt/cyan theme from that project, as one example style.
  It is that site's taste; don't apply it by default.
- `references/glass-menu.md`: the liquid-glass bar and the glass drop menu: what the user sees phase by phase, why
  it is built that way, the measured performance lessons, how to change it safely, rejected versions.
- `references/site-signatures.md`: desktop vs phone matrix, steps that arrive, light and thread together
  (scroll-driven + fallback), in-view scene loops that cost nothing off screen, strip-cut section, icons that draw
  in with hover moves, card hover (neon comet outline plus a light that trails the pointer), the zoom lock, rules for a domain signature interaction, first-paint
  and cache-busting details.
- `assets/`: `motion-base.css` (tokens + patterns 1-15, incl. once-only entrance, launcher morph, working orb,
  Send/Stop pop; generic class names), `motion-helpers.tsx` (React helpers, with
  credits), `layout.spec.example.ts` (Playwright no-scroll layout test).
- `assets/glass-nav/`: `glass-nav.css` + `glass-nav.js` + `demo.html`: zoom lock, SVG refraction (Chromium) with
  lit-frost fallback, nav lens, the glass drop menu. Tested: 0-2 dropped frames per open/close at 10× CPU.
- `assets/scroll-rail/`: the desktop scroll rail (sections from `[data-rail="Name"]`).
- `assets/card-glow/`: card hover, mouse only: a neon comet runs the rim twice and rests aglow, and a soft light
  eases after the pointer (class `glow-card`; 0 rAF at rest; demo included).
- `assets/lawn/`: WebGL2 grass footer, `mountLawn(host, {chip})`; renders only while moving.
- `assets/smoothness.mjs` (dropped frames under CPU throttling), `assets/zoom-check.mjs` (pinch, double tap,
  Ctrl+wheel/keys). Both need `playwright`; set `CHROME` to use a specific binary.

## Related skill

How surfaces look at rest (depth ladders, gradients, glass cards, button and card recipes, contrast checks, and a
gallery of complete themes including this one's "liquid glass") is covered by `web-ui-surfaces`.

Maps, location data, password-gated static hosting and link previews are covered by the `map-dashboard` skill, if installed.
