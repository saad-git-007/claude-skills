# The glass drop menu (phones and tablets) on a liquid-glass bar

The kit is in `../assets/glass-nav/` (`glass-nav.css`, `glass-nav.js`, `demo.html`). It comes from the InteliTurf site
(inteliturf.netlify.app), where the owner asked for a menu where "the round button's own glass pours down into the
menu and the dots go". The menu first opened over the bar, then had to span the bar's full width, and finally had to
open *below* the bar and be "really fluid when it opens and closes". This file explains the kit, so it can be
changed without breaking what was measured.

Open `demo.html` through a local server (`python3 -m http.server`), narrow the window below 980 px, and press the
round button. Tap it twice quickly to see the morph turn around mid-way.

**Which phone menu?** This glass drop menu belongs with a floating glass *top* bar on one-page or marketing sites.
For app-like, multi-page sites where the main sections should sit under the thumb, use the morphing bottom dock
(`morphing-menu.md`). The owner asked for both to be reused, so when the choice isn't obvious, show both in the
visual-directions artifact.

## What the user sees

1. **Bar:** a floating pill of liquid glass (`--nav-h` 64 px, 12 px from the top, as wide as the page up to 1240 px).
   In Chromium it bends what scrolls under it. Safari and Firefox get a light frost with a thick lit edge instead.
   On desktop it holds the links, and a lens glides to the section in view.
2. **Button:** at 980 px or narrower the links hide and a round 44 px glass bead with three dots appears. Pressed,
   the outer dots slide into the middle one and fade, and a cross turns in on a small spring.
3. **Drop** (0 to 27% of the open timeline): a bead of the menu's glass swells out of the bar's lower edge, under
   the button. It falls, slow then fast, stretching a little, and lands on a circle the button's size, set 10 px
   into the panel's top-right corner.
4. **Pour** (27% to 92%): the panel is revealed from that circle by a `clip-path` inset. It pours *down* first
   (cubic ease-out), then *spreads* sideways (ease-in-out, starting a beat later). Its corner radius grows from the
   circle's to the panel's.
5. **Shadow** (92% to 100%): the clip opens 80 px past the box, concentric, so the shadow grows in last.
6. **Rows** rise 8 px and fade in at 150 ms + 22 ms × index while the glass spreads.
7. **Close** reverses it in 320 ms instead of 460 ms. The rows fade first (100 ms) so only glass runs home, the
   panel drains into the circle by 60%, and the drop rises back into the bar's edge. A tap outside, a menu link,
   Escape, a bar link (the logo), tabbing out, or widening past 980 px all close it.

Panel layout: as wide as the bar and 8 px below it. One column on phones, two at 600-980 px, three on short
landscape screens (height 520 px or less), so everything fits without scrolling. The row in view is a lit pill with
a dot, kept wholly inside the panel. Negative row margins once cut its rounded ends, and the owner reported that as
a bug. The page under the bar dims, while the bar itself stays on top and undimmed.

## Why it is built this way

- **Two elements, one clock.** The drop (`.pop-drop`) moves by `transform` only. The panel (`.menu-pop`) changes
  by `clip-path` only. Both are WAAPI animations with the same duration and `easing: 'linear'`. The easing lives
  in the keyframes, which are sampled from JS curves (18 panel steps, 8 drop steps), so the drop and the pour stay
  locked together.
- **Reversible mid-way.** `turn()` flips both animations' `playbackRate` with `updatePlaybackRate()`, scaled so the
  remaining motion keeps the other direction's tempo. A second tap mid-open closes from wherever the glass is:
  nothing jumps or restarts. Seven rapid taps always end in a consistent state (open or closed).
- **Geometry is measured once per open**, from the bar's box and the panel's computed radius (`place()`,
  `measure()`). The values go into CSS custom properties, so there are no layout reads during the animation.
- **`none()` has the same shape as `shape()`** (four insets plus a radius). An `inset()` with a different number
  of values doesn't interpolate.
- **Opaque from the first frame** (rule 10 in SKILL.md). The panel is never faded. Only its clip grows, and the
  rows fade inside it.
- **The menu has frost but no refraction.** A refraction filter on an element whose clip changes every frame is
  redrawn every frame. Frost on a still box is a cheap repaint.
- **Reduced motion:** no morph; the menu appears and disappears instantly. `canMorph()` checks it at each press.
- **Accessibility:** `aria-expanded` and `aria-label` (Open/Close menu) on the button and `aria-controls` on the
  panel. The panel is `hidden` when closed and `inert` while it folds. A keyboard "click" (`e.detail === 0`) moves
  focus to the first link. Escape returns focus to the button.

## Performance lessons (measured with `../assets/smoothness.mjs`)

At 6× and 10× CPU slowdown on a 390 px phone, compared with the earlier version served side by side:

1. **Nothing costly may sit under the refracting bar during the morph.** The first version started a blurred bead
   behind the button, inside the bar. Each frame then redrew the bar's displacement filter, and the menu dropped
   frames at 6×. Now the drop starts at the bar's *lower edge*, has no `backdrop-filter`, and never overlaps the
   bar. The dimmer fading under the bar measured as noise when removed (25 dropped frames versus 29), so it stayed.
   A "hole" cut in the dimmer around the bar was tried and dropped, because it left white corners in the light theme.
2. **Attached CSS animations cost frames even when paused.** The page's five step scenes held about 150 paused
   SVG animations. Every frame of *any* other animation then paid in Chrome's Layerize step (seen in a trace),
   and the menu's close dropped about 20 frames at 10×. The fix was to attach scene animations only near view and
   release them when they finish (`site-signatures.md` §3). After it, the menu dropped about 4 frames at 10×.
   Tap latency (Event Timing) didn't change.
3. **The first open of a page costs one extra stall** (50-100 ms at 6×-10×, a 58-78 ms long task), because the
   hidden panel is laid out and rasterised for the first time. Later opens are clean: 0 dropped frames at 6× and
   0-2 at 10× in the kit's demo.

## Changing it safely

- Tempo: `OPEN_MS` 460 and `CLOSE_MS` 320; the phase marks `LAND` .27, `DRAINED` .6 and `EDGE` .92. Keep the close
  faster than the open.
- Breakpoint: `COLLAPSE` in the JS must match the `@media (max-width:980px)` in the CSS.
- Panel shape: its radius is `calc(var(--nav-h) / 2)`, so the circle sits concentric in the corner:
  `inset = R - d/2` (32 - 22 = 10 px for a 44 px button).
- A different trigger position (for example, a left-hand button): mirror `measure()` (use `l` instead of `r`) and
  the drop's `--drop-x`.
- After any change, run `smoothness.mjs` at 6× and 10× against the old copy on another port. Film the morph slowed
  down (`Animation.setPlaybackRate` 0.1 through CDP, or pause and step `currentTime`, as `kit-visual` does) and
  look at the drop, pour and close frame by frame.

## Rejected (don't re-propose)

- The menu growing *over* the bar from the button: it covered the bar and the logo. The owner asked for below.
- A View Transition for the morph: it snapshots the page into a bitmap, stretches the round button and freezes what
  is behind.
- A spring on the panel's clip: it drags the corner radius around (SKILL.md, rejected list).
- Refraction on the menu panel or the drop: redrawn every frame of the morph.
- Fading the panel in: the page ghosts through the rows.
