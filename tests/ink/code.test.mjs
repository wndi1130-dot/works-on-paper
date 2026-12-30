// The square is read back with an independent decoder, and the drawing holds exactly its dark squares.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import { makeCode } from "../../site/ink/code.js";
import { drawCode, press } from "../../site/ink/ink.js";
import { LETTERS } from "../../site/ink/text.js";
import { chance, ROOT, SAMPLES, testSealer } from "./helpers.mjs";

/** @typedef {import("../../site/ink/code.js").Code} Code */

await prepareZXingModule({ overrides: { wasmBinary: /** @type {any} */ (readFileSync(new URL("node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", ROOT))).buffer }, fireImmediately: true });

/** The dark squares of a path, as a picture. @param {{ size: number, path: string }} drawing */
function paint({ size, path }, scale = 3) {
  const width = size * scale, data = new Uint8ClampedArray(width * width * 4).fill(255);
  assert.match(path, /^(M\d+ \d+h\d+v1h-\d+z)+$/);
  for (const [, x, y, run, back] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)) {
    assert.equal(run, back);
    for (let py = +y * scale; py < (+y + 1) * scale; py++)
      for (let px = +x * scale; px < (+x + +run) * scale; px++) data.fill(0, (py * width + px) * 4, (py * width + px) * 4 + 3);
  }
  return /** @type {ImageData} */ ({ width, height: width, data, colorSpace: "srgb" });
}

const scan = async (/** @type {Code} */ code) => {
  const [found] = await readBarcodes(paint(drawCode(code)), { formats: ["QRCode"] });
  return found && { text: found.text, version: Number(found.version), level: found.ecLevel };
};

test("the samples scan to their address", async () => {
  const seal = await testSealer();
  for (const { name, text, copies } of SAMPLES) {
    const { code, url } = await press(text, { name, copies, seal, home: "https://works-on-paper.vercel.app" });
    assert.deepEqual(await scan(code), { text: url, version: code.version, level: code.level });
  }
});

test("every version, M up to 26 and L after it", async () => {
  const random = chance(5), address = "https://works-on-paper.vercel.app/r/#";
  /** @type {Set<string>} */
  const seen = new Set();
  for (let length = 1; length <= 4200; length += length < 1700 ? 30 : 90) {
    const text = Array.from({ length }, () => LETTERS[random(43)]).join("");
    const code = makeCode(address, text, 40);
    assert.ok(code);
    if (seen.has(`${code.version}${code.level}`)) continue;
    seen.add(`${code.version}${code.level}`);
    assert.ok(code.level === "L" || code.version <= 26);
    assert.equal(code.size, code.version * 4 + 17);
    assert.deepEqual(await scan(code), { text: address + text, version: code.version, level: code.level });
  }
  assert.ok([...seen].filter((name) => name.endsWith("M")).length >= 23, [...seen].join(" "));
  assert.ok(seen.has("40L"), [...seen].join(" "));
});

test("a code no larger than asked, or none", () => {
  const text = "A".repeat(500);
  const code = makeCode("", text, 40);
  assert.ok(code && makeCode("", text, code.version)?.version === code.version);
  assert.equal(makeCode("", text, 8), null);
  assert.equal(makeCode("", "A".repeat(6000), 40), null);
});

test("the quiet zone is part of the drawing", () => {
  const code = /** @type {Code} */ (makeCode("", "HELLO", 40));
  assert.equal(drawCode(code).size, 29);
  assert.equal(drawCode(code, { quiet: 0 }).size, 21);
  assert.ok(drawCode(code).path.startsWith("M4 4h7v1h-7z"));
  assert.ok(drawCode(code, { quiet: 0 }).path.startsWith("M0 0h7v1h-7z"));
});
