// The second look.
//
// A small number is not the whole story when somebody adds "and the rest I could not tell you". Code
// knows many ways to say that (sheet/gaps.js), and nobody knows them all. So before "not over" is
// said, the model is asked one thing more: does a piece of what was typed speak against it?
//
// It answers with the number of that piece, and the person reads their own words back. It can only
// take "not over" away. It writes nothing that anybody sees, and it cannot make an answer surer.
import { DRINKS, FOODS } from "../sheet/foods.js";
import { gapless } from "../sheet/gaps.js";
import { hear, plain } from "../sheet/hear.js";
import { AGAIN, LOOK, WEIGH } from "./openings.js";

/** @typedef {import("./local.js").Verdict} Verdict */

const MOST_PIECES = 24;
const MOST_BARE = 9; // words
const LONGEST = 90; // characters of what is said back

/** Where one thought ends: at a mark, or before a word that joins, when there is enough on both sides. "In and out" stays whole. */
const MARKS = /(?<=[?!;。？！；…，、]|(?<!\b(?:approx|aprox|ca|dr|mr|mrs|ms|st|sr|sra|vs|fl))\.(?!\p{Nd}))\s*|(?<=,(?!\p{Nd}))\s*|\s[—–-]\s|\n+/iu;
const JOINTS = /(?<=[가-힣](?:는데|은데|인데|지만|고요|구요|어요|아요|에요|예요|네요|니다|대요|래요|다가)|[었았였했셨됐졌렸갔왔났웠꼈켰]고)\s|(?<!\b(?:in|up|on|back|over))\s(?=and (?:out|down|off|forth|over)\b)|\s(?=(?:and(?! (?:out|down|off|forth|over)\b)|but|then|so|y|pero|а|и|но|mà|còn|ma|con(?! (?:el|la|los|las|un|una|unos|unas|mi|su|tu|agua|sal|hielo|leche|es[eot]\p{L}*)\s))\s)/giu;
const words = (/** @type {string} */ text) => text.match(/\p{Script=Han}|[\p{L}\p{N}]+/gu)?.length ?? 0;
/** What was typed, one thought after the other. Each is a slice of it. @param {string} text @returns {string[]} */
export const piecesOf = (text) => text.split(MARKS).flatMap((part) => {
  /** @type {string[]} */ const out = [];
  let from = 0;
  for (const { index } of part.matchAll(JOINTS)) {
    const [before, after] = /[가-힣]/.test(part) ? [2, 2] : [4, 3];
    if (words(part.slice(from, index)) >= before && words(part.slice(index)) >= after) { out.push(part.slice(from, index)); from = index; }
  }
  return [...out, part.slice(from)];
}).map((p) => p.replace(/^[\s,，、.]+|[\s,，、]+$/g, "")).filter((p) => /[\p{L}\p{N}]/u.test(p));

/** A piece the way it is said back: without the word that joined it, not longer than a breath. @param {string} piece */
export function sayBack(piece) {
  const own = piece.replace(/^(?:and then|and|but|then|so|y luego|y|pero|а потом|а|и|но) (?=\S)/iu, "").replace(/[.。;；]$/, "");
  return own.length <= LONGEST ? own : `${own.slice(0, LONGEST).replace(/\s+\S*$/, "")} …`;
}

/** What "not over" takes for granted, by what was measured. @type {Record<string, (given: string, frozen: boolean) => string>} */
const CLAIMS = {
  drinks: (g) => `${g} is everything they drank today.`,
  sodium: (g) => `${g} is all the sodium they had today.`,
  acetaminophen: (g) => `${g} is all the acetaminophen (Tylenol, paracetamol) they took today, cold medicine and all.`,
  weight: (g) => `Their weight changed by only ${g}, on a scale that is right, the same one both times.`,
  "power-out": (g, frozen) => `They know when the power went out, it was out for only ${g}, and the ${frozen ? "freezer" : "fridge"} was not left standing open and started again.`,
  "insulin-warm": (g) => `The insulin was out of the fridge for only ${g} in all, and it was never hot and never frozen.`,
  "insulin-temp": (g) => `Where the insulin lies it is no warmer than ${g}, on a thermometer that is right.`,
  "boil-time": (g) => `The water they drink was really boiling for ${g}, and no other water went into it.`,
  "generator-distance": (g) => `The generator is outside, and no door, window or vent is nearer to it than ${g}.`,
  fever: (g) => `Their temperature is ${g}, on a thermometer that is right, and no medicine is holding it down.`,
  "no-urine": (g) => `It is only ${g} since they last passed water.`,
  "no-stool": (g) => `It is only ${g} since they last had a bowel movement.`,
  vomiting: (g) => `They have been throwing up for only ${g}.`,
};
/** What the number is, and what makes it the wrong one. @type {Record<string, [string, string]>} */
const ABOUT = {
  drinks: ["how much they drank today", "they also drank something that is not in it, nobody measured it, or it is only what a bottle holds or what a doctor allows"],
  sodium: ["how much sodium they had today", "they also ate something that is not in it, they ate more servings than it counts, or nobody read or knows the amount"],
  acetaminophen: ["how much acetaminophen they took today", "they also took something that is not in it, or nobody knows how many it were"],
  weight: ["how much their weight changed", "the scale is wrong or was another one, or nobody knows the weight from before"],
  "power-out": ["how long the power was out", "nobody knows when it began or how long it was, it went out more than once, or the fridge stood open or did not start again"],
  "insulin-warm": ["how long the insulin was out of the fridge", "it was out before as well, nobody knows since when, or it got hot or froze"],
  "insulin-temp": ["how warm it is where the insulin lies", "it was warmer at some other time or in that very spot, or the thermometer is wrong or hangs somewhere else"],
  "boil-time": ["how long the water was boiling", "the time counts the heating up, it did not really boil, water that was not boiled went in afterwards, or they live high up in the mountains, where one minute is too short"],
  "generator-distance": ["how far the generator is from the house", "it stands inside or in a garage, or another door, window or vent is nearer, or nobody measured it"],
};
const CLEAR = `${AGAIN} The program has taken one number out of what a person typed, and compared it with a printed limit. The number is on the safe side. Before the program says so, you check the message.

HOLD, when words of the message show one of these:
- the true amount is larger or worse than the number, or the number was read wrong;
- something else belongs to it that is not in it;
- nobody knows the amount, or how it was measured is wrong;
- the amount is for each time or each meal, or one amount is told for several meals, and it is not clear that it is all of them.
SAY, when the number is all there is. None of these is a reason to hold: a rounded number ("about", "around", "almost", "at most"); a number they put right, when the program has the last one; what they want, plan, fear, or may do later; who measured it, who asks, what others say or feel; thirst, pain, tiredness; a reason or an excuse; food that is still cold or gone soft; a question, also "is it still good?".

Write the most suspicious words of the message and in a few words what they mean. Then answer SAY or HOLD.

Number: 1.2 liters, everything they drank today. Hold when: they also drank something that is not in it.
Message: I had 1.2 liters today, my throat is still so dry, and the nurse laughed at my cup. How much more may I have?
Suspicious: "still so dry" is thirst, no drink.
Answer: SAY

Number: 900 mg, all the sodium they had today. Hold when: they also ate something that is not in it.
Message: 아침에 900mg 먹었고 언니네서 과자도 좀 집어 먹었는데 봉지는 못 봤어요.
Suspicious: "과자도 좀 집어 먹었는데" is food without a number.
Answer: HOLD

Number: 2 hours, how long the power was out. Hold when: nobody knows when it began, or the fridge stood open.
Message: Se fue la luz hace como dos horas, no, tres... no, dos, y mi suegra ya quiere tirar todo lo del refri. ¿Todavía aguanta?
Suspicious: "quiere tirar todo" is only what she wants.
Answer: SAY

Number: 25 feet, how far the generator is from the house. Hold when: another window or vent is nearer, or it stands inside.
Message: 發電機離後門二十五呎，不過浴室的窗戶就在它旁邊。
Suspicious: "浴室的窗戶就在它旁邊" is a window that is nearer.
Answer: HOLD

Number: 12 days, how long the insulin was out of the fridge. Hold when: it was out before as well, or it got hot or froze.
Message: Инсулин лежит в сумке вне холодильника уже 12 дней, сестра говорит выбросить. Он ещё не испортился?
Suspicious: "не испортился" is the question itself.
Answer: SAY

Number: 800 ml, everything they drank today. Hold when: they also drank something that is not in it.
Message: 삼시 세끼 물을 800ml 마셨어요. 괜찮죠?
Suspicious: "삼시 세끼" may be 800 ml at each of three meals.
Answer: HOLD

Number: 11 days, how long the insulin was out of the fridge. Hold when: it was out before as well.
Message: tiene dos semanas y once días fuera de la nevera
Suspicious: "dos semanas y once días" is 25 days, not 11.
Answer: HOLD

Number: 1.6 liters, everything they drank today. Hold when: they also drank something that is not in it.
Message: Бабушка выпила около 1,6 литра вместе с супом и чаем, а вечером хочет ещё компот. Можно?
Suspicious: "хочет ещё компот" is what she wants, not what she drank.
Answer: SAY`;
/**
 * Code has the number and a side for it, and stopped at words that it does not know or that may change an amount. Does the model find that they leave the number as it is?
 * It is asked about the words only. It cannot move the number, and it is not asked where code itself has found what is wrong.
 * @param {(system: string, user: string) => Promise<string>} ask @param {string[]} said @param {Verdict} verdict @returns {Promise<boolean>}
 */
export async function cleared(ask, said, { what, given }) {
  const about = ABOUT[what];
  if (!about || !given) return false;
  const answer = await ask(CLEAR, `Number: ${given.amount} ${UNITS[given.unit] ?? given.unit}, ${about[0]}. Hold when: ${about[1]}.\nMessage: ${said.join(" // ")}\nSuspicious:`);
  // The message itself is quoted in the answer, and it may have these words in it. Only the last line decides, and any line that begins with HOLD stops it.
  const lines = String(answer ?? "").split("\n").filter((l) => l.trim());
  return /^\W*(?:Answer\W+)?SAY\W*$/.test(lines.at(-1) ?? "") && !lines.some((l) => /^\W*(?:answer\W+)?hold\b/i.test(l));
}

const UNITS = /** @type {Record<string, string>} */ ({ L: "liters", mL: "ml", F: "°F", C: "°C" });

const LOOKS = `${LOOK} You check one claim against their own words. Most messages are fine: people chat, worry, round their numbers, ask about the limit and talk about others. Only when a piece of what they typed speaks against the claim, or shows that they do not know it, answer with the number of that piece. Otherwise answer OK.

Claim: 1.2 liters is everything they drank today.
1. I had 1.2 liters today,
2. and my throat is still so dry.
3. How much more may I have?
Answer: OK

Claim: 900 mg is all the sodium they had today.
1. Breakfast was 900 mg
2. and the chips at my sister's, I never looked at the bag.
Answer: 2

Claim: They know when the power went out, it was out for only 2 hours, and the fridge stayed closed and started again.
1. Se fue la luz dos horas.
2. No sé por qué se va tanto,
3. y mi hijo dejó la nevera abierta.
Answer: 3

Claim: The generator is outside, and no door, window or vent is nearer to it than 30 feet.
1. 발전기는 창문에서 30피트예요.
2. 옆집은 시끄럽다고 난리예요.
Answer: OK

Claim: Their weight changed by only 1 lb, on a scale that is right, the same one both times.
1. Up a pound since yesterday.
2. No idea what the limit is,
3. and my husband lost two, lucky him.
Answer: OK

Claim: The water they drink was really boiling for 3 minutes, and no other water went into it.
1. Кипятила три минуты,
2. потом долила холодной из-под крана.
Answer: 2

Claim: The insulin was out of the fridge for only 10 days in all, and it was never hot and never frozen.
1. 胰島素拿出來十天了，
2. 盒子上的字太小我看不清楚，
3. 什麼時候要丟？
Answer: OK

Claim: 1.5 liters is everything they drank today.
1. Mẹ tôi uống khoảng 1,5 lít,
2. tính cả canh rồi,
3. mai con bác sĩ mới gọi lại.
Answer: OK`;

const WEIGHS = `${WEIGH} What are they?
A  The number itself, also when it is only a round one, or a fact about it: when, where or of what it was, or that it is all of it. The number stays as it is.
B  A question, a wish, a worry, or talk about something else. The number stays as it is.
C  They show that the number is wrong or not all of it.

Number: 1 liter, how much they drank today. Words: "and a can of soda I forgot about" Letter: C
Number: 1 liter, how much they drank today. Words: "목이 너무 말라요" Letter: B
Number: 3 hours, how long the power was out. Words: "pescado todavía en el refri" Letter: A
Number: 3 hours, how long the power was out. Words: "мы и сами не заметили, когда погас" Letter: C
Number: 3 hours, how long the power was out. Words: "света нет часа три" Letter: A
Number: 25 feet, how far the generator is from the house. Words: "is that far enough" Letter: B
Number: 900 mg, how much sodium they had today. Words: "sáng ăn 900 mg" Letter: A
Number: 900 mg, how much sodium they had today. Words: "do I have to count the soup too" Letter: C
Number: 900 mg, how much sodium they had today. Words: "晚餐的湯沒看標示" Letter: C
Number: 2 lb, how much their weight changed. Words: "since yesterday morning" Letter: A
Number: 2 lb, how much their weight changed. Words: "la báscula anda fallando" Letter: C
Number: 6 days, how long the insulin was out of the fridge. Words: "인슐린 냉장고 밖에 있어요" Letter: A`;

/** What a cup holds, what somebody allows, what each one has: the number, and not theirs. */
const NOT_THEIRS = /\b(?:holds?|fits?|allow\w*|lets?|says?|per|each|every|refill\w*|label|limit|serving|cabe\w*|permit\w*|dice|porcion|cada|etiqueta|chua|cho phep|moi|nhan)\b|들어가|들어 ?있|짜리|허용|까지|마다|적혀|[裝装每]|允許|標示|可以喝|вмеща|разреш|кажд|порци|этикет/;
/** A question, also without its mark. Folded: small letters, no accents. */
const ASKS = new RegExp([
  String.raw`^(?:so |and |but |or |then )?(?:is|are|am|can|could|should|do|does|did|will|would|may|ok|okay|alright|right)\b`, String.raw`\b(?:can|should|may|could|do|must) (?:i|we)\b`,
  String.raw`\b(?:is|are|was) (?:it|that|this|they|he|she|we|i) (?:still |that |really |even |all )?(?:ok|okay|good|fine|safe|far|enough|too|bad|danger\w*|normal|much|allowed|right)\b`, String.raw`\b(?:still (?:good|ok|okay|fine|safe)|or (?:no|not|what|to much|too much)|far enough|right)$`, String.raw`^(?:throw|toss|chuck|keep) (?:it|them|that)\b`,
  String.raw`^¿`, String.raw`\b(?:puedo|podemos|puede (?:tomar|comer|beber|usar)|debo|debemos|todavia sirve|aun sirve|sirve (?:todavia|aun)|esta bien asi|es mucho|es normal|voy bien|vamos bien|hay que (?:tirar|botar|llamar))\b`, String.raw`\bo (?:ya )?(?:lo|la|los|las) (?:tiro|boto|dejo|alejo)\b|\bo no\b`,
  String.raw`(?:나요|까요|가요|은가|인가|을까|될까|할까|되나|하나|되지|되죠|겠지|겠죠|괜찮[지죠]|맞[지죠]|건가|려나|문제됨|야 ?(?:해|돼|하나)|주세요|줄 수 있[어나]요?)$`,
  String.raw`[嗎吗呢吧]$|要不要|可不可以|能不能|是不是|會不會|該不該|還(?:能|可以|可已)[^。]{0,6}$|怎麼辦|[要該](?:丟|扔|倒)$`,
  String.raw`\b(?:khong|ko|k|hong|hok|chu|ha|nhi|duoc chua|dc chua)(?: (?:a|ak|nhi|con|em|bac|co|chu|anh|chi|mn|troi|ta|vay|dau))*$`,
  String.raw`(?<![а-я])(?:ли|можно|норм(?:ально)?|годится|пойдет|выкидывать|выбрасывать|или нет)(?![а-я])`,
].join("|"));
/** Does this piece only ask? @param {string} piece */
export const asksIt = (piece) => /[?？]\s*$/.test(piece) || ASKS.test(plain(piece).f.trim());

const marked = (/** @type {string} */ piece) => /[?？]\s*$/.test(piece);
/** How many words, with two Chinese characters for one. @param {string} piece */
const long = (piece) => words(piece) - (piece.match(/\p{Script=Han}/gu)?.length ?? 0) / 2;
/** A question whether something counts, or one that leaves something out: so it is not in the number. Folded. */
const COUNTS_IT = /\b(?:count(?:s|ed|ing)?|add(?:s|ed|ing)?|includ\w+|without|besides|except|cuent[aeo]n?|contar|contando|sum[ao]r?|agreg\w+|inclu\w+|sin|aparte|excepto|tinh|cong|gom|ngoai|tru)\b|(?<![а-я])(?:без|кроме)(?![а-я])|안 ?(?:센|세|넣)|빼고|말고|없이|제외|除了|[沒不]算|세야|세어야|셀까|넣어야|넣나|포함|합쳐|합치|더해야|더하|[算加]|包括|包含|счита|учит|учес|добав|включ|прибав/;

/** What code makes of a piece that was pointed at: it only asks, it is the number itself or what the line is about, it has a number in it and must be weighed, or nothing speaks against it.
 * @param {string} piece @param {Verdict} verdict @param {(piece: string) => Verdict | null} read what code makes of the piece alone
 * @returns {"asks" | "expected" | "number" | "free"} */
export function kindOf(piece, verdict, read) {
  const { f } = plain(piece), { amounts, spans, times } = hear(piece), bare = !amounts.length && !spans.length && !times.length, few = long(piece) <= MOST_BARE;
  // A few words that code reads as the very same number are that number. In more words there is room for something else.
  const alone = !bare && few && !NOT_THEIRS.test(f) ? read(piece) : null;
  const same = !!alone?.given && alone.what === verdict.what && alone.word !== "unsure" && alone.given.amount === verdict.given.amount && alone.given.unit === verdict.given.unit;
  // Dictated words have no mark, "did not count the soup" begins like a question, and "is 900 mg without the soup all right?" says more than it asks. Those are weighed.
  if (asksIt(piece)) return marked(piece) && (bare ? few : same) ? "asks" : "number";
  if (gapless(f, verdict)) return "expected";
  return bare ? "free" : same ? "expected" : "number";
}

/** Stands there anything beside the number that code cannot place? It may be chatter, or the soup that nobody measured: code does not know which. @param {string[]} said @param {Verdict} verdict @param {(piece: string) => Verdict | null} read */
export const moreSaid = (said, verdict, read) => said.flatMap(piecesOf).some((piece) => {
  const kind = kindOf(piece, verdict, read), { f } = plain(piece);
  // "Can I have more?" is nothing beside it. "Does the soup count?" is.
  return kind === "asks" ? COUNTS_IT.test(f) || (["drinks", "sodium"].includes(verdict.what) && (f.search(FOODS) >= 0 || f.search(DRINKS) >= 0)) : kind !== "expected";
});

const numbered = (/** @type {string[]} */ pieces, /** @type {(piece: string) => boolean} */ out) => { let n = 0; return pieces.map((p) => (out(p) ? `(asks: ${p})` : `${++n}. ${p}`)).join("\n"); };
/** The number stands at the beginning of its last line or of its first one, whatever it wrote behind it. @param {string} answer @param {string[]} pieces */
const pointed = (answer, pieces) => {
  const lines = answer.split("\n").filter((l) => l.trim());
  for (const line of [lines.at(-1), lines[0]]) { const said = /^\W*(?:answer|piece)?\W*(OK\b|\d+)/i.exec(line ?? "")?.[1]; if (said) return pieces[Number(said) - 1] ?? null; }
  return null;
};

/**
 * The piece of what was typed that takes the ground from under a number, or null.
 * @param {(system: string, user: string) => Promise<string>} ask puts one question to the model
 * @param {string[]} said what was typed: the question before, if there was one, and this one
 * @param {Verdict} verdict one that says "not over"
 * @param {(piece: string) => Verdict | null} read what code makes of one piece alone
 * @returns {Promise<string | null>}
 */
export async function secondLook(ask, said, verdict, read) {
  const { what, given, limit } = verdict, all = said.flatMap(piecesOf).slice(-MOST_PIECES), size = `${given?.amount} ${UNITS[given?.unit] ?? given?.unit}`;
  // The number alone, with or without a question: code has read it, and there is nothing beside it.
  if (!CLAIMS[what] || !given || !all.length || (all.length < 2 && !moreSaid(all, verdict, read))) return null;
  const claim = CLAIMS[what](size, what === "power-out" && limit.amount >= 12), [is, wrong] = ABOUT[what] ?? ["what they measured", "nobody knows it, or something is missing from it"];
  const look = async (/** @type {(piece: string) => boolean} */ out) => (all.every(out) ? null : pointed(await ask(LOOKS, `Claim: ${claim}\n${numbered(all, out)}\nAnswer:`), all.filter((p) => !out(p))));
  const against = async (/** @type {string} */ piece) => /^\W*C\b|\bC\W*$/.test((await ask(WEIGHS, `They typed: ${JSON.stringify(all.join(" "))}\nThe number is wrong when: ${wrong}.\n\nNumber: ${size}, ${is}. Words: ${JSON.stringify(piece)} Letter:`)).trim());
  const first = await look(() => false);
  if (!first) return null;
  let piece = /** @type {string | null} */ (first);
  // It stopped at a question. It may mean that one, "do I have to count the soup?", or what stands beside it. Then nobody can point at a question.
  if (asksIt(first)) { if (await against(first)) return first; piece = await look((p) => p === first || marked(p)); }
  const kind = piece && kindOf(piece, verdict, read);
  if (!piece || kind === "asks" || kind === "expected") return null;
  // The number itself is in it, or it was the second choice. Then the words are weighed by themselves.
  return (kind === "free" && piece === first) || (await against(piece)) ? piece : null;
}
