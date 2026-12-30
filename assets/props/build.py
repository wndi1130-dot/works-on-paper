# rust-exception: platform. Drives Blender, whose scripts are Python.
"""Renders every prop from nothing.

    python assets/props/build.py                      everything
    python assets/props/build.py letter-w magnet-red  only these
    python assets/props/build.py --finish             only the pictures, from renders already made

Needs Blender 4.5, and Python with numpy, scipy, shapely, pillow, fonttools, brotli. Work files go to
PROPS_WORK, or to a folder in the system's temporary folder.
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True
import publish  # noqa: E402
import shapes  # noqa: E402

ROOT = HERE.parent.parent
WORK = Path(os.environ.get("PROPS_WORK") or Path(tempfile.gettempdir()) / "works-on-paper-props")
BLENDER = os.environ.get("BLENDER", r"C:\Program Files\Blender Foundation\Blender 4.5\blender.exe")
SET = json.loads((HERE / "set.json").read_text(encoding="utf-8"))
PIECES = [f"letter-{i['id']}" for i in SET["letters"]] + [
    "magnet-red", "magnet-black", "magnet-steel", "magnet-pizza", "phone", "sticky", "receipt", "paper-shadow", "door"]


def font():
    """Fredoka (OFL) is shipped as woff2 by @fontsource; FreeType in Blender and our own reader want it plain."""
    from fontTools.ttLib import TTFont
    out = WORK / "fredoka-600.ttf"
    if not out.exists():
        f = TTFont(ROOT / "node_modules/@fontsource/fredoka/files/fredoka-latin-600-normal.woff2")
        f.flavor = None
        f.save(out)
    return out


def scratches(size=1024, seed=4):
    """Hair scratches and scuffs from years on a door, as a tile of values 0..1."""
    import cv2
    rng = np.random.default_rng(seed)
    big = np.zeros((size * 2, size * 2), np.float32)
    n = size * 2
    for _ in range(210):
        p = rng.uniform(0, n, 2)
        t, length = rng.uniform(0, 2 * np.pi), rng.exponential(60) + 12
        bend = rng.normal(0, 0.16)
        steps = np.linspace(0, 1, 24)
        path = np.stack([p[0] + length * steps * np.cos(t + bend * steps), p[1] + length * steps * np.sin(t + bend * steps)], 1)
        layer = np.zeros_like(big)
        cv2.polylines(layer, [np.round(path * 16).astype(np.int32)], False, float(rng.uniform(0.10, 0.55)), int(rng.choice([1, 1, 1, 2])), cv2.LINE_AA, 4)
        big = np.maximum(big, layer)
    for _ in range(26):                                             # places that rubbed against something
        c = rng.uniform(0, n, 2)
        t = rng.uniform(0, np.pi)
        for _ in range(int(rng.integers(5, 14))):
            q = c + rng.normal(0, 16, 2)
            half = rng.uniform(8, 34)
            d = np.array([np.cos(t), np.sin(t)]) * half
            cv2.line(big, tuple(np.round((q - d) * 16).astype(int).tolist()), tuple(np.round((q + d) * 16).astype(int).tolist()), float(rng.uniform(0.1, 0.4)), 1, cv2.LINE_AA, 4)
    np.save(WORK / "scratches.npy", cv2.resize(big, (size, size), interpolation=cv2.INTER_AREA))


def main(argv):
    WORK.mkdir(parents=True, exist_ok=True)
    wanted = [a for a in argv if not a.startswith("--")] or PIECES
    unknown = [w for w in wanted if w not in PIECES]
    if unknown:
        raise SystemExit(f"unknown pieces {unknown}; choose from {PIECES}")
    if "--finish" not in argv:
        scratches()
        shapes.build(WORK, SET["letters"], font(), only=set(wanted))
        subprocess.run([BLENDER, "-b", "--factory-startup", "--python-exit-code", "1", "-t", "6",
                        "-P", str(HERE / "render.py"), "--", str(WORK), *wanted], check=True, stdout=None if "--loud" in argv else subprocess.DEVNULL)
    publish.publish(WORK, ROOT / "site/ui/props", SET)


if __name__ == "__main__":
    main(sys.argv[1:])
