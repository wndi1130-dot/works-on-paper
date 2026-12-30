// Checks the types that our comments give, with TypeScript.   node tools/types.mjs
// The challenge's runtime and the vendored readers are used as they came, so what the checker thinks of their insides is left out.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const { stdout, stderr, error } = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", "jsconfig.json", "--noEmit", "--pretty", "false"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
if (error || stderr) throw error ?? new Error(stderr);
// A message goes on in the rows under it, which begin with a space.
const ours = stdout.split(/\n(?=\S)/).filter((message) => message.trim() && !/^[^(]*\/(?:runtime|vendor|node_modules)\//.test(message));
console.log(ours.length ? ours.join("\n") : "The types are right.");
process.exitCode = ours.length ? 1 : 0;
