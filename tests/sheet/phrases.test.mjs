import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { FILE, phrases } from "./phrases.mjs";

test("docs/PHRASES.md is what the modules say today", () => {
  assert.equal(readFileSync(FILE, "utf8").replace(/\r\n/g, "\n"), phrases(), "run: node tests/sheet/phrases.mjs");
});

test("the folder imports nothing from outside itself", () => {
  const folder = new URL("../../site/sheet/", import.meta.url);
  for (const file of readdirSync(folder).filter((f) => f.endsWith(".js"))) {
    for (const [, from] of readFileSync(new URL(file, folder), "utf8").matchAll(/^(?:import|export)[^;]* from "([^"]+)"/gm)) assert.match(from, /^\.\/[\w-]+\.(js|json)$/, `${file} imports ${from}`);
  }
});
