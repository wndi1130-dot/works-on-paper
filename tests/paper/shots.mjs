// Prints everything this part makes, to be looked at:  node tests/paper/shots.mjs [folder]
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { openPress } from "../../tools/print.mjs";
import { inLang, LANGS, samples } from "./samples.mjs";

const out = process.argv[2] || fileURLToPath(new URL("./shots/", import.meta.url));
await mkdir(out, { recursive: true });
const jobs = await samples();
const press = await openPress();
try {
  for (const lang of LANGS) for (const [name, job] of [["take_home_sheet", jobs.takeHome], ["storm_sheet", jobs.storm]]) await writeFile(join(out, `${name}.${lang}.png`), await press.picture(inLang(job, lang), { dpi: 200 }));
  await writeFile(join(out, "little_oven_pizza.png"), await press.picture(jobs.pizza, { dpi: 300 }));
  await writeFile(join(out, "take_home_sheet.letter.pdf"), await press.pdf(jobs.takeHome));
  await writeFile(join(out, "take_home_sheet.a4.pdf"), await press.pdf(jobs.takeHome, { a4: true }));
} finally { await press.close(); }
