// Two agent sites that share nothing: a page on http://localhost asks the ward on
// http://127.0.0.1 through the published runtime, bridge and window. The model is scripted.
import assert from "node:assert/strict";
import test from "node:test";
import { serve } from "../../tools/serve.mjs";
// Pages behind another window draw no frames, so every wait here polls by time.
import { callingSite, until, withChrome } from "./browser.mjs";

const NAME = "Rosa Delgado";

test("another site asks the ward, only after a yes, and the name passes no model", { timeout: 150000 }, async () => {
  const ward = await serve({ folder: "ward", host: "127.0.0.1", port: 0 });
  const { host, port: wardPort } = new URL(ward.origin);
  const caller = await callingSite({ wardPort });
  try {
    await withChrome(async (browser) => {
      const page = await browser.newPage();
      const toWard = [];
      const wrong = [];
      page.on("request", (request) => { if (request.url().startsWith(ward.origin)) toWard.push(request.url()); });
      page.on("pageerror", (error) => wrong.push(error.message));
      page.on("console", (message) => { if (message.type() === "error") wrong.push(message.text()); });
      await page.goto(caller.origin);
      await page.waitForFunction(() => document.querySelector("#state").textContent === "ready", { polling: 50 });

      // No.
      const declined = await page.evaluate(() => window.ask("Is sheet 5W-0108-07 current?"));
      assert.match(declined, /declined/);
      assert.deepEqual(toWard, [], "the ward was contacted without consent");
      assert.deepEqual(await page.evaluate(() => window.cards), [{ label: "Marrow Point General", host, request: "Is sheet 5W-0108-07 current?" }]);

      // Yes, to a read through the hidden bridge.
      await page.evaluate(() => { window.answer = "allow"; });
      const current = await page.evaluate(() => window.ask("Is sheet 5W-0108-07 current?"));
      assert.match(current, /known\W+true\W+current\W+true/);
      const old = await page.evaluate(() => window.ask("Is sheet 5W-0106-02 current?"));
      assert.match(old, /current\W+false\W+replaced_by\W+5W-0109-01/);
      assert.ok(toWard.some((url) => url.endsWith("/bridge/bridge-actions.js")));

      // A call: the ward's own window, in the language asked for, with the private name in it.
      const openWindow = async (slyData) => {
        await page.evaluate((sly) => { window.told = null; window.ask("Please ask for a call about sheet 5W-0108-07", sly).then((text) => { window.told = text; }); }, slyData);
        const open = await page.waitForSelector("dialog button", { polling: 50 });
        const popup = new Promise((resolve) => page.once("popup", resolve));
        await open.click();
        const window_ = await popup;
        window_.on("pageerror", (error) => wrong.push(error.message));
        await window_.waitForSelector("#window-name", { polling: 50 });
        return window_;
      };
      const told = () => until(() => page.evaluate(() => window.told), "the ward's answer");

      const first = await openWindow({ patient_name: NAME });
      assert.equal(new URL(first.url()).origin, ward.origin);
      assert.equal(await first.$eval("html", (html) => html.lang), "ko");
      assert.equal(await first.$eval("#window-name", (input) => input.value), NAME);
      await first.click("button[type=submit]");
      await first.waitForFunction(() => document.querySelector("h1").textContent === "요청이 접수되었습니다", { polling: 50 });
      await first.click("main button");
      const done = await told();
      assert.match(done, /reference\W+C-[A-Z0-9]{5}/);
      assert.match(done, /slot\W+\d{4}-\d\d-\d\dT\d\d:00/);

      // The corner is folded: no name comes, so the window asks for it.
      const second = await openWindow({});
      assert.equal(await second.$eval("#window-name", (input) => input.value), "");
      assert.match(await second.$eval("main", (main) => main.textContent), /이미 요청한 전화/);
      await second.click("button[type=submit]");
      assert.equal(await second.$eval("#window-name-error", (line) => line.textContent), "환자 이름을 적어 주세요.");
      await second.click("button.plain");
      assert.match(await told(), /chose not to ask/);

      // Closing the window on the result still gives the answer, not "unknown".
      const third = await openWindow({ patient_name: NAME });
      await third.click("button[type=submit]");
      await third.waitForFunction(() => document.querySelector("h1").textContent === "요청이 접수되었습니다", { polling: 50 });
      await third.evaluate(() => { setTimeout(() => window.close()); });
      assert.match(await told(), /reference\W+C-[A-Z0-9]{5}/);

      assert.ok(caller.seen.length > 15);
      for (const body of caller.seen) assert.ok(!body.includes("Rosa"), "a model saw the patient's name");
      assert.deepEqual(wrong, []);

      // The ward's own page lists the one request its window kept.
      const own = await browser.newPage();
      await own.goto(`${ward.origin}/`);
      assert.equal(await own.$$eval("#call-list li", (items) => items.length), 1);
    });
  } finally {
    await ward.close();
    await caller.close();
  }
});

test("a site the ward does not list gets no actions", { timeout: 150000 }, async () => {
  // The same computer by another name is another origin, and not on the list. Its port is on it, so only the name can be the reason.
  const ward = await serve({ folder: "ward", host: "127.0.0.1", port: 0 });
  const caller = await callingSite({ host: "[::1]", wardPort: new URL(ward.origin).port });
  try {
    await withChrome(async (browser) => {
      const page = await browser.newPage();
      await page.goto(caller.origin);
      await page.waitForFunction(() => document.querySelector("#state").textContent === "ready", { polling: 50 });
      await page.evaluate(() => { window.answer = "allow"; });
      assert.match(await page.evaluate(() => window.ask("Is sheet 5W-0108-07 current?")), /No tool website_check_sheet/);
    });
  } finally {
    await ward.close();
    await caller.close();
  }
});
