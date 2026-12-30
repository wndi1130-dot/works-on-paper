// Seen on the ward's page: with letters twice as large the blue sign pushed a phone's page sideways, and a wrong number sent
// with Enter was answered in a place that nothing reads out.
import assert from "node:assert/strict";
import test from "node:test";
import { DESK, PHONE, runsOut, seen, sideways, twice } from "../screens/seen.mjs";

test("the sign in large letters, and what is wrong with a number", { timeout: 120000 }, (t) => seen(async ({ open }) => {
  const page = await open("/", PHONE);
  await page.waitForFunction(() => document.querySelector("#call-slot option"));

  await t.test("a wrong number is announced where the focus stays", async () => {
    await page.focus("#sheet-number");
    await page.keyboard.type("hello");
    await page.keyboard.press("Enter");
    const at = await page.evaluate(() => { const n = document.querySelector("#sheet-number-error"); return { focus: document.activeElement?.id, seen: n?.checkVisibility(), says: n?.textContent, live: Boolean(n?.closest('[role="alert"], [role="status"], [aria-live]')) }; });
    assert.equal(at.focus, "sheet-number");
    assert.equal(at.seen, true);
    assert.match(at.says ?? "", /looks like 5W-0108-07/);
    assert.equal(at.live, true, "the sentence stands in no live region");
    assert.deepEqual(await page.$$eval("#call-form .field-error", (all) => all.map((n) => n.getAttribute("role"))), Array(5).fill("alert"), "the same for the form below");
  });

  await t.test("letters twice as large", async () => {
    await twice(page);
    assert.equal(await sideways(page), 0);
    assert.deepEqual(await runsOut(page, ".masthead a, .stub p, form button"), []);
    // Headings have rows lower than their letters, so only their sides are looked at.
    assert.deepEqual(await page.$$eval(".sign, h1, h2", (all) => all.filter((n) => n.checkVisibility() && n.scrollWidth > n.clientWidth + 1).map((n) => n.textContent)), []);
  });

  await t.test("the sign stands in one row at the usual size", async () => {
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    for (const size of [PHONE, DESK]) {
      await page.setViewport(size);
      const rows = await page.$$eval(".sign > *", (all) => all.map((n) => { const r = n.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
      assert.ok(rows.length === 3 && Math.max(...rows) - Math.min(...rows) <= 2, `${size.width}: ${rows}`);
    }
  });
}, { folder: "ward" }));
