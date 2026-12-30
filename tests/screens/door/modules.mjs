// Every module the first screen stands on, asked for at once: without the list the browser learns of them one step at a time.
//   node tests/screens/door/modules.mjs            says whether the list in site/index.html is the real one
//   node tests/screens/door/modules.mjs --write    writes it
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const site = new URL("../../../site/", import.meta.url), PAGE = new URL("index.html", site);
const LINKS = /(?:<link rel="modulepreload"[^>]*>\r?\n)+/;

/** What a module names at its top: `import … from "x"`, `export … from "x"` and `import "x"`. Pure. @param {string} source @returns {string[]} */
export function named(source) {
  return [...source.matchAll(/^(?:import|export)\b[^"';]*?\bfrom\s*"(\.[^"]+)"|^import\s*"(\.[^"]+)"/gm)].map((m) => m[1] ?? m[2]);
}

/** The modules a page needs before the first of them can run, nearest first. @param {string} from a path under site/ @returns {string[]} */
export function needed(from) {
  const found = [from];
  for (const path of found) {
    if (!path.endsWith(".js")) continue;
    const here = new URL(path, site);
    for (const name of named(readFileSync(here, "utf8"))) {
      const next = new URL(name, here).href.slice(site.href.length);
      if (!found.includes(next)) found.push(next);
    }
  }
  return found;
}

/** @param {string} html */
export const listed = (html) => [...html.matchAll(/<link rel="modulepreload"[^>]* href="([^"]+)">/g)].map((m) => m[1]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const html = readFileSync(PAGE, "utf8"), list = needed("door/app.js");
  if (process.argv.includes("--write")) {
    if (!LINKS.test(html)) throw new Error("site/index.html has no list to replace");
    writeFileSync(PAGE, html.replace(LINKS, list.map((path) => `<link rel="modulepreload"${path.endsWith(".json") ? ' as="json"' : ""} href="${path}">\n`).join("")));
    console.log(`${fileURLToPath(PAGE)}: ${list.length} modules`);
  } else {
    const have = listed(html);
    console.log(JSON.stringify({ missing: list.filter((p) => !have.includes(p)), needless: have.filter((p) => !list.includes(p)) }, null, 2));
  }
}
