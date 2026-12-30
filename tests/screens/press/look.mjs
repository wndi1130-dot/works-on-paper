// Take pictures of every state of a page, at three sizes, side by side in one browser.
//   node tests/screens/press/look.mjs [press | any | spec] [wide | middle | phone] [dark]
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SIZES, withBrowser } from "./browser.mjs";
import { start, theirs } from "./server.mjs";

const SHOTS = fileURLToPath(new URL("./shots/", import.meta.url));
mkdirSync(SHOTS, { recursive: true });
const asked = process.argv.slice(2);
const dark = asked.includes("dark");
const click = (page, id) => page.evaluate((i) => document.getElementById(i).click(), id);
const tickAll = (page, most = 99) => page.evaluate((m) => { for (let i = 0; i < m; i += 1) { const box = document.querySelector(".tick input:not(:checked):not(:disabled)"); if (!box) break; box.click(); } }, most);
const yes = (page) => page.evaluate(() => document.querySelector("dialog.question[open]:not(.book) .button").click());

/** Each walk goes through the states of one page and calls shot() at each. */
const WALKS = {
  async press(page, shot) {
    await shot("1-note");
    await click(page, "by-hand");
    await shot("2-lines");
    await tickAll(page, 6);
    await shot("3-ticking");
    await tickAll(page);
    await click(page, "press");
    await shot("4-ask", false);
    await yes(page);
    await page.waitForSelector("#after:not([hidden])", { timeout: 15000 });
    await shot("5-ready");
    await page.evaluate(() => document.querySelector('[data-note="lungs"]').click());
    await yes(page);
    await page.waitForFunction(() => document.getElementById("note").value.includes("3 EAST"));
    await click(page, "by-hand");
    await shot("6-gaps");
    await page.evaluate(() => document.querySelector('.row [data-part="edit"]').click());
    await page.evaluate(() => { const f = document.querySelector(".mend textarea"); f.value = "Amoxicillin-clavulanate 875 mg twice a day"; f.dispatchEvent(new Event("input")); });
    await shot("7-mend");
    await page.evaluate(() => [...document.querySelectorAll(".mend .button")].at(0).click());
    await shot("8-broken");
    await click(page, "add");
    await shot("9-book", false);
  },
  async any(page, shot) {
    const done = () => page.waitForFunction(() => !document.getElementById("card").hasAttribute("aria-busy"), { timeout: 15000 });
    const read = async (/** @type {string} */ address) => {
      await page.evaluate((a) => { document.getElementById("address").value = a; document.getElementById("form").requestSubmit(); }, address);
      await done();
    };
    await shot("1-pizza");
    await page.evaluate(() => { for (const box of document.querySelectorAll(".questions input")) if (!box.checked && !box.disabled) box.click(); });
    await shot("1b-full");
    await page.evaluate(() => document.querySelector('[data-example="sheet"]').click());
    await done();
    await shot("2-sheet");
    await read(`${friend.origin}/harbor_tours`);
    await shot("3-choose");
    await page.evaluate(() => document.querySelector(".trouble .names button").click());
    await done();
    await shot("4-theirs");
    await read(`${shy.origin}/little_oven`);
    await shot("5-closed");
    await page.evaluate((text) => { document.getElementById("json").value = text; document.getElementById("paste-form").requestSubmit(); }, large);
    await done();
    await shot("6-large");
  },
  async spec(page, shot, size) {
    if (size[0] < 760) return void (await shot("all", true));
    await shot("0-top", false);
    for (const [i, id] of ["sentence", "square", "measured", "reading", "book", "answer", "before", "licences"].entries()) {
      await page.evaluate((at) => document.getElementById(at).scrollIntoView(), id);
      await shot(`${i + 1}-${id}`, false);
    }
  },
};

const sample = (/** @type {string} */ name) => readFileSync(new URL(`../../../samples/${name}.network.json`, import.meta.url), "utf8");
/** More than any square holds: forty agents, each with words of its own. */
const large = JSON.stringify({ metadata: { description: "Too much." }, tools: Array.from({ length: 40 }, (_, i) => ({ name: `agent_${i}`, function: { description: `Knows part ${i}.` }, instructions: Array.from({ length: 60 }, (_, k) => `fact${(i * 7919 + k * 104729) % 99991}`).join(" ") })) });
const server = await start();
const friend = await theirs({ little_oven: sample("little_oven_pizza"), storm_desk: sample("storm_sheet") });
const shy = await theirs({ little_oven: sample("little_oven_pizza") }, { open: false });
try {
  await withBrowser(server.origin, async ({ open }) => {
    for (const [name, walk] of Object.entries(WALKS)) {
      if (asked.some((a) => a in WALKS) && !asked.includes(name)) continue;
      await Promise.all(Object.entries(SIZES).map(async ([size, box]) => {
        if (asked.some((a) => a in SIZES) && !asked.includes(size)) return;
        const page = await open(`/${name}/`, box, { dark });
        const began = Date.now();
        try {
          await walk(page, (state, full = box[0] < 760) => (console.log(`${name} ${size} ${state} ${Date.now() - began} ms`), page.screenshot({ path: `${SHOTS}${name}-${size}-${state}${dark ? "-dark" : ""}.png`, fullPage: full })), box);
        } finally {
          if (page.said.length) console.log(name, size, page.said);
        }
      }));
    }
  });
} finally { await Promise.all([server.close(), friend.close(), shy.close()]); }
