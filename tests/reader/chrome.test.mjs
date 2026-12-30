// The whole way in a real browser: ink text -> the challenge's runtime -> the site's own route ->
// a scripted model on this computer. Then again with the network cut.
import { test } from "node:test";
import assert from "node:assert/strict";
import { HOME_URL as HOME, ask, call, inks, page, play, secondVisit, sit, trail, words } from "./chrome-kit.mjs";

const CARE = "아버지가 어제보다 1.5kg 늘었어요";
const agentsFor = {
  takeHome: () => [call("limit_watch", { request: CARE }), call("website_check_limit", { what: "weight", amounts: [{ amount: 1.5, unit: "kg" }], over: "어제" }), words("[9]"), words("[9] [13]")],
  storm: () => [call("outage_watch", { request: "five hours" }), call("website_check_limit", { what: "power-out", amounts: [{ amount: 5, unit: "hours" }] }), words("[2]"), words("[2]")],
};

test("from ink text to a finished answer, three times", async () => {
  const { tab, troubles } = await page();
  try {
    const opened = await sit(tab, inks.takeHome.url, "ko");
    assert.equal(opened.lines, 13);
    // The runtime loads the network from an address, and gets the very text that was in the ink.
    assert.equal(await tab.evaluate((d) => fetch(`/ink/${d}/take_home_sheet.network.json`).then((r) => r.text()), opened.digest), JSON.stringify(JSON.parse(opened.networkText)));
    play(agentsFor.takeHome());
    const care = await ask(tab, CARE);
    assert.deepEqual([care.by, care.model, care.verdict.over, care.verdict.line, care.words], ["agents", "site", true, 9, null]);
    assert.deepEqual(trail(care), ["sheet_guide heard", "sheet_guide asked", "limit_watch ran", "limit_watch found", "sheet_guide said"]);
    assert.ok(care.verdictAt < care.took);
    console.log(`  verdict after ${care.verdictAt} ms, answer after ${care.took} ms, scripted model`);

    await sit(tab, inks.storm.url);
    play(agentsFor.storm());
    const out = await ask(tab, "The power has been out for five hours. Is the milk ok?");
    assert.deepEqual([out.by, out.verdict.over, out.verdict.line, out.words], ["agents", true, 2, null]);

    await sit(tab, inks.pizza.url);
    play([call("website_get_restaurant_state"), words("The Roasted Veg is vegan.")]);
    const menu = await ask(tab, "Which pizza is vegan?");
    assert.deepEqual([menu.by, menu.asOf, menu.words], ["agents", "2027-01-08", "The Roasted Veg is vegan."]);
    assert.deepEqual(troubles, []);
  } finally { await tab.close(); }
});

test("the network is cut: code answers, then the agents on the device's own model", async () => {
  const { tab, out, troubles } = await page();
  try {
    await tab.evaluate(async () => { await import("/reader/actions.js"); /** @type {any} */ (window).Fake = (await import("/reader-test/fake.js")).FakeLanguageModel; });
    for (const ink of [inks.storm, inks.pizza, inks.takeHome]) await sit(tab, ink.url, "ko");
    await tab.setOfflineMode(true);
    out.length = 0;
    const care = await ask(tab, CARE);
    assert.deepEqual([care.by, care.verdict.over, care.verdict.line, care.words], ["code", true, 9, null]);
    await tab.evaluate(async () => {
      const w = /** @type {any} */ (window), { Models } = await import("/reader/models.js");
      w.models = new Models({ languageModel: new w.Fake((prompt, schema) => {
        const tools = (schema.anyOf || []).flatMap((one) => one.properties.tool?.enum || []);
        const next = { limit_watch: { request: "x" }, outage_watch: { request: "x" }, website_get_restaurant_state: {}, website_check_limit: /five hours/.test(w.typed) ? { what: "power-out", amounts: [{ amount: 5, unit: "hours" }] } : { what: "weight", amounts: [{ amount: 1.5, unit: "kg" }], over: "어제" } };
        const tool = tools.find((name) => next[name] && !prompt.includes(`Result of ${name}`));
        return tool ? { tool, arguments: next[tool] } : { answer: w.reply };
      }) });
    });
    const device = async (ink, lang, typed, reply) => { await tab.evaluate((t, r) => Object.assign(window, { typed: t, reply: r }), typed, reply); await sit(tab, ink.url, lang); return ask(tab, typed); };
    const a = await device(inks.takeHome, "ko", CARE, "[9]");
    assert.deepEqual([a.by, a.model, a.verdict.over, a.verdict.line, a.words], ["agents", "device", true, 9, null]);
    const b = await device(inks.storm, "en", "The power has been out for five hours", "[2]");
    assert.deepEqual([b.by, b.model, b.verdict.over, b.verdict.line], ["agents", "device", true, 2]);
    const c = await device(inks.pizza, "en", "Which pizza is vegan?", "The Roasted Veg.");
    assert.deepEqual([c.by, c.model, c.asOf, c.words], ["agents", "device", "2027-01-08", "The Roasted Veg."]);
    assert.ok(out.every((url) => url.startsWith(HOME)), out.join());
    assert.deepEqual(troubles, []);
  } finally { await tab.close(); }
});

test("the second visit: the files come from the phone, and the agents still answer", async () => {
  const tab = await secondVisit();
  try {
    play(agentsFor.takeHome());
    const answer = await tab.evaluate(async (ink, text) => {
      const [{ open }, { Session }, { Models }] = await Promise.all([import("/reader/open.js"), import("/reader/session.js"), import("/reader/models.js")]);
      const session = new Session(await open(ink), { lang: "ko", models: new Models(), now: () => new Date(2027, 0, 9, 20, 5) });
      const said = await session.ask(text);
      await session.leave();
      return { by: said.by, line: said.verdict?.line, trouble: said.trouble, kept: performance.getEntriesByType("resource").filter((r) => r.name.includes("/reader/actions.js")).map((r) => r.workerStart > 0) };
    }, inks.takeHome.url, CARE);
    assert.deepEqual(answer, { by: "agents", line: 9, trouble: null, kept: [true] });
  } finally { await tab.close(); }
});
