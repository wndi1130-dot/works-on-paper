// Presses the sheets these tests open: the three samples, and each way a sheet can be wrong.
// Pressing is slow on a busy computer, so the result is kept in made/ until the ink, the samples or this file change.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { HOME } from "../../../site/config.js";

const ROOT = new URL("../../../", import.meta.url);
/** Pictures and pressed inks of these tests. */
export const MADE = fileURLToPath(new URL("./made/", import.meta.url));
const read = (/** @type {string} */ name) => JSON.parse(readFileSync(new URL(`samples/${name}.json`, ROOT), "utf8"));

/** @typedef {{ text: string, digest?: string, keyId?: string | null, sizes?: any, code?: any }} Ink */
const plain = (/** @type {any} */ code) => code && { ...code, modules: Buffer.from(code.modules).toString("base64") };
const back = (/** @type {any} */ code) => code && { ...code, modules: Uint8Array.from(Buffer.from(code.modules, "base64")) };

/** A mark that changes when anything changes that decides what a pressed sheet looks like. */
export function stamp() {
  const hash = createHash("sha256");
  const add = (/** @type {URL} */ url) => hash.update(readFileSync(url));
  for (const name of readdirSync(new URL("site/ink/", ROOT)).filter((n) => n.endsWith(".js")).sort()) add(new URL(`site/ink/${name}`, ROOT));
  for (const name of ["take_home_sheet.network", "storm_sheet.network", "little_oven_pizza.network", "little_oven_pizza.copies"]) add(new URL(`samples/${name}.json`, ROOT));
  add(new URL(import.meta.url));
  return hash.update(HOME).digest("hex");
}

/** @returns {Promise<Record<string, Ink>>} */
export async function pressAll() {
  const file = `${MADE}inks.json`, now = stamp();
  if (existsSync(file)) {
    const kept = JSON.parse(readFileSync(file, "utf8"));
    if (kept.stamp === now) return Object.fromEntries(Object.entries(kept.inks).map(([name, ink]) => [name, { ...ink, code: back(ink.code) }]));
  }
  const inks = await pressNow();
  mkdirSync(MADE, { recursive: true });
  writeFileSync(file, JSON.stringify({ stamp: now, inks: Object.fromEntries(Object.entries(inks).map(([name, { text, url, digest, keyId, sizes, code }]) => [name, { text, url, digest, keyId, sizes, code: plain(code) }])) }));
  return inks;
}

/** @returns {Promise<Record<string, any>>} */
async function pressNow() {
  const [{ press, pressSlip }, { makeKey, sealer }, { toText }] = await Promise.all([import("../../../site/ink/ink.js"), import("../../../site/ink/seal.js"), import("../../../site/ink/text.js")]);
  const seal = await sealer((await makeKey()).seed);
  const home = HOME, going = read("take_home_sheet.network");
  const make = (/** @type {any} */ network, options = {}) => press(network, { name: "take_home_sheet", seal, home, ...options });
  const change = (/** @type {"head" | "lines"} */ part, /** @type {string} */ from, /** @type {string} */ to) => { const n = structuredClone(going); const r = n.commondefs.replacement_strings; r[part] = r[part].replaceAll(from, to); return n; };
  const good = await make(going);
  const flipped = good.bytes.slice();
  flipped[40] ^= 1; // one bit of the signature
  const newer = good.bytes.slice();
  newer[0] = 0x24;
  return {
    going: good,
    slip: await pressSlip("Kim Sun-ho", good.digest, { home }),
    storm: await make(read("storm_sheet.network"), { name: "storm_sheet" }),
    pizza: await make(read("little_oven_pizza.network"), { name: "little_oven_pizza", copies: read("little_oven_pizza.copies"), seal: null }),
    unsigned: await make(going, { seal: null }),
    past: await make(change("head", "2027", "2026")),
    changed: { text: toText(flipped) },
    damaged: { text: toText(good.bytes.slice(0, good.bytes.length - 60)) },
    newer: { text: toText(newer) },
    unclear: await make(change("lines", "take 2 pills in the morning", "take a couple whenever")),
  };
}

if (process.argv[1]?.endsWith("press.mjs")) {
  for (const [name, one] of Object.entries(await pressAll())) console.log(name, one.text.length, one.sizes?.ink ?? "-", one.code?.version ?? "-");
}
