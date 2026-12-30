// Cards that are hard to set: hard names, other languages and forty agents, in a real Chrome.
import assert from "node:assert/strict";
import test from "node:test";
import { broken } from "./broken.mjs";
import { SIZES, withBrowser } from "./browser.mjs";
import { paste, text } from "./page-tools.mjs";
import { start } from "./server.mjs";

test("hard names, languages and forty agents", { timeout: 58000 }, async () => {
  const server = await start();
  try { await withBrowser(server.origin, ({ open }) => hardCards(open)); } finally { await server.close(); }
});

/** Cards that are hard to set. */
async function hardCards(open) {
  const page = await open("/any/", SIZES.phone);
  const guide = (more = {}) => ({ name: "guide", instructions: "Help.", ...more });
  const cases = {
    "forty agents": { metadata: { description: "Many hands." }, tools: Array.from({ length: 40 }, (_, i) => ({ name: `helper_number_${i}`, instructions: "Help." })) },
    "a very long name": { commondefs: { replacement_strings: { site_name: "The Extraordinarily Long-Winded Historical Society of Greater Marrow Point and Surrounding Islands" } }, metadata: { sample_queries: ["Why?"] }, tools: [guide({ name: "a_name_that_goes_on_for_quite_a_while_without_ever_stopping_to_breathe_at_all" })] },
    "one long word": { metadata: { description: "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft".repeat(2) }, tools: [guide()] },
    "nothing but an agent": { tools: [guide()] },
    "a question with an address in it": { metadata: { sample_queries: ["Check the coin EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v Is it real?"] }, tools: [guide()] },
    "Korean": { commondefs: { replacement_strings: { site_name: "매로포인트 분식" } }, metadata: { description: "메뉴와 알레르기 정보를 알려 드립니다. 주문은 가게에서 받습니다.", sample_queries: ["채식 메뉴가 있나요?", "몇 시에 닫나요?"] }, tools: [guide()] },
    "Arabic": { metadata: { description: "اسأل عن القائمة وساعات العمل والعنوان.", sample_queries: ["متى تفتحون؟"] }, tools: [guide()] },
    "Japanese and signs": { metadata: { description: "メニューについて何でも聞いてください。<b>bold</b> & \u0007\u202Ereversed", sample_queries: ["<img src=x onerror=alert(1)>?"] }, tools: [guide()] },
  };
  for (const [name, network] of Object.entries(cases)) {
    await paste(page, JSON.stringify(network), "net");
    assert.ok(await page.$("#card .paper"), `${name}: ${await text(page, "#trouble")}`);
    assert.deepEqual(await page.evaluate(broken), [], name);
    assert.equal(await page.$("#card img, #card b:not(.paper b)"), null);
  }
  assert.deepEqual(page.said, []);
}
