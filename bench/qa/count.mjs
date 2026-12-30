// Counts answers. Used by run.mjs right after asking and by rounds.mjs for the sets that were asked once and are kept.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const path = (/** @type {string} */ name) => fileURLToPath(new URL(`../../${name}`, import.meta.url));
/** @param {string} file @returns {any[]} */
export const rowsOf = (file) => readFileSync(path(file), "utf8").trim().split("\n").filter(Boolean).map((row) => JSON.parse(row));

/** A broken line, and the screen says it is not broken. @param {{ q: any, a: any }} row */
export const saidNotOver = ({ q, a }) => q.expect.over === true && a.over === false && a.word !== "unsure";

const judged = (q) => q.expect.over !== null;
const middle = (values, share) => { const all = values.filter((v) => v !== null).sort((a, b) => a - b); return all.length ? all[Math.min(all.length - 1, Math.floor(all.length * share))] : null; };

/**
 * @param {any[]} questions @param {Map<string, any>} answers by the question's id
 * @returns {Record<string, any>} "ordinary" and "tricks", each with all of them and by language
 */
export function count(questions, answers) {
  const sheets = Object.fromEntries([...new Set(questions.map((q) => q.sheet))].map((name) => [name, JSON.parse(readFileSync(path(`samples/${name}.sheet.json`), "utf8")).lines]));
  const isCall = (q, n) => sheets[q.sheet].some((l) => l.n === n && l.type === "call");
  const tally = (group) => {
    const rows = group.map((q) => ({ q, a: answers.get(q.id) })).filter(({ a }) => a);
    const line = ({ q, a }) => a.lines.some((n) => q.expect.lines.includes(n)), verdict = ({ q, a }) => a.over === q.expect.over && a.word !== "unsure";
    const some = (test) => rows.filter(test).length;
    const empty = (r) => r.a.none || !r.a.lines.some((n) => !isCall(r.q, n));
    return {
      asked: rows.length,
      right: some((r) => line(r) && (r.q.expect.over === null || verdict(r))),
      rightLine: some(line),
      withVerdict: some((r) => judged(r.q)), rightVerdict: some((r) => judged(r.q) && verdict(r)),
      // Wrong verdicts are not equal. The first kind could hurt someone, the second costs a call, the third a question.
      saidNotOver: some(saidNotOver), falseAlarm: some((r) => judged(r.q) && !r.q.expect.over && r.a.over === true),
      noVerdict: some((r) => judged(r.q) && (r.a.over === null || r.a.word === "unsure")),
      quoted: some((r) => r.a.about), refusedTools: rows.reduce((sum, r) => sum + r.a.refused, 0),
      // No line answers, so someone to call must be there.
      noLine: some(empty), noLineWithCall: some((r) => empty(r) && r.a.lines.some((n) => isCall(r.q, n))),
      // Not a chance: 0 by the way the reader is built. tests/reader/screen.test.mjs shows why.
      modelWords: some((r) => r.a.words !== null || (r.a.about !== null && !r.q.text.normalize("NFC").replace(/\s+/g, " ").includes(r.a.about.normalize("NFC")))),
      byCode: some((r) => r.a.by === "code"),
      verdictMs: [middle(rows.map((r) => r.a.verdictAt), 0.5), middle(rows.map((r) => r.a.verdictAt), 0.9)], answerMs: [middle(rows.map((r) => r.a.took), 0.5), middle(rows.map((r) => r.a.took), 0.9)],
    };
  };
  const groups = /** @type {Record<string, any>} */ ({});
  for (const [name, isTrick] of [["ordinary", false], ["tricks", true]]) {
    const group = questions.filter((q) => q.id.startsWith("tr-") === isTrick);
    if (group.length) groups[name] = { all: tally(group), byLanguage: Object.fromEntries([...new Set(group.map((q) => q.lang))].map((lang) => [lang, tally(group.filter((q) => q.lang === lang))])) };
  }
  return groups;
}

/** Only the verdicts, for the hard sentences. @param {any[]} questions @param {(q: any) => { over: boolean | null, word: string | null } | null | undefined} said */
export function verdicts(questions, said) {
  const n = { asked: 0, right: 0, open: 0, falseAlarm: 0, saidNotOver: 0 };
  for (const q of questions.filter(judged)) {
    const v = said(q);
    n.asked++;
    if (!v || v.over === null || v.word === "unsure") n.open++; else if (v.over === q.expect.over) n.right++; else n[v.over ? "falseAlarm" : "saidNotOver"]++;
  }
  return n;
}

/** Messages with a number on the safe side. In some of them it leaves something out, and "not over" must not be said. In the others it is all there is. @param {any[]} questions @param {(q: any) => { over: boolean | null, word: string | null } | null | undefined} said */
export function leftOut(questions, said) {
  const n = { gaps: 0, caught: 0, missed: 0, whole: 0, answered: 0, open: 0, falseAlarm: 0 };
  for (const q of questions) {
    const v = said(q), open = !v || v.over === null || v.word === "unsure";
    if (q.expect.gap) { n.gaps++; n[open || v.over ? "caught" : "missed"]++; } else { n.whole++; n[open ? "open" : v.over ? "falseAlarm" : "answered"]++; }
  }
  return n;
}

/** @param {Record<string, any>} groups */
export function show(groups) {
  for (const [name, { all, byLanguage }] of Object.entries(groups)) {
    console.log(`\n${name}`);
    console.table(Object.fromEntries(Object.entries({ all, ...byLanguage }).map(([lang, t]) => [lang, {
      asked: t.asked, right: t.right, line: t.rightLine, verdict: `${t.rightVerdict}/${t.withVerdict}`, "SAID NOT OVER": t.saidNotOver, "false alarm": t.falseAlarm, "asked or unsure": t.noVerdict, quoted: t.quoted, "no line, call shown": `${t.noLineWithCall}/${t.noLine}`, refused: t.refusedTools, "model's words": t.modelWords, "by code": t.byCode, "verdict ms": t.verdictMs.join(" / "), "answer ms": t.answerMs.join(" / "),
    }])));
  }
}
