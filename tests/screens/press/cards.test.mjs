// The page that puts any agent on a card, with networks that other people publish, in a real Chrome.
//   NETS=<folder of public networks> node --test tests/screens/press/cards.test.mjs
// Its other checks: cards-hard (names and languages), cards-sites (reading somebody's site), cards-button (the button for their page).
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { broken } from "./broken.mjs";
import { withBrowser } from "./browser.mjs";
import { paste, text } from "./page-tools.mjs";
import { start } from "./server.mjs";

const NETS = process.env.NETS || "";
const nets = existsSync(NETS) ? readdirSync(NETS).filter((f) => f.endsWith(".network.json")) : [];
// Every eleventh, and the largest four.
const some = [...new Set([...nets.filter((_, i) => i % 11 === 0), ...nets.map((f) => ({ f, size: statSync(join(NETS, f)).size })).sort((a, b) => b.size - a.size).slice(0, 4).map(({ f }) => f)])];

test("public networks make a card with no broken text", { timeout: 58000, skip: some.length < 20 ? "NETS has no networks" : false }, async (t) => {
  const server = await start();
  try {
    await withBrowser(server.origin, async ({ open }) => {
      const { cards, large, stopped } = await publicNetworks(open, some);
      t.diagnostic(`${cards} cards, ${large} too large, ${stopped} that the runtime's validator refuses`);
      assert.ok(cards >= 20, `${cards} cards`);
    });
  } finally { await server.close(); }
});

/** Networks that other people publish, pasted one after another. */
async function publicNetworks(open, files) {
  const page = await open("/any/");
  const bad = [];
  let cards = 0, large = 0, stopped = 0;
  for (const file of files) {
    await paste(page, readFileSync(join(NETS, file), "utf8"));
    if (await page.$("#card .paper")) { cards += 1; bad.push(...(await page.evaluate(broken)).map((b) => `${file}: ${b}`)); }
    else if (/Too large/.test(await text(page, "#trouble"))) large += 1;
    else if (/The runtime could not run/.test(await text(page, "#trouble"))) stopped += 1;
    else bad.push(`${file}: ${(await text(page, "#trouble")).slice(0, 200)}`);
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(page.said, []);
  return { cards, large, stopped };
}
