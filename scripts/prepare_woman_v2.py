"""Cut the 8-pose photoreal woman sheet (white bg) into transparent, bottom-aligned, hip-centered sprite frames."""
import json
import os
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC = sys.argv[1]
OUT = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\scenes"
NAMES = ["woman2_sip", "woman2_idle", "woman2_walk0", "woman2_walk1", "woman2_walk2", "woman2_walk3", "woman2_back0", "woman2_back1"]

im = Image.open(SRC).convert("RGB")
a = np.asarray(im).astype(np.float32)
H, W, _ = a.shape
dist = np.linalg.norm(255.0 - a, axis=2)

# Background = near-white region connected to the image border (keeps white sneakers that have grey outlines)
cand = dist < 16.0
lab, _ = ndimage.label(cand)
border = set(np.unique(lab[0])) | set(np.unique(lab[-1])) | set(np.unique(lab[:, 0])) | set(np.unique(lab[:, -1]))
border.discard(0)
bg = np.isin(lab, list(border))
# enclosed white gaps (between arms/torso, between legs) above the shoe zone
gap = (dist < 22.0) & ~bg
glab, gn = ndimage.label(gap)
for i in range(1, gn + 1):
    ys, xs = np.where(glab == i)
    if ys.mean() < H * 0.78 and len(ys) > 4:
        bg[glab == i] = True
fg = ~bg
fg = ndimage.binary_opening(fg, iterations=1)
# shave the 1px light halo left by JPEG ringing
fg = ndimage.binary_erosion(fg, iterations=1)

# Assign connected components to 8 figures by x-centroid of the large body blobs
flab, fn = ndimage.label(fg)
sizes = ndimage.sum(fg, flab, range(1, fn + 1))
objs = ndimage.find_objects(flab)
comps = []
for i, (sl, sz) in enumerate(zip(objs, sizes)):
    if sz < 400:
        continue
    cx = (sl[1].start + sl[1].stop) / 2
    comps.append((i + 1, sz, cx, sl))
bodies = sorted([c for c in comps if c[1] > 0.02 * fg.sum()], key=lambda c: c[2])
print("body blobs:", len(bodies), [int(b[2]) for b in bodies])
if len(bodies) != 8:
    raise SystemExit("expected 8 body blobs")
centers = [b[2] for b in bodies]
masks = [np.zeros_like(fg) for _ in range(8)]
for lbl, sz, cx, sl in comps:
    k = int(np.argmin([abs(cx - c) for c in centers]))
    masks[k] |= flab == lbl

frames = []
for k in range(8):
    m = masks[k]
    alpha = np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32) / 255.0
    alpha = np.clip((alpha - 0.08) / 0.84, 0, 1)
    # De-fringe: remove the white background from semi-transparent edge pixels
    rgb = a.copy()
    am = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((rgb - (1 - am) * 255.0) / am, 0, 255)
    ys, xs = np.where(alpha > 0.05)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)[y0:y1, x0:x1]
    # hip center (rows 42-52% of the figure) for jitter-free walk alignment
    sub = alpha[y0:y1, x0:x1]
    hh = sub.shape[0]
    band = sub[int(hh * 0.42):int(hh * 0.52)]
    cols = np.where(band.sum(0) > 0.5)[0]
    hip = (cols.min() + cols.max()) / 2 if len(cols) else sub.shape[1] / 2
    frames.append((Image.fromarray(rgba, "RGBA"), hip))

maxH = max(f.size[1] for f, _ in frames)
half = int(max(max(h, f.size[0] - h) for f, h in frames)) + 8
canvasW, canvasH = half * 2, maxH + 8
for (f, hip), name in zip(frames, NAMES):
    c = Image.new("RGBA", (canvasW, canvasH), (0, 0, 0, 0))
    # all frames scaled to same figure height so the person never "grows"
    c.paste(f, (int(half - hip), canvasH - f.size[1] - 6), f)
    c.save(os.path.join(OUT, name + ".png"))
print(json.dumps({"canvas": [canvasW, canvasH], "aspect": round(canvasW / canvasH, 4), "heights": [f.size[1] for f, _ in frames]}))
