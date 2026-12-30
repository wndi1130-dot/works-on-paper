// A paper comes out the same whether its fonts were there from the start or came a moment later, and stays where it was put.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { word } from "../../site/paper/words.js";
import { openPress } from "../../tools/print.mjs";
import { inLang, LANGS, samples } from "./samples.mjs";

let press, jobs;
before(async () => { jobs = await samples(); press = await openPress(); });
after(async () => { await press?.close(); });

test("fonts that come late change nothing, and a paper outside the document is left where it is", async () => {
  // The first language meets a page without any font. Each one after it still has to load its own.
  for (const lang of LANGS) for (const kind of ["takeHome", "storm"]) {
    const { data } = inLang(jobs[kind], lang);
    const seen = await press.page.evaluate(async ({ data, lang }) => {
      const { renderSheet, settled } = await import("/paper/paper.js");
      const sizes = (paper) => [...paper.querySelectorAll(".fit")].map((box) => `${box.className} ${box.style.getPropertyValue("--pt")} ${box.style.getPropertyValue("--pad")}`);
      const host = document.createElement("div"), early = renderSheet(data, { lang });
      host.append(early);
      await settled(early);
      const stayed = early.parentNode === host, late = renderSheet(data, { lang });
      document.body.replaceChildren(late);
      await settled(late);
      return { stayed, early: sizes(early), late: sizes(late) };
    }, { data, lang });
    assert.ok(seen.stayed, `${kind} ${lang} was taken out of its place`);
    assert.deepEqual(seen.early, seen.late, `${kind} ${lang}`);
  }
});

test("a medicine whose strength is written another way keeps its sentence", async () => {
  const { data } = jobs.takeHome;
  const lines = data.lines.map((line) => (line.n === 1 ? { ...line, name: "Metformin", strength: "1000 mg", text: "Metformin 1,000 mg, for blood sugar: take 1 pill in the morning." } : line));
  const said = await press.page.evaluate(async (sheet) => {
    const { renderSheet } = await import("/paper/paper.js");
    return renderSheet(sheet).querySelector('[data-n="1"] .said').textContent;
  }, { ...data, lines });
  assert.match(said, /^Metformin 1,?000 mg, for /);
  assert.doesNotMatch(said, /mgg|undefined/);
});

test("an unknown language falls back to English as a whole", () => {
  assert.equal(word("size", "fr", { n: 383 }), "It takes 383 bytes, and after the first time it needs no signal.");
});
