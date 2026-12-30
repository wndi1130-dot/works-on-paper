// The type: a zero that nobody can misread, and few enough bytes for a phone on a weak signal.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const site = (p) => fileURLToPath(new URL(`../../site/${p}`, import.meta.url));
const FONTS = ["atkinson-next.woff2", "atkinson-mono-400.woff2", "atkinson-mono-700.woff2"];

test("no zero has a bar through it, and a page in one language needs at most 160 KB of type", () => {
  // rust-exception: platform. fontTools exists only in Python.
  const zeros = JSON.parse(execFileSync("python", ["-c", `
import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
out = []
for f in sys.argv[1:]:
    t = TTFont(f); names = {t.getBestCmap()[0x30]} | {n for n in t.getGlyphOrder() if n.startswith("zero")}
    for w in ([400, 600, 700, 800] if "fvar" in t else [None]):
        gs = t.getGlyphSet(location={"wght": w} if w else None)
        for n in names:
            p = DecomposingRecordingPen(gs); gs[n].draw(p); out.append([f, n, w, sum(op == "moveTo" for op, _ in p.value)])
print(json.dumps(out))`, ...FONTS.map((f) => site(`fonts/${f}`))], { encoding: "utf8" }));
  assert.ok(zeros.length >= 6);
  for (const [file, name, weight, contours] of zeros) assert.equal(contours, 2, `${file} ${name} ${weight}: one outline and one clean counter`);
  const css = readFileSync(site("ui/fonts.css"), "utf8");
  assert.ok(!/family: "Atkinson/.test(css), "a changed typeface does not carry the old name");
  const kb = (f) => statSync(site(`fonts/${f}`)).size / 1000;
  for (const f of ["noto-hangul", "noto-han", "noto-cyrillic", "noto-vietnamese"]) assert.ok(kb("atkinson-next.woff2") + kb(`${f}.woff2`) <= 160, f);
});
