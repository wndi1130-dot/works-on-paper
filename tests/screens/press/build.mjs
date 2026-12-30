// Build site/paper_press.network.json from its .hocon with the challenge's own builder, and check it.
//   AGENTIC_WEB=<their repository> node tests/screens/press/build.mjs [--check]
// The builder wants the network first in a manifest and writes its other files beside it, so it works in a folder of its own.
// The manifest here is the part the site's own manifest needs for this network. The lead's manifest joins it with the others.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL("./", import.meta.url));
const site = fileURLToPath(new URL("../../../site/", import.meta.url));
export const theirs = process.env.AGENTIC_WEB || "";

/** @returns {{ code: number | null, said: string, text: string }} */
export function build() {
  if (!theirs) throw new Error("Set AGENTIC_WEB to a copy of the challenge's repository.");
  const folder = mkdtempSync(join(tmpdir(), "press-"));
  try {
    mkdirSync(join(folder, "press"));
    copyFileSync(join(site, "paper_press.hocon"), join(folder, "paper_press.hocon"));
    copyFileSync(join(here, "agent-manifest.json"), join(folder, "agent-manifest.json"));
    const run = spawnSync(process.execPath, [join(theirs, "skills/agentify-website/scripts/build_network.mjs"), join(folder, "paper_press.hocon"), "--manifest", join(folder, "agent-manifest.json"), "--runtime", join(site, "runtime")], { encoding: "utf8" });
    const said = `${run.stdout}${run.stderr}`.replaceAll(folder, "");
    return { code: run.status, said, text: run.status === 0 ? readFileSync(join(folder, "paper_press.network.json"), "utf8") : "" };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { code, said, text } = build();
  console.log(said);
  const file = join(site, "paper_press.network.json");
  if (code === 0 && process.argv.includes("--check")) {
    if (readFileSync(file, "utf8").replace(/\r\n/g, "\n") !== text) { console.log("The published file is not what the source says. Run without --check."); process.exitCode = 1; }
  } else if (code === 0) writeFileSync(file, text);
  else process.exitCode = 1;
}
