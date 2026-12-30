// The second look: before "not over" is said, the model may point at words of the person's own that take it away.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { call, network, offline, sample, scripted, storm, takeHome, words } from "./page.mjs";
import { answerAlone, hearSheet, settle } from "../../site/reader/local.js";
import { asksIt, cleared, kindOf, piecesOf, sayBack, secondLook } from "../../site/reader/look.js";
import { Models } from "../../site/reader/models.js";
import { open } from "../../site/reader/open.js";
import { AGAIN, LOOK, WEIGH } from "../../site/reader/openings.js";
import { Session } from "../../site/reader/session.js";
import { readSheet } from "../../site/sheet/sheet.js";

const now = () => new Date(2027, 0, 9, 20, 5), sheet = readSheet(sample("take_home_sheet.network")), stormy = readSheet(sample("storm_sheet.network"));
const read = (/** @type {string} */ piece, on = sheet) => hearSheet(piece, on, { now: now() })?.answer.verdict ?? null;
beforeEach(() => { network.asked.length = 0; network.answer = offline; });
/** A model that never says anything, and lets go when it is told to, as a browser's fetch does. @param {any} init */
const silence = (init) => new Promise((_done, fail) => init.signal.addEventListener("abort", () => fail(init.signal.reason), { once: true }));

/** One look with a model that answers from a list. @param {string} text @param {string[]} answers */
async function look(text, answers, on = sheet) {
  const verdict = read(text, on), asked = /** @type {[string, string][]} */ ([]);
  assert.ok(verdict && !verdict.over && verdict.word !== "unsure", `code says "not over": ${text}`);
  const found = await secondLook(async (system, user) => { asked.push([system, user]); const said = answers.shift(); assert.notEqual(said, undefined, "it asked once more than it should"); return /** @type {string} */ (said); }, [text], verdict, (piece) => read(piece, on));
  return { found, asked };
}

test("every piece is a slice of what was typed, in all the question sets", () => {
  let seen = 0;
  for (const file of ["questions", "round1", "round2", "round3", "hard1", "gaps1"]) {
    let rows = ""; try { rows = readFileSync(new URL(`../../bench/qa/${file}.jsonl`, import.meta.url), "utf8"); } catch { continue; }
    for (const row of rows.trim().split("\n")) {
      const { text } = JSON.parse(row);
      for (const piece of piecesOf(text)) { seen++; assert.ok(text.includes(piece), `${piece} << ${text}`); assert.ok(!/^[\s,]|[\s,]$/.test(piece)); }
    }
  }
  assert.ok(seen > 1500);
  assert.deepEqual(piecesOf("I was 171.5 lb, now 172,5. The scale... it's old"), ["I was 171.5 lb", "now 172,5.", "The scale.", "it's old"], "a number is not cut in two");
  assert.deepEqual(piecesOf("The power was out for two hours and my boy was in and out of there"), ["The power was out for two hours", "and my boy was in and out of there"]);
  assert.deepEqual(piecesOf("물 1리터 마셨는데 국은 안 셌어요"), ["물 1리터 마셨는데", "국은 안 셌어요"]);
});

test("whatever the model writes, one of their own pieces comes back or nothing", async () => {
  const text = "I had 1.2 liters today, my sister is at home, and it is hot.";
  for (const [answer, found] of /** @type {[string, string | null][]} */ ([["OK", null], ["2", "my sister is at home"], ["Answer: 2", "my sister is at home"], ["ok.", null], ["", null], ["9", null], ["0", null], ["-2", "my sister is at home"], ["It is safe to drink more.", null], ["You may take 2 pills.\nOK", null], ["Let me think about it.\n2", "my sister is at home"]]))
    assert.equal((await look(text, [answer])).found, found, JSON.stringify(answer));
});

test("a model that writes more than the number still points at the piece it means", async () => {
  const text = "I had 1.2 liters today, my sister is at home, and it is hot.";
  for (const [answer, found] of /** @type {[string, string | null][]} */ ([["2. and I also drank 300 ml of soup", "my sister is at home"], ["1. had 2 more cups", null], ["2\nThe dog drank it.", "my sister is at home"], ["2 (not OK)", "my sister is at home"], ["OK, 2 is only about a dog", null], ["Answer: OK", null]])) assert.equal((await look(text, [answer])).found, found, JSON.stringify(answer));
});

test("the first thought may be nothing but the number, and a comma before a figure ends one", () => {
  assert.deepEqual(piecesOf("1.2 L, plus a mug of soup"), ["1.2 L", "plus a mug of soup"]);
  assert.deepEqual(piecesOf("我今天喝了1公升，2杯湯沒算"), ["我今天喝了1公升", "2杯湯沒算"]);
  assert.deepEqual(piecesOf("물 1.2리터 마셨고 국물은 안 셌어요"), ["물 1.2리터 마셨고", "국물은 안 셌어요"]);
  assert.deepEqual(piecesOf("Сегодня выпил 1.2 литра воды и ещё суп не считал"), ["Сегодня выпил 1.2 литра воды", "и ещё суп не считал"]);
  assert.deepEqual(piecesOf("Tomé 1.2 litros de agua hoy con el vaso medidor"), ["Tomé 1.2 litros de agua hoy con el vaso medidor"]);
  assert.deepEqual(piecesOf("I drank 1,200 ml (approx. 5 cups) today"), ["I drank 1,200 ml (approx. 5 cups) today"]);
});

test("words that only sound like a question, and a size that is not theirs, are weighed", async () => {
  const v = /** @type {any} */ (read("I had 1.2 liters today"));
  assert.deepEqual(["did not count the thing in the thermos", "right next to a window", "감기약 하나", "is it ok?", "his bottle holds 1.2 liters"].map((piece) => kindOf(piece, v, read)), ["number", "number", "number", "asks", "number"]);
  // It is dictated, and the model says that it is only a question.
  assert.equal((await look("I had 1.2 liters today, is that far enough from the limit", ["2", "B", "OK"])).found, null);
});

test("what is said back is their own words, short and without the joint", () => {
  for (const [piece, said] of [["and the glass is on the table.", "the glass is on the table"], ["а потом долила холодной из-под крана.", "долила холодной из-под крана"], ["문은 열려 있었어요", "문은 열려 있었어요"], ["con quên ghi lại", "con quên ghi lại"], ["and", "and"]]) assert.equal(sayBack(piece), said);
  const long = sayBack(`${"she had a little of this and a little of that ".repeat(4)}`);
  assert.ok(long.length <= 92 && long.endsWith(" …"), long);
});

test("words without a number count at once, and words with one are weighed by themselves", async () => {
  const free = await look("Dad had 1.2 liters today, and the glass is on the table.", ["2"]);
  assert.deepEqual([free.found, free.asked.length], ["and the glass is on the table.", 1]);
  assert.ok(free.asked[0][0].startsWith(LOOK));
  assert.match(free.asked[0][1], /^Claim: 1\.2 liters is everything they drank today\.\n1\. Dad had 1\.2 liters today\n2\. and the glass/);
  for (const [letter, found] of /** @type {[string, string | null][]} */ ([["C", "his cup is 40 ounces."], ["A", null], ["B", null], ["Letter: C", "his cup is 40 ounces."], ["Certainly fine", null], ["", null]])) {
    const { found: got, asked } = await look("We boiled the water for 3 minutes, his cup is 40 ounces.", ["2", letter], stormy);
    assert.deepEqual([got, asked.length], [found, 2], letter);
    assert.ok(asked[1][0].startsWith(WEIGH));
  }
});

test("the number itself, a question, and thawed food on the freezer's line take nothing away", async () => {
  assert.equal((await look("Инсулин уже 20 дней вне холодильника, он ещё хороший?", ["1"], stormy)).found, null);
  assert.equal((await look("No power for 15 hours, the shrimp in the freezer went soft.", ["2"], stormy)).found, null);
  // It stopped at the question. That one is weighed, then it is asked again with the questions out of its reach, and that answer is weighed too.
  const { found, asked } = await look("The power was out for two hours, my boy was in and out of there, is the milk still good?", ["3", "B", "2", "C"], stormy);
  assert.equal(found, "my boy was in and out of there");
  assert.match(asked[2][1], /\n\(asks: is the milk still good\?\)\n/);
  assert.equal((await look("The power was out for two hours, my boy was in and out of there, is the milk still good?", ["3", "B", "OK"], stormy)).found, null);
  // A question can say it as well.
  assert.equal((await look("I had 900 mg of sodium today. Does the party at noon count?", ["2", "C"])).found, "Does the party at noon count?");
  assert.equal((await look("Is 900 mg of sodium today okay for my heart?", ["1", "C"])).found, "Is 900 mg of sodium today okay for my heart?");
});

test("a question is known in six languages, also without its mark", () => {
  for (const said of ["is that far enough", "do i need to worry", "throw it or no", "¿voy bien?", "todavia sirve", "o ya lo tiro", "그냥 먹어도 되지", "버려야 하나", "이 정도면 되나요", "冰箱裡的牛奶可以喝嗎", "要不要丟", "còn dùng được không", "co sao ko a", "можно ли его есть", "мясо выбрасывать или нет"]) assert.ok(asksIt(said), said);
  for (const said of ["and I never wrote down the rest", "his cup is a big one", "y mi hijo dejó la nevera abierta", "문은 열려 있었어요", "언제 나갔는지", "她沒有寫下來", "mà ông uống thêm ở nhà hàng xóm", "а сколько потом, никто не считал"]) assert.ok(!asksIt(said), said);
  const v = /** @type {any} */ (read("I had 1.2 liters today"));
  assert.deepEqual(["I had 1.2 liters today", "is it ok", "a 16 oz soda", "his thermos"].map((piece) => kindOf(piece, v, read)), ["expected", "number", "number", "free"]);
});

/** A sheet asked through the whole session. @param {string} text @param {any[]} script @param {(body: any, init?: any) => any} look */
async function sit(text, script, look, { ink = takeHome, lang = "en" } = {}) {
  const seen = scripted(script, undefined, look), session = new Session(await open((await ink()).url), { lang, models: new Models({ languageModel: null }), now }), events = /** @type {any[]} */ ([]);
  for (const type of ["step", "verdict", "passed"]) session.addEventListener(type, (event) => events.push([type, /** @type {CustomEvent} */ (event).detail]));
  await session.ready();
  const answer = await session.ask(text);
  await session.leave();
  return { answer, seen, events };
}
const drank = (/** @type {number} */ amount, more = {}) => [call("limit_watch", { request: "x" }), call("website_check_limit", { what: "drinks", amounts: [{ amount, unit: "L" }], ...more }), words("[8]"), words("[8]")];

test("not over becomes open, and the person reads their own words", async () => {
  const text = "Dad had 1.2 liters today, and the glass is on the table.";
  const { answer, seen } = await sit(text, drank(1.2), () => "2");
  assert.deepEqual([answer.verdict?.over, answer.verdict?.word, answer.verdict?.line, answer.verdict?.because], [false, "unsure", 8, "the glass is on the table"]);
  assert.ok(answer.lines.includes(13), "and who to call is there");
  assert.ok(answer.steps.some((s) => s.what === "pointed to your words “the glass is on the table”, so there is no verdict"));
  assert.equal(seen.looks.length, 1, "one number is looked at once, though code and the helper both named it");
  assert.equal(answer.words, null);
  const fine = await sit(text, drank(1.2), () => "OK");
  assert.deepEqual([fine.answer.verdict?.word, fine.answer.verdict?.because], ["under", undefined]);
  assert.ok(fine.answer.steps.some((s) => s.what === "read the rest of your message again and found nothing that contradicts the number"));
});

test("it looks while the agents work, and nobody waits for one after the other", async () => {
  let looked = false;
  const [first, ...rest] = drank(1.2);
  await sit("Dad had 1.2 liters today, and the glass is on the table.", [async () => { for (let i = 0; i < 50 && !looked; i++) await new Promise((later) => setTimeout(later, 10)); assert.ok(looked, "it was asked before the first agent had answered"); return first; }, ...rest], () => { looked = true; return "OK"; });
});

test("with no model, the words that were counted are named, when there are others beside them", () => {
  const counted = (/** @type {string} */ text, on = sheet, /** @type {string | null} */ before = null) => { const { verdict, counted } = /** @type {any} */ (answerAlone(text, on, { now: now(), before })); assert.ok(verdict && !verdict.over && verdict.word !== "unsure", text); assert.equal(counted?.said ?? text, text); return counted && counted.marks.map((/** @type {[number, number]} */ [at, end]) => text.slice(at, end)); };
  for (const [on, text, words] of /** @type {[typeof sheet, string, string[]][]} */ ([
    [sheet, "Mom had 1.1 liters today, but the glass is on the table", ["1.1 liters"]],
    [sheet, "오늘 600ml랑 400ml 마셨고, 컵은 식탁에 있어요", ["600ml", "400ml"]],
    [sheet, "昨天早上 150.5 磅，今天早上 151.5 磅，她覺得腳踝看起來還好", ["昨天", "150.5 磅", "151.5 磅"]],
    [stormy, "Свет пропал в 18:10, вернули в 19:00; сосед говорит, что все хорошо", ["18:10", "19:00"]],
    [stormy, "Dejé la insulina afuera 12 días y mi hijo está en casa", ["12 días"]],
    [sheet, "２００ｍｌ 오늘 마셨고 컵은 식탁에 있어요", ["２００ｍｌ"]],
    [sheet, "cafe\u0301 \u2615\uFE0F 1.2   L today and my grandson was here", ["1.2   L"]],
    [sheet, "Is 900 mg sodium okay if my sister is here?", ["900 mg"]],
    [sheet, "I had 900 mg sodium. Does the party count?", ["900 mg"]],
  ])) assert.deepEqual(counted(text, on), words);
  assert.deepEqual(counted("And 300 ml since then, she is fine otherwise", sheet, "I had 1.2 liters by noon"), ["300 ml"], "the other half was in the message before");
  // Half a number is no number, and of two that read the same the right one is marked.
  const places = (/** @type {string} */ text) => /** @type {any} */ (answerAlone(text, sheet, { now: now() })).counted.marks;
  // Code reads 1.2 and 1200 where they typed 1,2 and 1,200. The marker lies over what they typed.
  for (const [text, marked] of [["Hôm nay uống 1,2 lít nước, mà trời nóng quá", "1,2 lít"], ["Сегодня выпил 1,8 л воды, погода плохая", "1,8 л"], ["He had 1,200 mg of sodium today and he is at home", "1,200 mg"], ["Hoy 1.200 mg de sodio y mi hijo está en casa", "1.200 mg"], ["сегодня 1 500 мг натрия, я дома", "1 500 мг"], ["1½ liters of water today and my mom is here", "1½ liters"], ["今天１．２公升水，天氣很冷", "１．２公升"]]) {
    assert.deepEqual(places(text).map((/** @type {[number, number]} */ [at, end]) => text.slice(at, end)), [marked], text);
  }
  assert.deepEqual(places("Yesterday 1200 mg, today 200 mg sodium and my sister was here"), [[25, 31]]);
  assert.deepEqual(places("I drank 700 ml at noon and 700 ml at my sister's house, she is fine"), [[8, 14], [27, 33]]);
  for (const [on, text] of /** @type {[typeof sheet, string][]} */ ([[sheet, "He drank 1.2 liters today"], [sheet, "1.2 liters, is that ok?"], [sheet, "오늘 1.2리터 마셨어요. 괜찮나요?"], [stormy, "Mất điện 2 tiếng, sữa còn uống được không?"], [stormy, "停電兩小時，牛奶還能喝嗎？"]])) assert.equal(counted(text, on), null, text);
  for (const text of ["Dad had 2.9 liters today, and his thermos went round the whole table.", "Dad had 1.2 liters today and after that I lost count, and the glass is on the table."]) assert.equal(answerAlone(text, sheet, { now: now() })?.counted, null, "only beside \"not over\"");
});

test("a model that has looked takes the note away, and one that is gone leaves it", async () => {
  const text = "Dad had 1.2 liters today, and the glass is on the table.";
  assert.equal((await sit(text, drank(1.2), () => "OK")).answer.counted, null);
  network.answer = offline;
  const session = new Session(await open((await takeHome()).url), { lang: "en", models: new Models({ languageModel: null }), now });
  await session.ready();
  const answer = await session.ask(text);
  await session.leave();
  assert.deepEqual([answer.by, answer.verdict?.word, answer.counted], ["code", "under", { said: text, marks: [[8, 18]] }]);
  // A model that points, and whose second look never comes, has not read the rest either.
  const late = await sit(text, drank(1.2), () => { throw new Error("no second look"); });
  assert.deepEqual([late.answer.by, late.answer.verdict?.word, late.answer.counted?.marks], ["agents", "under", [[8, 18]]]);
});

test("one long thought with the number inside it is looked at too", async () => {
  const text = "This morning he told me on the phone that he had 1.2 liters of water at home";
  assert.equal(piecesOf(text).length, 1);
  assert.equal((await look(text, ["1", "C"])).found, text);
  assert.deepEqual((await look("He drank 1.2 liters today", [])).asked, [], "the number and nothing beside it: nobody is asked");
});

test("only 'not over' is looked at", async () => {
  const over = await sit("Dad had 2.9 liters today, and his thermos went round the whole table.", drank(2.9), () => "2");
  assert.deepEqual([over.answer.verdict?.over, over.seen.looks.length], [true, 0]);
  const open = await sit("Dad had 1.2 liters today and after that I lost count, and the glass is on the table.", drank(1.2), () => "OK");
  assert.deepEqual([open.answer.verdict?.word, open.seen.looks.length], ["unsure", 0], "code knew already");
  const none = await sit("When is the heart clinic?", [words("[11]"), words("[11]")], () => "1");
  assert.deepEqual([none.answer.verdict, none.seen.looks.length], [null, 0]);
});

test("without the second look the answer is what it was", async () => {
  const text = "Dad had 1.2 liters today, and the glass is on the table.", began = Date.now();
  const broken = await sit(text, drank(1.2), () => new Response("busy", { status: 429 }));
  assert.deepEqual([broken.answer.verdict?.word, broken.answer.by], ["under", "agents"]);
  assert.ok(!broken.answer.steps.some((s) => /once more|pointed/.test(s.what)), "and the receipt does not claim one");
  const silent = await sit(text, drank(1.2), (_, init) => silence(init));
  assert.equal(silent.answer.verdict?.word, "under");
  assert.ok(Date.now() - began < 8000, "an answer that is ready waits four seconds and no longer");
});

test("a question that is stopped stops its second look", async () => {
  /** @type {AbortSignal | null} */ let signal = null;
  scripted([(_, init) => silence(init)], undefined, (_, init) => { signal = init.signal; return silence(init); });
  const session = new Session(await open((await storm()).url), { models: new Models({ languageModel: null }), now });
  await session.ready();
  const asked = session.ask("The power was out for two hours, my boy was in and out of there.");
  asked.catch(() => {});
  while (!signal) await new Promise((later) => setTimeout(later, 10));
  session.stop();
  await assert.rejects(asked, { name: "AbortError" });
  assert.equal(/** @type {any} */ (signal).aborted, true);
  await session.leave();
});

test("words that nobody knows leave it open from the start, and only an answer in so many words closes it", async () => {
  for (const [on, text] of /** @type {[typeof sheet, string][]} */ ([
    [sheet, "Dad had 1.2 liters today, and his thermos went round the whole table."],
    [sheet, "I had 1.2 liters today, my sister has a new dog, and it rains."],
    [sheet, "I had 1.2 liters today, is that far enough from two"],
    [stormy, "We boiled the water for 3 minutes, his cup is the 40 ounce one from the gas station."],
    [sheet, "Is 900 mg of sodium without counting anything from the party okay?"],
    [sheet, "Mom had 1.1 liters today that I wrote down, but the little kids keep drinking out of her glass"],
    [sheet, "오늘 600ml랑 400ml 마셨고, 손주가 자꾸 할머니 컵으로 마셔서 헷갈려요"],
    [stormy, "Свет пропал в 18:10, вернули в 19:00; сосед говорит, что щиток искрил"],
    [stormy, "Dejé la insulina afuera 12 días y en los turnos de noche la llevo en la camioneta"],
    [sheet, "２００ｍｌ 오늘 마셨고 손주가 자꾸 컵을 가져가요"],
    [sheet, "Is 900 mg sodium without counting the party okay?"],
    [sheet, "Сегодня выпил 1,8 л воды, погода плохая, кот спит"],
    [sheet, "He had 1,200 mg of sodium today and the dog is barking"],
    [sheet, "Hoy 1.200 mg de sodio y el perro ladra"],
    [sheet, "сегодня 1 500 мг натрия, дождь идёт"],
    [sheet, "1½ liters of water today and the cat is asleep"],
    [sheet, "I drank 1 liter at noon and 1 liter at my sister's place, she has a dog"],
    [sheet, "This morning he told me on the phone that 1.2 liters is what he usually pours for the whole family"],
  ])) {
    const verdict = read(text, on);
    assert.deepEqual([verdict?.over, verdict?.word], [false, "unsure"], text);
    assert.equal(answerAlone(text, on, { now: now() })?.counted, null, "nothing was found not over, so nothing is marked as counted");
  }
  const { answer, seen } = await sit("Dad had 1.2 liters today, and his thermos went round the whole table.", drank(1.2), () => "OK");
  assert.deepEqual([answer.verdict?.word, answer.verdict?.line, seen.looks.length], ["unsure", 8, 1], "a model that only says OK does not close it");
});

// ---- words that code does not know ----------------------------------------------------------------

const ODD = "I drank 1.2 liters today, my throat is all zorbly and the nurse laughed.";
/** What the third question gets for an answer; the others find nothing. @param {string} said */
const reads = (said) => (/** @type {any} */ body) => (body.messages[0].content.startsWith(AGAIN) ? said : "OK");

test("a word that code does not know holds the answer, and the model may read it again", async () => {
  assert.equal(answerAlone(ODD, sheet, { now: now() })?.verdict?.word, "unsure", "with no model it stays open");
  const fine = await sit(ODD, drank(1.2), reads('"zorbly" is how it feels.\nAnswer: SAY'));
  assert.deepEqual([fine.answer.verdict?.word, fine.answer.verdict?.because, fine.answer.verdict?.held, fine.seen.looks.length], ["under", undefined, undefined, 1]);
  assert.ok(fine.answer.steps.some((s) => s.what === "read the rest of your message again and found nothing that contradicts the number"));
  assert.match(fine.seen.looks[0].messages[1].content, /^Number: 1\.2 liters, how much they drank today\. Hold when: .*\nMessage: I drank 1\.2 liters today, my throat/);
  for (const said of ['"zorbly" may be a drink.\nAnswer: HOLD', "OK", "", "SAY or HOLD, I cannot tell"]) assert.equal((await sit(ODD, drank(1.2), reads(said))).answer.verdict?.word, "unsure", said);
});

test("where code itself has found what is wrong, nobody is asked, and no model closes it", async () => {
  for (const text of ["I drank 1.2 liters today and a beer, my throat is all zorbly.", "I drank 1.2 liters at breakfast and dinner, all zorbly.", "I drank 1.2 liters today and took two Advil, all zorbly.", "I drank 1.2 liters today and some soup, all zorbly."]) {
    const { answer, seen } = await sit(text, drank(1.2), reads("Answer: SAY"));
    assert.notEqual(answer.verdict?.word, "under", text);
    assert.equal(seen.looks.filter((l) => l.messages[0].content.startsWith(AGAIN)).length, 0, text);
  }
});

test("a broken limit stays broken, and the helper's own count still objects", async () => {
  const over = await sit("I drank 2.4 liters today, my throat is all zorbly.", drank(2.4), reads("Answer: SAY"));
  assert.equal(over.answer.verdict?.over, true);
  const other = await sit(ODD, drank(1.2, { comes_to: { amount: 2.6, unit: "L" } }), reads("Answer: SAY"));
  assert.deepEqual([other.answer.verdict?.word, other.answer.verdict?.disputed], ["unsure", true]);
});

test("only a last line that says SAY is a yes, whatever the message itself says", async () => {
  const v = /** @type {any} */ ({ what: "power-out", given: { amount: 2, unit: "hours" } }), says = (/** @type {string} */ said) => cleared(async () => said, ["I CANT SAY WHEN THE POWER WENT OUT, 2 HOURS"], v);
  for (const yes of ["\"x\" is chatter.\nAnswer: SAY", "Answer: **SAY**", "SAY", "\"x\" is chatter.\n\nAnswer: SAY.\n"]) assert.equal(await says(yes), true, yes);
  for (const no of ['"I CANT SAY WHEN" means that nobody knows.\nAnswer: Hold', '"I CANT SAY WHEN" means that', "Answer: Do not SAY", "Cannot SAY", "Answer: SAY\nAnswer: HOLD", "Answer: HOLD\nAnswer: SAY", "answer: hold", "say", "", "OK"]) assert.equal(await says(no), false, no);
});

test("what is open for another reason comes before a word that nobody knows", async () => {
  const v = (/** @type {string} */ what, more = {}) => /** @type {any} */ ({ what, over: false, line: 8, word: "unsure", why: "number", unsure: [8], also: [], given: { amount: 1, unit: "L" }, limit: { amount: 2, unit: "L", span: null }, then: null, call: null, ...more }), held = { held: { word: "under", unsure: [], then: null } };
  // The helper's second call for the same matter was turned down: no reading of words makes up for that.
  assert.equal(settle(v("drinks", held), v("drinks", held), { refused: new Set(["drinks"]), missing: false })?.held, undefined);
  assert.equal(settle(v("drinks", held), v("drinks"), { refused: new Set(), missing: false })?.held, undefined);
  assert.ok(settle(v("drinks", held), v("drinks", held), { refused: new Set(), missing: false })?.held);
  // Two matters in one message: the chips stay open, though the water is held by a word only.
  const both = "I drank 1 liter of water and had 500 mg of sodium plus chips I didn't check, and my sister zorbled";
  assert.notEqual(answerAlone(both, sheet, { now: now() })?.verdict?.held?.word, "under");
  const check = (/** @type {string} */ what, /** @type {number} */ amount, /** @type {string} */ unit) => call("website_check_limit", { what, amounts: [{ amount, unit }] });
  const { answer, events, seen } = await sit(both, [call("limit_watch", { request: "x" }), check("sodium", 500, "mg"), check("drinks", 1, "L"), words("[8]"), words("[8]")], reads("Answer: SAY"));
  assert.equal(answer.verdict?.word, "unsure");
  // What code would have said is nobody's business but its own.
  assert.ok(!JSON.stringify([answer, events, seen]).includes('"held"') && !JSON.stringify(seen).includes('\\"held\\"'));
});

