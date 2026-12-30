// The ward's page in a real browser: with the assistant broken, by keyboard, small and dark.
import assert from "node:assert/strict";
import test from "node:test";
import { serve } from "../../tools/serve.mjs";
import { withChrome } from "./browser.mjs";

const small = [[320, false], [375, true], [1440, true]];

test("the page works without its assistant, by keyboard, at 375 px and in the dark", { timeout: 150000 }, async () => {
  const ward = await serve({ folder: "ward", host: "127.0.0.1", port: 0 });
  try {
    await withChrome(async (browser) => {
      const page = await browser.newPage();
      const broken = [];
      page.on("pageerror", (error) => broken.push(error.message));
      await page.setViewport({ width: 375, height: 812 });
      await page.setRequestInterception(true);
      page.on("request", (request) => (new URL(request.url()).pathname.startsWith("/runtime/") ? request.abort() : request.continue()));
      await page.goto(`${ward.origin}/`, { waitUntil: "networkidle0" });
      assert.match(await page.$eval("#assistant-status", (line) => line.textContent), /could not load/);

      // Tab only, from the top of the page.
      const at = () => page.evaluate(() => document.activeElement.id || document.activeElement.textContent.trim());
      const tabTo = async (name) => { for (let i = 0; i < 12; i += 1) { await page.keyboard.press("Tab"); if ((await at()) === name) return; } throw new Error(`Tab never reached ${name}`); };
      await page.keyboard.press("Tab");
      assert.equal(await at(), "Skip to the ward's page");
      await tabTo("sheet-number");
      await page.keyboard.type("nonsense");
      await page.keyboard.press("Enter");
      assert.equal(await at(), "sheet-number");
      assert.match(await page.$eval("#sheet-number-error", (line) => line.textContent), /looks like 5W-0108-07/);
      await page.keyboard.down("Control"); await page.keyboard.press("a"); await page.keyboard.up("Control");
      await page.keyboard.type("5w 0108 07");
      await page.keyboard.press("Enter");
      assert.match(await page.$eval("#sheet-result", (box) => box.innerText), /Yes, it is current/);
      await tabTo("call-sheet");
      await page.keyboard.type("5W-0108-07");
      await page.keyboard.press("Enter");
      assert.equal(await at(), "call-about", "the first thing missing gets focus");
      await page.keyboard.type("the salt limit");
      await page.keyboard.down("Shift"); await page.keyboard.press("Tab"); await page.keyboard.up("Shift");
      assert.equal(await at(), "call-name");
      await page.keyboard.type("Rosa Delgado");
      await page.keyboard.press("Enter");
      assert.match(await page.$eval("#call-done", (line) => line.textContent), /The request is in: .*this browser only/);
      assert.equal(await page.$$eval("#call-list li", (items) => items.length), 1);
      await tabTo("Remove");
      await page.keyboard.press("Enter");
      assert.equal(await page.$eval("#call-kept", (box) => box.hidden), true);
      assert.equal(await at(), "call-sheet");

      for (const [width, dark] of small) {
        await page.setViewport({ width, height: 812 });
        await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }]);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `sideways scroll at ${width}`);
      }
      assert.deepEqual(broken, []);
    });
  } finally { await ward.close(); }
});

test("the assistant's call opens the ward's form, and keeps the name from the chat", { timeout: 150000 }, async () => {
  const ward = await serve({ folder: "ward", host: "127.0.0.1", port: 0 });
  try {
    await withChrome(async (browser) => {
      const page = await browser.newPage();
      const wrong = [];
      page.on("pageerror", (error) => wrong.push(error.message));
      page.on("console", (message) => { if (message.type() === "error") wrong.push(message.text()); });
      await page.goto(`${ward.origin}/`, { waitUntil: "networkidle0" });
      assert.match(await page.$eval("#assistant-status", (line) => line.textContent), /needs your AI provider key/);
      await page.evaluate(() => {
        const { engine } = window.__nsweb;
        const scope = { base: engine.top.base, network: engine.top.network.name };
        const run = (name, args, confirm = engine.onActionConfirm) => {
          const entry = engine.actions.catalog(scope).find((one) => one.name === name);
          return engine.actions.execute(engine.actions.prepare({ kind: "action", action: entry.ref, arguments: args }), confirm, `t-${name}`);
        };
        window.run = run;
        window.told = null;
        run("ask_for_call", { sheet: "5W-0108-07", about: "the salt limit", language: "ko" }).then((receipts) => { window.told = JSON.stringify(receipts); });
      });
      await page.waitForSelector("dialog[open]");
      const press = (label) => page.evaluate((text) => [...document.querySelectorAll("dialog button")].find((b) => b.textContent === text).click(), label);
      await press("Ask for this call");
      assert.equal(await page.$eval("#call-check-name-error", (line) => line.textContent), "Write the patient's name.");
      await page.type("#call-check-name", "Rosa Delgado");
      await press("Ask for this call");
      await page.waitForFunction(() => window.told);
      const told = await page.evaluate(() => window.told);
      assert.match(told, /"reference":"C-/);
      assert.doesNotMatch(told, /Rosa/);
      assert.match(await page.$eval("#call-list", (list) => list.innerText), /Rosa Delgado/);
      const facts = await page.evaluate(async () => (await window.run("ward_facts", {}, Boolean))[0].result);
      for (const text of Object.values(facts)) assert.ok(text.length > 5);
      assert.match(facts.visiting_hours, /3 pm to 8 pm/);
      assert.deepEqual(wrong, []);
    });
  } finally { await ward.close(); }
});
