// Makes site/fonts/ and site/ui/fonts.css again from the @fontsource packages in node_modules.
//   node tools/fonts.mjs           write the files
//   node tools/fonts.mjs --check   only say which characters of the site are missing from them
// The Korean and Chinese files hold only the characters that the site can say, found by reading its own source files.
// Run it again when words change. Needs Python with fontTools and brotli.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const OUT = join(ROOT, "site", "fonts");
const PACKS = join(ROOT, "node_modules");
const SKIP = new Set(["runtime", "vendor", "fonts", "node_modules", "ink"]);
/** These hold patterns for what people type and examples for the model, in more scripts than the site ever shows. */
const NOT_SHOWN = new Set(["pointer.js", "local.js", "hear.js", "check.js", "numbers.js", "medicines.js", "recount.js", "sway.js", "gaps.js", "elsewhere.js", "ground.js", "reply.js", "foods.js", "names.js", "scale.js", "silent.js"]);
const notShown = (dir, name) => NOT_SHOWN.has(name) || (name === "look.js" && dir.endsWith("reader"));

const read = (dir) => existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
  if (f.isDirectory()) return SKIP.has(f.name) ? [] : read(join(dir, f.name));
  return [".js", ".mjs", ".json", ".html"].includes(extname(f.name)) && !notShown(dir, f.name) ? [readFileSync(join(dir, f.name), "utf8")] : [];
}) : [];

/** Every character of a script that the site's files hold. "\u" escapes are read too. */
function used(pattern) {
  const parts = read(join(ROOT, "site"));
  const text = parts.join("\n").replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  return [...new Set(text.match(pattern) || [])].filter((c) => c !== "\u9fff").sort(); // that one is only ever the end of a range
}
const span = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i));

const LATIN = [...span(0x20, 0x7e), ...span(0xa0, 0xff).filter((c) => c !== "\u00ad" && c !== "µ"), ..."–—‘’“”…•×−€™Œœı"];
const PLACES = {
  hangul: { chars: used(/[\u3131-\u318e\uac00-\ud7a3]/gu), range: "U+3131-318E, U+AC00-D7A3" },
  han: { chars: used(/[\u3001-\u301f\u4e00-\u9fff\uff01-\uff5e]/gu), range: "U+3001-301F, U+4E00-9FFF, U+FF01-FF5E" },
  cyrillic: { chars: [...span(0x410, 0x44f), "Ё", "ё", "№"], range: "U+0401, U+0410-044F, U+0451, U+2116" },
  // A Vietnamese word is set in one typeface, so this file has the plain letters as well.
  viet: { chars: [...span(0x20, 0x7e), ..."–—‘’“”…·°×ÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúýĂăĐđĨĩŨũƠơƯư", ...span(0x1ea0, 0x1ef9)], range: "U+0020-007E, U+00B0, U+00B7, U+00C0-00C3, U+00C8-00CA, U+00CC-00CD, U+00D2-00D5, U+00D7, U+00D9-00DA, U+00DD, U+00E0-00E3, U+00E8-00EA, U+00EC-00ED, U+00F2-00F5, U+00F9-00FA, U+00FD, U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+1EA0-1EF9, U+2013-2014, U+2018-2019, U+201C-201D, U+2026" },
};

// Both Atkinson families lose the bar through their zero (plain_zero below), so they carry another name here.
const next = "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next";
const mono = "@fontsource/atkinson-hyperlegible-mono/files/atkinson-hyperlegible-mono-latin";
const noto = "@fontsource-variable/noto-sans/files/noto-sans";
const pieces = (pack) => readdirSync(join(PACKS, "@fontsource-variable", pack, "files")).filter((f) => f.endsWith("-wght-normal.woff2")).map((f) => `@fontsource-variable/${pack}/files/${f}`);

/** One entry is one file. `axis` is the part of the weight axis that stays. */
const paper = (out, from, place, { grid, adjust } = {}) => ({ out, from, grid, chars: PLACES[place].chars, axis: [400, 700], css: { family: "Noto Sans Paper", weight: "400 700", range: PLACES[place].range, adjust } });
const FILES = [
  { out: "atkinson-next.woff2", from: [`${next}-latin-wght-normal.woff2`], chars: LATIN, axis: [400, 800], zero: 0.92, css: { family: "Hyperlegible Paper", weight: "400 800", range: "U+0020-007E, U+00A0-00FF, U+0131, U+0152-0153, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+20AC, U+2122, U+2212" } },
  { out: "atkinson-next-ext.woff2", from: [`${next}-latin-ext-wght-normal.woff2`], chars: null, axis: [400, 800], css: { family: "Hyperlegible Paper", weight: "400 800", range: "U+0100-0130, U+0132-0151, U+0154-02BA, U+1E00-1E9F" } },
  ...[400, 700].map((weight) => ({ out: `atkinson-mono-${weight}.woff2`, from: [`${mono}-${weight}-normal.woff2`], chars: LATIN, zero: 0.8, css: { family: "Hyperlegible Paper Mono", weight } })),
  paper("noto-hangul.woff2", pieces("noto-sans-kr"), "hangul", { grid: 400 }),
  paper("noto-han.woff2", pieces("noto-sans-tc"), "han", { grid: 400 }),
  paper("noto-cyrillic.woff2", [`${noto}-cyrillic-wght-normal.woff2`, `${noto}-latin-wght-normal.woff2`], "cyrillic", { adjust: "94%" }),
  paper("noto-vietnamese.woff2", [`${noto}-latin-wght-normal.woff2`, `${noto}-latin-ext-wght-normal.woff2`, `${noto}-vietnamese-wght-normal.woff2`], "viet", { adjust: "94%" }),
];

// rust-exception: platform. fontTools is the reference tool for this and exists only in Python.
const PYTHON = String.raw`
import json, sys
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.ttLib.scaleUpem import scale_upem
from fontTools.varLib import instancer
job = json.load(sys.stdin)

def cut(font, chars, whole):
    o = Options()
    o.layout_features = ["tnum", "kern", "mark", "ccmp"] if whole else []
    o.notdef_outline, o.hinting, o.name_IDs = True, False, [0, 1, 2, 13, 14]
    if not whole: o.drop_tables += ["GSUB", "GPOS", "GDEF", "BASE", "HVAR", "vhea", "vmtx", "VORG", "STAT", "prep", "gasp"]
    s = Subsetter(o); s.populate(unicodes=chars); s.subset(font)
    return font

def join(parts):
    # The packages come in slices of one design: same units, same axis. So outlines and their variations can move into one file as they are.
    first = parts[0]
    order, cmap = list(first.getGlyphOrder()), dict(first.getBestCmap())
    for i, p in enumerate(parts[1:], 1):
        new = {g: "s%d.%s" % (i, g) for g in p.getGlyphOrder() if g != ".notdef"}
        for g, to in new.items():
            glyph = p["glyf"][g]
            if glyph.isComposite():
                for c in glyph.components: c.glyphName = new[c.glyphName]
            first["glyf"].glyphs[to] = glyph
            first["hmtx"].metrics[to] = p["hmtx"].metrics[g]
            first["gvar"].variations[to] = p["gvar"].variations.get(g, [])
            order.append(to)
        cmap.update({u: new[g] for u, g in p.getBestCmap().items()})
    first.setGlyphOrder(order); first["glyf"].setGlyphOrder(order)
    for t in first["cmap"].tables: t.cmap = dict(cmap)
    first["post"].formatType = 3.0
    return first

def coarser(font, grid):
    # A grid of 400 is still finer than a 600 dpi printer at text size. With it, points that move together as the weight grows need no
    # record of their own. Together this takes a quarter off the largest files.
    scale_upem(font, grid)
    for name, variations in font["gvar"].variations.items():
        if not variations: continue
        points, control = font["glyf"]._getCoordinatesAndControls(name, font["hmtx"].metrics)
        for v in variations:
            v.calcInferredDeltas(list(points), list(control.endPts)); v.roundDeltas()
            v.optimize(list(points), list(control.endPts), tolerance=0.9)

def plain_zero(font, narrow):
    # Atkinson draws a bar through its zero. On a dose, a barred zero has been read as 4, 6, 8 and 9 (ISMP, Error-Prone Abbreviations,
    # Symbols and Dose Designations). The bar cuts the counter into two contours. They are replaced by one: the outer contour, scaled to
    # the edges the two halves had. The zero also gets a little narrower, in the mono face much, so that nobody takes it for a capital O.
    glyf, hmtx, zero = font["glyf"], font["hmtx"], font.getBestCmap()[0x30]
    names = {zero}
    for lookup in (font["GSUB"].table.LookupList.Lookup if "GSUB" in font and font["GSUB"].table.LookupList else []):
        for sub in lookup.SubTable:
            sub = getattr(sub, "ExtSubTable", sub)
            if zero in getattr(sub, "mapping", {}): names.add(sub.mapping[zero])
    def clean(points, n):
        outer, inner = points[:n], points[n:-4]
        box = lambda ps: (min(x for x, y in ps), min(y for x, y in ps), max(x for x, y in ps), max(y for x, y in ps))
        ox, oy, oX, oY = box(outer); ix, iy, iX, iY = box(inner)
        mid = (ox + oX) / 2
        thin = [(mid + (x - mid) * narrow, y) for x, y in outer]
        left, right = mid + (ox - mid) * narrow + (ix - ox), mid + (oX - mid) * narrow - (oX - iX)
        hole = [(left + (x - ox) / (oX - ox) * (right - left), iy + (y - oy) / (oY - oy) * (iY - iy)) for x, y in outer]
        return thin + hole[:1] + hole[:0:-1] + list(points[-4:])
    for name in names:
        if glyf[name].isComposite() and [c.glyphName for c in glyf[name].components] == [zero]: continue # the same drawing, moved
        points, control = glyf._getCoordinatesAndControls(name, hmtx.metrics)
        points, ends = list(points), list(control.endPts)
        if len(ends) != 3: raise SystemExit(f"{name} has {len(ends)} contours: the zero of this font is not the barred one this was written for")
        n, flags = ends[0] + 1, list(glyf[name].flags)
        base = clean(points, n)
        for v in (font["gvar"].variations.get(name, []) if "gvar" in font else []):
            v.calcInferredDeltas(points, ends)
            there = clean([(x + dx, y + dy) for (x, y), (dx, dy) in zip(points, v.coordinates)], n)
            v.coordinates = [(round(a - c), round(b - d)) for (a, b), (c, d) in zip(there, base)]
        glyph = glyf[name]
        glyph.coordinates = GlyphCoordinates([(round(x), round(y)) for x, y in base[:-4]])
        glyph.flags = bytearray(flags[:n] + flags[:1] + flags[n - 1:0:-1])
        glyph.endPtsOfContours, glyph.numberOfContours = [n - 1, 2 * n - 1], 2
        glyph.recalcBounds(glyf)
        hmtx.metrics[name] = (hmtx.metrics[name][0], glyph.xMin)

report = {}
for f in job["files"]:
    left = set(f["chars"]) if f["chars"] else None
    parts = []
    for path in f["from"]:
        font = TTFont(path)
        have = set(font.getBestCmap())
        want = have if left is None else have & left
        if not want: continue
        if left is not None: left -= want
        cut(font, want, len(f["from"]) == 1)
        if "fvar" in font: font = instancer.instantiateVariableFont(font, {"wght": tuple(f["axis"])})
        parts.append(font)
    font = join(parts) if len(parts) > 1 else parts[0]
    if f.get("grid"): coarser(font, f["grid"])
    if f.get("zero"):
        plain_zero(font, f["zero"])
        for r in font["name"].names:
            if r.nameID == 1: r.string = f["family"] # a changed font gets its own name
    font.flavor = "woff2"; font.save(f["to"])
    report[f["out"]] = "".join(chr(c) for c in sorted(left or []))
json.dump(report, sys.stdout)
`;

function covered(file) {
  const out = execFileSync("python", ["-c", "import json,sys;from fontTools.ttLib import TTFont;print(json.dumps(sorted(TTFont(sys.argv[1]).getBestCmap())))", file], { encoding: "utf8" });
  return new Set(JSON.parse(out));
}

if (process.argv.includes("--check")) {
  let missing = 0;
  for (const [name, file] of [["hangul", "noto-hangul.woff2"], ["han", "noto-han.woff2"]]) {
    const has = covered(join(OUT, file));
    const gone = PLACES[/** @type {"hangul"} */ (name)].chars.filter((c) => !has.has(c.codePointAt(0)));
    if (gone.length) console.log(`${file} lacks ${gone.join("")}`);
    missing += gone.length;
  }
  console.log(missing ? `${missing} missing. Run: node tools/fonts.mjs` : "Every character is there.");
  process.exit(missing ? 1 : 0);
}

mkdirSync(OUT, { recursive: true });
const files = FILES.map((f) => ({ ...f, css: undefined, family: f.css.family, from: f.from.map((p) => join(PACKS, p)), to: join(OUT, f.out), chars: f.chars && f.chars.map((c) => c.codePointAt(0)) }));
const report = JSON.parse(execFileSync("python", ["-c", PYTHON], { input: JSON.stringify({ files }), encoding: "utf8", maxBuffer: 1 << 26, env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONWARNINGS: "ignore" }, stdio: ["pipe", "pipe", "inherit"] }));
for (const [file, gone] of Object.entries(report)) if (gone) console.log(`${file}: the package has no ${gone}`);

const face = ({ out, css }) => `@font-face {
  font-family: "${css.family}";
  font-style: normal;
  font-weight: ${css.weight};
  font-display: swap;${css.adjust ? `\n  size-adjust: ${css.adjust};` : ""}
  src: url("../fonts/${out}") format("woff2");${css.range ? `\n  unicode-range: ${css.range};` : ""}
}`;
writeFileSync(join(ROOT, "site", "ui", "fonts.css"), `/* Written by tools/fonts.mjs. A browser fetches only the files whose characters are on the page. */\n${FILES.map(face).join("\n")}\n`);
for (const [pack, name] of [["@fontsource-variable/atkinson-hyperlegible-next", "atkinson"], ["@fontsource-variable/noto-sans", "noto-sans"], ["@fontsource-variable/noto-sans-kr", "noto-sans-kr"], ["@fontsource-variable/noto-sans-tc", "noto-sans-tc"]]) copyFileSync(join(PACKS, pack, "LICENSE"), join(OUT, `${name}.LICENSE.txt`));

const size = (name) => FILES.filter((f) => f.out.startsWith(name)).reduce((s, f) => s + statSync(join(OUT, f.out)).size, 0);
const base = size("atkinson-next.");
for (const [lang, name] of [["en, es", "-"], ["ko", "noto-hangul"], ["zh", "noto-han."], ["ru", "noto-cyrillic"], ["vi", "noto-vietnamese"]]) console.log(`${lang}: ${((base + size(name)) / 1000).toFixed(1)} KB`);
console.log(`receipt type: ${(size("atkinson-mono") / 1000).toFixed(1)} KB. Korean ${PLACES.hangul.chars.length}, Chinese ${PLACES.han.chars.length} characters.`);
