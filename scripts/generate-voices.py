#!/usr/bin/env python3
"""Generate static, silence-trimmed MP3 voice clips for Little Playroom using Kokoro-82M (Apache-2.0).

Usage:
  python3 scripts/generate-voices.py          # generate only missing/changed clips
  python3 scripts/generate-voices.py --force  # regenerate all clips

Dependencies (build-time only; deployed app is 100% static HTML/JS/MP3):
  pip install kokoro-onnx numpy
  sudo apt-get install ffmpeg
  node (to extract registered Playroom voice lines from play/index.html)

Model weights & voice vectors (cached outside the repo in ~/.cache/kokoro-onnx):
  hexgrad/Kokoro-82M (Apache-2.0) via thewh1teagle/kokoro-onnx releases.
"""

import argparse
import json
import os
import re
import subprocess
import urllib.request
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "audio" / "en"
PACK_JS = OUT_DIR / "pack.js"
CACHE_DIR = Path(os.environ.get("KOKORO_CACHE_DIR", Path.home() / ".cache" / "kokoro-onnx"))
MODEL_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"
VOICES_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin"

VOICE = "af_heart"
SPEED = 0.96

EXTRACT_JS = r"""
const fs = require('fs');
const vm = require('vm');
const registered = {};
const ctx = {
  window: null,
  document: {
    getElementById: () => null,
    querySelector: () => null,
    addEventListener: () => {},
    documentElement: { style: {} },
    body: { style: {} }
  },
  navigator: {},
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {},
  setTimeout, clearTimeout,
  console, Math, Date, JSON, Array, Object, Set, Map, RegExp, String, Number, Boolean, Error, Promise
};
ctx.window = ctx;
vm.createContext(ctx);
const html = fs.readFileSync('play/index.html', 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1].replace(/^\.\.\//, ''));
function run(s) {
  if (s.startsWith('audio/')) return;
  vm.runInContext(fs.readFileSync(s, 'utf8'), ctx, { filename: s });
  if (s === 'shared/audio.js') {
    const orig = ctx.Playroom.audio.registerGroup;
    ctx.Playroom.audio.registerGroup = function(id, title, prefix, lines) {
      for (const k of Object.keys(lines)) registered[prefix + k] = lines[k];
      return orig.apply(this, arguments);
    };
  }
}
scripts.forEach(run);
ctx.Playroom.gameScripts().forEach(run); // from games/list.js
ctx.Playroom.dashboard.refreshLines(); // adds each game's hubLines
if (ctx.Playroom && ctx.Playroom.rewards && ctx.Playroom.rewards.voiceLines) {
  Object.assign(registered, ctx.Playroom.rewards.voiceLines());
}
for (const g of ctx.Playroom.games) {
  if (g.extraVoiceLines) Object.assign(registered, g.extraVoiceLines());
}
process.stdout.write(JSON.stringify(registered));
"""

EXTRA_CLIPS = {
    "num:0": "zero",
    "num:1": "one",
    "num:2": "two",
    "num:3": "three",
    "num:4": "four",
    "num:5": "five",
    "num:6": "six",
    "num:7": "seven",
    "num:8": "eight",
    "num:9": "nine",
    "num:10": "ten",
    "num:11": "eleven",
    "num:12": "twelve",
    "num:13": "thirteen",
    "num:14": "fourteen",
    "num:15": "fifteen",
    "num:16": "sixteen",
    "num:17": "seventeen",
    "num:18": "eighteen",
    "num:19": "nineteen",
    "num:20": "twenty",
    "num:25": "twenty five",
    "num:30": "thirty",
    "num:35": "thirty five",
    "num:40": "forty",
    "num:45": "forty five",
    "num:50": "fifty",
    "num:55": "fifty five",
    "num:60": "sixty",
    "op:plus": "plus",
    "op:minus": "minus",
    "op:equals": "equals",
    "op:makes": "makes",
    "op:now": "Now",
    "op:oclock": "o'clock!",
    "op:oh_five": "oh five",
    "op:smaller_hop": "Try a smaller hop to stay on the lily pads!",
    "op:skip_2": "Skip count by twos!",
    "op:skip_3": "Skip count by threes!",
    "op:skip_5": "Skip count by fives!",
    "op:skip_10": "Skip count by tens!",
}


def key_to_slug(full_key: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]", "_", full_key.replace(":", "__"))


def extract_lines() -> dict[str, str]:
    res = subprocess.run(
        ["node", "-e", EXTRACT_JS],
        cwd=str(ROOT),
        check=True,
        capture_output=True,
        text=True,
    )
    lines = json.loads(res.stdout)
    lines.update(EXTRA_CLIPS)
    return lines


def ensure_models() -> tuple[Path, Path]:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    model_path = CACHE_DIR / "kokoro-v1.0.onnx"
    voices_path = CACHE_DIR / "voices-v1.0.bin"
    for path, url in [(model_path, MODEL_URL), (voices_path, VOICES_URL)]:
        if not path.exists() or path.stat().st_size < 100_000:
            print(f"Downloading {path.name}...")
            urllib.request.urlretrieve(url, str(path))
    return model_path, voices_path


def trim_silence(samples: np.ndarray, sr: int, tight: bool) -> np.ndarray:
    """Trim leading and trailing silence cleanly with short anti-click fades."""
    x = np.asarray(samples, dtype=np.float32)
    if x.ndim > 1:
        x = x.mean(axis=1)
    # Peak normalize gently so short words and full sentences have even volume
    peak = float(np.max(np.abs(x))) if x.size else 0.0
    if peak > 1e-4:
        x = x * (0.92 / peak)

    thresh = 0.015
    active = np.where(np.abs(x) > thresh)[0]
    if active.size == 0:
        return x

    lead_ms = 18 if tight else 30
    trail_ms = 45 if tight else 85
    start = max(0, int(active[0]) - int(sr * lead_ms / 1000))
    end = min(len(x), int(active[-1]) + int(sr * trail_ms / 1000))
    trimmed = x[start:end].copy()

    fade_n = min(int(sr * 0.010), len(trimmed) // 4)
    if fade_n > 1:
        ramp = np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
        trimmed[:fade_n] *= ramp
        trimmed[-fade_n:] *= ramp[::-1]
    return trimmed


def encode_mp3(samples: np.ndarray, sr: int, out_path: Path, bitrate: str = "48k"):
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "f32le",
        "-ar",
        str(sr),
        "-ac",
        "1",
        "-i",
        "pipe:0",
        "-codec:a",
        "libmp3lame",
        "-b:a",
        bitrate,
        str(out_path),
    ]
    subprocess.run(cmd, input=samples.astype("<f4").tobytes(), check=True)


def load_existing_pack() -> dict[str, str]:
    if not PACK_JS.exists():
        return {}
    raw = PACK_JS.read_text(encoding="utf-8")
    m = re.search(r"Playroom\.voicePack\s*=\s*(\{.*\});", raw, re.S)
    if not m:
        return {}
    try:
        return json.loads(m.group(1))
    except Exception:
        return {}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="Regenerate all MP3 files")
    parser.add_argument("--bitrate", default="48k", help="MP3 bitrate, e.g. 32k (default 48k)")
    parser.add_argument("--out-dir", default=None, help="Write clips and pack.js here instead of audio/en (e.g. a separate audio repo)")
    args = parser.parse_args()

    global OUT_DIR, PACK_JS
    if args.out_dir:
        OUT_DIR = Path(args.out_dir).resolve()
        PACK_JS = OUT_DIR / "pack.js"
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = extract_lines()
    prev_pack = load_existing_pack()
    model_path, voices_path = ensure_models()

    kokoro = Kokoro(str(model_path), str(voices_path))
    print(f"Found {len(lines)} prompt lines. Generating with Kokoro-82M ({VOICE}, Apache-2.0)...")

    generated = 0
    for full_key, text in lines.items():
        slug = key_to_slug(full_key)
        out_path = OUT_DIR / f"{slug}.mp3"
        if not args.force and out_path.exists() and out_path.stat().st_size > 500 and prev_pack.get(full_key) == text:
            continue
        is_short_token = full_key.startswith("num:") or full_key in ("op:plus", "op:minus", "op:equals", "op:makes", "op:now", "op:oclock", "op:oh_five")
        spd = 1.04 if is_short_token else SPEED
        samples, sr = kokoro.create(text, voice=VOICE, speed=spd, lang="en-us")
        trimmed = trim_silence(samples, sr, tight=is_short_token)
        encode_mp3(trimmed, sr, out_path, args.bitrate)
        generated += 1

    # Remove orphaned mp3s no longer in lines
    valid_files = {f"{key_to_slug(k)}.mp3" for k in lines}
    removed = 0
    for f in OUT_DIR.glob("*.mp3"):
        if f.name not in valid_files:
            f.unlink()
            removed += 1

    pack_body = (
        "(function(){\n"
        "'use strict';\n"
        "const Playroom = window.Playroom = window.Playroom || {};\n"
        f"Playroom.voicePack = {json.dumps(lines, ensure_ascii=False, indent=1)};\n"
        "})();\n"
    )
    PACK_JS.write_text(pack_body, encoding="utf-8")

    total_bytes = sum(f.stat().st_size for f in OUT_DIR.glob("*.mp3"))
    print(f"Generated {generated} clips, removed {removed} orphans. Total MP3 size: {total_bytes / 1024:.1f} KB ({total_bytes / (1024*1024):.2f} MB).")


if __name__ == "__main__":
    main()
