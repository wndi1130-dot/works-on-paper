// Cards of other people's sites in a real Chrome: one that lets itself be read, and one that does not.
import assert from "node:assert/strict";
import test from "node:test";
import { withBrowser } from "./browser.mjs";
import { pages, paste, settled, strayInk, text } from "./page-tools.mjs";
import { pizza, start, storm, theirs } from "./server.mjs";

test("other sites, exact names, closed doors", { timeout: 58000 }, async () => {
  const [server, friend, shy] = await Promise.all([start(), theirs({ little_oven: pizza, storm_desk: storm }), theirs({ little_oven: pizza }, { open: false })]);
  try { await withBrowser(server.origin, ({ open }) => otherSites(open, friend, shy)); } finally { await Promise.all([server, friend, shy].map((s) => s.close())); }
});

/** Other sites: one that lets itself be read, one that does not, and a network that is too large. */
async function otherSites(open, friend, shy) {
  const page = await open("/any/");
  assert.match(await text(page, "#report"), /590 bytes|[\d,]+ bytes/);
  assert.match(await text(page, "#report"), /every reader already has those built in/, "the example is not passed off as a feat of the coder");
  const ask = async (/** @type {string} */ address) => { await page.evaluate((a) => { document.getElementById("address").value = a; document.getElementById("form").requestSubmit(); }, address); await settled(page); };
  await ask(`${friend.origin}/Little_oven`);
  assert.match(await text(page, "#trouble"), /publishes no network called Little_oven/);
  assert.equal(await page.$("#card .paper"), null, "a near name is not the name");
  await ask(`${friend.origin}/little_oven`);
  assert.ok(await page.$("#card .paper"));
  assert.match(await text(page, "#report"), /add to cart/);
  await page.emulateMediaType("print");
  assert.deepEqual(await strayInk(page), []);
  assert.equal(pages(await page.pdf({ preferCSSPageSize: true, printBackground: true })), 1);
  assert.deepEqual(await page.$eval("#card .paper", (n) => [Math.round(n.getBoundingClientRect().width), Math.round(n.getBoundingClientRect().height)]), [336, 480], "3.5 by 5 inches");
  await page.emulateMediaType("screen");
  await ask(`${shy.origin}/little_oven`);
  assert.match(await text(page, "#trouble"), /may not let other pages read it/);
  assert.equal(await page.$eval("#paste", (d) => d.open), true);
  await paste(page, pizza, "little_oven");
  assert.ok(await page.$("#card .paper"));
  await paste(page, JSON.stringify({ tools: Array.from({ length: 40 }, (_, i) => ({ name: `agent_${i}`, instructions: Array.from({ length: 60 }, (_, k) => `fact${(i * 7919 + k * 104729) % 99991}`).join(" ") })) }));
  assert.match(await text(page, "#trouble"), /Too large for one square.*[\d,]+ bytes of ink.*holds about [\d,]+ bytes/s);
  assert.deepEqual(page.said.filter((s) => !s.includes(shy.origin)), []);
}
