# Draft / refined posedImages2Splats requests for one close-up area. The focus box (regionOfInterest) is
# wall-aligned and encloses the area's geometry (central parts of the close-ups' depth) and the close-up
# cameras, expressed in the area solve's own coordinates; the result is moved into the room with align.json.
# usage: hires_request.py <area dir> <n shared room frames> "<prompt>"
import sys, os, json
import numpy as np
D, nshared, prompt = sys.argv[1], int(sys.argv[2]), sys.argv[3]
op = json.load(open(os.path.join(D, "pose_out", "operation.json")))["response"]["frames"]
al = json.load(open(os.path.join(D, "align.json"))); s, R, t = al["scale"], np.array(al["R"]), np.array(al["t"])
def R_of(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def q_of(M):
    w = np.sqrt(max(0, 1 + M[0,0] + M[1,1] + M[2,2])) / 2; x = np.sqrt(max(0, 1 + M[0,0] - M[1,1] - M[2,2])) / 2
    y = np.sqrt(max(0, 1 - M[0,0] + M[1,1] - M[2,2])) / 2; z = np.sqrt(max(0, 1 - M[0,0] - M[1,1] + M[2,2])) / 2
    x = np.copysign(x, M[2,1] - M[1,2]); y = np.copysign(y, M[0,2] - M[2,0]); z = np.copysign(z, M[1,0] - M[0,1]); return [x, y, z, w]
room_box = json.load(open("runs/room_box.json")); Rb = R_of(room_box["frame"]["quaternion"]); c0 = np.array(room_box["frame"]["position"])
floor = c0[1] - room_box["halfExtents"][1] + 0.3
P = np.load(os.path.join(D, "central_pts.npy"))
cams = np.array([s * R @ np.array(f["camera"]["extrinsics"]["position"]) + t for f in op[nshared:]])
Lg = (P - c0) @ Rb; Lc = (cams - c0) @ Rb
glo, ghi = np.percentile(Lg, 3, 0) - 0.15, np.percentile(Lg, 97, 0) + 0.15      # geometry, padded
lo = np.minimum(glo, Lc.min(0) - 0.2); hi = np.maximum(ghi, Lc.max(0) + 0.2)        # + viewing space
lo[1] = floor - c0[1] - 0.05; glo[1] = lo[1]
ctr_room = c0 + Rb @ ((lo + hi) / 2); half = (hi - lo) / 2
print("focus box (room): centre", ctr_room.round(2), "size", (2 * half).round(2), "volume %.1f m3" % np.prod(2 * half))
print("geometry box size", (ghi - glo).round(2))
json.dump({"centre": (c0 + Rb @ ((glo + ghi) / 2)).tolist(), "half": ((ghi - glo) / 2).tolist(), "R": Rb.tolist()},
          open(os.path.join(D, "geometry_box.json"), "w"), indent=1)
# into the area solve's coordinates: x_new = R^T (x_room - t) / s
roi = {"frame": {"position": (R.T @ (ctr_room - t) / s).tolist(), "quaternion": q_of(R.T @ Rb), "coordinateSystem": "rub"},
       "halfExtents": (half / s).tolist()}
def pf(f): return {"imageAsset": {"assetId": f["imageAsset"]["assetId"]}, "depth": {"depthAsset": {"assetId": f["depth"]["depthAsset"]["assetId"]}}, "camera": f["camera"]}
frames = [pf(f) for f in op]
draft = {"posedFrames": frames, "refine": False, "regionOfInterest": roi, "prompt": prompt, "enhancePrompt": False}
full = {"posedFrames": frames, "regionOfInterest": roi, "prompt": prompt, "enhancePrompt": False}
assert len(frames) <= 32
json.dump(draft, open(os.path.join(D, "splat_draft_request.json"), "w"), indent=1)
json.dump(full, open(os.path.join(D, "splat_refined_request.json"), "w"), indent=1)
print("frames", len(frames))
