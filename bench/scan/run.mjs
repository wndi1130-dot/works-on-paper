// How well the scanner reads and how flat it lays the page, on made-up pictures with a known truth.
//   node bench/scan/run.mjs            the whole table, under a minute on a free computer
//   node bench/scan/run.mjs --quick    a fifth of the pictures
// Same seed, same pictures. Writes results.json next to it and leaves the other entries there alone.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { isMainThread, parentPort } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { decode, load, look } from "../../site/scan/decode.js";
import { apply, invert } from "../../site/scan/math.js";
import { locatePage } from "../../site/scan/marks.js";
import { pool } from "./pool.mjs";
import { codeFor, drawPage, geometry, makeCode, random, shoot, stain } from "./world.mjs";

const near = (path) => new URL(path, import.meta.url);
const usual = { tilt: 20, blur: 1, noise: 8 };
const CODES = { sheet: "the take-home sheet as pressed (level M)", v20: "a full version 20-M code", v26: "a full version 26-M code" };

/** name, view, pictures, and which code; sheets unless said otherwise. The first one is the promise of the brief. */
const READS = [
  ["version 20, tilt 45, blur 1 px, noise 8", { ...usual, tilt: 45 }, 100, "v20"],
  ["version 26, tilt 30, blur 1 px, noise 8", { ...usual, tilt: 30 }, 8, "v26"],
  ...[0, 15, 30, 45, 55, 60, 65].map((tilt) => [`tilt ${tilt} degrees`, { ...usual, tilt }, 8, "v20"]),
  ...[1.5, 2, 2.5, 3].map((blur) => [`blur ${blur} px`, { ...usual, blur }, 8, "v20"]),
  ...[0.8, 0.65, 0.5, 0.4].map((fill) => [`page fills ${fill * 100}% of the frame`, { ...usual, fill }, 8, "v20"]),
  ...[16, 30].map((noise) => [`noise ${noise} grey levels`, { ...usual, noise }, 8, "v20"]),
  ...[5, 10, 15, 20].map((s) => [`thumb over ${s}%, free corner`, { ...usual, thumb: { share: s / 100, free: true } }, 8, "v20"]),
  ["thumb over 5%, anywhere on the edge", { ...usual, thumb: { share: 0.05 } }, 8, "v20"],
  ["coffee ring over 10%", { ...usual, ring: 0.1 }, 8, "v20"],
  ["folded in three, 25 degrees", { ...usual, letter: 25 }, 8, "v20"],
  ...[10, 20, 35].map((angle) => [`crease through the code, ${angle} degrees`, { ...usual, folds: [{ at: 8.7, angle }] }, 8, "v20"]),
  ["bad photocopy", { ...usual, photocopy: 1 }, 8, "v20"],
  ["uneven light", { ...usual, light: 0.8 }, 8, "v20"],
];
const ALL = ["tl", "tr", "br", "bl"];
const FLATS = [
  ["four marks", ALL, {}], ["three, the name corner folded back", ["tl", "br", "bl"], {}], ["two, the lower ones", ["br", "bl"], {}], ["two, the left ones", ["tl", "bl"], {}], ["none, the code alone", [], {}],
  ["four marks, tilt 45", ALL, { tilt: 45 }], ["four marks, folded in three, 10 degrees", ALL, { letter: 10 }],
].map(([name, marks, view]) => [name, marks, { ...usual, ...view }, 8]);

const middle = (list) => { const s = list.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
const round = (v, digits = 2) => (v === null ? null : Number(v.toFixed(digits)));

if (!isMainThread) {
  await load({ wasmBinary: readFileSync(near("../../site/scan/vendor/zxing_reader.wasm")) });
  const geo = await geometry(), folds = geo.FOLDS ?? [11 / 3, 22 / 3], kept = new Map();
  const once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
  const codeOf = (which) => once(which, () => (which === "sheet" ? codeFor(JSON.parse(readFileSync(near("codes.json"), "utf8")).take_home_sheet, "M") : makeCode(Number(which.slice(1)))));
  parentPort.on("message", async ({ which, marks, view, seed, flat }) => {
    const r = random(seed * 7919 + 13), code = codeOf(which), copy = view.photocopy ?? 0;
    const print = once(`${which} ${marks} ${copy}`, () => drawPage(geo, code, { marks, photocopy: copy }));
    const whole = { axis: r.between(0, 360), roll: r.between(-20, 20), ...view, ...(view.letter && { folds: folds.map((at, i) => ({ at, angle: i ? -view.letter : view.letter })) }) };
    const { gray, truth } = shoot(geo, view.ring ? stain(print, geo, view.ring, seed) : print, whole, seed);
    const m = geo.CODE.size / (code.size + 8), n = code.size, spot = (x, y) => truth({ x: geo.CODE.x + (x + 4) * m, y: geo.CODE.y + (y + 4) * m });
    const wide = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / n;
    const answer = { module: Math.min(wide(spot(0, 0), spot(n, 0)), wide(spot(0, 0), spot(0, n))) };
    if (!flat) answer.plain = (await look(gray, 0)).codes.some((c) => c.text === code.text);
    const start = performance.now(), found = (await decode(gray, { budget: Infinity })).find((c) => c.text === code.text); // no time limit: a busy computer must not change what is read
    answer.ms = performance.now() - start;
    answer.read = Boolean(found);
    if (flat && found) {
      const placed = locatePage(gray, found, geo), back = invert(placed.toImage), { w, h } = geo.PAGE;
      answer.off = Math.max(...[[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => { const q = apply(back, truth({ x, y })); return 25.4 * Math.hypot(q.x - x, q.y - y); }));
      answer.said = placed.error;
      answer.marks = placed.marks.length;
    }
    parentPort.postMessage(answer);
  });
  parentPort.postMessage(null);
} else {
  const share = process.argv.includes("--quick") ? 0.2 : 1, start = performance.now(), ALL_MARKS = ["tl", "tr", "br", "bl"];
  const jobs = [];
  READS.forEach(([, view, count, which], c) => { for (let i = 0; i < Math.ceil(count * share); i++) jobs.push({ row: c, which, marks: ALL_MARKS, view, seed: c * 1000 + i + 1 }); });
  FLATS.forEach(([, marks, view, count], c) => { for (let i = 0; i < Math.ceil(count * share); i++) jobs.push({ row: READS.length + c, which: "sheet", marks, view, seed: 90000 + i, flat: true }); }); // the same views in every row
  const { answers, threads } = await pool(fileURLToPath(import.meta.url), jobs), rowsOf = (row) => answers.filter((_, i) => jobs[i].row === row);
  const reading = READS.map(([name, , , which], c) => { const a = rowsOf(c); return { name, code: which, read: a.filter((x) => x.read).length, plain: a.filter((x) => x.plain).length, of: a.length, module_px: round(middle(a.map((x) => x.module))), ms: Math.round(middle(a.map((x) => x.ms))) }; });
  const flattening = FLATS.map(([name], c) => { const a = rowsOf(READS.length + c), off = a.filter((x) => x.read); return { name, of: a.length, placed: off.length, marks: middle(off.map((x) => x.marks)), middle_mm: round(middle(off.map((x) => x.off))), worst_mm: off.length ? round(Math.max(...off.map((x) => x.off))) : null, said_mm: round(middle(off.map((x) => x.said))) }; });
  const seconds = Math.round((performance.now() - start) / 1000), work = Math.round(process.cpuUsage().user / 1e6);
  console.log("reading".padEnd(46) + "read     plain look   narrow module   median time");
  for (const r of reading) console.log(r.name.padEnd(46) + `${r.read}/${r.of}`.padEnd(9) + `${r.plain}/${r.of}`.padEnd(13) + `${r.module_px} px`.padEnd(16) + `${r.ms} ms`);
  console.log("\n" + "flattening, error at the worst page corner".padEnd(46) + "marks    middle      worst       foretold");
  for (const r of flattening) console.log(r.name.padEnd(46) + String(r.marks).padEnd(9) + `${r.middle_mm} mm`.padEnd(12) + `${r.worst_mm} mm`.padEnd(12) + `${r.said_mm} mm`);
  console.log(`\n${jobs.length} pictures, ${seconds} s on ${threads} threads, ${work} s of processor time`);
  if (share === 1) {
    const file = near("results.json"), results = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    Object.assign(results, { frame: "1440 x 2560, the whole page in view and filling 94% of the frame, random tilt axis and up to 20 degrees of roll; tilt 20 degrees, blur 1 px (sigma), noise 8 grey levels unless said otherwise", codes: CODES, reading, flattening, pictures: jobs.length, seconds, threads, processor_seconds: work });
    writeFileSync(file, JSON.stringify(results, null, 2) + "\n");
  }
}
