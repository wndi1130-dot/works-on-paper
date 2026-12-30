// Every page asks at once for the modules it cannot run without. Without the list the browser learns of them one step at a time. No browser needed.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { entries, isOld, listed, named, needed, PAGES, wanted, withList } from "./door/modules.mjs";

const root = new URL("../../", import.meta.url), site = new URL("site/", root);
const read = (/** @type {string} */ path) => readFileSync(new URL(path, site), "utf8");
const AGAIN = "run: node tests/screens/door/modules.mjs --all --write";

test("the five pages are the ones with a list", () => {
  assert.deepEqual(PAGES, ["index.html", "press/index.html", "any/index.html", "r/index.html", "spec/index.html"]);
});

for (const page of PAGES) test(`${page} asks at once for every module it needs to run, and for no other`, () => {
  const html = read(page), have = listed(html, page);
  assert.ok(entries(html, page).length > 0, "a page with a program");
  assert.deepEqual([...have].sort(), wanted(html, page).sort(), AGAIN);
  assert.equal(new Set(have).size, have.length, "none is named twice");
  for (const path of have) assert.ok(existsSync(fileURLToPath(new URL(path, site))), path);
});

test("a list that is old is seen: one module too few, one too many", () => {
  const page = "press/index.html", html = read(page), row = '<link rel="modulepreload" href="press.js">\n';
  assert.ok(html.includes(row), AGAIN);
  assert.deepEqual(isOld(html, page), { missing: [], needless: [] });
  assert.deepEqual(isOld(html.replace(row, ""), page), { missing: ["press/press.js"], needless: [] });
  assert.deepEqual(isOld(html.replace(row, `${row}<link rel="modulepreload" href="../r/camera.js">\n`), page), { missing: [], needless: ["r/camera.js"] });
  assert.equal(withList(html.replace(row, ""), page), html, "and writing it again puts it right");
});

test("what a page loads later is not in its list", () => {
  // Each of these is behind an import() that waits for a press of a button or a picture.
  for (const [page, later] of [["index.html", "reader/session.js"], ["r/index.html", "reader/open.js"], ["r/index.html", "r/camera.js"], ["press/index.html", "runtime/generated/agent-runner.bundle.js"]]) assert.ok(!listed(read(page), page).includes(later), `${page}: ${later}`);
});

// A module script without crossorigin is fetched in the mode "same-origin", and so is a modulepreload without it.
// With another mode, or with a hash the script does not have, a browser may throw the first answer away and ask again.
test("a list asks in the same way as the script does, so that nothing is fetched twice", () => {
  for (const page of PAGES) {
    const html = read(page);
    for (const [row] of html.matchAll(/<link rel="modulepreload"[^>]*>/g)) assert.match(row, /^<link rel="modulepreload"(?: as="json")? href="[^":?#]+\.(?:js|mjs|json)">$/, page);
    for (const [row] of html.matchAll(/<script\b[^>]*\btype="module"[^>]*>/g)) assert.doesNotMatch(row, /crossorigin|integrity|\?/, page);
  }
});

test("the content policy lets a page take its own modules, and only those", () => {
  const { headers } = JSON.parse(readFileSync(new URL("vercel.json", root), "utf8"));
  const policy = headers[0].headers.find((/** @type {{ key: string }} */ h) => h.key === "Content-Security-Policy").value;
  assert.match(policy, /(?:^|; )script-src 'self'(?: |;)/);
  assert.doesNotMatch(policy, /script-src-elem/);
  assert.ok(new RegExp(`^${headers[0].source}$`).test("/press/index.html"));
});

test("the imports we read are the imports the engine sees", () => {
  const paths = [...new Set(PAGES.flatMap((page) => wanted(read(page), page)))];
  const files = paths.filter((path) => !path.endsWith(".json")).map((path) => fileURLToPath(new URL(path, site)));
  // The engine's own list of what a module asks for. It needs a flag, so it is asked in a second process.
  const ask = `import vm from "node:vm"; import { readFileSync } from "node:fs";
    const asks = (m) => m.moduleRequests?.map((r) => r.specifier) ?? m.dependencySpecifiers;
    console.log(JSON.stringify(process.argv.slice(1).map((f) => [...new Set(asks(new vm.SourceTextModule(readFileSync(f, "utf8"))))].sort())));`;
  const { stdout, stderr, status } = spawnSync(process.execPath, ["--no-warnings", "--experimental-vm-modules", "--input-type=module", "-e", ask, ...files], { encoding: "utf8" });
  assert.equal(status, 0, stderr);
  const seen = JSON.parse(stdout);
  assert.equal(seen.length, files.length);
  files.forEach((file, i) => {
    const ours = named(readFileSync(file, "utf8"));
    assert.deepEqual([...new Set(ours)].sort(), seen[i], file);
  });
});

test("a module that ends in .mjs is walked like any other", () => {
  const folder = mkdtempSync(join(tmpdir(), "preloads-"));
  try {
    writeFileSync(join(folder, "a.js"), 'import "./b.mjs";\n');
    writeFileSync(join(folder, "b.mjs"), 'import "./c.js";\n');
    writeFileSync(join(folder, "c.js"), "export {};\n");
    assert.deepEqual(needed("a.js", pathToFileURL(`${folder}/`)), ["a.js", "b.mjs", "c.js"]);
  } finally { rmSync(folder, { recursive: true }); }
});
