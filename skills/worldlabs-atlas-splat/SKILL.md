---
name: worldlabs-atlas-splat
description: Make one part of an existing Gaussian-splat room or scene much sharper by rebuilding just that area from close-up photos with World Labs Atlas, for the fewest credits. Starts with measured rules from a real pilot (3.9x denser splats, 11 to 5 mm splats, photo match 0.34 to 0.54) that decide which areas are worth a run, how big each area may be, and how many photos to take, from what distance, heights and angles, with a shot list for the photographer. Then the pipeline: colour-matching close-ups to the room, pose alignment through shared frames, region-of-interest boxes, cutting the area in seamlessly, background loading in a three.js/Spark viewer, and before/after checks. Use whenever the user wants a shelf, object or corner of a splat scan to look sharper or more detailed, asks whether Atlas offers higher resolution, asks how many photos or credits an area needs or how to photograph for a better splat, or wants to add close-ups to an existing splat.
---

# Sharper splat areas from close-up photos

Learned on a Montessori classroom walkthrough (Atlas `posedImages2Splats`, Spark 2 + three.js, Cloudflare Pages).
The pilot area, a geography cart, went from 115k splats (whole-room scan) to 448k, and dolls, puzzle maps and a
glass case of solids went from dark blobs to photo-like. Cost: one `images2PosedRGBD` run, a 500-credit draft and a
5,000-credit refined run. Read the `worldlabs` skill for CLI use and credit rules; this skill is the method on top.

## Start here: rules for great results at the least cost

Apply these before any paid call; they come from the measurements further down. Re-check them against new
results and update this skill when a run teaches something new.

1. **Rebuild only where the scan is weakest and visitors look**: dark, glossy or glass objects and small colourful
   items gained most; plain wood, walls and big flat panels gain little. Rank candidate areas by that and by
   photo coverage; say which ones are not worth a run.
2. **One area = one refined run (~5,000 credits + the pose step).** Skip the draft once the pipeline has worked in
   the project: a draft cannot show density. Use the free checks instead (colour sheet, alignment residual ~1 cm).
3. **Keep the area's geometry to about 2 x 1.2 x 2 m (≤5 m³).** That gives ~450k splats of ~5 mm. Detail falls
   roughly with volume: a 10 m³ box halves density. Merge neighbours into one box only when both are small.
4. **Photos decide how far round the improvement reaches.** Each close-up direction improved the area ~45-55° either
   side of it; faces no photo saw stayed at scan quality. Plan photos so every side a visitor sees is within ~45°
   of one.
5. **Distance 0.7-1.5 m is the sweet spot** (1-2.4 mm per pixel at 960x720). Splats end up 2-4x the pixel size, so
   the 2M-splat budget, not the photo, is the ceiling: closer than ~0.7 m adds little; a smaller box adds more.
6. **Fewer than ~5 close-ups, or all from one direction: don't spend.** Ask for a reshoot (shot list below) instead.
7. **Show proof before going live**: photo | before | after, full and zoomed, plus views from unphotographed angles,
   and report the numbers (splats in the box, median splat size, SSIM vs photo).

### Shot list to give the photographer (per area)

- 8-12 photos per area; 5-8 for a shelf against a wall (a 120-180° arc), 10-12 for a free-standing piece (all round).
- Two heights: about knee (~0.7 m, fills shelf faces and drawers) and chest (~1.4 m, tops and trays).
- Step sideways so neighbouring photos are ≤45° apart; keep the subject filling about two thirds of the frame,
  0.7-1.5 m away. Main (1x) lens, not ultra-wide; landscape; same session and lighting as the room photos.
- Steady and sharp (no motion blur), no people, avoid moving objects between shots; keep ~50% overlap between
  neighbours so the photos solve together.
- Also keep (or take) 6-10 wider room photos that include the area, for alignment to the room.

## What Atlas gives (verify against the docs each time; they change)

- **No resolution upgrade to buy.** Every frame is resampled to one grid: 1280x720, 720x1280, 960x720 or 528x704.
  4:3 phone photos max out at 960x720; 1280x720 is no taller, only cropped. Price is flat per run (refined 5,000,
  draft 500, failed runs free), not by frames or region size.
- **Splat count is fixed:** refined returned 2,000,000 for both a whole room and a 3 m box; a draft returned 524,288.
  There is no count field. So detail comes only from (a) a smaller `regionOfInterest`, (b) photos taken closer,
  (c) more photos from more directions.
- **The box concentrates, it doesn't crop:** with a 13.5 m³ box only ~22% of the splats landed inside the
  geometry; the rest still covers the scene. Expect roughly 4x density over a whole-room scan, not 20x.
- **A draft cannot prove a density gain** (524k total, ~110k in the box, about the same as the room had). It does
  show colour, alignment and whether close-ups help: the draft was already visibly better because its colours came
  from close photos. Use it as the cheap go/no-go, then run refined.
- Limits: `images2PosedRGBD` 1-64 frames per call, no adding frames to an earlier solve; draft ≤32 frames;
  refined ≤512. All frames in one splat request must come from one solve (one coordinate frame).

## Measured result of the pilot (what the money bought)

Area: a geography cart at the end of a shelf island, geometry box 2.27 x 1.15 x 1.90 m (4.9 m³). Inputs: 8 close-ups
+ 9 room frames. Same cameras, same viewer, before = previous deployment.

| Measure | Room scan (before) | Draft (500 cr) | Refined (5,000 cr) |
|---|---|---|---|
| Splats in the area | 115,263 | 109,656 (67k visible) | 447,591 |
| Splats per m³ | 23k | 22k | 91k (**3.9x**) |
| Median splat size (largest axis) | 11.1 mm | 11.8 mm | **5.2 mm** (p25 2.8 mm) |
| SSIM vs original photo (5 views, cart region) | 0.34 avg (0.22-0.44) | — | **0.54** avg (0.47-0.66) |
| Input pixel footprint on the subject | 5-10 mm/px (room frames 2-4 m away) | | 1.1-2.4 mm/px (close-ups 0.7-1.6 m) |

What it looks like: dolls' faces and costumes, a tuk-tuk, blue puzzle maps and a glass case of solids went from dark
blobs to photo-like. Still soft: small print, thin fabric/flags and sticks, top surfaces seen only at grazing angles.

**Angular reach** (renders from unphotographed directions, 1.3 m out at eye height): the 8 close-ups spanned only
an ~80° arc (azimuth -73° to +5°), yet the improvement held to roughly **45-55° beyond each end** of that arc (so
~180° of useful coverage). Faces seen by no close-up (the back of the flag stand, the far side) stayed at
room-scan quality: the rebuild does not invent detail there, and it did not get worse either.

**What limits detail:** splat size ended at 2-4x the close-ups' pixel footprint, so with this box the 2M-splat budget,
not the photos, set the ceiling. Shooting closer than ~0.7 m would add little; a smaller box would.

The rules and shot list at the top are derived from these numbers; update both together after each new run.

## Before spending: pick areas honestly

Count close-ups per area and look at a contact sheet. An area needs about 5+ photos from *different sides* to look
good from more than one angle; 1-3 photos from one direction give a sharp front and smeared sides. Tell the user
this, give the per-area cost, and recommend a one-area pilot (draft, then refined only if the draft is clearly
better). Get an OK before each paid call; save every operation id and idempotency key; never resubmit.

## Pipeline (scripts/ are working copies from the project; adapt paths)

The scripts assume an Atlas work dir with `frames_corrected/` (room frames after colour correction, plus
`gains.json`), `runs/pose_out/operation.json` (the room's pose solve), `runs/room_box.json` (wall-aligned room box)
and `runs/uploads.tsv` (room frame → asset id). Per area, work in `hires/<area>/`.

1. **Find room frames that see the area**: project the area's rough 3D position (e.g. from matching a close-up to
   the posed frames) into each room camera; keep ~6-10 that see it from different sides.
2. **Colour** (`hires_colour.py out/ <close-ups> -- <room frame idx>`): give close-ups the *median of those room
   frames' own colour gains*, through the same highlight roll-off. Rejected on the way: per-photo gains from SIFT
   matches (one-sided mid-tone filter biased them to B×0.35), a fitted 3x3 matrix with per-photo exposure
   (diverged), and per-channel tone curves (banding, blue cast on whites). Room shots from the wide lens simply
   look warmer than main-lens close-ups; matching that per pixel overcorrects. Same phone, same session → same gains.
3. **Upload** close-ups (`worldlabs assets upload`); reuse the room frames' existing asset ids.
4. **$ Pose solve**: one `images2PosedRGBD` with room frames first, then close-ups, `targetResolution [960,720]`,
   `refinePoses: true`.
5. **Align** (`hires_align.py hires/<area> <room idx>...`): Umeyama similarity on the shared frames' camera
   centres; report centre (cm) and orientation (deg) residuals. Expect ~1 cm / 0.3°. If residuals are large, the
   shared frames don't overlap the close-ups enough: stop before paying for splats.
6. **Request** (`hires_request.py hires/<area> <n room frames> "<prompt>"`): box = wall-aligned union of the
   central-view depth points of the close-ups (padded 15 cm) and the close-up cameras (padded 20 cm), down to the
   floor; transformed into the area solve's coordinates. Also writes `geometry_box.json` (the tighter crop used later).
7. **$ Draft** (`"refine": false`), render, compare; **$ refined** if clearly better.
8. **Place** (`hires_place.py`): transform the splat into the room (positions, log-scales += 16·ln s, rotations
   composed with R), keep only splats inside the geometry box, cut the same box out of the room parts, and write the
   cut-out room splats as `room_patch.spz`. A part with nothing cut is copied byte-for-byte, so its hashed filename
   (and users' cache) stays the same.
9. **Ship** (`use-hires.mjs` + `main_swap.js`): room parts (with holes) and each area's patch load as before; once
   the room is up, each high-detail splat loads in the background, fades in over its patch (`SplatMesh.opacity`,
   600 ms, instant with reduced motion) and the patch is removed. First load is no slower; the swap took ~1 s.
   Hashed filenames, `/splats/*` immutable, the manifest (`hires.json`) short-cached.

For a second area, cut it from the already-cut parts and pass all areas to `use-hires.mjs`.

## Checking (look at it, and show the user)

- Render the close-up camera poses (transformed into the room) in the real viewer, before and after:
  `render_views.mjs` hides the UI, sets fov from the solve's intrinsics and `camera.up` from the pose (for roll).
  The previous Cloudflare deployment URL is a free "before" with identical code.
- Make a sheet: original photo | before | after, full views and zoomed crops (dolls, maps, glass, flags). Be honest
  about what stays soft: fine print, thin fabric and sticks, top surfaces seen only at grazing angles.
- Walk-distance views around the box at eye height: look for seams, colour steps at the box faces and floaters.
- Built-site check on desktop and phone sizes: no console errors, swap happens, timings.

## Traps

- `pkill -f "<pattern>"` inside a Bash command matches that shell's own command line and kills it (exit 144). Kill
  by port/pid instead.
- In the minified build, Spark's classes are renamed (`_a9` in dev isn't the same in production): test via your own
  debug handle (`__dbg.splats[i].parent`), not `constructor.name`.
- Vite: a `VITE_*` variable set in the process environment overrides `.env.*.local`, handy for a test server with
  other splat URLs; put test files in `public/_something/` and delete them before building.
- The posed depth EXRs contain NaNs; filter with `isfinite` before using depth.
- Keep everything wall-aligned (the room box's rotation) so boxes fit shelves and the floor.

Example sheets from the pilot: `assets/pilot_zoomed_photo_before_after.jpg` (photo | before | after, zoomed) and
`assets/pilot_unphotographed_angles_before_after.jpg` (before | after from directions with no close-up).
