// The set of props as the page will use it: every picture is there, true to size, see-through where it must be, and light enough.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const folder = new URL("../../site/ui/props/", import.meta.url);
const data = JSON.parse(await readFile(new URL("props.json", folder), "utf8"));
const props = Object.entries(data.props);

/** Size and alpha flag from the header of a WebP file. */
function header(bytes) {
  assert.equal(bytes.toString("latin1", 0, 4) + bytes.toString("latin1", 8, 12), "RIFFWEBP");
  const kind = bytes.toString("latin1", 12, 16);
  if (kind === "VP8X") return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3), alpha: (bytes[20] & 0x10) !== 0 };
  if (kind === "VP8 ") return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff, alpha: false };
  assert.equal(kind, "VP8L");
  const bits = bytes.readUInt32LE(21);
  return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff), alpha: (bits >>> 28 & 1) === 1 };
}

const files = new Map();
for (const [name, prop] of props) {
  const bytes = await readFile(new URL(prop.file, folder));
  files.set(name, { bytes, ...header(bytes) });
}

test("every part of the brief is in the set", () => {
  const needed = ["door", "door-lower", "door-dim", "door-lower-dim", "magnet-red", "magnet-black", "magnet-steel", "magnet-pizza",
    "phone", "phone-glass", "sticky", "receipt-top", "receipt-middle", "receipt-bottom", "paper-shadow"];
  for (const name of needed) assert.ok(data.props[name], name);
  const word = props.filter(([name]) => name.startsWith("letter-")).map(([, prop]) => prop.letter).join("");
  assert.equal(word, "WORKSONPAPER");
});

test("the folder holds the listed pictures and nothing else", async () => {
  const listed = [...props.map(([, prop]) => prop.file), "props.json"].sort();
  assert.deepEqual((await readdir(folder)).sort(), listed);
});

test("props.json tells the truth about size, inches and bytes", () => {
  for (const [name, prop] of props) {
    const file = files.get(name);
    assert.deepEqual(prop.px, [file.width, file.height], name);
    assert.equal(prop.bytes, file.bytes.length, name);
    prop.in.forEach((value, i) => assert.ok(Math.abs(value * data.pxPerInch - prop.px[i] * (prop.shrink ?? 1)) < 0.2, name));
  }
});

test("things are see-through around the edge, doors are solid", () => {
  for (const [name] of props) assert.equal(files.get(name).alpha, !name.startsWith("door"), name);
});

test("each thing lies inside its picture and has its real size", () => {
  const size = { "magnet-red": [0.9, 0.9], "magnet-black": [0.9, 0.9], "magnet-steel": [0.9, 0.9], "paper-shadow": [8.5, 11], phone: [2.9, 6], sticky: [2.6, 2.6] };
  for (const [name, prop] of props) {
    if (!prop.object) continue;
    const [x, y, w, h] = prop.object;
    assert.ok(x >= 0 && y >= 0 && x + w <= prop.in[0] + 0.006 && y + h <= prop.in[1] + 0.006, name);
    if (size[name]) assert.ok(Math.abs(w - size[name][0]) < 0.12 && Math.abs(h - size[name][1]) < 0.12, `${name} ${w} x ${h}`);
    if (prop.letter) assert.ok(h > 0.9 && h < 1.12, `${name} is ${h} in tall`);
  }
});

test("the three parts of the receipt stand on one line", () => {
  const [top, middle, bottom] = ["top", "middle", "bottom"].map((part) => data.props[`receipt-${part}`]);
  assert.equal(top.px[0], middle.px[0]);
  assert.equal(bottom.px[0], middle.px[0]);
});

test("weight: each door under 180 KB, the first screen under 700 KB", () => {
  for (const [name, prop] of props) if (name.startsWith("door")) assert.ok(prop.bytes < 180_000, `${name} ${prop.bytes}`);
  const first = props.filter(([name]) => !/^(door-|sticky|magnet-steel)/.test(name)).reduce((sum, [, prop]) => sum + prop.bytes, 0);
  assert.equal(first, data.firstScreenBytes);
  assert.ok(first < 700_000, `${first}`);
});
