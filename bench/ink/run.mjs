// Presses and unpacks every *.network.json in a folder and writes the numbers to results.json.
//   node bench/ink/run.mjs --dir <folder> [--threads 4]
// Numbers only: no name, address or text from the files is kept or printed.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { brotliCompressSync, constants } from "node:zlib";
import { makeCode } from "../../site/ink/code.js";
import { makeCoder } from "../../site/ink/coder.js";
import { press, unpack, warm } from "../../site/ink/ink.js";
import { PRIMER } from "../../site/ink/primer.js";
import { sealer } from "../../site/ink/seal.js";
import { toText } from "../../site/ink/text.js";
import { coldPrimer } from "../../tools/primer/build.mjs";
import { breakdown } from "./cost.mjs";

const HOME = "https://works-on-paper.vercel.app";
const LIMITS = [700, 1300, 2300];
const read = (/** @type {string} */ path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const brotli = (/** @type {string} */ text) => brotliCompressSync(text, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT } }).length;
const median = (/** @type {number[]} */ list) => list.toSorted((a, b) => a - b)[list.length >> 1];
const round = (/** @type {number} */ n) => Math.round(n * 10) / 10;

if (isMainThread) {
  const option = (/** @type {string} */ name, /** @type {string} */ fallback) => { const at = process.argv.indexOf(`--${name}`); return at > 0 ? process.argv[at + 1] : fallback; };
  const dir = option("dir", "");
  if (!dir) throw new Error("Say which folder: node bench/ink/run.mjs --dir <folder>");
  const files = readdirSync(dir).filter((name) => name.endsWith(".network.json")).map((name) => join(dir, name));
  const threads = Math.min(Number(option("threads", "4")), files.length);
  const start = performance.now();
  /** @type {{ warm: number, results: any[] }[]} */
  const parts = await Promise.all(Array.from({ length: threads }, (_, i) => new Promise((resolve, reject) => {
    new Worker(new URL(import.meta.url), { workerData: files.filter((_, k) => k % threads === i) }).once("message", resolve).once("error", reject);
  })));
  const seconds = (performance.now() - start) / 1000;
  const all = parts.flatMap((part) => part.results), good = all.filter((result) => result.same);

  const results = {
    networks: {
      count: all.length,
      failures: all.length - good.length,
      medianBytes: { rows: median(good.map((r) => r.rows)), brotli: median(good.map((r) => r.brotli)), ink: median(good.map((r) => r.ink)) },
      totalBytes: { rows: sum(good, "rows"), brotli: sum(good, "brotli"), ink: sum(good, "ink") },
      fit: LIMITS.map((bytes) => ({ bytes, brotli: good.filter((r) => r.brotli <= bytes).length, ink: good.filter((r) => r.ink <= bytes).length })),
      fitOneCode: good.filter((r) => r.version).length,
      fitVersion26: good.filter((r) => r.version && r.version <= 26).length,
      note: "ink is the whole unsealed frame; a seal adds 94 bytes",
    },
    milliseconds: { warm: round(Math.min(...parts.map((part) => part.warm))), press: round(median(good.map((r) => r.press))), unpack: round(median(good.map((r) => r.unpack))), note: `Node, ${threads} threads at once; press includes drawing the code` },
    seconds: round(seconds),
    samples: await samples(),
  };
  writeFileSync(new URL("results.json", import.meta.url), JSON.stringify(results, null, 2) + "\n");
  console.log(JSON.stringify(results, null, 2));
  if (all.length !== good.length) process.exitCode = 1;
} else {
  let start = performance.now();
  await warm();
  const warmTime = performance.now() - start, results = [];
  for (const file of workerData) {
    const text = JSON.stringify(JSON.parse(readFileSync(file, "utf8")));
    try {
      start = performance.now();
      const pressed = await press(text, { name: "network", home: HOME, draw: false });
      const code = makeCode(`${HOME}/r/#`, pressed.text, 40); // null when it is too long for one square
      const middle = performance.now();
      const opened = await unpack(pressed.url);
      const end = performance.now();
      results.push({ same: opened.kind === "network" && opened.networkText === text, rows: pressed.sizes.rows, ink: pressed.sizes.ink, brotli: brotli(text), version: code?.version ?? 0, press: middle - start, unpack: end - middle });
    } catch (error) {
      results.push({ same: false, code: /** @type {any} */ (error).code ?? "crash" });
    }
  }
  parentPort?.postMessage({ warm: warmTime, results });
}

/** @param {any[]} list @param {string} key */
function sum(list, key) {
  return list.reduce((total, item) => total + item[key], 0);
}

/**
 * The sheets as shipped, and "cold": with a primer that holds none of our own words, which is what
 * a stranger's sheet of the same length would cost.
 */
async function samples() {
  const seal = await sealer(new Uint8Array(32).fill(7));
  const cold = makeCoder(coldPrimer());
  const out = [];
  for (const [name, copies] of [["take_home_sheet", null], ["storm_sheet", null], ["little_oven_pizza", "samples/little_oven_pizza.copies.json"]]) {
    const network = JSON.parse(read(`samples/${name}.network.json`));
    const pressed = await press(network, { name: /** @type {string} */ (name), copies: copies ? JSON.parse(read(copies)) : null, seal, home: HOME });
    const rows = [name, JSON.stringify(network), ...(copies ? [JSON.stringify(JSON.parse(read(copies)))] : [])].join("\n");
    const stream = cold.encode(new TextEncoder().encode(rows)).length;
    const ink = pressed.sizes.ink - pressed.sizes.stream + stream;
    const code = makeCode(`${HOME}/r/#`, toText(new Uint8Array(ink)), 40);
    out.push({
      name,
      rows: pressed.sizes.rows,
      brotli: brotli(rows),
      primed: { stream: pressed.sizes.stream, inkWithSeal: pressed.sizes.ink, version: `${pressed.code.version}-${pressed.code.level}` },
      cold: { stream, inkWithSeal: ink, version: code && `${code.version}-${code.level}` },
      ...(copies ? {} : { streamBytesByPart: { primed: breakdown(/** @type {string} */ (name), network, PRIMER), cold: breakdown(/** @type {string} */ (name), network, coldPrimer()) } }),
    });
  }
  return out;
}
