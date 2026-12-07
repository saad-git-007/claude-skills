# Put a close-up area's splat into the room: apply the similarity transform from align.json (positions,
# sizes, orientations), keep only splats inside the area's geometry box, and write the room's splat files
# with that same box cut out, so the two meet without doubling, plus <area dir>/room_patch.spz (what was cut).
# usage: hires_place.py <area dir> <area.spz> <out area.spz> <room part.spz>... -- <out room part.spz>...
import sys, os, gzip, struct, json, shutil
import numpy as np
a = sys.argv[1:]; D, src, dst = a[0], a[1], a[2]; k = a.index("--"); rin, rout = a[3:k], a[k+1:]
assert len(rin) == len(rout)
al = json.load(open(os.path.join(D, "align.json"))); s, R, t = al["scale"], np.array(al["R"]), np.array(al["t"])
gb = json.load(open(os.path.join(D, "geometry_box.json"))); C, H, Rb = np.array(gb["centre"]), np.array(gb["half"]), np.array(gb["R"])
def read(p):
    b = gzip.open(p).read(); hdr = struct.unpack('<IIIBBBB', b[:16]); n, sh, fb = hdr[2], hdr[3], hdr[4]; assert hdr[1] == 2 and sh == 0; o = 16
    f = {}
    for name, w in [("pos", 9), ("alp", 1), ("col", 3), ("scl", 3), ("rot", 3)]:
        f[name] = np.frombuffer(b, np.uint8, n * w, o).reshape(n, w).copy(); o += n * w
    p3 = f["pos"].reshape(n, 3, 3).astype(np.int32); v = p3[..., 0] | (p3[..., 1] << 8) | (p3[..., 2] << 16)
    f["xyz"] = np.where(v & 0x800000, v - 0x1000000, v) / float(1 << fb); return hdr, f
def write(p, hdr, f, idx, fb):
    v = np.round(f["xyz"][idx] * (1 << fb)).astype(np.int64); v = np.where(v < 0, v + 0x1000000, v)
    pos = np.stack([v & 255, (v >> 8) & 255, (v >> 16) & 255], -1).astype(np.uint8).reshape(len(idx), 9)
    out = struct.pack('<IIIBBBB', hdr[0], hdr[1], len(idx), hdr[3], fb, hdr[5], hdr[6]) + pos.tobytes() + \
          b"".join(f[k][idx].tobytes() for k in ["alp", "col", "scl", "rot"])
    with gzip.open(p, "wb", compresslevel=9) as g: g.write(out)
def inside(xyz, grow=0.0):
    L = (xyz - C) @ Rb; return np.all(np.abs(L) <= H + grow, axis=1)
def qmul(a, b):
    ax, ay, az, aw = a.T; bx, by, bz, bw = b.T
    return np.stack([aw*bx + ax*bw + ay*bz - az*by, aw*by - ax*bz + ay*bw + az*bx, aw*bz + ax*by - ay*bx + az*bw, aw*bw - ax*bx - ay*by - az*bz], 1)
def q_of(M):
    w = np.sqrt(max(0, 1 + M[0,0] + M[1,1] + M[2,2])) / 2; x = np.sqrt(max(0, 1 + M[0,0] - M[1,1] - M[2,2])) / 2
    y = np.sqrt(max(0, 1 - M[0,0] + M[1,1] - M[2,2])) / 2; z = np.sqrt(max(0, 1 - M[0,0] - M[1,1] + M[2,2])) / 2
    return np.array([np.copysign(x, M[2,1] - M[1,2]), np.copysign(y, M[0,2] - M[2,0]), np.copysign(z, M[1,0] - M[0,1]), w])
# area splat: transform into the room, crop to the geometry box
hdr, f = read(src)
f["xyz"] = (s * (R @ f["xyz"].T)).T + t
f["scl"] = np.clip(np.round(f["scl"].astype(np.float64) + 16 * np.log(s)), 0, 255).astype(np.uint8)
q = f["rot"].astype(np.float64) / 127.5 - 1; w = np.sqrt(np.clip(1 - (q ** 2).sum(1), 0, 1))
q = qmul(np.tile(q_of(R), (len(q), 1)), np.column_stack([q, w])); q *= np.where(q[:, 3:] < 0, -1, 1); q /= np.linalg.norm(q, axis=1, keepdims=True)
f["rot"] = np.clip(np.round((q[:, :3] + 1) * 127.5), 0, 255).astype(np.uint8)
keep = np.nonzero(inside(f["xyz"]))[0]
write(dst, hdr, f, keep, hdr[4]); print(f"area: kept {len(keep)} of {hdr[2]} splats inside the box -> {dst}")
# room parts: cut the box out (splats whose centre is inside); the cut-out splats become a small patch file
# that the viewer shows until the area's own splat has loaded
patch = []
for p, o in zip(rin, rout):
    hdr, f = read(p); ins = inside(f["xyz"]); keep = np.nonzero(~ins)[0]
    if ins.any(): write(o, hdr, f, keep, hdr[4])
    else: shutil.copyfile(p, o)                # untouched part: keep its bytes (and its cached name) as they were; print(f"room: removed {hdr[2] - len(keep)} of {hdr[2]} -> {o}")
    patch.append((hdr, f, np.nonzero(ins)[0]))
hdr = patch[0][0]; assert all(h[4] == hdr[4] for h, _, _ in patch)
pf = {k: np.concatenate([f[k][i] for _, f, i in patch]) for k in ["xyz", "alp", "col", "scl", "rot"]}
po = os.path.join(D, "room_patch.spz"); write(po, hdr, pf, np.arange(len(pf["xyz"])), hdr[4]); print(f"patch: {len(pf['xyz'])} splats -> {po}")
