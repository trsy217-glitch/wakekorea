import json
import math
import os
import subprocess
import wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

WINE_REAL = r"C:\Users\이소영\OneDrive\바탕 화면\winekorea\gallery-video\real"
WINE_GEMINI_AUDIO = r"C:\Users\이소영\OneDrive\바탕 화면\winekorea\gallery-video\audio\gemini"
SCRATCH = r"C:\Users\이소영\.gemini\antigravity\brain\15ef3395-0f4c-485e-91ca-e0a84341e5c4\scratch\academy_src"
WAKE_DIR = os.path.join(SCRATCH, "wake_toast")
CLIPS_DIR = os.path.join(SCRATCH, "clips")
OUT_VID = r"c:\Users\이소영\웨이크코리아\wake-web3d\public\video\academy_stage.mp4"

os.makedirs(WAKE_DIR, exist_ok=True)


def run_ff(cmd):
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("FFMPEG ERROR:", res.stderr[-1200:])
        raise RuntimeError("ffmpeg failed")


# ------------------------------------------------------------------
# 1. MIX NEW WAKE KOREA CHAIRMAN TOAST SOUNDTRACK (48kHz, 26.0s)
# ------------------------------------------------------------------
SR, TOTAL = 48000, 26.0
rng = np.random.default_rng(11)


def load_wav_48k(path):
    tmp = os.path.join(WAKE_DIR, os.path.basename(path) + ".48k.wav")
    run_ff(["ffmpeg", "-y", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-sample_fmt", "s16", tmp])
    with wave.open(tmp, "rb") as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0


def bandpass(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1.0 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


N = int(SR * TOTAL)
voice = np.zeros(N, np.float32)
fx = np.zeros(N, np.float32)


def put(buf, x, at, gain=1.0):
    i = int(at * SR)
    n = min(len(x), N - i)
    if n > 0:
        buf[i : i + n] += x[:n] * gain


# New Chairman WAKE Korea voice + original 4 warm guest "감사합니다!" voices
put(voice, load_wav_48k(os.path.join(WAKE_DIR, "chairman_wake.wav")), 11.4, 1.12)
for name, at, gn in [
    ("thanks_f1", 16.70, 0.85),
    ("thanks_m1", 16.80, 0.85),
    ("thanks_f2", 16.92, 0.80),
    ("thanks_m2", 17.02, 0.80),
]:
    put(voice, load_wav_48k(os.path.join(WINE_GEMINI_AUDIO, name + ".wav")), at, gn)

pk = float(np.abs(voice).max())
if pk > 1e-6:
    voice *= 0.94 / pk


def pour():
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    x = bandpass(rng.standard_normal(n), 300, 1600) * (
        0.55 + 0.45 * np.sin(2 * np.pi * 10 * t + 3 * np.sin(2 * np.pi * 2.1 * t))
    )
    env = np.minimum(1, t / 0.15) * np.minimum(1, (t[-1] - t) / 0.3)
    return (x / (np.abs(x).max() + 1e-6) * env * 0.22).astype(np.float32)


for at in [3.5, 6.1, 8.7]:
    put(fx, pour(), at)


def clink():
    n = int(2.0 * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for dt, parts, dec in [
        (0, [(2650, 0.5), (3970, 0.35), (5310, 0.25), (6880, 0.15), (8420, 0.08)], 4.6),
        (0.04, [(2780, 0.4), (4150, 0.3), (5560, 0.2), (7120, 0.1)], 5.0),
        (0.085, [(2560, 0.3), (3820, 0.22), (5150, 0.14)], 5.4),
    ]:
        tt = np.clip(t - dt, 0, None)
        m = t >= dt
        for f, a in parts:
            x += m * a * np.sin(2 * np.pi * f * tt) * np.exp(-dec * tt * (1 + f / 9000))
        x += m * np.exp(-tt * 420) * rng.standard_normal(n) * 0.14
    e = int(0.03 * SR)
    y = x.copy()
    y[e:] += x[:-e] * 0.3
    return (y / np.abs(y).max() * 0.7).astype(np.float32)


put(fx, clink(), 19.55)


def note(f, dur, amp):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = sum(a * np.sin(2 * np.pi * f * h * t) for h, a in [(1, 1), (2, 0.45), (3, 0.2), (4, 0.1)])
    env = np.minimum(1, t / 0.02) * np.exp(-t * 1.1)
    return (y * env * amp).astype(np.float32)


music = np.zeros(N, np.float32)
chords = [
    [261.6, 329.6, 392.0],
    [220.0, 261.6, 329.6],
    [174.6, 220.0, 261.6],
    [196.0, 246.9, 293.7],
]
bar = 2.4
for k in range(int(TOTAL / bar) + 1):
    ch = chords[k % 4]
    at = k * bar
    for j, f in enumerate(ch):
        put(music, note(f, 3.2, 0.05), at + j * 0.06)
    put(music, note(ch[0] / 2, 3.2, 0.06), at)
    for j, f in enumerate([ch[2] * 2, ch[1] * 2, ch[0] * 2]):
        put(music, note(f, 1.6, 0.025), at + 1.2 + j * 0.2)

# Instant O(N) box-filter envelope via cumsum (identical to 0.25s moving average, 100,000x faster than np.convolve!)
win = int(0.25 * SR)
cs = np.concatenate([[0.0], np.cumsum(np.abs(voice), dtype=np.float64)])
half = win // 2
idx = np.arange(N)
lo_i = np.clip(idx - half, 0, N)
hi_i = np.clip(idx + win - half, 0, N)
env = ((cs[hi_i] - cs[lo_i]) / np.maximum(1, hi_i - lo_i)).astype(np.float32)
duck = 1.0 - 0.68 * np.clip(env / (float(env.max()) + 1e-6) * 3.0, 0, 1)
music *= duck.astype(np.float32)
music[: int(0.8 * SR)] *= np.linspace(0, 1, int(0.8 * SR))

out = voice * 1.15 + fx * 0.92 + music * 0.85
fo = int(1.6 * SR)
out[-fo:] *= np.linspace(1, 0, fo)
out = out / max(1.0, float(np.abs(out).max()) / 0.96)
st = np.stack([out, out], axis=1)

mix_raw = os.path.join(WAKE_DIR, "mix_wake_raw.wav")
mix_boosted = os.path.join(WAKE_DIR, "mix_wake.wav")
with wave.open(mix_raw, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((st * 32767).astype(np.int16).tobytes())

# Broadcast clarity boost (+6.5 dB with smooth limiter) matching auditorium speaker loudness!
run_ff([
    "ffmpeg", "-y", "-v", "error", "-i", mix_raw,
    "-af", "volume=6.5dB,alimiter=limit=0.96:attack=5:release=60",
    "-ar", "44100", "-ac", "2", mix_boosted,
])
print("Built boosted mix_wake.wav!", flush=True)


# ------------------------------------------------------------------
# 2. RENDER EXACT 26.0s PHOTOREAL CHAIRMAN TOAST FILM (1280x720, 30fps)
#    WITH UPDATED SUBTITLE & WAKE KOREA END CARD
# ------------------------------------------------------------------
with open(os.path.join(WINE_REAL, "timeline.json"), "r", encoding="utf-8") as f:
    T = json.load(f)

SUBS = [
    (11.5, 16.25, "회장님", "“2027년에도, 웨이크코리아와 함께 성공하세요!”"),
    (16.7, 18.95, "모두", "“감사합니다!”"),
]

VW, VH = 1280, 720
FPS = 30
TOTAL_FRAMES = int(round(T["total"] * FPS))

shot_imgs = [Image.open(os.path.join(WINE_REAL, s["file"])).convert("RGB") for s in T["shots"]]


def get_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


FONT_KR_BOLD = get_font([r"C:\Windows\Fonts\malgunbd.ttf", r"C:\Windows\Fonts\NotoSansKR-Bold.ttf"], 30)
FONT_KR_WHO = get_font([r"C:\Windows\Fonts\malgunbd.ttf"], 18)
FONT_TITLE_SERIF = get_font([r"C:\Windows\Fonts\georgiab.ttf", r"C:\Windows\Fonts\timesbd.ttf"], 64)
FONT_TITLE_SUB = get_font([r"C:\Windows\Fonts\malgunbd.ttf"], 26)


def ease(x):
    return 2 * x * x if x < 0.5 else 1 - ((-2 * x + 2) ** 2) / 2


def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def lerp(a, b, k):
    return a + (b - a) * k


# Precompute static vignette mask (uint8 alpha) & top title gradient mask for blazing-fast rendering
yy, xx = np.mgrid[0:VH, 0:VW].astype(np.float32)
dist = np.hypot((xx - VW * 0.5), (yy - VH * 0.48))
r0, r1 = VH * 0.45, VW * 0.72
vig = np.clip((dist - r0) / (r1 - r0), 0.0, 1.0) * 0.5
vig_mul = (1.0 - vig)[..., None]

# Pre-render subtitle cards & end title card as crisp RGBA overlays!
def make_sub_overlay(who: str, line: str) -> Image.Image:
    ov = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    wb = d.textbbox((0, 0), who, font=FONT_KR_WHO)
    lb = d.textbbox((0, 0), line, font=FONT_KR_BOLD)
    ww, wh = wb[2] - wb[0], wb[3] - wb[1]
    lw, lh = lb[2] - lb[0], lb[3] - lb[1]
    pad_x, pad_y = 32, 16
    gap = 8
    box_w = max(ww, lw) + pad_x * 2
    box_h = wh + gap + lh + pad_y * 2
    bx0 = (VW - box_w) // 2
    by1 = int(VH * 0.93)
    by0 = by1 - box_h
    d.rounded_rectangle((bx0, by0, bx0 + box_w, by1), radius=14, fill=(10, 4, 6, 178))
    # Speaker label (warm gold)
    d.text((VW // 2 - ww // 2 - wb[0], by0 + pad_y - wb[1]), who, font=FONT_KR_WHO, fill=(230, 207, 152, 255))
    # Subtle drop shadow + crisp white main line
    lx = VW // 2 - lw // 2 - lb[0]
    ly = by0 + pad_y + wh + gap - lb[1]
    d.text((lx, ly + 2), line, font=FONT_KR_BOLD, fill=(0, 0, 0, 140))
    d.text((lx, ly), line, font=FONT_KR_BOLD, fill=(255, 255, 255, 255))
    return ov


def make_title_overlay() -> Image.Image:
    ov = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    # Dark top gradient behind title
    for y in range(int(VH * 0.5)):
        a = int(round(255 * 0.70 * (1.0 - y / (VH * 0.5))))
        d.line([(0, y), (VW, y)], fill=(8, 3, 5, a))

    t1 = "WAKE Korea"
    t2 = "웨이크코리아 · 2027 · 함께 성공하는 한 해"
    b1 = d.textbbox((0, 0), t1, font=FONT_TITLE_SERIF)
    w1, h1 = b1[2] - b1[0], b1[3] - b1[1]
    y1 = int(VH * 0.09)
    x1 = VW // 2 - w1 // 2 - b1[0]
    d.text((x1, y1 + 3 - b1[1]), t1, font=FONT_TITLE_SERIF, fill=(0, 0, 0, 150))
    d.text((x1, y1 - b1[1]), t1, font=FONT_TITLE_SERIF, fill=(247, 241, 232, 255))

    line_y = y1 + h1 + 24
    lw = int(VW * 0.26)
    d.rectangle((VW // 2 - lw // 2, line_y, VW // 2 + lw // 2, line_y + 2), fill=(201, 164, 92, 255))

    b2 = d.textbbox((0, 0), t2, font=FONT_TITLE_SUB)
    w2 = b2[2] - b2[0]
    x2 = VW // 2 - w2 // 2 - b2[0]
    y2 = line_y + 20 - b2[1]
    d.text((x2, y2 + 2), t2, font=FONT_TITLE_SUB, fill=(0, 0, 0, 140))
    d.text((x2, y2), t2, font=FONT_TITLE_SUB, fill=(230, 207, 152, 255))
    return ov


sub_overlays = [(s[0], s[1], make_sub_overlay(s[2], s[3])) for s in SUBS]
title_overlay = make_title_overlay()


def render_shot(im: Image.Image, s: dict, t: float) -> np.ndarray:
    k = ease(clamp01((t - s["start"]) / (s["end"] - s["start"] + T["fade"])))
    z = lerp(s["z"][0], s["z"][1], k)
    punch = 0.0
    if "punch" in s:
        d = t - s["punch"]
        if 0.0 < d < 0.5:
            punch = math.sin(d / 0.5 * math.pi) * 0.025
    cx = lerp(s["from"][0], s["to"][0], k)
    cy = lerp(s["from"][1], s["to"][1], k)
    iw, ih = im.size
    base = max(VW / iw, VH / ih) * (z + punch)
    dw, dh = iw * base, ih * base
    x = min(0.0, max(VW - dw, VW / 2 - cx * dw))
    y = min(0.0, max(VH - dh, VH / 2 - cy * dh))
    # Crop exact source sub-rectangle and resize smoothly to VW x VH (fast & sub-pixel crisp!)
    sx0 = -x / base
    sy0 = -y / base
    sx1 = (VW - x) / base
    sy1 = (VH - y) / base
    cropped = im.transform((VW, VH), Image.Transform.EXTENT, (sx0, sy0, sx1, sy1), resample=Image.Resampling.BILINEAR)
    return np.asarray(cropped, dtype=np.float32)


toast_16x9 = os.path.join(WAKE_DIR, "wake_toast_16x9.mp4")
proc = subprocess.Popen(
    [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{VW}x{VH}", "-r", str(FPS), "-i", "pipe:0",
        "-i", mix_boosted,
        "-map", "0:v", "-map", "1:a",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-shortest",
        toast_16x9,
    ],
    stdin=subprocess.PIPE,
)

for fidx in range(TOTAL_FRAMES):
    t = fidx / FPS
    buf = np.zeros((VH, VW, 3), dtype=np.float32)
    for idx, s in enumerate(T["shots"]):
        if t < s["start"] - T["fade"] or t > s["end"] + T["fade"]:
            continue
        a_in = clamp01((t - (s["start"] - T["fade"])) / T["fade"])
        a_out = 1.0 if idx == len(T["shots"]) - 1 else clamp01((s["end"] + T["fade"] - t) / T["fade"])
        alpha = clamp01(t / 0.6) if idx == 0 else a_in * a_out
        if alpha <= 0.001:
            continue
        layer = render_shot(shot_imgs[idx], s, t)
        buf = buf * (1.0 - alpha) + layer * alpha

    # Subtle warm light leak + vignette (fast uint8/float blend)
    lx = VW * (0.15 + 0.7 * ((t * 0.03) % 1.0))
    dx = xx - lx
    dy = yy - VH * 0.2
    la = np.clip(1.0 - np.sqrt(dx * dx + dy * dy) / (VW * 0.55), 0.0, 1.0) * 0.10
    buf = buf * (1.0 - la[..., None]) + np.array([255.0, 190.0, 120.0], dtype=np.float32) * la[..., None]
    buf *= vig_mul

    if fidx % 150 == 0:
        print(f"Rendering frame {fidx}/{TOTAL_FRAMES}...", flush=True)

    # End title card (24.0s .. 26.0s)
    tk = clamp01((t - T["title"]) / 1.0)
    fo = clamp01((t - (T["total"] - 0.8)) / 0.8)

    frame_rgb = Image.fromarray(np.clip(buf, 0, 255).astype(np.uint8), mode="RGB")

    # Active subtitle overlay
    for s0, s1, sov in sub_overlays:
        if s0 <= t < s1:
            sa = min(1.0, (t - s0) * 5.0, (s1 - t) * 5.0)
            if sa > 0.01:
                if sa < 0.99:
                    r, g, b, a = sov.split()
                    a = a.point(lambda p: int(p * sa))
                    ov_f = Image.merge("RGBA", (r, g, b, a))
                else:
                    ov_f = sov
                frame_rgb.paste(ov_f, (0, 0), ov_f)
            break

    # End title overlay
    title_alpha = tk * (1.0 - fo)
    if title_alpha > 0.01:
        r, g, b, a = title_overlay.split()
        a = a.point(lambda p: int(p * title_alpha))
        ov_t = Image.merge("RGBA", (r, g, b, a))
        frame_rgb.paste(ov_t, (0, 0), ov_t)

    # Final fade to black
    if fo > 0.005:
        arr = np.asarray(frame_rgb, dtype=np.float32) * (1.0 - fo)
        proc.stdin.write(np.clip(arr, 0, 255).astype(np.uint8).tobytes())
    else:
        proc.stdin.write(frame_rgb.tobytes())

proc.stdin.close()
if proc.wait() != 0:
    raise RuntimeError("toast_16x9 ffmpeg pipe failed")
print("Rendered wake_toast_16x9.mp4!", os.path.getsize(toast_16x9))


# ------------------------------------------------------------------
# 3. FRAME INTO 1920x600 ULTRA-WIDE LED BROADCAST CLIP + MERGE WITH c01..c07 -> 1280x400 academy_stage.mp4!
# ------------------------------------------------------------------
W, H = 1920, 600
c08_wake = os.path.join(CLIPS_DIR, "c08_toast_wake.mp4")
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
    "ffmpeg", "-y", "-i", toast_16x9,
    "-filter_complex", fc_toast,
    "-map", "[vout]", "-map", "0:a",
    "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
    "-c:a", "aac", "-ar", "44100", "-ac", "2", "-b:a", "128k",
    c08_wake,
])
print("Rendered c08_toast_wake.mp4!")

clip_paths = [os.path.join(CLIPS_DIR, f"c0{i}.mp4") for i in range(1, 8)] + [c08_wake]
clip_durs = [4.0, 4.0, 3.6, 3.6, 3.6, 4.4, 4.4, 26.0]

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
    out_v = f"v{idx}" if idx < len(clip_paths) - 1 else "vmerged"
    out_a = f"a{idx}" if idx < len(clip_paths) - 1 else "afinal"
    v_filters.append(f"[{prev_v}][{idx}:v]xfade=transition=fade:duration={xfade_d}:offset={offset:.3f}[{out_v}]")
    a_filters.append(f"[{prev_a}][{idx}:a]acrossfade=d={xfade_d}[{out_a}]")
    prev_v = out_v
    prev_a = out_a
    offset += clip_durs[idx] - xfade_d

v_filters.append("[vmerged]scale=1280:400,format=yuv420p[vfinal]")
full_fc = ";".join(v_filters + a_filters)

run_ff([
    "ffmpeg", "-y", *inputs,
    "-filter_complex", full_fc,
    "-map", "[vfinal]", "-map", "[afinal]",
    "-c:v", "libx264", "-profile:v", "main", "-level", "4.0",
    "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "21",
    "-movflags", "+faststart",
    "-c:a", "aac", "-b:a", "128k",
    OUT_VID,
])
print("REBUILT FINAL academy_stage.mp4:", OUT_VID, os.path.getsize(OUT_VID), "bytes")
