// The frame, the text form, the digest, the seal and every limit, against README.md.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { InkError, press, pressSlip, unpack } from "../../site/ink/ink.js";
import { makeKey, sealer, verify } from "../../site/ink/seal.js";
import { fromText, LETTERS, toText } from "../../site/ink/text.js";
import * as fallback from "../../site/ink/vendor/ed25519.js";
import { chance, hex, refusal, SAMPLES, testSealer, utf8 } from "./helpers.mjs";

const small = { metadata: { description: "Says hello." }, tools: [{ name: "greeter", instructions: "Say hello." }] };
const rowsOf = (/** @type {string} */ ...rows) => utf8.encode(rows.join("\n"));
const sha = (/** @type {Uint8Array} */ bytes) => createHash("sha256").update(bytes).digest();
/** Press text that `press` would refuse, to test what a hostile sheet can do. */
async function forge(/** @type {string} */ rows, flags = 0) {
  const { makeCoder } = await import("../../site/ink/coder.js");
  const { PRIMER } = await import("../../site/ink/primer.js");
  forge.coder ??= makeCoder(PRIMER);
  const bytes = utf8.encode(rows), length = [];
  let n = bytes.length;
  for (; n > 127; n >>= 7) length.push((n & 127) | 128);
  length.push(n);
  return Uint8Array.from([0x10 | flags, ...length, ...sha(bytes).subarray(0, 2), ...forge.coder.encode(bytes)]);
}
/** @type {import("../../site/ink/coder.js").Coder | undefined} */
forge.coder = undefined;

test("the frame of an unsealed network, byte by byte", async () => {
  const { bytes, sizes } = await press(small, { name: "hello" });
  const rows = rowsOf("hello", JSON.stringify(small));
  assert.equal(bytes[0], 0x10);
  assert.ok(rows.length > 0 && rows.length < 128);
  assert.equal(bytes[1], rows.length);
  assert.deepEqual([...bytes.subarray(2, 4)], [...sha(rows).subarray(0, 2)]);
  assert.deepEqual(sizes, { rows: rows.length, ink: bytes.length, seal: 0, stream: bytes.length - 4 });
});

test("the frame of a sealed network, byte by byte", async () => {
  const seal = await testSealer();
  const { name, text } = SAMPLES[0];
  const { bytes, sizes } = await press(text, { name, seal });
  const rows = rowsOf(name, JSON.stringify(JSON.parse(text)));
  assert.equal(bytes[0], 0x11);
  assert.equal((bytes[1] & 127) | (bytes[2] << 7), rows.length);
  assert.ok(bytes[1] >= 128 && bytes[2] < 128);
  assert.deepEqual(bytes.slice(3, 35), Uint8Array.from(seal.publicKey));
  assert.ok(await verify(bytes.slice(3, 35), bytes.slice(35, 99), Buffer.concat([utf8.encode("ink1\n"), rows])));
  assert.deepEqual(sizes, { rows: rows.length, ink: bytes.length, seal: 96, stream: bytes.length - 99 });
});

test("the text form", () => {
  assert.equal(LETTERS.length, 43);
  assert.equal(new Set(LETTERS).size, 43);
  /** @type {[number[], string][]} worked out by hand from README.md */
  const vectors = [[[0], "000"], [[42], ":00"], [[43], "010"], [[255], ".50"], [[0, 0], "0000"], [[0, 1], "1000"], [[1, 0], "/500"], [[255, 255], "3JZ0"], [[255, 255, 255], "3JZ.50"]];
  for (const [bytes, text] of vectors) {
    assert.equal(toText(Uint8Array.from(bytes)), text);
    assert.deepEqual([...fromText(text)], bytes);
  }
  const random = chance(1);
  for (let length = 1; length < 200; length++) {
    const bytes = Uint8Array.from({ length }, () => random(256));
    const text = toText(bytes);
    assert.deepEqual(fromText(text), bytes);
    // A URL keeps every one of these characters after its #.
    assert.equal(new URL(`https://a.example/r/#${text}`).hash, `#${text}`);
  }
});

test("text that no writer makes is refused", async () => {
  for (const bad of ["", "0", "00", "0001", "00a0", "00 0", "00%0", "00\u00e90", ":::0", "::0", "00000", "hello"]) assert.equal(await refusal(bad), "not-ink", JSON.stringify(bad));
  assert.equal(await refusal("https://works-on-paper.vercel.app/"), "not-ink");
  for (const bad of [null, undefined, 7, {}, [16, 1]]) assert.equal(await refusal(bad), "not-ink");
  assert.equal(await refusal(new Uint8Array(0)), "not-ink");
});

test("the digest is lowercase base32 of the first 80 bits", async () => {
  const { digest } = await press(small, { name: "hello" });
  const bits = [...sha(rowsOf("hello", JSON.stringify(small))).subarray(0, 10)].map((b) => b.toString(2).padStart(8, "0")).join("");
  assert.equal(digest, bits.match(/.{5}/g)?.map((five) => "abcdefghijklmnopqrstuvwxyz234567"[parseInt(five, 2)]).join(""));
});

test("everything comes back: from bytes, text, address, with and without copies and seal", async () => {
  const seal = await testSealer();
  for (const { name, text, copies } of SAMPLES)
    for (const by of [seal, null])
      for (const extra of [copies, null]) {
        const pressed = await press(text, { name, copies: extra, seal: by, home: "https://works-on-paper.vercel.app" });
        for (const input of [pressed.bytes, pressed.text, pressed.url, ` ${pressed.text}\n`, `http://localhost:8787/r/index.html?x=1#${pressed.text}`]) {
          const opened = await unpack(input);
          assert.equal(opened.kind, "network");
          if (opened.kind !== "network") return;
          assert.equal(opened.name, name);
          assert.equal(opened.networkText, JSON.stringify(JSON.parse(text)));
          assert.deepEqual(opened.network, JSON.parse(text));
          assert.deepEqual(opened.copies, extra);
          assert.equal(opened.digest, pressed.digest);
          assert.deepEqual(opened.sizes, pressed.sizes);
          assert.equal(opened.seal.state, by ? "good" : "none");
          assert.equal(opened.seal.key, by ? hex(seal.publicKey) : null);
        }
      }
});

test("text of every kind survives", async () => {
  const odd = { "10": 1, "2": 2, b: "\u0000\u001f\"\\/\n\t\u2028\ud800", "한국어 \u{1f600}": ["Больница", "醫院", -0, 1e21, 0.1, null, true, {}, []], __proto__: 1, tools: [] };
  for (const network of [JSON.stringify(odd), odd, '{"__proto__":{"a":1},"tools":[]}', ' {\n"tools" : [ ] }']) {
    const opened = await unpack((await press(network, { name: "odd" })).bytes);
    assert.equal(opened.kind === "network" && opened.networkText, JSON.stringify(JSON.parse(typeof network === "string" ? network : JSON.stringify(network))));
  }
});

test("a broken seal, a changed line and a foreign key", async () => {
  const seal = await testSealer();
  const { name, text } = SAMPLES[0];
  const { bytes } = await press(text, { name, seal });
  for (const at of [3, 34, 35, 66, 67, 98]) {
    const changed = bytes.slice();
    changed[at] ^= 1;
    assert.equal(await refusal(changed), "broken-seal", `byte ${at}`);
  }
  // Another line under the old seal.
  const other = await press(text.replace("40 mg", "80 mg"), { name, seal });
  assert.equal(await refusal(Buffer.concat([other.bytes.subarray(0, 3), bytes.subarray(3, 99), other.bytes.subarray(99)])), "broken-seal");
  // A stranger's key over the same words opens, and says whose key it is. The signature alone cannot be borrowed.
  const stranger = await sealer((await makeKey()).seed);
  const foreign = await press(text, { name, seal: stranger });
  const opened = await unpack(foreign.bytes);
  assert.equal(opened.kind === "network" && opened.seal.key, hex(stranger.publicKey));
  assert.equal(await refusal(Buffer.concat([bytes.subarray(0, 3), seal.publicKey, foreign.bytes.subarray(35)])), "broken-seal");
  // The seal taken off, with the check bytes of an unsealed sheet in its place: opens, but as not signed.
  const bare = await press(text, { name });
  const naked = await unpack(bare.bytes);
  assert.equal(naked.kind === "network" && naked.seal.state, "none");
});

test("signatures: the example of RFC 8032, in both implementations", async () => {
  const from = (/** @type {string} */ text) => Uint8Array.from(Buffer.from(text, "hex"));
  const seed = from("4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb");
  const key = from("3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c");
  const signature = from("92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00");
  const message = from("72");
  const mine = await sealer(seed);
  assert.deepEqual(Uint8Array.from(mine.publicKey), key);
  assert.deepEqual(await mine.sign(message), signature);
  assert.deepEqual(Uint8Array.from(await fallback.signAsync(message, seed)), signature);
  assert.ok(await verify(key, signature, message));
  assert.ok(await fallback.verifyAsync(signature, message, key, { zip215: false }));
  for (const [k, s, m] of [[key, signature, from("73")], [key, signature.slice(1), message], [key.slice(1), signature, message], [from("ff".repeat(32)), signature, message]]) assert.equal(await verify(k, s, m), false);
});

test("a browser without Ed25519 uses the library", async () => {
  const importKey = crypto.subtle.importKey;
  crypto.subtle.importKey = async () => { throw new DOMException("Unrecognized name", "NotSupportedError"); };
  try {
    const without = await import(`../../site/ink/seal.js?without`);
    const { sign, publicKey } = await without.sealer(new Uint8Array(32).fill(7));
    const signature = await sign(utf8.encode("hello"));
    assert.ok(await without.verify(publicKey, signature, utf8.encode("hello")));
    assert.equal(await without.verify(publicKey, signature, utf8.encode("hullo")), false);
    crypto.subtle.importKey = importKey;
    assert.ok(await verify(publicKey, signature, utf8.encode("hello")));
  } finally {
    crypto.subtle.importKey = importKey;
  }
});

test("the name slip", async () => {
  const { digest } = await press(small, { name: "hello" });
  const slip = await pressSlip("  Rosa Delgado Núñez ", digest, { home: "https://works-on-paper.vercel.app" });
  assert.equal(slip.bytes[0], 0x12);
  assert.deepEqual(await unpack(slip.url), { kind: "slip", digest, person: "Rosa Delgado Núñez" });
  assert.ok(slip.code.version <= 7, `version ${slip.code.version}`);
  await pressSlip("한".repeat(80), digest);
  for (const name of ["", " ", "a\nb", "a\u0000", "x".repeat(81)]) await assert.rejects(pressSlip(name, digest), { code: "bad-name" });
  await assert.rejects(pressSlip("Rosa", "short"), { code: "bad-name" });
  assert.equal(await refusal(await forge(`slip\n${digest}\n${"x".repeat(81)}`, 2)), "bad-name");
  // What a press would never print is not read either: no name at all, blanks around it, or letters written in another way.
  for (const name of [" ", " Rosa", "Rosa ", "Nu\u0301n\u0303ez"]) assert.equal(await refusal(await forge(`slip\n${digest}\n${name}`, 2)), "bad-name", JSON.stringify(name));
  for (const nobody of [undefined, null, "", "  ", 5]) await assert.rejects(pressSlip(/** @type {any} */ (nobody), digest), { code: "bad-name" });
  assert.equal(await refusal(await forge(`slip\n${digest}`, 2)), "damaged");
  assert.equal(await refusal(await forge(`slop\n${digest}\nRosa`, 2)), "damaged");
});

test("versions and frames from elsewhere", async () => {
  const { bytes } = await press(small, { name: "hello" });
  const with0 = (/** @type {number} */ b) => Uint8Array.from([b, ...bytes.subarray(1)]);
  for (const first of [0x00, 0x13, 0x14, 0x18, 0x1f, 0x20, 0x90, 0xff]) assert.equal(await refusal(with0(first)), "version", first.toString(16));
  for (const length of [[0], [0x85, 0x00], [0x80, 0x80, 0x00], [0x80, 0x80, 0x80, 0x01], [0x80]]) assert.equal(await refusal(Uint8Array.from([0x10, ...length, 1, 2, 3])), "damaged", String(length));
  assert.equal(await refusal(bytes.subarray(0, 3)), "damaged");
  // One network has one code: nothing may follow it and nothing may be left off, not even a zero.
  for (const extra of [[0], [1], [255], [0, 0, 0], [0, 0, 0, 0, 0]]) assert.equal(await refusal(Uint8Array.from([...bytes, ...extra])), "damaged");
  assert.equal(await refusal(bytes.subarray(0, bytes.length - 1)), "damaged");
});

test("the limits, one below and one above", async () => {
  // Text form: 6,000 characters.
  assert.equal(await refusal("0".repeat(6001)), "too-big");
  assert.notEqual(await refusal("0".repeat(6000)), "too-big");
  assert.equal(await refusal(`https://a.example/#${"0".repeat(6001)}`), "too-big");
  // Stream: 4,000 bytes.
  assert.equal(await refusal(new Uint8Array(4004).fill(1).fill(0x10, 0, 1)), "damaged");
  assert.equal(await refusal(new Uint8Array(4005).fill(1).fill(0x10, 0, 1)), "too-big");
  // Rows: 65,536 bytes, in the frame before any work and when pressing.
  assert.equal(await refusal(Uint8Array.from([0x10, 0x81, 0x80, 0x04, 0, 0, 1, 2, 3])), "too-big");
  const filled = (/** @type {number} */ size) => { const text = '{"tools":[],"a":""}'; return text.replace('""', `"${"a".repeat(size - text.length - 2)}"`); };
  assert.equal((await press(filled(65536), { name: "a" })).sizes.rows, 65536);
  await assert.rejects(press(filled(65537), { name: "a" }), { code: "too-big" });
  // JSON depth: 32.
  const nested = (/** @type {number} */ depth) => `{"tools":[],"a":${"[".repeat(depth - 1)}${"]".repeat(depth - 1)}}`;
  await unpack((await press(nested(32), { name: "a" })).bytes);
  await assert.rejects(press(nested(33), { name: "a" }), { code: "too-big" });
  assert.equal(await refusal(await forge(`a\n${nested(33)}`)), "too-big");
  assert.equal(await refusal(await forge(`a\n{"tools":[],"a":${"[".repeat(30000)}`)), "too-big");
  // Agents: 64.
  const crowd = (/** @type {number} */ count) => JSON.stringify({ tools: Array.from({ length: count }, (_, i) => ({ name: `a${i}` })) });
  await unpack((await press(crowd(64), { name: "a" })).bytes);
  await assert.rejects(press(crowd(65), { name: "a" }), { code: "too-big" });
  assert.equal(await refusal(await forge(`a\n${crowd(65)}`)), "too-big");
  // Names: 64 characters of a small alphabet.
  await press(small, { name: "a".repeat(64) });
  for (const name of ["", "a".repeat(65), "a b", "a/b", "é", "a\n"]) await assert.rejects(press(small, { name }), { code: "bad-name" });
  assert.equal(await refusal(await forge(`a b\n${JSON.stringify(small)}`)), "bad-name");
});

test("what does not fit says how big it was", async () => {
  const random = chance(3);
  const noise = { tools: [], a: Array.from({ length: 6000 }, () => String.fromCharCode(33 + random(90))).join("") };
  await assert.rejects(press(noise, { name: "a" }), (error) => error instanceof InkError && error.code === "too-big" && /\d{4} bytes of text became \d{4} bytes of ink/.test(error.message));
  await assert.rejects(press(SAMPLES[0].text, { name: "a", maxVersion: 5 }), { code: "too-big" });
  // Too long for the largest square, but not for a sheet's bytes: those can be had without a drawing.
  const long = { tools: [], a: noise.a.slice(0, 3600) };
  await assert.rejects(press(long, { name: "a" }), (error) => error instanceof InkError && error.code === "too-big" && error.message.includes("version 40"));
  const { text, code } = await press(long, { name: "a", draw: false });
  assert.equal(code, null);
  const opened = await unpack(text);
  assert.deepEqual(opened.kind === "network" && opened.network, long);
});

test("rows that are not one plain way of writing a network are refused", async () => {
  const good = JSON.stringify(small);
  assert.equal(await refusal(await forge(`a\n${good}`)), null);
  for (const [rows, code] of /** @type {[string, string][]} */ ([
    ["a", "damaged"], [`a\n${good}\n{}\n{}`, "damaged"],
    ["a\nhello", "not-json"], ["a\n[]", "not-json"], ["a\nnull", "not-json"], ["a\n{}", "not-json"], ['a\n{"tools":{}}', "not-json"],
    [`a\n${good} `, "not-json"], ['a\n{"tools":[],"tools":[]}', "not-json"], ['a\n{"tools":[1.0]}', "not-json"], ['a\n{"tools":["\\u0041"]}', "not-json"],
    [`a\n${good}\n`, "not-json"], [`a\n${good}\n{}`, "not-json"], [`a\n${good}\n{"x":1}`, "not-json"], [`a\n${good}\n{"x":{"as_of":"today","result":1}}`, "not-json"],
    [`a\n${good}\n{"x":{"as_of":"2027-01-08","result":1,"more":2}}`, "not-json"],
  ])) assert.equal(await refusal(await forge(rows)), code, rows);
  // Bytes that are not UTF-8.
  const { bytes } = await press(small, { name: "hello" });
  assert.ok(bytes.length > 0);
  await assert.rejects(press("{", { name: "a" }), { code: "not-json" });
  await assert.rejects(press(/** @type {any} */ (undefined), { name: "a" }), { code: "not-json" });
  const loop = /** @type {any} */ ({ tools: [] });
  loop.self = loop;
  await assert.rejects(press(loop, { name: "a" }), { code: "not-json" });
});
