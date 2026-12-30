// Every module a page cannot run without, asked for at once: without the list the browser learns of them one step at a time.
//   node tests/screens/door/modules.mjs                 says whether the list in site/index.html is the real one
//   node tests/screens/door/modules.mjs --write         writes it
//   node tests/screens/door/modules.mjs press r         the same for site/press/index.html and site/r/index.html, also with --write
//   node tests/screens/door/modules.mjs --all           the same for all five pages, also with --write
// What a page loads later with import(), and what a worker loads for itself, is left out: a page runs without it.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const site = new URL("../../../site/", import.meta.url);
const LINKS = /(?:<link rel="modulepreload"[^>]*>\r?\n)+/g;

/** The pages with a list, as paths under site/. */
export const PAGES = ["index.html", "press/index.html", "any/index.html", "r/index.html", "spec/index.html"];

/** What a module names at its top: `import … from "x"`, `export … from "x"` and `import "x"`. Pure. @param {string} source @returns {string[]} */
export function named(source) {
  return [...source.matchAll(/^(?:import|export)\b[^"';]*?\bfrom\s*"(\.[^"]+)"|^import\s*"(\.[^"]+)"/gm)].map((m) => m[1] ?? m[2]);
}

/** The modules a page needs before the first of them can run, nearest first. @param {string | string[]} from paths under the base @param {URL} [base] @returns {string[]} */
export function needed(from, base = site) {
  const found = [from].flat();
  for (const path of found) {
    if (!/\.m?js$/.test(path)) continue;
    const here = new URL(path, base);
    for (const name of named(readFileSync(here, "utf8"))) {
      const next = new URL(name, here).href.slice(base.href.length);
      if (!found.includes(next)) found.push(next);
    }
  }
  return found;
}

/** A path written in a page, as a path under site/. @param {string} path @param {string} page */
const under = (path, page) => new URL(path, new URL(page, site)).href.slice(site.href.length);

/** A path under site/, as a page writes it. @param {string} path @param {string} page */
const seenFrom = (path, page) => {
  const folder = page.slice(0, page.lastIndexOf("/") + 1);
  return path.startsWith(folder) ? path.slice(folder.length) : "../".repeat(folder.split("/").length - 1) + path;
};

/** The modules in a page's list. @param {string} html @param {string} [page] */
export const listed = (html, page = "index.html") => [...html.matchAll(/<link rel="modulepreload"[^>]* href="([^"]+)">/g)].map((m) => under(m[1], page));

/** The programs a page starts with. @param {string} html @param {string} page */
export const entries = (html, page) => [...html.matchAll(/<script\b(?=[^>]*\btype="module")[^>]*\bsrc="([^"]+)"/g)].map((m) => under(m[1], page));

/** What the page's list should be. @param {string} html @param {string} page */
export const wanted = (html, page) => needed(entries(html, page));

/** @param {string} html @param {string} page */
export function isOld(html, page) {
  const have = listed(html, page), list = wanted(html, page);
  return { missing: list.filter((p) => !have.includes(p)), needless: have.filter((p) => !list.includes(p)) };
}

/** The page with the right list in place of the one it has. @param {string} html @param {string} page */
export function withList(html, page) {
  if (html.match(LINKS)?.length !== 1) throw new Error(`site/${page} must have one list to replace, in one piece`);
  const rows = wanted(html, page).map((path) => `<link rel="modulepreload"${path.endsWith(".json") ? ' as="json"' : ""} href="${seenFrom(path, page)}">\n`);
  return html.replace(LINKS, () => rows.join(""));
}

/** The pages a command names: "press" is press/index.html. None named: the front page. @param {string[]} words */
function asked(words) {
  if (words.includes("--all")) return PAGES;
  const names = words.filter((word) => !word.startsWith("--"));
  const pages = names.map((name) => PAGES.find((page) => page === name || page === `${name}/index.html`) ?? name);
  const strange = pages.find((page) => !PAGES.includes(page));
  if (strange) throw new Error(`No page ${strange}. There are: ${PAGES.join(", ")}`);
  return pages.length ? pages : [PAGES[0]];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const words = process.argv.slice(2), pages = asked(words), found = /** @type {Record<string, ReturnType<typeof isOld>>} */ ({});
  for (const page of pages) {
    const file = new URL(page, site), html = readFileSync(file, "utf8");
    if (words.includes("--write")) {
      const next = withList(html, page);
      if (next !== html) writeFileSync(file, next);
      console.log(`${fileURLToPath(file)}: ${listed(next, page).length} modules`);
    } else found[page] = isOld(html, page);
  }
  if (!words.includes("--write")) console.log(JSON.stringify(pages.length === 1 ? found[pages[0]] : found, null, 2));
}
