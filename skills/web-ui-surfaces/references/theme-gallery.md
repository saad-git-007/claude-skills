# Theme gallery: complete, proven directions to start from

Each theme below was built and reviewed on a real product. Pick one as a starting direction and change the accent
hue; don't mix the grounds of two themes on one screen. The CSS for the first two lives in `../assets/surfaces.css`
(open `../assets/showcase.html` and switch the theme and ground to see them).

## 1. Clean light (operations / SaaS)

Near-white grounds stepping down as they recede, 1 px lines, E1/E2 shadows, a cobalt accent.

| Token | Value | Role |
|---|---|---|
| `--page` | `#e9eef6` | page, a cool grey-blue |
| `--surface` | `#ffffff` | panels |
| `--card` | `#f1f5fa` | cards in panels (+ top-lit tint, E1) |
| `--well` | `#e8edf5` | inputs, plots, tracks |
| `--text` / `--muted` / `--muted-strong` | `#0f172a` / `#5b6b84` / `#475569` | |
| `--accent` → `--accent-deep` | `#2563eb` → `#1d4fd8` | primary face gradient |

Character: calm, dense, readable for hours. Colour comes only from the accent, tone washes on stat tiles, status
badges and the selected card's edge bloom.

## 2. Dark with lit panels (four grounds)

Base: page `#050810`, surface `#121b2e`, card/well `#1e2a45`, text `#e7edf8`, muted `#90a2bd`, accent `#6c9aff`.
Panels then wear one ground (`data-ground` on `<html>`):

| Ground | Look | Brightest point behind text | Muted text there |
|---|---|---|---|
| **Cosmic** (the owner's pick) | violet bloom top-right, cyan bloom bottom-left, ink-navy base, full glass lift (rims, inner band, lip, indigo under-glow) | `#312b5b` | 4.98:1 |
| Aurora | blue glow top-left, teal glow bottom-right, deep navy | `#172e59` | 5.13:1 |
| Twilight | one strong diagonal, indigo `#1e2a66` → ink `#080c1c` | `#1e2a66` | 5.13:1 |
| Glass edge | navy `#16244a` falling to `#0b1226`, top sheen, luminous edge | `#243155` | 4.91:1 |

Cosmic and Glass edge carry the most "glass"; Twilight is the most dramatic; Aurora the most colourful. The
numbers are from `check_contrast.py` on the shipped values. Aurora, Twilight and Glass edge were rebuilt from the
project's render notes (described colours and peaks) and re-measured, not copied from shipped CSS.

## 3. Liquid glass (frosted, over a vivid ambient)

From a portfolio site with a full-screen 3D scene: cobalt and cyan light behind frosted panels. Its taste is
near-future sci-fi; use it when the brief is close to that. The frosted panels sit over a colourful ambient, which
is the one place blur earns its cost.

### Tokens

```css
:root{
 --accent:#a1f7ff;                               /* cyan: active states, progress, focus */
 --muted:#bacdea;
 --line:rgba(177,216,255,.22);
 --glass-edge:rgba(201,233,255,.3);
 --glass-shadow:inset 0 1px 0 rgba(232,251,255,.2),0 8px 32px rgba(0,8,50,.2);
 color:#eff7ff; background:#070e31;
}
body{
 background:
  radial-gradient(ellipse at 84% 18%,rgba(92,240,246,.62),transparent 32%),
  radial-gradient(ellipse at 63% 40%,rgba(16,164,224,.52),transparent 38%),
  radial-gradient(ellipse at 9% 8%,rgba(47,77,235,.85),transparent 52%),
  radial-gradient(ellipse at 95% 88%,rgba(45,71,213,.8),transparent 52%),
  linear-gradient(145deg,#071032 8%,#102777 50%,#091437 85%);
 background-attachment:fixed;
}
.glass{                                          /* header, panels, docks */
 background:linear-gradient(115deg,rgba(32,63,130,.65),rgba(12,25,72,.72));
 border:1px solid var(--glass-edge);
 backdrop-filter:blur(18px) saturate(145%); -webkit-backdrop-filter:blur(18px) saturate(145%);
 box-shadow:var(--glass-shadow);
}
.pill-active{                                    /* the gliding nav pill */
 background:linear-gradient(135deg,rgba(139,237,255,.28),rgba(142,165,255,.16));
 box-shadow:inset 0 1px 0 rgba(209,252,255,.28),inset 0 0 0 1px rgba(188,235,255,.17);
}
::selection{background:#a1f7ff;color:#071d4a}
```

### Type and details

- Manrope (variable) for display and body, IBM Plex Mono for small uppercase labels ("eyebrows"), with generous
  letter spacing on the mono labels.
- Nameplates in the 3D scene: lacquered walnut with sand-coloured etched lettering, a thin cyan inlay; warm materials
  next to the cool UI keep it from feeling cold.
- Static `backdrop-filter` on small, fixed panels over the 3D canvas was fine; never animate it.

### What the owner cared about

Concise copy, readable sizes on phones (body at least 14-15 px, dates 12 px), a realistic scene under a sci-fi UI,
and seeing a render of every visual change before it shipped.

## 4. Liquid glass without blur (iOS 26 style, over a pink-magenta-cyan ambient)

From a map dashboard whose owner supplied an iOS 26 "Liquid Glass" wallpaper as the brief. It looks frosted but uses
**no `backdrop-filter`** on the app (blur over a live satellite map made it flicker); only the small login card is
frosted. Capsule controls, iOS system blue, SF Pro with Inter as the fallback.

```css
:root{
 color-scheme:dark;
 --ink:#f5f5f7; --muted:#cfcfdb; --faint:#babac8;      /* muted ≥ 4.5:1 on every fill, measured over the pink peak */
 --line:rgba(255,255,255,.10); --edge:rgba(255,255,255,.17);
 --accent:#7cbcff;              /* iOS blue lifted for text on dark glass */
 --blue:#0a84ff;                /* system blue: icons, focus rings, selected marks */
 --accent-deep:#0866d6;         /* button faces with white text (#1272e8 → #0866d6 keeps ≥ 4.5:1 at both ends) */
 --glass:linear-gradient(135deg,rgba(52,38,80,.66),rgba(18,16,42,.76));   /* header, dock, map overlays */
 --card-fill:rgba(14,12,32,.66);                        /* under every card: text stayed ≥ 4.5:1 over the pink ribbon */
 --card:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.025));
 --rim:inset 0 1px 0 rgba(255,255,255,.18),inset 0 -1px 0 rgba(0,0,0,.3);
 --lift:0 14px 40px rgba(4,4,20,.45);
 --font-display:-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter","Segoe UI",system-ui,sans-serif;
}
body{
 background-color:#06071a;
 background-image:
  radial-gradient(ellipse 34% 30% at 30% 12%,rgba(240,70,120,.62),transparent 70%),
  radial-gradient(ellipse 40% 34% at 44% 26%,rgba(214,64,160,.48),transparent 72%),
  radial-gradient(ellipse 38% 40% at 70% 6%,rgba(120,40,160,.55),transparent 72%),
  radial-gradient(ellipse 46% 26% at 48% 64%,rgba(20,176,214,.42),transparent 70%),
  radial-gradient(ellipse 40% 50% at 6% 40%,rgba(40,52,170,.55),transparent 72%),
  radial-gradient(ellipse 50% 40% at 62% 92%,rgba(20,30,90,.7),transparent 72%),
  linear-gradient(160deg,#10153f 0%,#0b0b2a 45%,#06071a 75%,#030311 100%);
 background-attachment:fixed;
}
.frost{background:var(--glass);border:1px solid var(--edge);box-shadow:var(--rim),var(--lift)}
.card{background-color:var(--card-fill);background-image:var(--card);border:1px solid var(--line);border-radius:1.5rem;box-shadow:var(--rim)}
```

### Type and details

- Root size `clamp(15px, min(1.2vw, 2.4vh), 30px)` for 16:9 presentation screens; 16 px on phones. Display weight
  700-800 with `-.022em` tracking; numbers `tabular-nums`.
- Header: a blue rounded-square badge with a white map pin, title over a muted subtitle, both centred on each other;
  tabs centred in a capsule with a gliding pill; secondary toggles visibly smaller than the tabs.
- Data colours: five saturated rank colours (`#ff7a5c #ffd04a #4fdcff #c39bff #6ff2a6`) plus near-white for "other";
  pastel category colours used only as tints behind white numbers (checked ≥ 5:1 at the strongest tint).

### What the owner cared about

Large readable numbers on a 16:9 screen, no explanatory paragraphs, labels that say what a number counts ("77
members", not a bare 77), nothing cramped on phones, and no flicker on the map.

## 5. Jet ground, brand green, edge-lit and refracting glass (InteliTurf product site)

A marketing site for a golf-irrigation product (inteliturf.netlify.app), dark by default with a light toggle. The
colours come from the product's logo (turf green, fairway navy, water blue) instead of a generic accent. Glass is
edge-lit everywhere, frosted only over imagery, and refracted in Chromium. Kit and tokens:
`web-ui-motion/assets/glass-nav/glass-nav.css`.

| Token | Dark | Light | Role |
|---|---|---|---|
| `--bg` | `#05080a` | `#f3f2ec` | page: jet with a navy bloom top-left and a green bloom top-right (900/780 px radials) |
| `--s1`…`--s4` | `#0a0f12 #10171b #172025 #202b31` | `#fbfaf6 #efeee7 #e6e4dc #dcdad1` | surfaces stepping up (dark) / down (light) |
| `--ink` / `--ink-2` / `--muted` / `--faint` | `#eef3f0 #c7d2cd #a3b1ab #8b9a94` | `#0e1d2e #26374a #4b5a69 #5a6875` | text |
| `--accent` / `--accent-ink` | `#6fd18a` / `#8fe0a4` | `#0b6e37` / `#0d7a3d` | marks, focus, the italic word in headings |
| `--water` | `#6fb6e0` | `#1f5c9e` | data and moisture only |
| button face | `#6fd38b → #2ea55a`, ink `#03140a` | `#138545 → #0b6e37`, ink `#fff` | primary, with a green-tinted glow |
| `--glass-fill` | `rgba(12,18,22,.56)` | `rgba(255,255,255,.62)` | bar and cards; menus `.8` / `.84` |

Sections that always sit on imagery or deep ground (hero, map plates, footer "soil" `#030806`) keep dark tokens
in both themes (`.on-dark`).

### Type and details

- Timeless Serif for display (400, `-.018em`, true italic for the one accented word in green); Timeless Sans for text
  (17 px/1.6, `STYL` 100) and Timeless Sans Grotesk (`STYL` 0) for eyebrows, labels and menu rows
  (subset kit: `web-ui-motion/references/site-signatures.md` §9).
- Eyebrows: 12 px caps, `.16em`, green, with a 22 px rule before them.
- Cards: `--card-fill` + a faint top-lit gradient + 1 px line; on hover (mouse only) a neon comet runs the rim twice
  and the outline rests aglow, and a soft light trails the pointer (`web-ui-motion` `assets/card-glow/`). The map
  plates get the outline too.
- Data colours: viridis (`#fde725 → #440154`) for moisture, never the brand green alone.

### What the owner cared about

The phone bar looking like the desktop one when content scrolls under it (so refraction runs on phones too), a
menu that feels like liquid glass and is "really fluid", a "futuristic" desktop scrollbar, every claim traceable to
the product deck, and no links to things they don't want shown.
