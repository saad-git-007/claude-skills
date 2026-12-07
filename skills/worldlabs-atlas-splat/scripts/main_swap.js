// Excerpt from the Montessori room viewer (three.js + Spark 2): how the patch/high-detail swap is wired.
// 1) near the top, instead of a single list of room splat URLs:
const abs = (u) => (/^https?:\/\//.test(u) ? u : BASE + u.replace(/^\//, ""));
const ROOM_URLS = rawSplat.split(",").map((u) => u.trim()).filter(Boolean).map(abs);
// Close-up areas rebuilt at higher detail (scripts/use-hires.mjs): the room parts have each area cut out, and the
// area's original splats (its "patch") load with the room; once the room is up, each patch is swapped for the
// area's high-detail splat, loaded in the background so first load is no slower.
const HIRES = await fetch(`${BASE}hires.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []);
const SPLAT_URLS = [...ROOM_URLS, ...HIRES.map((a) => abs(a.patch))];

// 2) create one SplatMesh per SPLAT_URLS entry (room parts first, then patches), await all .initialized, then call swapInHires().

// Load each area's high-detail splat in turn, fade it in over its patch, then drop the patch.
async function swapInHires() {
  for (const [k, area] of HIRES.entries()) {
    const patch = splats[ROOM_URLS.length + k];
    const mesh = new SplatMesh({ url: abs(area.hires) });
    mesh.opacity = 0;
    scene.add(mesh);
    try { await mesh.initialized; } catch (err) { console.warn("high-detail area unavailable", area.name, err); scene.remove(mesh); continue; }
    const t0 = performance.now(), dur = reduceMotion ? 0 : 600;
    await new Promise((done) => {
      const step = (now) => {
        const e = dur ? Math.min(1, (now - t0) / dur) : 1;
        mesh.opacity = e * e * (3 - 2 * e);
        if (e < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
    scene.remove(patch);
    patch.dispose?.();
  }
}
