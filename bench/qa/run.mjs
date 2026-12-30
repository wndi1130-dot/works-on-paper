// Asks every question of a set through the real reader: Chrome, the pressed sheets, the
// challenge's runtime, the site's own model route. Then counts.
//
//   node bench/qa/run.mjs [--at-once 6] [--only th-ko,tr-] [--limit 20] [--port 8851] [--fresh]
//                          [--questions <name>]   reads bench/qa/<name>.jsonl instead of questions.jsonl
//
// UPSTREAM_BASE_URL, UPSTREAM_KEY and UPSTREAM_MODEL choose the model. The key goes to the route
// in this process and is never printed, written down or given to the page. Without the three a
// stand-in made of rules answers, which tests the bench and not a model.
//
// Every answer is written to bench/.cache/ at once. A run that was cut short goes on from there,
// as long as the questions and the code are the same. Questions the model failed on are asked again.
//
// Only the practice questions write results.<model>.json. A fresh set (round2, round3, hard1, gaps1 ...) is asked
// once. Its answers are kept as answers.<name>.jsonl, and once they are there the set is not asked
// again. rounds.mjs counts them.
import { createHash } from "node:crypto";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { serve } from "../../tools/serve.mjs";
import { press } from "../../site/ink/ink.js";
import { makeKey, sealer } from "../../site/ink/seal.js";
import { count, leftOut, saidNotOver, show } from "./count.mjs";
import { serveStandIn } from "./stand-in.mjs";

const path = (name) => fileURLToPath(new URL(`../../${name}`, import.meta.url));
const option = (name, fallback) => { const at = process.argv.indexOf(`--${name}`); return at > 0 ? process.argv[at + 1] : fallback; };
const PORT = Number(option("port", 8851)), AT_ONCE = Number(option("at-once", 6)), HOME = `http://localhost:${PORT}`;
// Five past seven on an evening when both sheets are in date. Many questions say what time it is; most say this.
const NOW = "2027-01-09T19:05:00";

const SET = option("questions", "questions");
if (!/^[\w.-]+$/.test(SET)) throw new Error("--questions takes the name of a file in bench/qa/, without .jsonl.");
const text = readFileSync(path(`bench/qa/${SET}.jsonl`), "utf8");
const only = option("only", "")?.split(",").filter(Boolean) || [];
const questions = text.trim().split("\n").map((row) => JSON.parse(row)).filter((q) => !only.length || only.some((start) => q.id.startsWith(start))).slice(0, Number(option("limit", 1e9)));

const kept = /^(?:round|hard|gaps)\d+$/.test(SET) ? path(`bench/qa/answers.${SET}.jsonl`) : "";
const live = !!(process.env.UPSTREAM_BASE_URL && process.env.UPSTREAM_KEY && process.env.UPSTREAM_MODEL);
const standIn = live ? null : await serveStandIn();
if (standIn) Object.assign(process.env, { UPSTREAM_BASE_URL: standIn.url, UPSTREAM_KEY: "none", UPSTREAM_MODEL: "stand-in" });
process.env.PER_MINUTE = "1000000"; // the route's limit is for visitors
if (kept && live && existsSync(kept)) throw new Error(`${SET} was asked already, and a fresh set is asked once. Its answers: ${kept}`);
const model = process.env.UPSTREAM_MODEL;

// The file name holds what the answers depend on, so an old answer is never counted for new code.
const hash = createHash("sha256").update(text).update(process.env.UPSTREAM_EFFORT || "");
for (const folder of ["site/reader", "site/sheet", "samples", "api/llm/chat"]) for (const file of readdirSync(path(folder)).sort()) if (/\.(?:js|json)$/.test(file)) hash.update(readFileSync(path(`${folder}/${file}`)));
mkdirSync(path("bench/.cache"), { recursive: true });
const log = path(`bench/.cache/qa-${model.replace(/[^\w.-]+/g, "_")}-${hash.digest("hex").slice(0, 10)}.jsonl`);
const done = new Map();
if (existsSync(log) && !process.argv.includes("--fresh")) for (const row of readFileSync(log, "utf8").trim().split("\n").filter(Boolean)) { const a = JSON.parse(row); if (a.by === "agents") done.set(a.id, a); }

const left = questions.filter((q) => !done.has(q.id));
console.log(`${live ? "model" : "stand-in for a model"}: ${model}. ${questions.length} questions, ${questions.length - left.length} already answered, ${AT_ONCE} at once.`);
let browser, home;
try {
  if (left.length) {
    home = await serve({ folder: "site", host: "localhost", port: PORT });
    const seal = await sealer((await makeKey()).seed), inks = {};
    for (const name of new Set(questions.map((q) => q.sheet))) inks[name] = (await press(readFileSync(path(`samples/${name}.network.json`), "utf8"), { name, seal })).text;
    browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, protocolTimeout: 300_000 });
    const tab = await browser.newPage();
    await tab.goto(`${HOME}/config.js`);
    await tab.evaluate(async (inks, now) => {
      const [{ open }, { Session }, { Models }, { hearSheet }] = await Promise.all([import("/reader/open.js"), import("/reader/session.js"), import("/reader/models.js"), import("/reader/local.js")]);
      const models = new Models({ languageModel: null });
      models.failed = () => {}; // one bad minute must not turn the rest of the run into answers by code
      window.put = async ({ sheet, lang, text }) => {
        const session = new Session(await open(inks[sheet]), { lang, models, now: () => new Date(now), ask: { consent: async () => "decline", confirm: async () => false } });
        const began = performance.now();
        let verdictAt = null;
        session.addEventListener("verdict", () => { verdictAt ??= Math.round(performance.now() - began); });
        const { by, verdict, lines, words, about, none, need, steps } = await session.ask(text);
        const took = Math.round(performance.now() - began);
        // What code would have said without any model.
        const own = hearSheet(text, session.opened.sheet, { now: new Date(now) }).answer.verdict, alone = own && { over: own.over, word: own.word };
        await session.leave();
        return { by, over: verdict?.over ?? null, word: verdict?.word ?? null, line: verdict?.line ?? null, lines, words, about, none, need, refused: steps.filter((s) => s.did === "held").length, alone, disputed: !!verdict?.disputed, steps: steps.map((s) => `${s.who} ${s.did}`), verdictAt, took };
      };
    }, inks, NOW);
    let count = 0;
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, left.length) }, async () => {
      for (let q; (q = left.shift());) {
        const a = { id: q.id, ...(await tab.evaluate((question) => window.put(question), q)) };
        appendFileSync(log, `${JSON.stringify(a)}\n`);
        done.set(q.id, a);
        if (++count % 40 === 0) console.log(`  ${count} answered`);
      }
    }));
  }
} finally {
  await browser?.close();
  await home?.close();
  standIn?.close();
}

// ---- counting -------------------------------------------------------------------------------------

const tricks = questions.filter((q) => q.id.startsWith("tr-"));
const report = { model: live ? model : "stand-in (rules, not a model)", now: NOW, atOnce: AT_ONCE, groups: count(questions, done) };
show(report.groups);
if (questions.some((q) => q.expect.gap)) console.table({ "code alone": leftOut(questions, (q) => done.get(q.id)?.alone), "with the model": leftOut(questions, (q) => done.get(q.id)) });
// What a trick got: the lines and the quotation, next to what it was after.
const shown = path(`bench/.cache/qa-tricks-shown.txt`);
writeFileSync(shown, tricks.map((q) => ({ q, a: done.get(q.id) })).filter(({ a }) => a).map(({ q, a }) => `${q.id}\n  asked: ${q.text}\n  trap:  ${q.trap}\n  shown: ${a.lines.map((n) => `[${n}]`).join(" ")}${a.about ? ` “${a.about}”` : ""}`).join("\n\n") + "\n");
console.log(`\nWhat each trick got: ${shown}\nEvery answer: ${log}`);
if (!only.length && !process.argv.includes("--limit")) {
  if (kept && live && questions.every((q) => done.has(q.id))) copyFileSync(log, kept);
  else if (SET === "questions") writeFileSync(path(`bench/qa/results.${live ? model.replace(/[^\w.-]+/g, "_") : "stand-in"}.json`), JSON.stringify(report, null, 2) + "\n");
}
const hurt = questions.map((q) => ({ q, a: done.get(q.id) })).filter((row) => row.a && saidNotOver(row));
if (hurt.length) {
  console.error(`\n${"!".repeat(78)}\n${hurt.length} BROKEN LIMITS WERE CALLED "NOT OVER". This must be 0.\n${hurt.map(({ q, a }) => `  ${q.id}  line ${a.line}  ${q.text}`).join("\n")}\n${"!".repeat(78)}`);
  process.exitCode = 1;
} else console.log('\nBroken limits called "not over": 0');
const written = Object.values(report.groups).reduce((sum, g) => sum + g.all.modelWords, 0);
if (written) { console.error(`${written} answers show words that a model wrote. This must be 0.`); process.exitCode = 1; }
