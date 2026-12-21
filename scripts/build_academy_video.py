import os
import subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC = r"C:\Users\이소영\.gemini\antigravity\brain\15ef3395-0f4c-485e-91ca-e0a84341e5c4\scratch\academy_src"
PROD_DIR = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\products"
OFFICIAL_DIR = os.path.join(PROD_DIR, "official")
TOAST_VID = r"C:\Users\이소영\OneDrive\바탕 화면\winekorea\web3d\assets\video\gallery-toast.mp4"
OUT_VID = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\video\academy_stage.mp4"

os.makedirs(os.path.dirname(OUT_VID), exist_ok=True)

W, H = 1920, 600  # Exact 3.2:1 aspect ratio of the Business Academy auditorium LED screen!


def fit_cover(im: Image.Image, tw: int, th: int, bias_y: float = 0.5) -> Image.Image:
    im = im.convert("RGB")
    iw, ih = im.size
    scale = max(tw / iw, th / ih)
    nw, nh = int(round(iw * scale)), int(round(ih * scale))
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    x0 = (nw - tw) // 2
    y0 = int(round((nh - th) * bias_y))
    return resized.crop((x0, y0, x0 + tw, y0 + th))


def get_font(size: int, bold: bool = True):
    candidates = [
        r"C:\Windows\Fonts\malgunbd.ttf" if bold else r"C:\Windows\Fonts\malgun.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


# 1. Prepare oversized 2160x675 frames for smooth zero-jitter Ken Burns motion on the 1920x600 LED screen
KB_W, KB_H = 2160, 675
hero_specs = [
    ("s01_wayxel.jpg", os.path.join(SRC, "banner_01_0806.jpg"), 0.50),
    ("s02_campus.jpg", os.path.join(SRC, "banner_01.png"), 0.56),
    ("s03_snow.jpg", os.path.join(SRC, "banner_02.png"), 0.45),
    ("s04_cellar.jpg", os.path.join(SRC, "banner_04.png"), 0.50),
    ("s05_footspa.jpg", os.path.join(SRC, "banner_06.png"), 0.52),
]

for out_name, path, by in hero_specs:
    im = Image.open(path)
    out_im = fit_cover(im, KB_W, KB_H, bias_y=by)
    out_im.save(os.path.join(SRC, out_name), quality=94)
    print("Prepared hero:", out_name)

# 2. Build 2 ultrawide luxury Product Showcase Boards (captured homepage Bestsellers + Official Flagship Line!)
def build_product_board(out_name: str, badge: str, headline: str, items: list[tuple[str, str, str]], bg_hex: tuple[int, int, int]):
    canvas = Image.new("RGB", (KB_W, KB_H), bg_hex)
    draw = ImageDraw.Draw(canvas)

    # Subtle radial warm gold stage glow across the luxury board
    glow = Image.new("RGBA", (KB_W, KB_H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((240, -180, KB_W - 240, KB_H + 220), fill=(212, 175, 100, 48))
    glow = glow.filter(ImageFilter.GaussianBlur(85))
    canvas.paste(glow, (0, 0), glow)

    # Top-left clean luxury brand header
    f_badge = get_font(24, True)
    f_head = get_font(44, True)
    f_name = get_font(25, True)
    f_sub = get_font(18, False)

    draw.rectangle((86, 62, 92, 152), fill=(228, 195, 130))
    draw.text((114, 60), badge, font=f_badge, fill=(228, 195, 130))
    draw.text((114, 96), headline, font=f_head, fill=(252, 246, 236))

    # Arrange product cards evenly across the ultrawide stage
    n = len(items)
    card_w, card_h = 390, 415
    gap = 46
    total_w = n * card_w + (n - 1) * gap
    start_x = (KB_W - total_w) // 2
    card_y = 198

    for i, (img_path, title, sub) in enumerate(items):
        cx = start_x + i * (card_w + gap)
        # Elegant translucent dark card with thin brushed-gold border
        draw.rounded_rectangle(
            (cx, card_y, cx + card_w, card_y + card_h),
            radius=22,
            fill=(24, 22, 20),
            outline=(198, 164, 102),
            width=2,
        )
        # Crisp white/soft studio backdrop inside upper card for product photo
        pad = 22
        box_h = 278
        draw.rounded_rectangle(
            (cx + pad, card_y + pad, cx + card_w - pad, card_y + pad + box_h),
            radius=14,
            fill=(246, 244, 240),
        )
        if os.path.exists(img_path):
            pim = Image.open(img_path).convert("RGBA")
            pim.thumbnail((card_w - pad * 2 - 24, box_h - 24), Image.Resampling.LANCZOS)
            px = cx + (card_w - pim.width) // 2
            py = card_y + pad + (box_h - pim.height) // 2
            canvas.paste(pim, (px, py), pim)
        # Product title & subtitle centered cleanly below
        tb = draw.textbbox((0, 0), title, font=f_name)
        tw = tb[2] - tb[0]
        draw.text((cx + (card_w - tw) // 2, card_y + pad + box_h + 22), title, font=f_name, fill=(255, 248, 236))
        sb = draw.textbbox((0, 0), sub, font=f_sub)
        sw = sb[2] - sb[0]
        draw.text((cx + (card_w - sw) // 2, card_y + pad + box_h + 62), sub, font=f_sub, fill=(212, 184, 128))

    out_path = os.path.join(SRC, out_name)
    canvas.save(out_path, quality=94)
    print("Built product board:", out_name)


build_product_board(
    "s06_health_products.jpg",
    "WAKE KOREA · WELLNESS COLLECTION",
    "비움 · 채움 · 깨움 — 건강식품 시그니처 라인",
    [
        (os.path.join(OFFICIAL_DIR, "A00200.jpg"), "웨이크 클린자임", "식물 유래 효소 데일리 비움"),
        (os.path.join(OFFICIAL_DIR, "A00023.jpg"), "블랙자임+", "비건 복합 발효 효소"),
        (os.path.join(OFFICIAL_DIR, "A00201.jpg"), "웨이크 웨이브 핏", "9kcal 웰니스 밸런스 드링크"),
        (os.path.join(OFFICIAL_DIR, "A00115.jpg"), "웨이크 이뮨", "매일의 면역 밸런스 케어"),
    ],
    (16, 15, 14),
)

build_product_board(
    "s07_beauty_products.jpg",
    "WAKE KOREA · WAYXEL BEAUTY & BESTSELLERS",
    "자연주의 바이오 사이언스 · 뷰티 & 베스트셀러",
    [
        (os.path.join(OFFICIAL_DIR, "A00164.jpg"), "웨이셀 배리어 리페어 크림", "Phyto VENO PDRN 장벽 케어"),
        (os.path.join(OFFICIAL_DIR, "A00165.jpg"), "웨이셀 시그널 부스터", "3중 히알루론산 수분 광채"),
        (os.path.join(OFFICIAL_DIR, "A00163.jpg"), "웨이셀 코어 액티브 세럼", "탄력 집중 액티브 세럼"),
        (os.path.join(OFFICIAL_DIR, "A00114.jpg"), "웨이크 파워", "활력 에너지 부스트"),
    ],
    (20, 17, 24),
)

# 3. Also prepare a crisp cropped showcase from the live captured homepage Bestseller section!
hp = Image.open(os.path.join(SRC, "home_products.jpg")).convert("RGB")
# Crop the clean white Bestseller row (y=360..920) and frame it onto a 2160x675 dark gold luxury LED stage
hp_crop = hp.crop((240, 355, 1680, 915))
hp_stage = Image.new("RGB", (KB_W, KB_H), (18, 16, 15))
hp_crop.thumbnail((1820, 560), Image.Resampling.LANCZOS)
hp_stage.paste(hp_crop, ((KB_W - hp_crop.width) // 2, (KB_H - hp_crop.height) // 2))
hp_stage.save(os.path.join(SRC, "s08_home_bestsellers.jpg"), quality=94)

# 4. Render each Ken Burns clip cleanly with ffmpeg (30fps, 1920x600) + Chairman's Toast Video (1920x600 broadcast framing!)
clips_dir = os.path.join(SRC, "clips")
os.makedirs(clips_dir, exist_ok=True)

def run_ff(cmd):
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("FFMPEG ERR:", res.stderr[-1000:])
        raise RuntimeError("ffmpeg failed")

# Helper: smooth sub-pixel Ken Burns pan/zoom clip using high-res 2160x675 source
kb_defs = [
    ("c01.mp4", "s01_wayxel.jpg", 4.0, "zoom_in"),
    ("c02.mp4", "s02_campus.jpg", 4.0, "pan_right"),
    ("c03.mp4", "s03_snow.jpg", 3.6, "pan_left"),
    ("c04.mp4", "s04_cellar.jpg", 3.6, "zoom_in"),
    ("c05.mp4", "s05_footspa.jpg", 3.6, "pan_right"),
    ("c06.mp4", "s06_health_products.jpg", 4.4, "zoom_in"),
    ("c07.mp4", "s07_beauty_products.jpg", 4.4, "zoom_out"),
]

clip_paths = []
clip_durs = []
for cname, sfile, dur, mode in kb_defs:
    cpath = os.path.join(clips_dir, cname)
    src_path = os.path.join(SRC, sfile)
    frames = int(round(dur * 30))
    if mode == "zoom_in":
        zp = f"zoompan=z='1.0+0.08*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps=30"
    elif mode == "zoom_out":
        zp = f"zoompan=z='1.08-0.08*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps=30"
    elif mode == "pan_right":
        zp = f"zoompan=z='1.09':x='(iw-iw/zoom)*on/{frames}':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps=30"
    else:
        zp = f"zoompan=z='1.09':x='(iw-iw/zoom)*(1-on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps=30"

    run_ff([
        "ffmpeg", "-y", "-i", src_path,
        "-f", "lavfi", "-t", str(dur), "-i", "anullsrc=r=44100:cl=stereo",
        "-vf", f"{zp},format=yuv420p",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
        "-c:a", "aac", "-ar", "44100", "-ac", "2", "-shortest",
        cpath,
    ])
    clip_paths.append(cpath)
    clip_durs.append(dur)
    print("Rendered clip:", cname)

# 5. Prepare final climax clip: Chairman's New Year Greeting Toast Video (gallery-toast.mp4) in broadcast 1920x600 LED framing!
#    Blurred matching full-width background + crisp uncropped 1066x600 center 16:9 video + subtle gold vertical divider bars!
toast_clip = os.path.join(clips_dir, "c08_toast.mp4")
fc_toast = (
    f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
    f"gblur=sigma=28,eq=brightness=-0.18:saturation=0.9[bg];"
    f"[0:v]scale=1066:{H}:force_original_aspect_ratio=decrease,pad=1066:{H}:(ow-iw)/2:(oh-ih)/2[fg];"
    f"[bg][fg]overlay=(W-w)/2:0,"
    f"drawbox=x=425:y=0:w=2:h={H}:color=0xe4c382@0.7:t=fill,"
    f"drawbox=x=1493:y=0:w=2:h={H}:color=0xe4c382@0.7:t=fill,"
    f"format=yuv420p[vout]"
)
run_ff([
    "ffmpeg", "-y", "-i", TOAST_VID,
    "-filter_complex", fc_toast,
    "-map", "[vout]", "-map", "0:a?",
    "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    toast_clip,
])
clip_paths.append(toast_clip)
clip_durs.append(26.0)
print("Rendered Chairman Toast clip: c08_toast.mp4")

# 6. Chain ALL 8 clips together with silky 0.6s cross-dissolves (xfade + acrossfade) into public/video/academy_stage.mp4!
inputs = []
for p in clip_paths:
    inputs += ["-i", p]

xfade_d = 0.6
v_filters = []
a_filters = []
offset = clip_durs[0] - xfade_d
prev_v = "0:v"
prev_a = "0:a"
for idx in range(1, len(clip_paths)):
    out_v = f"v{idx}" if idx < len(clip_paths) - 1 else "vfinal"
    out_a = f"a{idx}" if idx < len(clip_paths) - 1 else "afinal"
    v_filters.append(f"[{prev_v}][{idx}:v]xfade=transition=fade:duration={xfade_d}:offset={offset:.3f}[{out_v}]")
    a_filters.append(f"[{prev_a}][{idx}:a]acrossfade=d={xfade_d}[{out_a}]")
    prev_v = out_v
    prev_a = out_a
    offset += clip_durs[idx] - xfade_d

full_fc = ";".join(v_filters + a_filters)
run_ff([
    "ffmpeg", "-y", *inputs,
    "-filter_complex", full_fc,
    "-map", "[vfinal]", "-map", "[afinal]",
    "-c:v", "libx264", "-profile:v", "high", "-level", "4.1",
    "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "20",
    "-movflags", "+faststart",
    "-c:a", "aac", "-b:a", "128k",
    OUT_VID,
])
print("BUILT FINAL ACADEMY STAGE VIDEO:", OUT_VID, os.path.getsize(OUT_VID), "bytes")
