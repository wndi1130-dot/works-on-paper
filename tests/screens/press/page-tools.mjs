// What the screen tests do on a page.
import assert from "node:assert/strict";

/** Press Tab until the focus is on something that matches, as a person without a mouse would. Wherever it stops on the way, nothing may lie over it. */
export async function tabTo(page, selector, { back = false, most = 160 } = {}) {
  if (back) await page.keyboard.down("Shift");
  for (let i = 0; i < most; i += 1) {
    await Promise.all([page.keyboard.down("Tab"), page.keyboard.up("Tab")]); // Chrome keeps their order, and one wait is enough
    const { there, under } = await page.evaluate((s) => {
      const at = /** @type {HTMLElement} */ (document.activeElement), r = at.getBoundingClientRect();
      const top = at === document.body ? null : document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { there: at.matches(s), under: top && !at.contains(top) && !top.contains(at) ? `${at.outerHTML.slice(0, 90)} lies under ${top.outerHTML.slice(0, 90)}` : "" };
    }, selector);
    assert.equal(under, "");
    if (there) return void (back && (await page.keyboard.up("Shift")));
  }
  assert.fail(`${selector} cannot be reached with the Tab key`);
}
export const text = (page, selector) => page.$eval(selector, (n) => n.textContent);
export const shown = (page, selector) => page.evaluate((s) => document.querySelector(s)?.checkVisibility() ?? false, selector);
/** Every piece of text that would be printed outside the paper. */
export const strayInk = (page) => page.evaluate(() => {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const out = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim() && n.parentElement?.checkVisibility() && !n.parentElement.closest(".paper, script, style, .sr")) out.push(n.textContent.trim().slice(0, 40));
  return out;
});
/** The page has made its card, or says why it did not. */
export const settled = (page) => page.waitForFunction(() => !document.getElementById("card").hasAttribute("aria-busy"), { timeout: 15000 });
/** Put a network into the page as text. */
export async function paste(page, json, name = "") {
  await page.evaluate((j, n) => { document.getElementById("json").value = j; document.getElementById("name").value = n; document.getElementById("paste-form").requestSubmit(); }, json, name);
  await settled(page);
}
export const pages = (/** @type {Uint8Array} */ pdf) => (Buffer.from(pdf).toString("latin1").match(/\/Type\s*\/Page(?![a-z])/g) ?? []).length;
export const rows = (page) => page.$$eval("#rows .row", (list) => list.map((r) => ({ text: r.querySelector(".text")?.textContent, state: r.dataset.state })));
export const ready = (page) => page.waitForSelector("#after:not([hidden])", { timeout: 15000 });
/** The square on the paper, its number and where it leads. */
export const square = (page) => page.evaluate(() => ({ path: document.querySelector("#paper .code path")?.getAttribute("d"), number: document.querySelector("#after .number b")?.textContent, link: document.querySelector("#after a")?.getAttribute("href") }));
