// The button that other sites can put on their own pages, pressed with the keyboard in a real Chrome.
import assert from "node:assert/strict";
import test from "node:test";
import { withBrowser } from "./browser.mjs";
import { pizza, start, theirs } from "./server.mjs";

test("the button on a page of theirs leads to their card", { timeout: 58000 }, async () => {
  const server = await start();
  /** A page of theirs with our button on it. */
  const page = `<!doctype html><html lang="en"><title>Theirs</title><script src="${server.origin}/any/print-agent.js" async></script><link rel="stylesheet" href="/page.css"><p><print-agent class="green" network="/little_oven"></print-agent> <print-agent></print-agent>`;
  const friend = await theirs({ little_oven: pizza }, { pages: { "/page.html": page, "/page.css": ".green { --print-agent-color: darkgreen; }" } });
  try { await withBrowser(server.origin, ({ browser }) => theButton(browser, server.origin, friend.origin)); } finally { await Promise.all([server.close(), friend.close()]); }
});

/** The page allows this script and nothing else. */
async function theButton(browser, origin, friend) {
  const button = await (await browser.createBrowserContext()).newPage();
  await button.goto(`${friend}/page.html`);
  await button.waitForFunction(() => customElements.get("print-agent"));
  assert.deepEqual(await button.$$eval("print-agent", (list) => list.map((n) => [n.shadowRoot.querySelector("a").href, getComputedStyle(n.shadowRoot.querySelector("a")).color, n.shadowRoot.querySelector("a").getBoundingClientRect().height >= 44])), [
    [`${origin}/any/#network=${encodeURIComponent(`${friend}/little_oven`)}`, "rgb(0, 100, 0)", true], [`${origin}/any/#network=${encodeURIComponent(`${friend}/`)}`, "rgb(0, 0, 0)", true]]);
  await button.keyboard.press("Tab");
  assert.equal(await button.evaluate(() => document.activeElement?.localName), "print-agent");
  await button.keyboard.press("Enter");
  const card = await (await browser.waitForTarget((/** @type {any} */ t) => t.type() === "page" && t.url().startsWith(`${origin}/any/#network=`) && t.browserContext() === button.browserContext(), { timeout: 10000 })).page();
  await card.waitForFunction(() => document.querySelector("#card .paper h1")?.textContent === "Little Oven Pizza" && document.getElementById("address").value, { timeout: 15000 });
  await button.close();
}
