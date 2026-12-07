# Similarity transform (scale, rotation, translation) taking a close-up pose solve into the room's frame,
# from the room frames both solves share (camera centres + orientations), and a residual report.
# usage: hires_align.py <area dir> <room frame index>...   (shared frames come first in the area solve)
import sys, os, json
import numpy as np
D = sys.argv[1]; ridx = [int(x) for x in sys.argv[2:]]
room = json.load(open("runs/pose_out/operation.json"))["response"]["frames"]
new = json.load(open(os.path.join(D, "pose_out", "operation.json")))["response"]["frames"]
def R_of(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def cam(f): e = f["camera"]["extrinsics"]; return R_of(e["quaternion"]), np.array(e["position"])
A = np.array([cam(new[k])[1] for k in range(len(ridx))]); B = np.array([cam(room[i])[1] for i in ridx])
ma, mb = A.mean(0), B.mean(0); a, b = A - ma, B - mb
U, S, Vt = np.linalg.svd(b.T @ a); d = np.sign(np.linalg.det(U @ Vt))
R = U @ np.diag([1, 1, d]) @ Vt; s = (S * [1, 1, d]).sum() / (a ** 2).sum(); t = mb - s * R @ ma
res = np.linalg.norm((s * (R @ A.T)).T + t - B, axis=1)
ang = [np.degrees(np.arccos(np.clip((np.trace((R @ cam(new[k])[0]).T @ cam(room[i])[0]) - 1) / 2, -1, 1))) for k, i in enumerate(ridx)]
print("scale %.4f" % s); print("centre residual (cm):", (res * 100).round(1)); print("orientation residual (deg):", np.round(ang, 2))
for k in range(len(ridx), len(new)):
    p = s * R @ cam(new[k])[1] + t; print("close-up", k, "camera at", p.round(2))
json.dump({"scale": float(s), "R": R.tolist(), "t": t.tolist(), "rms_cm": float(np.sqrt((res ** 2).mean()) * 100)}, open(os.path.join(D, "align.json"), "w"), indent=1)
