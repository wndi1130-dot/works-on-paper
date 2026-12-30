// Any two test files can run at the same time: no server of theirs sits on a port that is written down, and none leans on another file's server.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, rmdirSync, symlinkSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { callersOf } from "../../ward/bridge/bridge-actions.js";
import { callingSite } from "../ward/browser.mjs";
import { launch, shut } from "./reader/chrome.mjs";
import { missing, site } from "./door/browser.mjs";
import { ALLOWED, onAllowed } from "./ports.mjs";
import { clearOld } from "./press/browser.mjs";
import { provider, start, theirs } from "./press/server.mjs";

const TESTS = new URL("../", import.meta.url);

test("no test of the screens, the ward, the scan or the whole site names the port it listens on", () => {
  const found = [];
  for (const folder of ["screens/", "ward/", "scan/", "e2e/"]) for (const file of readdirSync(new URL(folder, TESTS), { recursive: true }).map(String).filter((f) => /\.m?js$/.test(f))) {
    readFileSync(new URL(folder + file.replaceAll("\\", "/"), TESTS), "utf8").split("\n").forEach((line, i) => {
      if (/(?:\b(?:start|theirs|provider|serveReader|listen)\(|\bport(?: = |: )|\bPORT = )\D{0,40}\b[1-9]\d{3,4}\b/.test(line)) found.push(`${folder}${file}:${i + 1} ${line.trim().slice(0, 90)}`);
    });
  }
  assert.deepEqual(found, []);
});

test("servers of two files that run together are all somewhere else", async () => {
  const both = () => Promise.all([start(), theirs({ a: "{}" }), provider(() => {})]);
  const servers = (await Promise.all([both(), both()])).flat();
  try {
    assert.equal(new Set(servers.map((s) => s.origin)).size, 6);
    for (const { origin } of servers) assert.ok((await fetch(`${origin}/agent-manifest.json`)).status < 500, origin);
  } finally { await Promise.all(servers.map((s) => s.close())); }
});

test("a page that asks the ward stands at an address the ward answers, whatever else is taken", async () => {
  const taken = (/** @type {number} */ port) => new Promise((done, fail) => { const server = createServer(); server.once("error", fail).listen(port, "localhost", () => done(server)); });
  const one = await onAllowed(taken), port = one.address().port;
  try {
    assert.ok(ALLOWED.includes(port) && callersOf("127.0.0.1").includes(`http://localhost:${port}`));
    await assert.rejects(onAllowed(taken, [port]), /None of the 1 ports/);
    const callers = await Promise.all([callingSite({ wardPort: 1 }), callingSite({ wardPort: 1 }), callingSite({ wardPort: 1, host: "[::1]" })]);
    try {
      assert.equal(new Set(callers.map((c) => c.origin)).size, 3);
      for (const { origin } of callers) assert.ok(ALLOWED.includes(Number(new URL(origin).port)), origin);
    } finally { await Promise.all(callers.map((c) => c.close())); }
    await assert.rejects(onAllowed(async () => { throw new Error("broken"); }), /broken/, "only a taken port is a reason to try the next");
  } finally { await new Promise((done) => one.close(done)); }
});

test("each door has a ward of its own at the printed address, and keeps it when the other one leaves", { skip: missing, timeout: 50000 }, async () => {
  const [first, second] = await Promise.all([site({ model: false }), site({ model: false })]);
  let browser;
  try {
    assert.notEqual(first.url, second.url);
    for (const { url } of [first, second]) assert.ok(callersOf("127.0.0.1").includes(new URL(url).origin), url);
    await first.close();
    browser = await launch(second.args);
    const page = await browser.newPage();
    await page.goto(second.url, { waitUntil: "domcontentloaded" });
    const names = await page.evaluate(async (address) => (await (await fetch(`${address}/paper-keys.json`)).json()).keys.map((/** @type {any} */ k) => k.name), second.printed);
    assert.deepEqual(names, ["Marrow Point General"]);
    const asked = await page.evaluate(() => fetch("https://example.com/").then(() => "reached", () => "no such place"));
    assert.equal(asked, "no such place", "and nothing else outside has an address");
  } finally { await shut(browser); await second.close(); }
});

test("clearing away old profiles is not stopped by one that a neighbor clears away in the same moment", async () => {
  // Listed, and gone when it is looked at: a link that leads nowhere is just that, every time.
  const gone = join(tmpdir(), `press-screens-chrome-gone-${process.pid}`);
  symlinkSync(join(tmpdir(), `nothing-${process.pid}`), gone, "junction");
  try { assert.equal(typeof (await clearOld()), "number"); } finally { try { rmdirSync(gone); } catch { /* cleared away with the rest */ } }
});
