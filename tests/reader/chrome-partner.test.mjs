// In a real browser: what is asked of the visitor before another site or the phone is touched,
// what is refused, and what is left behind.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { press } from "../../site/ink/ink.js";
import { PORT, WARD, ask, asked, call, inks, json, page, path, play, seal, sit, words } from "./chrome-kit.mjs";

test("the ward is asked only after yes, and then its own code answers", async () => {
  const { tab, out, troubles } = await page();
  try {
    const both = [inks.takeHome.url, inks.slip.url], toWard = () => out.filter((url) => url.startsWith(WARD));
    await sit(tab, both, "en", { consent: "decline" });
    play([call("ward_desk", { request: "Is sheet 5W-0108-07 still current?" }), words("[13]")]);
    const no = await ask(tab, "Is this sheet still current?");
    assert.deepEqual(toWard(), []);
    assert.equal(no.steps.find((s) => s.did === "consent").ok, false);

    await sit(tab, both, "en", { consent: "allow" });
    asked.length = 0;
    play([call("ward_desk", { request: "Is sheet 5W-0108-07 still current?" }), call("sheet_registry", { request: "5W-0108-07" }), call("website_check_sheet", { sheet: "5W-0108-07" }), words("It is current."), words("Sheet 5W-0108-07 is current."), words("[13]")]);
    const yes = await ask(tab, "Is this sheet still current?");
    assert.deepEqual(await tab.evaluate(() => /** @type {any} */ (window).cards), [{ host: `127.0.0.1:${PORT + 1}`, text: "Sheet 5W-0108-07: Is this sheet still current?" }]);
    assert.equal(yes.partner[0]?.result.current, true, `${JSON.stringify(yes.steps)}\n${asked.map((a) => a.messages.at(-1).content.slice(0, 400)).join("\n")}`);
    assert.ok(yes.steps.some((s) => s.did === "partner" && s.what === "says this sheet is current"));
    assert.deepEqual([yes.words, yes.lines, yes.none], [null, [13], false]);
    assert.doesNotMatch(JSON.stringify(asked), /Han-jun/); // the name reached no model
    assert.deepEqual(troubles, []);
  } finally { await tab.close(); }
});

test("a call needs a yes; a changed sheet does not open; leaving leaves nothing", async () => {
  const { tab, troubles } = await page();
  try {
    await tab.evaluate(() => caches.delete("ink")); // what the tests before this one left open
    for (const confirm of [false, true]) {
      await sit(tab, inks.takeHome.url, "en", { confirm });
      play([call("website_call_line", { line: 13 }), words("[13]")]);
      await ask(tab, "Can you call them?");
      assert.deepEqual(await tab.evaluate(() => /** @type {any} */ (window).dialled), confirm ? ["555-0142"] : []);
      await tab.evaluate(() => /** @type {any} */ (window).session.leave());
    }
    const changed = await press(JSON.parse(JSON.stringify(json("samples/take_home_sheet.network.json")).replace("take 2 pills", "take 3 pills")), { name: "take_home_sheet", seal: { publicKey: seal.publicKey, sign: async () => inks.takeHome.bytes.slice(35, 99) } });
    assert.equal(await tab.evaluate((ink) => import("/reader/open.js").then((m) => m.open(ink)).then(() => "opened", (e) => e.code), changed.url), "broken-seal");
    const left = await tab.evaluate(async (digest) => ({
      native: /native code/.test(Function.prototype.toString.call(fetch)), served: (await fetch(`/ink/${digest}/agent-manifest.json`)).status,
      cached: (await (await caches.open("ink")).keys()).length, local: localStorage.length, session: sessionStorage.length, cookie: document.cookie,
    }), inks.takeHome.digest);
    assert.deepEqual(left, { native: true, served: 404, cached: 0, local: 0, session: 0, cookie: "" });
    assert.deepEqual(troubles.filter((text) => !/404/.test(text)), []);
  } finally { await tab.close(); }
});

test("the runtime is the challenge's, byte for byte, and the ward runs the same one", () => {
  const files = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort().map((f) => `${relative(folder, f)} ${createHash("sha256").update(readFileSync(f)).digest("hex")}`);
  assert.deepEqual(files(path("site/runtime")), files(path("ward/runtime")));
});
