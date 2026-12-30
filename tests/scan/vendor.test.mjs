import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const mine = (p) => readFileSync(new URL(`../../site/scan/vendor/${p}`, import.meta.url));
const root = new URL("../../node_modules/zxing-wasm/", import.meta.url);

test("the vendored reader is the published one but for one line", { skip: !existsSync(root) && "zxing-wasm is not installed" }, () => {
  const theirs = (p) => readFileSync(new URL(p, root));
  assert.ok(mine("zxing_reader.wasm").equals(theirs("dist/reader/zxing_reader.wasm")));
  assert.ok(mine("reader/index.js").equals(theirs("dist/es/reader/index.js")));
  assert.ok(mine("LICENSE.zxing-wasm.txt").equals(theirs("LICENSE")));
  const a = mine("share.js").toString().split("\n"), b = theirs("dist/es/share.js").toString().split("\n");
  assert.equal(a.length, b.length);
  const changed = a.map((line, i) => [line, b[i]]).filter(([x, y]) => x !== y);
  assert.equal(changed.length, 1);
  assert.match(changed[0][0], /new URL\(e, import\.meta\.url\)\.href/);
});

test("no address of another site in anything the scanner loads", () => {
  const folder = new URL("../../site/scan/", import.meta.url);
  const files = [...readdirSync(folder), "vendor/share.js", "vendor/reader/index.js"].filter((f) => f.endsWith(".js"));
  for (const f of files) assert.doesNotMatch(readFileSync(new URL(f, folder), "utf8"), /https?:\/\//, f);
});
