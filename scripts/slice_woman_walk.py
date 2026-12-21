import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC = r"C:\Users\이소영\.gemini\antigravity\brain\15ef3395-0f4c-485e-91ca-e0a84341e5c4\korean_woman_wellness_walk_4frame_v2_1797829786713.jpg"
OUT = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\scenes"
os.makedirs(OUT, exist_ok=True)

im = Image.open(SRC).convert("RGBA")
w, h = im.size
col_w = w // 4

# Extract all 4 columns, remove pure #FFFFFF background cleanly (including enclosed pockets between arm & body)
crops = []
for i in range(4):
    sub = im.crop((i * col_w, 0, (i + 1) * col_w, h))
    arr = np.array(sub)
    rgb = arr[:, :, :3].astype(np.float32)
    dist = np.linalg.norm(rgb - np.array([255.0, 255.0, 255.0]), axis=2)

    # 1. Border flood fill for outer white background
    cand = dist < 24.0
    labeled, _ = ndimage.label(cand)
    border = (
        set(np.unique(labeled[0, :]))
        | set(np.unique(labeled[-1, :]))
        | set(np.unique(labeled[:, 0]))
        | set(np.unique(labeled[:, -1]))
    )
    border.discard(0)
    bg = np.isin(labeled, list(border))

    # 2. Also remove any enclosed pure-white gaps (between arms/torso/legs) EXCEPT sneakers at bottom (y > 84%)
    ch = arr.shape[0]
    upper_white = dist < 12.0
    upper_white[int(ch * 0.84):, :] = False
    bg = bg | upper_white

    fg = (~bg).astype(np.float32)
    alpha = np.array(
        Image.fromarray((fg * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.9)),
        dtype=np.float32,
    )
    alpha = np.clip((alpha - 24.0) * (255.0 / 215.0), 0, 255).astype(np.uint8)
    arr[:, :, 3] = alpha

    ys, xs = np.where(alpha > 20)
    cropped = Image.fromarray(arr, "RGBA").crop(
        (max(0, xs.min() - 6), max(0, ys.min() - 6), min(arr.shape[1], xs.max() + 6), min(arr.shape[0], ys.max() + 6))
    )
    crops.append(cropped)

# Normalize all 4 frames onto an identical bottom-aligned transparent canvas so feet stay rock-steady while walking!
max_w = max(c.size[0] for c in crops) + 16
max_h = max(c.size[1] for c in crops) + 16
for i, c in enumerate(crops):
    canvas = Image.new("RGBA", (max_w, max_h), (0, 0, 0, 0))
    px = (max_w - c.size[0]) // 2
    py = max_h - c.size[1] - 4
    canvas.paste(c, (px, py), c)
    dst = os.path.join(OUT, f"woman_f{i}.png")
    canvas.save(dst)
    print(f"Saved woman_f{i}.png: {canvas.size}")
