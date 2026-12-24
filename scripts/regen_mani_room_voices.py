"""Regenerate Mani's wellness + gallery narration (same voices as generate_mani_audio.py), text taken from content.ts."""
import asyncio
import os
import re
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "public", "audio", "mani")
CONTENT = os.path.join(ROOT, "src", "data", "content.ts")

VOICES = {
    "ko": ("ko-KR-SunHiNeural", "+5%", "+18Hz"),
    "en": ("en-US-AnaNeural", "+5%", "+10Hz"),
    "ja": ("ja-JP-NanamiNeural", "+5%", "+15Hz"),
    "zh-TW": ("zh-TW-HsiaoChenNeural", "+5%", "+15Hz"),
}
KEYS = ["wellness", "gallery"]


def extract_scripts():
    src = open(CONTENT, encoding="utf-8").read()
    out = {}
    blocks = re.split(r"\n  (ko|en|ja|'zh-TW'): \{", src)
    for i in range(1, len(blocks), 2):
        lang = blocks[i].strip("'")
        body = blocks[i + 1]
        rs = body[body.index("roomScript: {"):]
        out[lang] = {}
        for key in KEYS:
            m = re.search(rf"\n\s+{key}:\s*\n?\s*'((?:[^'\\]|\\.)*)'", rs)
            text = m.group(1).replace("·", " ").replace("’", "'")
            out[lang][key] = text
    return out


async def main():
    scripts = extract_scripts()
    for lang, items in scripts.items():
        voice, rate, pitch = VOICES[lang]
        folder = os.path.join(OUT_DIR, lang)
        os.makedirs(folder, exist_ok=True)
        for key, text in items.items():
            path = os.path.join(folder, f"{key}.mp3")
            await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(path)
            print("OK", lang, key, os.path.getsize(path), text[:40])


if __name__ == "__main__":
    asyncio.run(main())
