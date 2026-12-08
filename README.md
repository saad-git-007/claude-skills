# Claude skills

[Agent Skills](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview) for Claude Code and claude.ai,
distilled from building a three.js portfolio site, a production operations dashboard (a live map, a CesiumJS 3D
view and a streaming AI chat, used on desktops and field phones) and a print and social admissions poster rebuilt in
Canva, a mosque website with Urdu and Qur'anic text, and a Gaussian-splat walkthrough of a Montessori classroom. Every rule, number and pitfall in them was measured or hit on one of those projects.

| Skill | What it gives Claude |
|---|---|
| [`altium-board-viewer`](skills/altium-board-viewer) | Turning an Altium PCB project into a searchable, offline 2D board viewer (HTML), an assembly PDF with an overview and zoomed zone pages, and a 3D viewer with real part models, using wavenumber-eng/altium_monkey: a setup script that checks and installs every requirement (uv, Python 3.12, altium_monkey, cadquery-ocp, three.js) into one deletable cache folder, a `board.json` config, KiCad and free manufacturer model sourcing (no logins), automatic orientation of through-hole parts against real pad positions, and the instancing and render-on-demand changes that keep a 400-part board smooth. Includes the full pipeline scripts and both viewer templates. |
| [`worldlabs-atlas-splat`](skills/worldlabs-atlas-splat) | Making one part of a Gaussian-splat scan (a shelf, an object, a corner) much sharper by rebuilding just that area from close-up photos with World Labs Atlas, for the fewest credits. Starts with rules measured on a real pilot (3.9x denser splats, splats from 11 to 5 mm, photo match SSIM 0.34 to 0.54, the gain reaching about 50° past the photographed angles): which areas are worth a run, how big an area may be, and how many photos to take, from what distance, heights and angles, with a shot list for the photographer. Then the pipeline: colour-matching close-ups to the room, pose alignment through shared frames, region-of-interest boxes, cutting the area into the room seamlessly, background loading and fade-in in a three.js/Spark viewer, seam checks and photo/before/after comparisons. Includes the colour, alignment, request and placement scripts and the viewer swap code. |
| [`youtube-english-subtitle-extractor`](skills/youtube-english-subtitle-extractor) | Find a YouTube video by title, use English captions when available, fall back to PaddleOCR on frames, then locally transcribe Urdu audio with the specified Whisper model if no English captions are found. |
| [`web3d-realism-performance`](skills/web3d-realism-performance) | Making a browser 3D scene (three.js, React Three Fiber, CesiumJS, WebGL) look photorealistic while keeping it fast: a measuring workflow (fixed-pose GPU benchmark, image diff, alternating A/B), draw order and overdraw, batching, shader-chunk patches that skip work, baked lighting with Blender Cycles (lightmaps on a second UV set plus a reflection probe), PBR textures, vegetation impostors and glTF optimisation; CAD-accurate models repeated many times (a light copy everywhere, full detail only in close-up, with measured costs), and sharp CesiumJS rendering on phones; real-place landscapes from elevation data (bounded procedural relief, treeline, shader program variants, matching photographs); and frame-exact demo videos of a live WebGL app (virtual-clock recorder, scripted pointer and punch-in zooms, GPU preflight). Includes the benchmark and recorder scripts and a reference lightmap pipeline. |
| [`web-ui-motion`](skills/web-ui-motion) | A motion and layout system for websites: timing and easing tokens, entrance and scroll reveals, View Transitions, drawer dialogs, nav pills, honest loaders and micro-interactions, a ready-made plain-JS scroll reveal (staggered, once only, safe without JS), a ready-made morphing bottom dock for phones (a pill of captioned shortcuts that springs open into a More panel), a liquid-glass nav bar kit (SVG refraction in Chromium with a lit-frost fallback, and a phone menu where a drop of glass falls from the button and pours into the panel, reversible mid-way), a glowing desktop scroll rail, a card hover kit (a neon comet runs the rim twice and a soft light trails the pointer), a WebGL grass footer as an example of one signature interaction from the product's domain, the page zoom lock, steps that arrive and thread together on scroll, and scenes that loop only while in view, all with reduced-motion support; layouts that fit every viewport without scrolling; HTML overlays and camera flights over a 3D canvas; motion in live apps that poll or stream (an AI chat's launcher morph, loading avatar and Send/Stop); browser-test traps that let motion tests pass without testing anything; and a licence-checked review of twelve UI and motion sources. It also says to show 3-4 visual directions in an artifact before locking in a look. Includes a CSS template, React helpers, a Playwright layout test, a script that counts dropped frames under CPU throttling and a pinch/zoom checker. |
| [`web-ui-surfaces`](skills/web-ui-surfaces) | How polished UI looks at rest: depth ladders spaced by measured lightness (light and dark work in opposite directions), wells vs raised controls, gradient rules (px-sized blooms, colour over brightness, contrast checked at the brightest point), dark panels lifted by light, gradient vs frosted glass with measured fills, liquid-glass refraction (an SVG displacement map in `backdrop-filter`) with its Safari/Firefox fallback, five complete theme directions, and recipes for buttons, cards, selected and alert states, stat tiles, segmented controls, fields, badges and tables. Includes a themeable `surfaces.css` (light, dark and four dark panel grounds), a showcase page and a contrast and depth checker. |
| [`urdu-arabic-web-text`](skills/urdu-arabic-web-text) | Showing Urdu (Nastaliq) and Arabic (Qur'anic, Naskh) text correctly on websites: a font per script (Jameel Noori Nastaleeq, Noto Nastaliq Urdu, DigitalKhatt IndoPak, Amiri Quran), the Safari and iPhone traps (unjoined Nastaliq, dropped Qur'anic marks), comfortable spacing (word-spacing, never letter-spacing, and tall line heights), RTL markup, correct Qur'anic spelling, font subsetting checked with HarfBuzz, and drawing a fixed phrase such as the Bismillah as an SVG. Includes an RTL stylesheet, a verified subsetting script and a shape-to-SVG script. |
| [`canva-poster-rebuild`](skills/canva-poster-rebuild) | Turning a flat poster or flyer image into a fully editable Canva design through the Canva MCP, with every element directly clickable (text always on top, no element hidden behind another, one background layer per band) and a clean visual hierarchy: a plan-first workflow with a layout checker that flags overlaps and hidden layers before anything is built, asset extraction (white knockout, circle clipping, generated star patterns, glows and flattened band images), Canva edit-API pitfalls (true-pixel rounded corners, outline-only rings, crops that survive image swaps, layer order), an optional redesign recipe (grid, type scale, indigo-and-gold palette, card and footer patterns), real Canva fonts set through Firefox automation on a dedicated control profile, and print PDF / social PNG export with checks. Includes the asset, layout-plan, upload and browser-launcher scripts. |

The skills point to each other. The 3D one covers rendering; the motion one covers how the interface moves,
including UI laid over a 3D scene; the surfaces one covers how it looks at rest.

## Install

**Claude Code** (all projects): copy or symlink a skill folder into `~/.claude/skills/`.

```bash
git clone https://github.com/saad-git-007/claude-skills.git
mkdir -p ~/.claude/skills
cp -r claude-skills/skills/web3d-realism-performance claude-skills/skills/web-ui-motion claude-skills/skills/web-ui-surfaces \
  claude-skills/skills/canva-poster-rebuild claude-skills/skills/urdu-arabic-web-text \
  claude-skills/skills/youtube-english-subtitle-extractor claude-skills/skills/altium-board-viewer \
  claude-skills/skills/worldlabs-atlas-splat ~/.claude/skills/
```

For a single project, use `<project>/.claude/skills/` instead.

**claude.ai**: download the `.skill` files from the [latest release](https://github.com/saad-git-007/claude-skills/releases/latest)
and upload them in claude.ai's skills settings (skills must be enabled for your account).

Claude loads a skill by itself when a request matches its description; you can also ask for it by name.

## Layout of a skill

```
skills/<name>/
├── SKILL.md       instructions and the when-to-use description (always read first)
├── references/    detail Claude reads when the task needs it
├── scripts/       runnable tools and reference implementations   (web3d-realism-performance, canva-poster-rebuild, urdu-arabic-web-text, altium-board-viewer, worldlabs-atlas-splat)
└── assets/        templates to copy into a project               (web-ui-motion, web-ui-surfaces, urdu-arabic-web-text, altium-board-viewer, worldlabs-atlas-splat: example images)
```

The scripts and templates come from those projects. Read them as worked examples and adapt the app hooks, selectors
and names to yours.

## Credits

`web-ui-motion/assets/motion-helpers.tsx` adapts techniques from beUI (MIT, (c) 2026 Saurabh Chauhan), the
open-design.ai reveal pattern and MengTo/Skills (MIT), as credited in its header. Sources whose terms don't allow reuse
were used for ideas only; see `web-ui-motion/references/sources.md`.

`web-ui-motion/assets/morphing-menu/` is a vanilla-JS port of Danny Williams's *Morphing menu*.

## Licence

[MIT](LICENSE)
