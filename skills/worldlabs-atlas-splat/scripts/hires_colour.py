# Give close-up photos the same colour correction as the room frames around them, so a close-up
# splat matches the room. colormatch.py solved one linear RGB gain per room frame (frames_corrected/gains.json,
# white balance included); the close-ups were taken with the same phone in the same session, so each gets the
# median gain of the given room frames, through the same highlight roll-off.
# usage: hires_colour.py <out dir> <close-up jpg>... -- <room frame index>...
import sys, os, glob, json
import cv2, numpy as np
a = sys.argv[1:]; out = a[0]; k = a.index("--"); close = a[1:k]; ridx = [int(x) for x in a[k+1:]]
os.makedirs(out, exist_ok=True)
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frames_corrected")
gains = json.load(open(os.path.join(here, "gains.json")))
names = [os.path.basename(p)[3:] for p in sorted(glob.glob(os.path.join(here, "*.jpg")))]
g = np.median(np.array([gains[names[i]] for i in ridx]), 0)
print("gain (R,G,B):", g.round(3), "from room frames", ridx)
def lin(x): x = x / 255.0; return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
def shoulder(x, k=0.55):
    y = x.copy(); h = x > k; y[h] = k + (1 - k) * (1 - np.exp(-(x[h] - k) / (1 - k))); return y
for f in close:
    im = cv2.imread(f)[..., ::-1].astype(np.float64)
    o = (srgb(shoulder(lin(im) * g)) * 255 + 0.5).astype(np.uint8)[..., ::-1]
    cv2.imwrite(os.path.join(out, os.path.basename(f)), o, [cv2.IMWRITE_JPEG_QUALITY, 95])
json.dump({"gain": g.tolist(), "room_frames": ridx}, open(os.path.join(out, "gains.json"), "w"), indent=1)
