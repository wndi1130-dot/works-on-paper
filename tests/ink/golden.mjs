// The bytes every reader must make of the samples.
//   node tests/ink/golden.mjs --write    after the samples or the primer changed (tools/primer/build.mjs does it too)
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { press } from "../../site/ink/ink.js";
import { PRIMER } from "../../site/ink/primer.js";
import { hex, SAMPLES, testSealer } from "./helpers.mjs";

export async function makeGolden() {
  const seal = await testSealer();
  const samples = [];
  for (const { name, text, copies, sealed } of SAMPLES) {
    const pressed = await press(text, { name, copies, seal: sealed ? seal : null, home: "https://works-on-paper.vercel.app" });
    samples.push({ name, digest: pressed.digest, sizes: pressed.sizes, version: pressed.code.version, level: pressed.code.level, bytes: hex(pressed.bytes) });
  }
  return { primer: createHash("sha256").update(PRIMER).digest("hex"), samples };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv.includes("--write")) throw new Error("Say --write to replace the golden values.");
  const golden = await makeGolden();
  writeFileSync(new URL("golden.json", import.meta.url), JSON.stringify(golden, null, 2) + "\n");
  for (const { name, sizes, version, level } of golden.samples) console.log(`${name}: ${sizes.rows} bytes of text, ${sizes.ink} of ink, version ${version}-${level}`);
}
