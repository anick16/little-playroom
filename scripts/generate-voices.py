#!/usr/bin/env python3
"""Generate static cheerful storybook MP3 clips for Little Playroom prompts.

Usage:
  python3 scripts/generate-voices.py          # generate only missing/changed clips
  python3 scripts/generate-voices.py --force  # regenerate all clips

Requires:
  pip install edge-tts
  node (to extract registered Playroom voice lines accurately from index.html)
"""

import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "audio" / "en"
PACK_JS = OUT_DIR / "pack.js"
VOICE = "en-US-AnaNeural"
RATE = "-3%"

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
const html = fs.readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
for (const s of scripts) {
  if (s.startsWith('audio/')) continue;
  vm.runInContext(fs.readFileSync(s, 'utf8'), ctx, { filename: s });
  if (s === 'shared/audio.js') {
    const orig = ctx.Playroom.audio.registerGroup;
    ctx.Playroom.audio.registerGroup = function(id, title, prefix, lines) {
      for (const k of Object.keys(lines)) registered[prefix + k] = lines[k];
      return orig.apply(this, arguments);
    };
  }
}
process.stdout.write(JSON.stringify(registered));
"""


def key_to_slug(full_key: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]", "_", full_key.replace(":", "__"))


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
    "num:40": "forty",
    "num:50": "fifty",
    "num:60": "sixty",
    "op:plus": "plus",
    "op:minus": "minus",
    "op:equals": "equals",
    "op:makes": "makes",
    "op:now": "Now",
    "op:smaller_hop": "Try a smaller hop to stay on the lily pads!",
    "op:skip_2": "Skip count by twos!",
    "op:skip_3": "Skip count by threes!",
    "op:skip_5": "Skip count by fives!",
    "op:skip_10": "Skip count by tens!",
}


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


async def synth_one(sem: asyncio.Semaphore, full_key: str, text: str, force: bool, prev_pack: dict[str, str]):
    slug = key_to_slug(full_key)
    out_path = OUT_DIR / f"{slug}.mp3"
    if not force and out_path.exists() and out_path.stat().st_size > 500 and prev_pack.get(full_key) == text:
        return False
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, voice=VOICE, rate=RATE)
                await comm.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 500:
                    return True
            except Exception as exc:
                if attempt == 2:
                    raise RuntimeError(f"Failed to synthesize {full_key}: {exc}") from exc
                await asyncio.sleep(0.8 * (attempt + 1))
    return False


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


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="Regenerate all MP3 files")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    lines = extract_lines()
    prev_pack = load_existing_pack()
    print(f"Found {len(lines)} prompt lines. Using voice {VOICE} ({RATE}).")

    sem = asyncio.Semaphore(6)
    tasks = [synth_one(sem, k, v, args.force, prev_pack) for k, v in lines.items()]
    results = await asyncio.gather(*tasks)
    generated = sum(1 for r in results if r)

    # Remove orphaned mp3s no longer in lines
    valid_files = {f"{key_to_slug(k)}.mp3" for k in lines}
    removed = 0
    for f in OUT_DIR.glob("*.mp3"):
        if f.name not in valid_files:
            f.unlink()
            removed += 1

    # Write lightweight manifest JS (zero-build plain script)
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
    asyncio.run(main())
