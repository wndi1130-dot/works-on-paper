// Which square should a sheet carry: fewer, larger modules (level M) or more spare data (level Q)?
//   node bench/scan/levels.mjs [pictures per cell and sheet, 20]
// Same words, same 64 mm, same view, same light, same grain: only the square differs. Writes level_choice in results.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { isMainThread, parentPort } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { decode, load, look } from "../../site/scan/decode.js";
import { prepareZXingModule, writeBarcode } from "../../node_modules/zxing-wasm/dist/es/writer/index.js";
import { pool } from "./pool.mjs";
import { drawPage, geometry, random, shoot, stain } from "./world.mjs";

const near = (path) => new URL(path, import.meta.url);

/** The site's own generator makes level M only, so both squares come from the same general writer. */
async function square(text, ecLevel) {
  prepareZXingModule({ overrides: { wasmBinary: readFileSync(near("../../node_modules/zxing-wasm/dist/writer/zxing_writer.wasm")) } });
  const { symbol, error } = await writeBarcode(text, { format: "QRCode", ecLevel, scale: 1, addQuietZones: false });
  if (error) throw new Error(error);
  return { text, level: ecLevel, version: (symbol.width - 17) / 4, size: symbol.width, dark: Uint8Array.from(symbol.data, (v) => (v ? 0 : 1)) };
}
const SHEETS = ["take_home_sheet", "storm_sheet"], LEVELS = ["M", "Q"];
const usual = { tilt: 20, blur: 1, noise: 8 };
const creases = (angle) => ({ ...usual, folds: [{ at: 8.7, angle }] }); // runs through the code
const CELLS = [
  ...[0, 15, 30, 45, 55].map((tilt) => [`tilt ${tilt}`, { ...usual, tilt }]),
  ...[1.5, 2, 2.5].map((blur) => [`blur ${blur} px`, { ...usual, blur }]),
  ...[0.8, 0.65, 0.5].map((fill) => [`page fills ${fill * 100}% of the frame`, { ...usual, fill }]),
  ...[10, 20, 35].map((angle) => [`crease ${angle} degrees`, creases(angle)]),
  ...[5, 10, 15, 20, 25].map((s) => [`thumb ${s}%`, { ...usual, thumb: { share: s / 100, free: true } }]),
  ...[5, 10, 15, 20, 25].map((s) => [`coffee ring ${s}%`, { ...usual, ring: s / 100 }]),
  ["bad photocopy", { ...usual, photocopy: 1 }],
  ["uneven light", { ...usual, light: 0.8 }],
];

if (!isMainThread) {
  await load({ wasmBinary: readFileSync(near("../../site/scan/vendor/zxing_reader.wasm")) });
  const geo = await geometry(), urls = JSON.parse(readFileSync(near("codes.json"), "utf8")), prints = new Map();
  const print = async (sheet, level, photocopy) => {
    const key = `${sheet} ${level} ${photocopy}`;
    if (!prints.has(key)) { const code = await square(urls[sheet], level); prints.set(key, { code, page: drawPage(geo, code, { photocopy }) }); }
    return prints.get(key);
  };
  parentPort.on("message", async ({ sheet, view, seed }) => {
    const r = random(seed * 7919 + 13), whole = { axis: r.between(0, 360), roll: r.between(-20, 20), ...view }, answer = {};
    for (const level of LEVELS) {
      const { code, page } = await print(sheet, level, view.photocopy ?? 0);
      const { gray } = shoot(geo, view.ring ? stain(page, geo, view.ring, seed) : page, whole, seed);
      const right = (codes) => codes.some((c) => c.text === code.text);
      // No time limit: a busy computer must not change what is read. Times are in the main bench.
      const once = right((await look(gray, 0)).codes);
      answer[level] = { once, ours: right(await decode(gray, { budget: Infinity })) };
    }
    parentPort.postMessage(answer);
  });
  parentPort.postMessage(null);
} else {
  const each = Number(process.argv[2] ?? 20), start = performance.now();
  const jobs = CELLS.flatMap(([, view], c) => SHEETS.flatMap((sheet, s) => Array.from({ length: each }, (_, i) => ({ c, sheet, view, seed: c * 1000 + s * 500 + i + 1 }))));
  const { answers, threads } = await pool(fileURLToPath(import.meta.url), jobs);
  const urls = JSON.parse(readFileSync(near("codes.json"), "utf8"));
  const count = (rows, level, who) => rows.filter((a) => a[level][who]).length;
  const table = CELLS.map(([name], c) => {
    const rows = answers.filter((_, i) => jobs[i].c === c), out = { name, of: rows.length };
    for (const who of ["ours", "once"]) out[who] = { M: count(rows, "M", who), Q: count(rows, "Q", who), onlyM: rows.filter((a) => a.M[who] && !a.Q[who]).length, onlyQ: rows.filter((a) => a.Q[who] && !a.M[who]).length };
    return out;
  });
  const sum = (who, key) => table.reduce((s, r) => s + r[who][key], 0);
  console.log("condition".padEnd(34) + "our reader M / Q".padEnd(22) + "one plain look M / Q   of");
  for (const r of table) console.log(r.name.padEnd(34) + `${r.ours.M} / ${r.ours.Q}`.padEnd(22) + `${r.once.M} / ${r.once.Q}`.padEnd(23) + r.of);
  const total = { of: jobs.length };
  for (const who of ["ours", "once"]) total[who] = Object.fromEntries(["M", "Q", "onlyM", "onlyQ"].map((k) => [k, sum(who, k)]));
  console.log("all".padEnd(34) + `${total.ours.M} / ${total.ours.Q}`.padEnd(22) + `${total.once.M} / ${total.once.Q}`.padEnd(23) + total.of);
  const file = near("results.json"), results = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  results.level_choice = {
    codes: await Promise.all(SHEETS.map(async (sheet) => ({ sheet, M: (await square(urls[sheet], "M")).version, Q: (await square(urls[sheet], "Q")).version }))),
    frame: "1440 x 2560, the whole page in view and filling 94% of the frame unless said otherwise, as turned; tilt 20 degrees about a random axis, blur 1 px, noise 8 grey levels unless said otherwise",
    readers: { ours: "site/scan decode()", once: "one pass of zxing-cpp over the frame as it is" },
    winner: total.ours.M === total.ours.Q ? "tie" : total.ours.M > total.ours.Q ? "M" : "Q", total, table,
    seconds: Math.round((performance.now() - start) / 1000), threads,
  };
  writeFileSync(file, JSON.stringify(results, null, 2) + "\n");
  console.log(`${results.level_choice.seconds} s on ${threads} threads`);
}
