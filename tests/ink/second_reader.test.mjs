// README.md must be enough to write another reader: second_reader.rs, built here, opens the same codes.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { press } from "../../site/ink/ink.js";
import { PRIMER } from "../../site/ink/primer.js";
import { SAMPLES, testSealer } from "./helpers.mjs";

const hasRust = spawnSync("rustc", ["--version"]).status === 0;

test("a reader in Rust gives the same rows", { skip: !hasRust && "rustc is not installed" }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "ink-"));
  try {
    const program = join(dir, "reader.exe"), primer = join(dir, "primer.txt");
    writeFileSync(primer, PRIMER);
    execFileSync("rustc", ["--edition", "2021", "-O", "-o", program, fileURLToPath(new URL("second_reader.rs", import.meta.url))], { stdio: ["ignore", "ignore", "pipe"] });
    const seal = await testSealer();
    const odd = { tools: [], "한국어": "Больница 醫院 \u{1f600}\n10. ten\n11. eleven \\n \" 555-0100", n: [1.5, -2, true, null] };
    for (const { name, text, copies, sealed } of [...SAMPLES, { name: "odd", text: JSON.stringify(odd), copies: null, sealed: false }]) {
      const { text: ink } = await press(text, { name, copies, seal: sealed ? seal : null });
      const rows = [name, JSON.stringify(JSON.parse(text)), ...(copies ? [JSON.stringify(copies)] : [])].join("\n");
      assert.equal(execFileSync(program, [primer, ink], { maxBuffer: 1 << 20 }).toString("utf8"), rows, name);
    }
  } finally {
    for (const file of readdirSync(dir)) rmSync(join(dir, file));
    rmdirSync(dir);
  }
});
