import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

OUT_TEX = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\models\_tex"
PROD_DIR = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\products"
SCENES_DIR = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\scenes"
ORIG_DIR = r"C:\Users\이소영\웨이크코리아\제품사진"
os.makedirs(OUT_TEX, exist_ok=True)
os.makedirs(SCENES_DIR, exist_ok=True)

# 1. Clean front label crops for 3D GLB UV mapping
im = Image.open(os.path.join(ORIG_DIR, "블랙자임.png")).convert("RGB")
w, h = im.size
im.crop((int(w * 0.215), int(h * 0.285), int(w * 0.905), int(h * 0.715))).save(os.path.join(OUT_TEX, "blackzyme_box.jpg"), quality=94)
im.crop((int(w * 0.065), int(h * 0.39), int(w * 0.165), int(h * 0.77))).save(os.path.join(OUT_TEX, "blackzyme_stick.jpg"), quality=94)

im = Image.open(os.path.join(PROD_DIR, "wave-fit.png")).convert("RGB")
w, h = im.size
im.crop((int(w * 0.03), int(h * 0.08), int(w * 0.97), int(h * 0.96))).save(os.path.join(OUT_TEX, "wavefit_box.jpg"), quality=94)

im = Image.open(os.path.join(PROD_DIR, "cleanzyme-2.png")).convert("RGB")
w, h = im.size
im.crop((int(w * 0.025), int(h * 0.03), int(w * 0.975), int(h * 0.97))).save(os.path.join(OUT_TEX, "cleanzyme_box.jpg"), quality=94)

im2 = Image.open(os.path.join(ORIG_DIR, "웨이크클린자임.png")).convert("RGB")
w2, h2 = im2.size
im2.crop((int(w2 * 0.802), int(h2 * 0.60), int(w2 * 0.945), int(h2 * 0.92))).save(os.path.join(OUT_TEX, "cleanzyme_bottle.jpg"), quality=94)

im = Image.open(os.path.join(ORIG_DIR, "웨이셀배리어리페어크림.png")).convert("RGB")
w, h = im.size
im.crop((int(w * 0.23), int(h * 0.65), int(w * 0.835), int(h * 0.885))).save(os.path.join(OUT_TEX, "wayxel_cream_label.jpg"), quality=94)

im = Image.open(os.path.join(ORIG_DIR, "웨이셀시그널부스터.png")).convert("RGB")
w, h = im.size
im.crop((int(w * 0.505), int(h * 0.305), int(w * 0.765), int(h * 0.865))).save(os.path.join(OUT_TEX, "wayxel_booster_label.jpg"), quality=94)

# 2. Cut out the Korean wellness model on pure white #FFFFFF background
src_w = r"C:\Users\이소영\.gemini\antigravity\brain\15ef3395-0f4c-485e-91ca-e0a84341e5c4\korean_wellness_model_sipping_cutout_noshadow_1797826501179.jpg"
imw = Image.open(src_w).convert("RGBA")
arr = np.array(imw)
rgb = arr[:, :, :3].astype(np.float32)
dist = np.linalg.norm(rgb - np.array([255.0, 255.0, 255.0]), axis=2)
cand = dist < 24.0
labeled, _ = ndimage.label(cand)
border = set(np.unique(labeled[0, :])) | set(np.unique(labeled[-1, :])) | set(np.unique(labeled[:, 0])) | set(np.unique(labeled[:, -1]))
border.discard(0)
bg = np.isin(labeled, list(border))
fg = (~bg).astype(np.float32)
alpha = np.array(Image.fromarray((fg * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(1.0)), dtype=np.float32)
alpha = np.clip((alpha - 24.0) * (255.0 / 215.0), 0, 255).astype(np.uint8)
arr[:, :, 3] = alpha
ys, xs = np.where(alpha > 20)
out_w = Image.fromarray(arr, "RGBA").crop((max(0, xs.min() - 8), max(0, ys.min() - 8), min(arr.shape[1], xs.max() + 8), min(arr.shape[0], ys.max() + 8)))
out_w.save(os.path.join(SCENES_DIR, "wellness_woman.png"))
print("Prepared all crops + wellness_woman.png:", out_w.size)
