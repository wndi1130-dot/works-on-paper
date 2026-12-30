// Numbers as people write them: digits, and words from 0 to 9,999 with halves, in six languages.
// A reader for each script, all linear. What a number belongs to is decided in hear.js.

import { inName } from "./names.js";

/** @typedef {{ value: number, end: number, shy: boolean, strong: boolean, doubt?: boolean, low?: number }} Num
 *  shy: counts only with a unit right behind, because the word is also another word. strong: plainly a number, so when nothing takes it, it is loose.
 *  doubt: it may also be no number at all, as 이 (two, this) before 분. low: the lower end of 서너, 三四 */

/** @param {string} words "one 1 two 2" @returns {[string, number][]} */
export const pairs = (words) => [...words.matchAll(/(\S+) ([\d.]+)/g)].map(([, w, n]) => [w, +n]);

/** Safe anywhere in a sentence. Without accents, ё as е. */
const WORDS = new Map(pairs(`zero 0 one 1 two 2 three 3 four 4 five 5 six 6 seven 7 eight 8 nine 9 ten 10 eleven 11 twelve 12 thirteen 13 fourteen 14 fifteen 15 sixteen 16 seventeen 17 eighteen 18 nineteen 19 twenty 20 thirty 30 forty 40 fourty 40 fifty 50 sixty 60 seventy 70 eighty 80 ninety 90 hundred 100 thousand 1000
cero 0 uno 1 dos 2 tres 3 cuatro 4 cinco 5 seis 6 siete 7 ocho 8 nueve 9 diez 10 doce 12 trece 13 catorce 14 quince 15 dieciseis 16 diecisiete 17 dieciocho 18 diecinueve 19 veinte 20 veintiuno 21 veintiun 21 veintiuna 21 veintidos 22 veintitres 23 veinticuatro 24 veinticinco 25 veintiseis 26 veintisiete 27 veintiocho 28 veintinueve 29 treinta 30 cuarenta 40 cincuenta 50 sesenta 60 setenta 70 ochenta 80 noventa 90
cien 100 ciento 100 doscientos 200 doscientas 200 trescientos 300 trescientas 300 cuatrocientos 400 cuatrocientas 400 quinientos 500 quinientas 500 seiscientos 600 seiscientas 600 setecientos 700 setecientas 700 ochocientos 800 ochocientas 800 novecientos 900 novecientas 900 mil 1000
ноль 0 один 1 одна 1 одно 1 одну 1 одного 1 одной 1 два 2 две 2 двух 2 двое 2 три 3 трех 3 трое 3 четыре 4 четырех 4 четверо 4 пять 5 пяти 5 шесть 6 шести 6 семь 7 семи 7 восемь 8 восьми 8 девять 9 девяти 9 десять 10 десяти 10 одиннадцать 11 одиннадцати 11 двенадцать 12 двенадцати 12 тринадцать 13 тринадцати 13 четырнадцать 14 четырнадцати 14 пятнадцать 15 пятнадцати 15 шестнадцать 16 шестнадцати 16 семнадцать 17 семнадцати 17 восемнадцать 18 восемнадцати 18 девятнадцать 19 девятнадцати 19
двадцать 20 двадцати 20 тридцать 30 тридцати 30 сорок 40 сорока 40 пятьдесят 50 пятидесяти 50 шестьдесят 60 шестидесяти 60 семьдесят 70 семидесяти 70 восемьдесят 80 восьмидесяти 80 девяносто 90 девяноста 90 двумя 2 двум 2 тремя 3 трем 3 четырьмя 4 четырем 4 пятью 5 шестью 6 семью 7 восемью 8 восьмью 8 девятью 9 десятью 10 пятнадцатью 15 двадцатью 20 тридцатью 30 пятьюдесятью 50 шестьюдесятью 60 семьюдесятью 70 восьмьюдесятью 80 сто 100 ста 100 двести 200 двухсот 200 триста 300 трехсот 300 четыреста 400 четырехсот 400 пятьсот 500 пятисот 500 шестьсот 600 шестисот 600 семьсот 700 семисот 700 восемьсот 800 восьмисот 800 девятьсот 900 девятисот 900
тысяча 1000 тысячи 1000 тысяч 1000 тысячу 1000 тыща 1000 тыщи 1000 тыщу 1000 тыщ 1000 тыс 1000 полтора 1.5 полторы 1.5 полутора 1.5 полтыщи 500 полтысячи 500`));
/** Also other words, or parts of words: only with a unit behind. */
const SHY = new Map(pairs("a 1 an 1 another 1 un 1 una 1 otro 1 otra 1 once 11 half 0.5 medio 0.5 media 0.5 couple 2 par 2 еще 1 пара 2 пару 2"));
/** Numbers that are as often a plain word: "one of my pills", "одна соседка". */
const MILD = new Set("zero one cero uno один одна одно одну одного одной hundred thousand mil hundreds".split(" "));

// ---- Vietnamese ---------------------------------------------------------------------------------------------------

const VI = new Map(pairs("mot 1 hai 2 ba 3 bon 4 tu 4 nam 5 lam 5 nham 5 sau 6 bay 7 tam 8 chin 9 muoi 10 tram 100 nghin 1000 ngan 1000"));
const TONED = new Set("một mốt hai ba bốn tư năm lăm nhăm sáu bảy bẩy tám chín mười mươi nửa trăm nghìn ngàn".split(" "));
/** Untoned in a text that has tones, these are other words: after, south, fly, private. */
const OTHER = new Set(["sau", "nam", "bay", "tu", "lam", "ngan", "nham"]);
export const TONES = /[ăâđêôơưạ-ỹ]/;

/** @param {string} f @param {string} raw @param {number} at @returns {Num | null} */
function vietnamese(f, raw, at) {
  const toned = TONES.test(raw);
  let pos = at, end = at, words = 0, last = "";
  /** The next word if it is a number word. */
  const peek = () => { const w = /^[a-z]+/.exec(f.slice(pos, pos + 7))?.[0] ?? "", r = raw.slice(pos, pos + w.length); return VI.has(w) && (!toned || TONED.has(r) || (r === w && !OTHER.has(w))) ? w : ""; };
  const take = (/** @type {string} */ w) => { end = pos + w.length; pos = f[end] === " " ? end + 1 : f.length; words++; last = w; return /** @type {number} */ (VI.get(w)); };
  const ones = () => { const w = peek(); return w && /** @type {number} */ (VI.get(w)) < 10 ? take(w) : 0; };
  const tens = () => {
    if (peek() === "muoi") { take("muoi"); return 10 + ones(); }
    const v = peek() === "tu" || peek() === "lam" ? 0 : ones();
    if (v && peek() === "muoi") { take("muoi"); return v * 10 + ones(); }
    if (v && /^chuc(?![a-z])/.test(f.slice(pos, pos + 5)) && /^ch[uụ]c/.test(raw.slice(pos, pos + 4))) { end = pos + 4; pos = f[end] === " " ? end + 1 : f.length; return v * 10 + ones(); }
    // "Hai chín" is 29. "Hai ba" is two or three, which hear.js reads.
    const next = v > 1 && peek() !== "nam" && (peek() !== "tu" || raw.startsWith("tư", pos)) ? /** @type {number} */ (VI.get(peek()) ?? 0) : 0;
    return next > 0 && next < 10 && next !== v + 1 ? v * 10 + ones() : v;
  };
  /** "Hai nghìn ba" is 2,300, "một trăm hai" is 120, "hai trăm rưỡi" is 250. @param {number} place @param {number} v */
  const short = (place, v) => {
    const half = /^ruoi(?![a-z])/.test(f.slice(pos, pos + 5)) && !v;
    if (half) { end = pos + 4; pos = f[end] === " " ? end + 1 : f.length; }
    return half ? place / 2 : v < 10 && peek() !== "tram" ? (v * place) / 10 : v;
  };
  let value = tens(), whole = 0;
  // "Nghìn rưỡi" is a thousand and a half, with no one in front.
  if (!words && /^(?:nghin|ngan|tram) (?:ruoi|mot|hai|ba|bon|nam|sau|bay|tam|chin)(?![a-z])/.test(f.slice(pos, pos + 12)) && peek()) value = 1; else if (!words) return null;
  if (/^(?:nghin|ngan)$/.test(peek())) { take(peek()); whole = value * 1000; value = short(1000, tens()); }
  if (value && value < 10 && peek() === "tram") {
    take("tram"); value *= 100;
    const link = /^(?:linh|le) /.exec(f.slice(pos, pos + 5));
    if (link) pos += link[0].length;
    value += link ? tens() : short(100, tens());
  }
  value += whole;
  const point = /^ (?:phay|cham) (mot|hai|ba|bon|nam|sau|bay|tam|chin)(?![a-z])/.exec(f.slice(end, end + 13));
  if (point) { value += /** @type {number} */ (VI.get(point[1])) / 10; end += point[0].length; words++; }
  return { value, end, shy: true, strong: words > 1 || (toned && /^(?:bon|sau|bay|tam|chin|muoi)$/.test(last)) };
}

// ---- Korean and Chinese -------------------------------------------------------------------------------------------

const DIGIT = new Map(pairs("영 0 공 0 일 1 이 2 삼 3 사 4 오 5 육 6 륙 6 칠 7 팔 8 구 9 零 0 〇 0 一 1 二 2 兩 2 两 2 三 3 四 4 五 5 六 6 七 7 八 8 九 9"));
const PLACE = new Map(pairs("십 10 백 100 천 1000 만 10000 十 10 百 100 千 1000 萬 10000 万 10000"));
const KO = "[\\d일이삼사오육륙칠팔구]";
const SINO = new RegExp(`(?:${KO}{0,3}만 ?)?(?:(?:\\d+\\.\\d+|${KO})?천 ?)?(?:${KO}?백 ?)?(?:${KO}?십 ?)?[일이삼사오육륙칠팔구]?`, "y");
const SINO_POINT = / ?점 ?([영공일이삼사오육륙칠팔구]+)/y;
const TENS = new Map(pairs("열 10 스물 20 스무 20 서른 30 마흔 40 쉰 50 예순 60 일흔 70 여든 80 아흔 90"));
const ONES = new Map(pairs("하나 1 한 1 둘 2 두 2 셋 3 세 3 석 3 넷 4 네 4 넉 4 다섯 5 여섯 6 일곱 7 여덟 8 아홉 9"));
const NATIVE = new RegExp(`(${[...TENS.keys()].join("|")})?(?: ?(${[...ONES.keys()].join("|")}))?`, "y");
const HAN = /[\d.]*[一二兩两三四五六七八九十百千萬万零〇]+(?:[\d.]+[十百千萬万]+)*(?:[點点][零一二三四五六七八九]+(?=公|千|磅|升|毫|克|盎|加|週|周|日|杯|度|米|小|個|个|天|分[鐘钟]|秒|呎|英|斤|[華攝]氏| ?(?:ml|mg|g|l|kg|oz|lbs?|f|c)(?![a-z])|(?<=零[點点][一二三四五六七八九])分))?/y;

/** 삼십오, 三千五百, 2천3백, and the short 三千五 for 3,500. @param {string} s */
function placed(s) {
  const [whole, part] = s.split(/[점點点]/);
  let total = 0, cur = NaN, place = 0, zero = false;
  for (const piece of whole.match(/[\d.]+|\S/g) ?? []) {
    const p = PLACE.get(piece);
    if (p === 10000) { total = (total + (Number.isNaN(cur) ? 0 : cur) || 1) * p; cur = NaN; place = p; zero = false; }
    else if (p) { total += (Number.isNaN(cur) ? 1 : cur) * p; cur = NaN; place = p; zero = false; }
    else { const d = DIGIT.get(piece) ?? Number(piece); if (d === 0 && Number.isNaN(cur)) zero = true; else cur = Number.isNaN(cur) ? d : cur * 10 + d; }
  }
  if (!Number.isNaN(cur)) total += place >= 100 && !zero && /[一-龥]$/.test(whole) ? (cur * place) / 10 : cur;
  return total + (part ? Number(`0.${[...part.trim()].map((c) => DIGIT.get(c) ?? c).join("")}`) : 0);
}

/** Two numbers in one word: 서너 is three or four. */
const PAIRED = new Map(pairs("한두 1.2 두세 2.3 두서너 2.4 서너 3.4 세네 3.4 너댓 4.5 네댓 4.5 네다섯 4.5 대여섯 5.6 대엿 5.6 예닐곱 6.7 일고여덟 7.8 여덟아홉 8.9"));
const PAIR = new RegExp(`(${[...TENS.keys()].join("|")})?(${[...PAIRED.keys()].join("|")})`, "y");
/** 이삼 일, 三四天: a digit and the next one. @param {string} s */
const step = (s) => (/^[^\d]{2}$/.test(s) && DIGIT.get(s[1]) === (DIGIT.get(s[0]) ?? 99) + 1 ? /** @type {number} */ (DIGIT.get(s[0])) : 0);

/** Units that are counted with 한, 두, 세. With 이 in front they are "this hour", not two hours. */
const COUNTER = /^ ?(?:시간|시(?!시)|달|컵|잔|병|알|번|살|그릇|개|명|마리)/;
/** 이 분, 이 주, 이 일: two of them, or this one. */
const EITHER = /^ (?:분|주|일)/;
/** What may follow a Korean number that stands alone. */
const LOOSE_END = /^(?:$|[^가-힣]|[이은는을를에도쯤]|짜리|정도|까지|밖에|넘|인데|이에|이나)/;

/** @param {string} f @param {number} at @returns {Num | null} */
function korean(f, at) {
  // 오전 and 오후 are morning and afternoon, not five.
  if (/^오[전후]/.test(f.slice(at, at + 2))) return null;
  const before = f[at - 1] ?? " ", inside = /[가-힣]/.test(before);
  PAIR.lastIndex = at;
  const two = inside ? null : PAIR.exec(f);
  if (two) { const tens = TENS.get(two[1]) ?? 0, [low, high] = String(PAIRED.get(two[2])).split(".").map(Number); return { value: tens + high, low: tens + low, end: PAIR.lastIndex, shy: true, strong: false }; }
  NATIVE.lastIndex = at;
  // 한도 is a limit, 한참 a while.
  const n = /^한[도계참편숨낮밤]/.test(f.slice(at, at + 2)) ? null : NATIVE.exec(f), native = n?.[0] ? n : null;
  if (native) {
    const end = at + native[0].length, glued = !inside || (f[end] !== " " && /[에터는은가이을를도약물국]/.test(before)) || (before === "전" && f.startsWith("시간", end));
    if (glued) return { value: (TENS.get(native[1]) ?? 0) + (ONES.get(native[2]) ?? 0), end, shy: true, strong: !inside && native[0].length > 1 && !/^(?:하나|열)$/.test(native[0]) && LOOSE_END.test(f.slice(end, end + 3)) };
    if (native[1]) return null;
  }
  // 영 점 오, 공점오: nothing before the point. 삼사십: thirty or forty.
  const nought = inside ? null : /^[영공] ?점 ?([영공일이삼사오육륙칠팔구]+)/.exec(f.slice(at, at + 10)), about = inside ? null : /^([일이삼사오육칠팔][이삼사오육칠팔구])([십백천])/.exec(f.slice(at, at + 3)), least = about ? step(about[1]) : 0;
  if (nought) return { value: placed(`영점${nought[1]}`), end: at + nought[0].length, shy: true, strong: true };
  if (about && least) { const by = /** @type {number} */ (PLACE.get(about[2])); return { value: (least + 1) * by, low: least * by, end: at + 3, shy: true, strong: true }; }
  SINO.lastIndex = at;
  const text = SINO.exec(f)?.[0].trimEnd() ?? "", big = /[십백천만]/.test(text);
  if (!text || (/^\d/.test(text) && !big) || (inside && !(big && text.length > 1))) return null;
  let end = at + text.length, value = placed(text);
  const low = step(text.slice(-1) + (f[end] ?? ""));
  if (low && !inside && !/\d/.test(text) && /^.?.? ?(?:일(?!요)|주|개월|분|시간|킬로|키로|파운드|리터|미터|도)/.test(f.slice(end + 1, end + 6))) return { value: value + 1, low: value, end: end + 1, shy: true, strong: false };
  if (/[백천]$/.test(text)) { NATIVE.lastIndex = f[end] === " " ? end + 1 : end; const rest = NATIVE.exec(f); if (rest?.[1]) { value += (TENS.get(rest[1]) ?? 0) + (ONES.get(rest[2]) ?? 0); end = NATIVE.lastIndex; } }
  SINO_POINT.lastIndex = end;
  const point = SINO_POINT.exec(f);
  if (point) { value = placed(`${text}점${point[1]}`); end = SINO_POINT.lastIndex; }
  const after = f.slice(end, end + 4);
  if (text === "이" && COUNTER.test(after)) return null;
  return { value, end, shy: true, strong: !inside && big && text.length > 1 && LOOSE_END.test(after), ...((text === "이" && EITHER.test(after)) || (inside && text[0] === "이") ? { doubt: true } : {}) };
}

/** A sandwich is 三明治 and holds no three. */
const DISHES = /^(?:三明治|三文[魚鱼]|三杯[雞鸡]|三合一|二合一|四季豆|四神[湯汤]|五花肉|五香|五[穀谷]|七喜|七味|八[寶宝]|八角|九[層层]塔|千[層层]|百香果|百[頁页])/;
/** @param {string} f @param {number} at @returns {Num | null} */
function chinese(f, at) {
  if (DISHES.test(f.slice(at, at + 4))) return null;
  HAN.lastIndex = at;
  let text = HAN.exec(f)?.[0];
  if (!text) return null;
  // 四兩 is a weight, 一兩個 is one or two.
  if (/[一二三四五六七八九十半\d][兩两]$/.test(text) && !/^[個个天週周星小晚杯瓶碗公顆颗片罐次條条包份年歲岁桶大三位口隻只張张件種种月日點点分百千萬万層层]/.test(f.slice(at + text.length))) text = text.slice(0, -1);
  const end = at + text.length;
  // 三四, 十三四, 四五十 and 三四百 are two numbers.
  const near = /^(.*十)?([一二兩两三四五六七八九]{2})([十百千])?$/.exec(text), low = near && step(near[2]);
  if (near && low) { const base = near[1] ? placed(near[1]) : 0, by = near[3] ? /** @type {number} */ (PLACE.get(near[3])) : 1; return { value: base + (low + 1) * by, low: base + low * by, end, shy: true, strong: true }; }
  // 十分 without 鐘 is "very".
  if (text === "十" && /^分(?![鐘钟])/.test(f.slice(end, end + 2)) && !/[時时點点]$/.test(f.slice(Math.max(0, at - 1), at))) return null;
  // As much, all along, together, in all: no one is counted there.
  if (text === "一" && /^[樣样直起共定般切向旦些致再律]/.test(f.slice(end, end + 1))) return null;
  return { value: placed(text), end, shy: true, strong: text.length > 1 && /[十百千\d]|[二三四五六七八九]{2}/.test(text) && !/^(?:千萬|千万|萬一|万一|百萬|百万)$/.test(text) };
}

// ---- all together -------------------------------------------------------------------------------------------------

/** English, Spanish and Russian words, added and multiplied as they come. @param {string} f @param {number} at @returns {Num | null} */
function western(f, at) {
  // "Once more" is English, and no eleven.
  if (/^once (?:more|again|today|tonight|daily|when|while)\b/.test(f.slice(at, at + 14))) return null;
  let total = 0, cur = 0, end = -1, shy = false, pos = at, words = 0, first = "";
  for (let word; (word = /^[a-zа-я]+/.exec(f.slice(pos, pos + 20))?.[0]); ) {
    const v = WORDS.get(word) ?? SHY.get(word), join = end > 0 && /^(?:and|y|и)$/.test(word);
    if (join && WORDS.has(/^\S+ ([a-zа-я]+)/.exec(f.slice(pos, pos + 30))?.[1] ?? "") && (cur === 0 || cur >= 20)) { pos += word.length + 1; continue; }
    // "Treinta y un días": before a noun the one is short.
    if (join && word === "y" && cur >= 20 && cur < 100 && cur % 10 === 0 && /^y un[ao]?(?![a-z])/.test(f.slice(pos, pos + 8))) { pos += 2; continue; }
    if (v === undefined) break;
    if (v === 1000) { total += (cur || 1) * v; cur = 0; }
    else if (v === 100 && cur && cur < 100) cur *= 100;
    else if (end < 0 || (cur === 0 && total) || (cur && cur % 100 === 0 && v < 100 && v >= 1) || (cur >= 20 && cur % 100 && cur % 10 === 0 && v < 10 && v >= 1)) cur += v;
    else break;
    if (!words) { shy = SHY.has(word); first = word; } else shy = false;
    words++;
    end = pos + word.length;
    if (!/[ -]/.test(f[end] ?? "")) break;
    pos = end + 1;
  }
  // "Three point one", "dos coma veinticinco", "два и пять литра": what stands behind the point, figure by figure.
  const dot = end > 0 ? DOT.exec(f.slice(end, end + 12)) : null;
  if (dot) {
    let digits = "", stop = end + dot[0].length, until = end;
    for (let word; (word = /^[a-zа-я]+/.exec(f.slice(stop, stop + 20))?.[0]); ) {
      const v = /^(?:oh?|zero|cero)$/.test(word) ? 0 : WORDS.get(word);
      if (v === undefined || v > 99 || v % 1 || (digits && v > 9)) break;
      digits += v; until = stop + word.length;
      if (v > 9 || f[until] !== " ") break;
      stop = until + 1;
    }
    if (digits && (!/и/.test(dot[0]) || /^ (?:литр|кило|кг|фунт|градус|метр)/.test(f.slice(until, until + 8)))) return { value: total + cur + Number(`0.${digits}`), end: until, shy: false, strong: true };
  }
  // Две целых четыре десятых.
  const point = end > 0 && /^ (?:цел(?:ых|ые|ая|ую)(?: и)?|и) ([а-я]+) десят(?:ых|ая|ую)(?![а-я])/.exec(f.slice(end, end + 40)), tenth = point ? WORDS.get(point[1]) : undefined;
  if (point && tenth && tenth < 10) return { value: total + cur + tenth / 10, end: end + point[0].length, shy: false, strong: true };
  return end < 0 ? null : { value: total + cur, end, shy, strong: !shy && (words > 1 || !MILD.has(first)) };
}

/** The point of a number, said out loud. */
const DOT = /^ (?:point|punto|coma|точка|запятая|и) (?=[a-zа-я])/;
/** Digits with a word for a thousand or a hundred behind them. */
const PLACED = /^(\d{1,3}(?:\.\d+)?) ?(?:(?:thousand|mil|nghin|ngan|тыщ[аиу]?|тысяч[аиу]?|тыс\.?)(?![a-zа-я])|k(?= ?(?:mg|(?:of |de )?(?:sodi|natri)))|(tram|hundred)(?![a-z]))/;

/** @param {string} f folded @param {string} raw @param {number} at @returns {Num | null} */
export function numberAt(f, raw, at) {
  const c = f[at], before = f[at - 1] ?? " ";
  if (/[\da-z가-힣一-龥а-я]/.test(c) && inName(f, raw, at)) return null;
  if (/\d/.test(c)) {
    if (/[a-z\d.]/.test(before)) return null;
    const rest = f.slice(at, at + 24), big = /^\d+(?:\.\d+)? ?[십백천만十百千萬万]/.test(rest) ? korean(f, at) ?? chinese(f, at) : null;
    if (big) return { ...big, shy: false, strong: true };
    const parted = /^(?:(\d+) )?([1-3])\/([2-4])(?![\d/])/.exec(rest);
    if (parted && +parted[2] < +parted[3]) return { value: +(parted[1] ?? 0) + +parted[2] / +parted[3], end: at + parted[0].length, shy: false, strong: true };
    const plain = /** @type {RegExpExecArray} */ (/^\d+(?:\.\d+)?/.exec(rest)), place = PLACED.exec(rest);
    // "2 nghìn 3 trăm", "2 mil 300", "2,5 тыс": what follows is added when it is smaller.
    if (place) {
      const size = place[2] ? 100 : 1000, end = at + place[0].length, next = f[end] === " " ? numberAt(f, raw, end + 1) : null, short = /tram|n?g[hi]?in|ngan/.test(place[0]);
      const more = short && /^ ruoi(?![a-z])/.test(f.slice(end, end + 6)) ? { value: size / 2, end: end + 5 } : next && next.value >= size / 10 && next.value < size ? next : short && next && next.value < 10 && /^(?: ?(?:mg|ml|natri)|$|[.,?!])/.test(f.slice(next.end)) ? { value: (next.value * size) / 10, end: next.end } : { value: 0, end };
      return { value: Math.round(+place[1] * size + more.value), end: more.end, shy: false, strong: true };
    }
    // "Son 6 y medio": meters or feet. "6 y media" is an hour as well, and is read there.
    const half = /^ y medio(?![a-z])/.exec(rest.slice(plain[0].length));
    return { value: +plain[0] + (half ? 0.5 : 0), end: at + plain[0].length + (half?.[0].length ?? 0), shy: false, strong: true };
  }
  if (/[가-힣]/.test(c)) return c === "반" ? half(f, at) : korean(f, at);
  // 個半鐘: one and a half, with no number in front.
  if (/[個个]/.test(c) && /^半[鐘钟小月]/.test(f.slice(at + 1, at + 3)) && !/[\d一二兩两三四五六七八九十幾几]/.test(before)) return { value: 1.5, end: at + 2, shy: true, strong: false };
  if (/[一-龥〇]/.test(c)) return c === "半" ? half(f, at) : chinese(f, at);
  if (!/[a-zа-я]/.test(c) || /[a-zа-я]/.test(before)) return null;
  const part = /^(three quarters?|tres cuartos|три четверти|two thirds?|dos tercios|две трети|(?:a )?quarter|(?:un )?cuarto|четверть|(?:a |one )third|un tercio|треть)(?: of an?| de(?: un[ao]?)?)? (?=l|g|h|л|г|k|к|ч|minut|мин|cup|taza|чаш|круж|стакан|pint|pound|libra|фунт)/.exec(f.slice(at, at + 32));
  if (part) return { value: /^(?:three|tres|три)/.test(part[1]) ? 0.75 : /^(?:two|dos|две)/.test(part[1]) ? 2 / 3 : /third|tercio|треть/.test(part[1]) ? 1 / 3 : 0.25, end: at + part[0].length - 1, shy: true, strong: false };
  if (/^полу(?=час[аеу]|литр|минут|метр|кило|фунт|стакан|сут[ок]|месяц|год[ау]|галлон)/.test(f.slice(at, at + 14))) return { value: 0.5, end: at + 4, shy: true, strong: false };
  if (/^пол[- ]?(?=час|л(?![а-я])|литр|минут|кило|кг|дня|сут|стакан|бутыл|круж|чаш|пач|тарел|миск|ведр|порци|банк|галлон|галон|кварт(?!ир|ал)|пинт|унци|фут|дюйм|кувшин|канистр|термос|фляг|пакет|упаков|год|месяц|недел|ноч|грамм|фунт|метр|таблет)/.test(f.slice(at, at + 12))) return half(f, at);
  if (/^nua(?![a-z])/.test(f.slice(at, at + 4)) && (!TONES.test(raw) || raw[at + 1] === "ử")) return { value: 0.5, end: at + 3, shy: true, strong: false };
  return vietnamese(f, raw, at) ?? western(f, at);
}

/** 반, 半 and пол- in front of a unit. @param {string} f @param {number} at @returns {Num | null} */
function half(f, at) {
  // 半夜 is the middle of the night.
  if (/[가-힣]/.test(f[at - 1] ?? "") || f.startsWith("半夜", at)) return null;
  const end = at + (f[at] === "п" ? 3 : 1);
  return { value: 0.5, end: f[at] === "п" && f[end] === "-" ? end + 1 : end, shy: true, strong: false };
}

// ==== numbers the person has settled themselves =====================================================================
// What the person has already settled: "don't count it twice", "that makes 1,550 in all", "twice, no, three times".
// The typed words are put into a plainer shape before anything is counted, so the first and the second count both read the same thing.
// Nothing is worked out here that the person did not work out. A total is trusted only when the arithmetic behind it comes out,
// and a clause that speaks of alcohol keeps its words, because the reader has something to say about it.

/** A letter may not stand before it or after it. \b would only suit Latin letters. @param {string} s */
const word = (s) => `(?<!\\p{L})(?:${s})(?!\\p{L})`;
/** @param {string} s */
const re = (s) => new RegExp(s, "gu");

/** Drinks that somebody has to be told about. Where one of them stands, no word is taken away. */
const ALCOHOL = re(`${word("beers?|wines?|liquor|whiske?y|vodka|rum|gin|soju|cervezas?|vino|ron|tequila|licor|bia|rượu|ruou|пив\\p{L}*|вин[оау]|водк\\p{L}+|коньяк\\p{L}*")}|맥주|소주|와인|막걸리|양주|위스키|酒`);
const sober = (/** @type {string} */ s) => { ALCOHOL.lastIndex = 0; return !ALCOHOL.test(s); };

const UNIT = "(?:milligrams?|miligramos?|milliliters?|millilitres?|mililitros?|mililit|miligam|миллилитр\\p{L}*|миллиграмм\\p{L}*|밀리그램|밀리리터|밀리|미리|毫升|毫克|公升|리터|lit(?:er|re)s?|litros?|lít|lit|литр\\p{L}*|ounces?|onzas?|fl oz|oz|ml|mg|cc|мл|мг|升|l|л)(?![\\p{L}])";
/** Behind Chinese and Korean units a letter always follows. */
const UNIT_ANY = `(?:${UNIT}|毫升|毫克|公升|升|밀리그램|밀리리터|밀리|미리|리터|(?:ml|mg|cc|l)(?=[가-힣一-龥]))`;
const NUMBER = "\\d+(?:\\.\\d+)?", QUANTITY = `${NUMBER} ?${UNIT_ANY}`;

// ---- "do not count it again" -------------------------------------------------------------------------------------

/** What is not to be counted again: words without a number, or an amount. A total is none of it. */
const THING = `(?:${QUANTITY}|(?!${word("total|today|hoy|llevo|voy|tổng|hôm nay|итого|всего|сегодня")}|總共|今天|총|오늘)[^.,;?!，。；？！、\\d]){0,40}?`;
/** @param {(typeof NOT_TWICE)[number][1]} to @returns {(...m: any[]) => string} */
const unlessAlcohol = (to) => (...m) => (sober(m[0]) ? to : m[0]);
const NOT_TWICE = /** @type {[RegExp, string][]} */ ([
  [re(`${word("(?:please )?(?:don't|dont|do not|no need to|shouldn't|you needn't) (?:go )?(?:count(?:ing)?|add(?:ing)?|include|tally)")}${THING}${word("again|twice|a second time|two times|double|once more")}`), ","],
  [re(`${word("no (?:hay que |hace falta |me |se )?(?:l[oae]s? |se l[oa]s? )?(?:vayas? a |vaya usted a )?(?:cuent|cont|sum|agreg|añad|anot)\\p{L}+")}(?:${THING}${word("dos veces|otra vez|de nuevo|doble")}| ${word("dos veces|otra vez|de nuevo|doble")}(?: (?:el|la|los|las|es[eoa]s?|est[eoa]s?|mi|lo) (?:${QUANTITY}|(?!${word("total|hoy|llevo|voy")})[^.,;?!\\d]){0,60})?)`), ","],
  // 不要再加這600毫克的鹽了, 不要再把早上那杯加一次, 不要再算進去一次.
  [re(`(?:請|请)?(?:不要|別|别|不用|不必|不能|不可以)再?(?:把)?${THING}(?:重[複复]|再)?(?:計算|计算|算|加|計|计)(?:進去|进去|上去|入)?(?:再?一[次遍]|[兩两]次|[兩两]遍)[喔哦了啦]?`), "，"],
  [re(`(?:請|请)?(?:不要|別|别|不用|不必)再(?:重[複复])?(?:計算|计算|算|加|計|计)(?:進去|进去|上去|入)?(?:[這这那](?:${QUANTITY}|[^，。,.；;？！!?、\\d]){0,14})?了?(?=[，。,.；;？！!?、\\s]|$)`), "，"],
  // 김치를 따로 또 세면 안 되지, 600mg을 다시 더하지 마.
  [re(`(?:(?:그 ?|이 ?|아까 ?)?(?:${QUANTITY}|[가-힣]{1,8})(?:을|를|은|는|도)? ?)?(?:따로 ?)?(?:또|다시|두 ?번|중복(?:해서|으로)?) ?(?:세|더하|계산하|넣|합치|합산하|포함하)(?:지 ?(?:마|말|않아도)[가-힣]*|면 ?안 ?(?:되|돼|됩)[가-힣]*)`), ","],
  [re(`${word("(?:đừng|khỏi cần|khỏi|không cần|khong can|khoi)(?: có)? (?:tính|cộng|đếm|tinh|cong|dem)")}${THING}${word("hai lần|(?:thêm )?(?:một |1 )?lần nữa|lại|hai lan|them lan nua|lan nua")}`), ","],
  [re(`${word("не (?:надо |нужно |стоит )?(?:ещё раз |еще раз |снова |дважды |повторно )?(?:(?:это|его|е[её]|их) )?(?:счита|посчита|прибавля|добавля|складыва|учитыва|засчитыва|плюсу)\\p{L}+")}${THING}${word("дважды|второй раз|два раза|ещё раз|еще раз|повторно|снова|опять")}`), ","],
  [re(`${word("не (?:надо |нужно |стоит )?(?:ещё раз|еще раз|снова|дважды|повторно) (?:счита|посчита|прибавля|добавля|складыва|учитыва)\\p{L}+")}(?: (?:это|его|е[её]|их|эти|этот|ту|те) ?(?:${QUANTITY}|[^.,;?!\\d]){0,30})?`), ","],
  // "With the 400 mg pack already in it."
  [re(`${word("có (?:tính|cộng) (?:sẵn|luôn|cả)")}${THING}${word("trong đó(?: rồi)?|vô rồi|vào rồi")}`), ","],
  [re(`${word("(?:already )?(?:including|counting)")}${THING}${word("in (?:it|that)(?: already)?")}`), ","],
  [re(`${word("ya (?:con|contando|incluyendo)")}${THING}${word("(?:incluid[oa]s?|ahí|adentro|en eso)")}`), ","],
  [re(`${word("(?:это )?уже (?:с|вместе с|включая)")}${THING}${word("(?:внутри|в том числе|в этом числе)")}`), ","],
]);

/** One of these stands in every clause above. Most messages have none of them, and a phone need not look any further. */
const AGAIN = /again|twice|second time|two times|double|once more|in (?:it|that)|veces|otra vez|de nuevo|doble|incluid|ahí|adentro|en eso|번|또|다시|중복|[次遍再重]|lần|lan\b|lại|trong đó|vô rồi|vào rồi|раз|снова|дважды|опять|повторно|числе|внутри/;

// ---- a word taken back, and a number that is none ----------------------------------------------------------------

const TIMES_VI = "(?:một|hai|ba|bốn|năm|sáu|\\d{1,2}) lần", TIMES_RU = "(?:один|два|три|четыре|пять|шесть|\\d{1,2}) раза?", CUT = "[^.?!,;，。]{0,24}";
/** Slices and pieces that a total has in it are no number of anything that is compared. */
const FEW = "(?:\\d{1,2}|one|two|three|four|five|un[ao]?|dos|tres|cuatro|cinco|một|hai|ba|bốn|năm|один|одну|два|две|три|четыре|пять)";
const TAKEN_BACK = /** @type {[RegExp, string][]} */ ([
  [re(`${word(TIMES_VI)}[,.]? (?:à |ủa |ấy |ý )?(?:(?:không|hông|nhầm|lộn)(?: rồi)?[,.]?|(?:không|hông) phải[,.]) (?=${word(TIMES_VI)})`), ""],
  [re(`${word(TIMES_RU)}[,.]? (?:ой,? |ах,? |то есть,? )?(?:нет|не так|точнее|вернее)[,.]? (?=${word(TIMES_RU)})`), ""],
  [re(`${word("(включая|учитывая|вместе с|considerando|incluyendo|contando|incluid[oa]s?|including|counting|tính luôn|tính cả|kể cả|gồm cả)")} ${FEW} (?=(?:ломтик|ломт|кус|дольк|slices?|pieces?|wedges?|rebanadas?|tajadas?|rodajas?|trozos?|miếng|lát|khoanh))`), "$1 "],
  // "Which of the two": the two are the numbers that were typed.
  [re(word("cuál de l[oa]s dos")), "cuál"], [re(word("which (?:one )?of the two")), "which"], [re("둘 ?중(?:에|에서)? ?(?=어느|어떤|뭐|무엇)"), ""], [re("[這这那]?[兩两]個?(?:裡面?|之中|當中)(?=哪)"), ""], [re(word("(cái|số|ngày) nào trong hai (?:cái|số|ngày)(?: đó| này)?")), "$1 nào"], [re(word("(как\\p{L}+|котор\\p{L}+) из (?:двух|них двух)")), "$1"],
]);

/** One thing said in a roundabout way. */
const PLAINLY = /** @type {[RegExp, string][]} */ ([
  // "Now 177 from 180": the first of the two is the weight of today.
  [re(`${word("(now|today|i'?m at|at)")} (\\d{2,3}(?:\\.\\d)?)((?: ?(?:lbs?|pounds|kgs?|kilos?))?),? (?:(?:down|up) )?from (\\d{2,3}(?:\\.\\d)?)(?!\\d|\\.\\d| ?(?:to|feet|ft|mg|ml|:))`), "was $4$3, $1 $2$3"],
  // Weighed out on a kitchen scale is not "one gram each".
  [re("граммовк\\p{L}*"), "весам"],
  // "All day I only had 1,800 on top": of nothing, it is the whole day.
  [re(`(${word("cả ngày")}(?: nay)?[^.,;?!\\d]{0,20}) thêm (?=\\d)`), "$1 "],
  // "Half of the soup was 600 mg": that is what the half has, and not the half of it.
  [re(`(?<!\\p{L})(?:(?:a )?half (?:of )?(?=(?:the|my|a|his|her|our) (?!limit|total|day|maximum|allow|bottle|jug|pitcher|carton)[a-z ]{2,24} (?:was|were|is|has|had|came to|comes to|made)(?: about| only| already)? \\d))`), ""],
  [re(`(?<!\\p{L})(?:(?:la )?mitad de(?=l? (?:la |el |mi |su |los |las )?(?!l[ií]mite|total|d[ií]a|m[aá]ximo|botella|jarra)[\\p{L} ]{2,24} (?:era|eran|fue|fueron|es|son|tenía|tiene|traía|tuvo)(?: como| unos| ya)? \\d))`), "lo de"],
  [re("(?<![가-힣])((?!한도|제한|기준|하루|병|컵|잔|캔|통|물)[가-힣]{1,6}) ?(?:반 ?(?:그릇|접시|봉지|컵|잔|병|개|공기)|(?:의 )?절반)(?=(?:은|는|이|가) ?(?:약 |한 )?\\d)"), "$1"],
  [re("(?:半[碗盤盘包份杯瓶個个]|一半的?)(?=(?!上限|限制|標準)[^，。,.\\d]{0,8}(?:是|有|就有|含)(?:大概|約|约)?\\d)"), ""],
  [re(`(?<!\\p{L})(?:nửa (?:bát |tô |chén |ly |chai |gói |đĩa )?(?=(?!mức|giới hạn|ngày|chai|bình)[\\p{L} ]{2,16} (?:là|có|được|chứa)(?: khoảng)? \\d))`), ""],
  [re(`(?<!\\p{L})(?:половин\\p{L} (?:тарелки |миски |пачки |порции |банки |стакана )?(?=(?!норм|лимит|дн|бутыл)\\p{L}{3,14}(?: это| была| было| —| -| =)(?: примерно| около| уже)? \\d))`), ""],
  // "Half a pizza 600 mg", with the number right behind it.
  [re("半[碗盤盘包份個个塊块](?=[^，。,.(\\d]{1,8}\\d+ ?(?:毫克|mg))"), ""],
  [re("(?<!\\p{L})nửa (?:cái |bát |tô |gói |đĩa |hộp )?(?=(?:\\p{L}+ ){1,3}\\d+ ?mg)"), ""],
  [re("(?<!\\p{L})половин\\p{L} (?=(?:\\p{L}+ ){1,2}\\d+ ?(?:мг|миллиграмм))"), ""],
  // A handful of unsalted nuts has no sodium to speak of, and its grams are no salt.
  [re(`(?<![\\d.])[1-5]?\\d ?(?:grams?|g|gr) (?:of )?(?:unsalted|salt-free|no-salt) (?=\\p{L})`), ""], [re(`(?<![\\d.])[1-5]?\\d ?(?:grams?|g|gr) (?:of )?((?:\\p{L}+ ){1,3})(?:with (?:no|zero)|without)(?: any| added)* salt`), "$1"],
  [re(`(?<![\\d.])[1-5]?\\d ?(?:gramos?|g|gr) (?:de )?((?:\\p{L}+ ){1,3})sin sal(?!\\p{L})`), "$1"], [re("(?:무염|소금 ?(?:없는|안 ?넣은|안 ?친)) ?([가-힣]{1,6}) ?(?<![\\d.])[1-5]?\\d ?(?:그램|g)(?![a-z])"), "$1"],
  [re("(?<![\\d.])[1-5]?\\d ?(?:公克|克|g)的?(?:無鹽|无盐|沒加鹽|没加盐|不加鹽|不加盐)的?(?=\\p{L})"), ""], [re("(?:無鹽|无盐|沒加鹽|没加盐|不加鹽|不加盐)的?([^，。,.\\d]{1,5})(?<![\\d.])[1-5]?\\d ?(?:公克|克|g)(?!\\p{Script=Latin})"), "$1"],
  [re(`(?<![\\d.])[1-5]?\\d ?(?:gam|gram|g) ((?:\\p{L}+ ){1,3})(?:không|không có|không nêm|không thêm) muối(?!\\p{L})`), "$1"], [re(`(?<![\\d.])[1-5]?\\d ?(?:грамм\\p{L}*|гр|г) (?:несол[её]н\\p{L}+ (?=\\p{L})|((?:\\p{L}+ ){1,2})без соли(?!\\p{L}))`), "$1"],
]);

/** From one hour to another, said short. A unit behind them makes them lengths. */
const NO_UNIT = "(?! ?(?:hours?|hrs?|h(?!\\p{L})|days?|minutes?|mins?|weeks?|feet|ft|horas?|d[ií]as?|minutos?|час|дн|мин|сут|시간|分|小時|天|tiếng|ngày|phút|:|\\d|[.]\\d|%))";
const DARK = /\b(?:power|electricity|lights?|outage|blackout)\b|\b(?:luz|corriente|electricidad|apag[oó]n)\b|정전|전기|停電|停电|沒電|没电|斷電|(?:mất|cúp|cắt) điện|mat dien|cup dien|(?<!\p{L})(?:свет|электричеств)/u;
const HOURS_SHORT = /** @type {[RegExp, string][]} */ ([
  // "Out 10 to 12" may be hours, so it takes a "from". In English "10 to 12" is also ten minutes to twelve.
  [re(`(?<=${word("out|off|gone|down")} )from (\\d{1,2}) ?(?:to|til|till|until) ?(\\d{1,2})${NO_UNIT}`), "from $1:00 to $2:00"],
  [re(`(?<=${word("(?:hubo|sin|falt[oó]|se fue|no (?:hay|había|tuvimos|teníamos)) (?:la )?(?:luz|corriente|electricidad)")} )de ([1-9]|1[0-2]) a ([1-9]|1[0-2])${NO_UNIT}`), "desde las $1:00 hasta las $2:00"],
  // Hours or times of the day: up to three it comes to the same.
  [re(`(?<=${word("(?:was|were|been) (?:out|off|gone|down)|no (?:power|electricity|lights?)")} )between ([12]) and ([23])${NO_UNIT}`), "from $1:00 to $2:00"],
  [re(`${word("từ (\\d{1,2})h")} (?:đến|tới|den|toi) (?:khoảng )?${word("(\\d{1,2})h")}`), "từ $1:00 đến $2:00"],
  // "Mất điện 5h đến 7h rồi": so many hours by now, and no two times of the day.
  [re(`${word("(\\d{1,2})h")} (?:đến|tới|den|toi) (?:khoảng )?${word("(\\d{1,2})h")}(?! (?:rồi|roi|nay)(?!\\p{L}))`), "từ $1:00 đến $2:00"],
  [re(`${word("с часу(?: дня)?")} (?=до )`), "с 13:00 "],
  [re(`(?<=с 13:00 )до ${word("дв(?:ух|а)|тр[её]х|четыр[её]х|пяти|шести|семи|восьми|девяти|десяти|одиннадцати|двенадцати")}(?! (?:утра|ночи|часов утра|часов ночи))`), "до $&"],
]);
const RU_HOURS = /** @type {Record<string, number>} */ ({ двух: 14, два: 14, трех: 15, трёх: 15, четырех: 16, четырёх: 16, пяти: 17, шести: 18, семи: 19, восьми: 20, девяти: 21, десяти: 22, одиннадцати: 23, двенадцати: 24 });

/** @param {string} s in lower case, with its accents, before the numbers are put into one shape */
export function settle(s) {
  let out = s;
  if (AGAIN.test(out)) for (const [from, to] of NOT_TWICE) out = out.replace(from, unlessAlcohol(to));
  for (const [from, to] of [...PLAINLY, ...TAKEN_BACK]) out = out.replace(from, to);
  if (DARK.test(out)) for (const [from, to] of HOURS_SHORT) out = out.replace(from, (m, a, b) => (to.includes("$&") ? `до ${RU_HOURS[m.slice(3)]}:00` : to.replace("$1", a).replace("$2", b)));
  return out;
}

// ---- a total they worked out themselves --------------------------------------------------------------------------

/** @typedef {{ n: number, unit: string, at: number, end: number, times: number, bare: boolean, typed: string }} Part */
const SMALL = /** @type {Record<string, number>} */ ({ one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 一: 1, 兩: 2, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, một: 1, hai: 2, ba: 3, bốn: 4, năm: 5, sáu: 6, bảy: 7, tám: 8, один: 1, одна: 1, одну: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8 });
const COUNT = `(?:\\d{1,2}(?![\\d.])|${Object.keys(SMALL).filter((w) => /[a-zа-яà-ỹđ]/u.test(w)).join("|")})`, COUNT_KO = "(?:\\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟)", COUNT_ZH = "(?:\\d{1,2}|[一兩两二三四五六七八])";
const VESSEL = "(?:bottles?|cups?|glass(?:es)?|mugs?|cans?|cartons?|botellas?|vasos?|tazas?|latas?|chai|ly|cốc|lon|tách|бутыл\\p{L}+|стакан\\p{L}*|круж\\p{L}+|чаш\\p{L}+|банк\\p{L}+)";
const VESSEL_KO = "(?:병|잔|컵|캔|팩)", VESSEL_ZH = "(?:瓶|杯|罐|碗)";
const LETTERED = `(?<!\\p{L}|\\d|[\\d]\\.)`;
/** "3 cups of 250 ml", "four 8-ounce cups", 500ml 컵으로 네 잔, 兩瓶500毫升. Every shape has its own names, since a name may stand only once. */
const PACKED = re([
  `${LETTERED}(?<n1>${COUNT}) ${VESSEL} (?:of |de |по |loại )?(?<q1>${NUMBER})[ -]?(?<u1>${UNIT_ANY})`,
  `${LETTERED}(?<n2>${COUNT}) (?<q2>${NUMBER})[ -]?(?<u2>${UNIT_ANY})[ -]${VESSEL}`,
  `(?<![\\d.])(?<q3>${NUMBER}) ?(?<u3>ml|l|cc|밀리리터|밀리|미리|리터)(?:짜리)? ?(?:(?:컵|잔|병|생수|물)(?:으로|에)? ?)?(?<n3>${COUNT_KO}) ?${VESSEL_KO}`,
  `(?<n4>${COUNT_ZH})${VESSEL_ZH}(?:各)?(?<q4>${NUMBER}) ?(?<u4>毫升|公升|ml|cc|l)`,
  `(?<![\\d.])(?<q5>${NUMBER}) ?(?<u5>毫升|公升|ml|cc|l)的?(?:水|茶|湯|杯子)?(?:喝了|喝)?(?<n5>${COUNT_ZH})${VESSEL_ZH}`,
].join("|"));
const SINGLE = re(`(?<![\\d.:/])(?<q>${NUMBER})(?:[ -]?(?<u>${UNIT_ANY}))?(?![\\d:/%]|\\.\\d)`);

/** In milliliters or in milligrams. @param {string} unit @returns {[string, number] | null} */
function plainly(unit) {
  if (/^(?:mg|мг|毫克|milligram|miligram|miligam|миллиграмм|밀리그램)/.test(unit)) return ["mg", 1];
  if (/^(?:ml|cc|мл|毫升|milli?l|mililit|миллилитр|밀리|미리)/.test(unit)) return ["ml", 1];
  if (/^(?:oz|ounce|onza|fl oz)/.test(unit)) return ["ml", 30];
  return /^(?:l|л|升|公升|리터)/.test(unit) ? ["ml", 1000] : null;
}

/** @param {string} s @returns {Part[]} */
function partsOf(s) {
  /** @type {Part[]} */ const parts = [];
  for (const m of s.matchAll(PACKED)) {
    const g = /** @type {Record<string, string>} */ (m.groups), i = [1, 2, 3, 4, 5].find((k) => g[`q${k}`] !== undefined), unit = plainly(g[`u${i}`]);
    if (unit) parts.push({ n: Number(g[`q${i}`]) * unit[1], unit: unit[0], times: SMALL[g[`n${i}`]] ?? Number(g[`n${i}`]), at: m.index, end: m.index + m[0].length, bare: false, typed: m[0] });
  }
  for (const m of s.matchAll(SINGLE)) {
    if (parts.some((p) => m.index < p.end && m.index + m[0].length > p.at)) continue;
    const { q, u } = /** @type {Record<string, string>} */ (m.groups), unit = u ? plainly(u) : null;
    if (u && !unit) continue;
    // Any other thing behind a number makes it a number of that thing.
    if (!u && (Number(q) < 100 || /^ ?(?:feet|ft|lbs?|pounds?|kg|hours?|horas?|days?|시간|분|파운드|피트|小時|天|磅|呎|英|tiếng|ngày|час|дн|фут|фунт)/u.test(s.slice(m.index + m[0].length)))) continue;
    parts.push({ n: Number(q) * (unit?.[1] ?? 1), unit: unit?.[0] ?? "", times: 1, at: m.index, end: m.index + m[0].length, bare: !u, typed: m[0] });
  }
  return parts.sort((a, b) => a.at - b.at);
}

const SO_MUCH = `[ ,:]*(?:${word("only|just|about|around|exactly|i had|i drank|it'?s|como|unos|solo|sólo|exactamente|justo|đúng|chỉ|chỉ có|khoảng|là|còn|ровно|только|около|примерно|где-то")}|딱|약|한|겨우|剛好|刚好|只有|大概|正好|是|只)?[ ,]*$`;
/** Right before a number: this is what it all comes to. "Then 1,200" is none of these, it may be the next thing they had. */
const COMES_TO = `(?:${word("(?:in )?total(?:s|ed|led|ing)?(?: is| was| of| to)?|altogether|all together|in all|adds? up to|comes? (?:up )?to|came (?:up )?to|makes|that'?s|that is|so|equals|en total|suma(?:n|ron)?|(?:me |nos )?da(?:n)?|o sea|así que|entonces son|queda en|tổng(?: cộng| là)?|cộng lại|tính ra|vậy là|như vậy là|итого|всего|получается|получилось|выходит|вышло|в сумме|значит")}|총|합쳐서?|합하면|합계|다 ?해서|그러니까|總共|总共|一共|合計|合计|共|加起來|加起来|等於|=)`;
const RESULT = re(`${COMES_TO}${SO_MUCH}`);
/** The same after something was taken away. A weaker word will do there, since one number less the other is no chance. */
const REMAINS = re(`(?:${COMES_TO}|${word("only|then|made|son|fueron|serían?|entonces|vậy|là|còn|то|это")}|그러면|그럼|결국|所以|就是|是)${SO_MUCH}`);
const ON_THE_WAY = re(`(?:${COMES_TO}|${word("là|vô|vào")})${SO_MUCH}`);
/** Right behind it. */
const RESULT_AFTER = /^ ?(?:in total|total|altogether|in all|all together|en total|тоже итого|всего|в сумме|tất cả|tổng cộng)(?!\p{L})|^ ?(?:맞지|맞나|맞죠|인가|이지\?|이에요\?|이야\?)/u;
/** The same as a pack that stands before it: "딱 2리터야", "exactly 2 liters". */
const EXACT = re(`(?:${word("exactly|so|that'?s|makes|which is|justo|justos|exactos|son|o sea|es decir|đúng|vừa đúng|là|ровно|это|как раз")}|딱|정확히|그러니까|剛好|刚好|正好|就是|等於)[ ,:]*$`);
/** Something more on top, so the second number is none of the first in other words. */
const ON_TOP = re(`${word("and|then|also|plus|another|more|later|after|y|más|luego|después|además|otr[oa]s?|với|và|rồi|thêm|nữa|sau đó|и|ещё|еще|потом|плюс|затем")}|그리고|또|더|추가|다음|하고|이랑|또|再|又|還有|还有|然後|然后|加`);
/** "Dinner was 1,100 in total" is the total of dinner, even when breakfast and lunch happen to come to as much. */
const OF_A_MEAL = re(`${word("breakfast|lunch|dinner|supper|snack|morning|noon|afternoon|evening|night|desayuno|almuerzo|cena|comida|merienda|mañana|tarde|noche|sáng|trưa|chiều|tối|bữa|утр\\p{L}+|завтрак\\p{L}*|обед\\p{L}*|дн[её]м|полдник\\p{L}*|вечер\\p{L}*|ужин\\p{L}*|ноч\\p{L}+")}|아침|점심|저녁|간식|오전|오후|밤|早|午|晚|夜|宵`);
/** Words that hold the limit up against it: "is that over 2 liters?" */
const LIMIT_FRONT = re(`(?:${word("under|over|than|limit|below|above|within|of the|not|quá|vượt|dưới|hơn|mức|chưa(?: tới| đến)?|không phải(?: là)?|límite(?: de)?|menos de|más de|de los|больше|меньше|лимит\\p{L}*|норм\\p{L}*|а не")}|超過|不到|低於|少於|上限|限制|不是|제한|한도)[^\\d.;?!。]{0,14}$`), LIMIT_BEHIND = /^ ?(?:以內|以内|以下|的?(?:上限|限制)|(?:을|를)? ?(?:넘|안 ?넘|초과)|이하|이내|limit|thì|до лимита)/u;
/** Poured away, left standing, never drunk. */
const REST = re(`${word("left|leftover|spilled|spilt|poured|dumped|threw|didn't (?:drink|finish|eat)|never (?:drank|finished)|sobr\\p{L}+|qued\\p{L}+|dej[eéóo]|tir[eéóo]|derram\\p{L}+|bot[eéó]|no (?:me )?(?:l[oa]s? )?(?:tom|beb|com|termin)\\p{L}+|đổ|bỏ|chừa|còn (?:lại|dư)|không (?:uống|ăn)|вылил\\p{L}*|остал\\p{L}+|оставил\\p{L}*|пролил\\p{L}*|не (?:до)?(?:пил|выпил|съел|ел)\\p{L}*")}|남[겼긴았아은]|버렸|쏟|안 ?(?:마셨|먹었)|못 ?(?:마셨|먹었)|倒掉|剩|沒喝|没喝|沒有喝|沒吃|没吃|灑|洒`);
/** Counted two times by mistake. */
const TWICE = re(`${word("twice|two times|double|dos veces|doble|hai lần|два раза|дважды")}|두 ?번|중복|[兩两]次|重[複复]`);
/** What somebody took for so much, and it was not. */
const THOUGHT = re(`${word("thought|creí|creía|pensé|pensaba|tưởng|думал\\p{L}*|казалось")}|以為|以为|생각|(?:인|한|된) ?줄`), BUT_NO = re(`${word("but|actually|pero|sino|en realidad|không|nhưng|hóa ra|но|а на самом деле|оказалось")}|結果|其實|其实|但|아니|근데|했는데|알았는데`);
/** Half of one bottle of so much. */
/** The size of the whole one is no result of a half: "half a bowl, a whole bowl is 600 mg". */
const WHOLE_ONE = re(`${word("whole|entire|full|enter[oa]s?|complet[oa]s?|llen[oa]s?|cả|nguyên|đầy|вс[её]|вся|весь|цел\\p{L}+|полн\\p{L}+|one|un[ao]?|một|одн?\\p{L}*")}|한 ?(?:그릇|병|잔|컵|캔|통|봉)|전체|통째|[整全一][瓶杯罐碗份個个]|\\(`);
/** All that may stand between the word for half and what it came to. */
const HALF_IS = /^(?:[\s,:=]|(?:of|it|that|the|so|was|is|are|just|drank|had|de|es[eoa]|ella|era|eran|es|son|fue|fueron|o sea|tomé|bebí|bottle|botella|chai|là|nó|đó|của|uống|от|не[её]|него|этого|это|было|выпил\p{L}*|бутыл\p{L}+)(?!\p{L})|[병잔컵캔통만의은는이을를]|마셨[가-힣]*(?![가-힣])|[瓶杯罐的是喝了就]|[.。](?=\s*$))*$/u;
/** Whether the second number is the half of the first: "half of my 1.5-liter bottle was 750 ml", "2리터 생수 반 병, 1리터". @param {string} front @param {string} close between the two @param {string} back */
const halved = (front, close, back) => {
  if (has(WHOLE_ONE, close) || has(OF_A_MEAL, close)) return false;
  const inside = [...close.matchAll(HALF)].at(-1);
  if (inside) return !/[.;,，。；、(]/.test(close.slice(0, inside.index)) && HALF_IS.test(close.slice(inside.index + inside[0].length));
  const before = [...front.matchAll(HALF)].at(-1);
  // "Half of my soup of 1,200 mg, bread 600 mg": the bread is something else.
  return !!before && !/[.;,，。；、(]/.test(front.slice(before.index)) && (/^[^.;,，。；、]*$/.test(close) || /^[^.;,，。；、=]*[.;,，。；、=]\s*$/.test(close)) && /^\s*(?:$|[.;,?!)，。；？！、]|맞|이|인|야|吧|對|喔)/.test(back);
};
const HALF = re(`${word("half|mitad|media|medio|nửa|половин\\p{L}+|пол")}|절반|반 ?(?:병|잔|컵|캔|통|만)|一半|半[瓶杯罐碗]`);

/** "1,700 mg, not 2,300": the second is what it was not. */
const NOT_THAT = re(`((?:total|en total|tổng cộng|총|總共|итого) ?${NUMBER} (?:mg|ml) ?),? ?(?:${word("not|no|chứ không phải(?: là)?|а не")}|而不是|不是) ?${NUMBER}(?: ?${UNIT_ANY})?(?![\\d.]\\d)`);
const THOSE = re(`${word(`(?:those|these|esas|esos|estas|estos) ${COUNT} ${VESSEL}|${COUNT} ${VESSEL} (?:đó|này|ấy)|(?:эти|те) ${COUNT} ${VESSEL}`)}|[這这那]${COUNT_ZH}${VESSEL_ZH}|(?:그|이) ?${COUNT_KO} ?${VESSEL_KO}`);
const has = (/** @type {RegExp} */ p, /** @type {string} */ s) => { p.lastIndex = 0; return p.test(s); };
const same = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= Math.max(0.5, b * 0.002);
/** The words for a total, one for each way of writing. @param {string} s */
const inAll = (s) => (/[가-힣]/.test(s) ? "총 " : /[一-龥]/.test(s) ? "總共" : /[а-я]/.test(s) ? "итого " : /[ăâđêôơưạ-ỹ]/.test(s) ? "tổng cộng " : /(?<!\p{L})(?:de|el|la|que|con|tomé|comí|vasos?|litros?|botellas?)(?!\p{L})/u.test(s) ? "en total " : "in total ");

/**
 * "Three cups of 250 and one of 200, that makes 950 ml": where the parts come to what they say it makes, the total is what counts and the parts are left without their numbers.
 * "I poured 2.4 liters and 400 ml was left, so 2 liters": the same for what was taken away.
 * @param {string} s the text after its numbers were put into one shape */
export function worked(s) {
  // With sodium explicitly named and no drink, “미리” is the short form of milligrams.
  if (/나트륨|염분/.test(s) && !/마[시셨]|물|음료|주스|커피|리터|\bml\b/.test(s)) s = s.replace(/(\d) ?(?:미리|밀리)(?!리터|그[램람])/g, "$1밀리그램");
  const parts = partsOf(s);
  // Nobody types a list of more than two dozen amounts and adds them up.
  if (parts.length < 2 || parts.length > 24 || !sober(s)) return s;
  const gap = (/** @type {number} */ i) => s.slice(parts[i - 1].end, parts[i].at), sizeOf = (/** @type {Part} */ p) => p.n * p.times;
  const told = (/** @type {number} */ i, words = RESULT) => has(words,s.slice(Math.max(0, parts[i].at - 34), parts[i].at)) || RESULT_AFTER.test(s.slice(parts[i].end, parts[i].end + 24));
  /** Without the numbers of these parts, and with this one as the total. @param {Part[]} out @param {Part} total @param {boolean} [rest] whether the words of what was left go as well */
  const without = (out, total, rest = false) => {
    let done = "", at = 0;
    const clean = (/** @type {string} */ t) => (rest ? t.replace(REST, " ").replace(TWICE, " ") : t);
    for (const p of [...out, total].sort((a, b) => a.at - b.at)) { done += clean(s.slice(at, p.at)); if (p === total) done += `${/(?:total|tổng cộng|총|總共|итого)[ :]*$/.test(done) ? "" : inAll(s)}${p.n * p.times} ${p.unit || out.find((o) => o.unit)?.unit || ""} `; at = p.end; }
    const last = s.slice(at);
    // "Those two bottles" are the ones that were counted.
    return `${done}${rest ? last.replace(TWICE, " ") : last}`.replace(THOSE, " ").replace(/ {2,}/g, " ").replace(NOT_THAT, "$1");
  };
  const one = (/** @type {Part[]} */ list) => new Set(list.map((p) => p.unit).filter(Boolean)).size <= 1 && list.some((p) => p.unit);
  // "Half of my 1.5-liter bottle was 750 ml": the bottle is not another amount.
  for (let i = 1; i < parts.length; i++) {
    const [a, b] = [parts[i - 1], parts[i]], front = s.slice(Math.max(0, a.at - 18), a.at), close = gap(i);
    if (one([a, b]) && a.times === 1 && same(a.n / 2, b.n) && halved(front, close, s.slice(b.end)) && !has(ON_TOP, close) && (told(i) || has(re(`${word("was|is|are|era|eran|es|là|это|было")}[ ,]*$`), close) || (/[.,=]\s*$/.test(close) && close.length < 24))) {
      const cut = `${s.slice(0, a.at).replace(HALF, " ")} ${s.slice(a.end, b.at).replace(HALF, " ")}${s.slice(b.at)}`;
      return worked(cut.replace(/ {2,}/g, " "));
    }
  }
  // "32 oz is about 960 ml": one amount in two units.
  for (let i = 1; i < parts.length; i++) {
    const [a, b] = [parts[i - 1], parts[i]];
    if (a.unit === b.unit && a.unit && Math.abs(sizeOf(a) - b.n) < b.n * 0.03 && a.typed.replace(/[\d. -]/g, "") !== b.typed.replace(/[\d. -]/g, "") && b.times === 1 && has(re(`^ ?(?:=|\\(|,? ?${word("is|are|or|that'?s|es|son|o sea|là|tức là|это|то есть")}|也就是|就是|等於|=|면|이면|은|는)[ ,]*(?:${word("about|around|roughly|like|como|unos|khoảng|примерно|около")}|약|大約|大概)?[ ,]*$`), gap(i))) {
      const before = parts.slice(0, i - 1);
      // What stands before the two may be what the first of them was worked out from.
      if (before.length && one([...before, a]) && same(before.reduce((n, p) => n + sizeOf(p), 0), sizeOf(a)) && /[.;:=,]\s*$/.test(gap(i - 1))) return without(before, { ...a, end: b.end });
    }
  }
  for (let i = parts.length - 1; i > 0; i--) {
    const total = parts[i], all = parts.slice(0, i), tail = /^[^,.;?!，。；？！]{0,16}/u.exec(s.slice(total.end))?.[0] ?? "";
    // Something more was told after it, or it is the total of one meal: then nothing is taken away.
    if (parts.slice(i + 1).some((p) => !has(LIMIT_FRONT, s.slice(Math.max(0, p.at - 30), p.at)) && !LIMIT_BEHIND.test(s.slice(p.end)))) continue;
    if (has(OF_A_MEAL, `${gap(i)} ${tail}`)) continue;
    if (total.times !== 1 || !one([...all, total])) continue;
    // A total of some of them on the way: "two bottles, that is 1 liter, and three cups, 1.6 in all".
    const own = all.filter((p, k) => !(k && p.times === 1 && has(ON_THE_WAY, s.slice(Math.max(0, p.at - 24), p.at)) && all.slice(0, k).some((_, a) => all.slice(0, k).some((_, b) => b >= a && same(all.slice(a, b + 1).reduce((n, q) => n + sizeOf(q), 0), p.n)))));
    // "I thought it was 900 but it was 300": the 900 is no part of it.
    const meant = own.filter((p, k) => !(own[k + 1] && has(THOUGHT, s.slice(Math.max(0, p.at - 26), p.at)) && has(BUT_NO, s.slice(p.end, own[k + 1].at)))), sum = meant.reduce((n, p) => n + sizeOf(p), 0);
    if (meant.length && same(sum, total.n) && (meant.length > 1 || meant[0].times > 1)) {
      const between = gap(i);
      // “So I had ...” can start another serving, even when the arithmetic happens to fit.
      if (/\bso (?:i|we|he|she) (?:had|ate|drank)\s*$/.test(between) || /; *(?:and |y |и )?(?:then|luego|потом|rồi|그리고|然後|還有)/.test(between)) continue;
      if (told(i) ? !(own.length === 1 && has(ON_TOP, between)) : own.length === 1 && has(EXACT, between) && !has(ON_TOP, between)) return without(all, total);
    }
    if (all.length === 2 && all.every((p) => p.times === 1)) {
      const [big, small] = [...all].sort((a, b) => b.n - a.n), words = s.slice(all[0].at, total.at), away = has(REST, words), double = has(TWICE, s);
      if (big.n > small.n && same(big.n - small.n, total.n) && ((away && told(i, REMAINS)) || (double && told(i, REMAINS)))) return without(all, total, true);
    }
    // 900 twice, 2,500 in all, 1,600 without the second.
    if (stoodTwice(all, total) && told(i, REMAINS) && has(TWICE, s.slice(all[0].at, total.at))) return without(all, total, true);
  }
  return s;
}
/** The one that was counted twice stands there twice. @param {Part[]} all @param {Part} total */
const stoodTwice =(all, total) => all.length === 3 && all.some((p, i) => all.some((q, k) => k > i && same(p.n, q.n))) && same(Math.max(...all.map((p) => p.n)) - Math.min(...all.map((p) => p.n)), total.n);

// ---- weights -----------------------------------------------------------------------------------------------------

const POUNDS = "(?:lbs?|pounds?|libras?|фунт\\p{L}*|파운드|磅)", KILOS = "(?:kgs?|kilos?|кг|кило\\p{L}*|ký|kí|킬로(?:그램)?|키로|公斤)";
const BODY = re(`(?<![\\d.:/])([+-]?\\d+(?:\\.\\d+)?)(?: ?(${POUNDS}|${KILOS})(?![\\p{Script=Latin}\\p{Script=Cyrillic}]))?(?![\\d:/%]|\\.\\d)`), OTHER_UNIT = /^ ?(?:mg|ml|l(?!b)|cc|oz|мг|мл|л|毫|公升|feet|ft|m(?!\p{L})|°|度|도|시|:|hours?|days?|시간|일|小時|天|點|час|дн|tiếng|ngày|giờ)/u;
/** An age, money, a telephone number. */
const NO_WEIGHT = /^(?: ?(?:years?|yrs?|años|tuổi|歲|岁|세|살|лет|元|원|đồng|руб|dollars|%)|-\d)/;
const IS_THE_SAME = re(`(?:${word("that'?s|is|or|about|son|es|o sea|unas|tính ra|tức(?: là)?|là|hay|khoảng|это|то есть|или|примерно")}|=|即|也就是|等於|就是|이면|면|즉|이니까|니까|약)`);

const TODAY = /\b(?:today|now|this morning|since yesterday|hoy|ahora|esta mañana|desde ayer)\b|오늘|지금|어제보다|어제부터|今天|今日|今早|現在|现在|比昨天|從昨天|hôm nay|sáng nay|bây giờ|(?:từ|so với|hơn) hôm qua|сегодня|сейчас|со вчера|за сутки/;
/**
 * Three weights or more, and beside them how far they are apart: "180, 182, 184, up 2 each day, 4 in two days". The differences say nothing that the weights do not.
 * And one gain told in kilos and in pounds is one gain.
 * @param {string} s */
export function weighed(s) {
  /** @type {{ n: number, unit: string, at: number, end: number }[]} */ const all = [];
  for (const m of s.matchAll(BODY)) if (m[2] || !OTHER_UNIT.test(s.slice(m.index + m[0].length))) all.push({ n: Math.abs(Number(m[1])), unit: m[2] ? (re(`^${POUNDS}$`).test(m[2]) ? "lb" : "kg") : "", at: m.index, end: m.index + m[0].length });
  /** @type {typeof all} */ let out = [];
  for (const [i, a] of all.entries()) {
    const b = all[i + 1];
    if (b && a.unit && b.unit && a.unit !== b.unit && Math.abs(a.unit === "kg" ? a.n * 2.20462 - b.n : a.n / 2.20462 - b.n) < Math.max(0.06, b.n * 0.03) && b.at - a.end < 22 && !/(?:today|yesterday|hoy|ayer|오늘|어제|昨天|今天|hôm nay|hôm qua|сегодня|вчера)/.test(s.slice(a.end, b.at)) && has(IS_THE_SAME, s.slice(a.end, b.at)) && !has(ON_TOP, s.slice(a.end, b.at))) out.push(b);
  }
  const rest = all.filter((a) => !out.includes(a)), big = rest.filter((a) => a.n >= 35 && a.n < 700 && !NO_WEIGHT.test(s.slice(a.end))), told = big.filter((a) => a.unit), top = Math.max(...big.map((a) => a.n)),
    // An age, a price or a room is no weight: either all of them have their unit, or they lie close together.
    heavy = told.length ? told : big.every((a) => a.n > top * 0.9) ? big : [], light = rest.filter((a) => a.unit && a.n < 25), unit = light[0]?.unit ?? "";
  const listed = heavy.length > 2 && light.length > 0 && !(told.length && big.length > told.length && big.some((a) => !a.unit && a.n > top * 0.9)) && heavy.every((a) => !a.unit || a.unit === unit) && light.every((d) => d.unit === unit && heavy.some((a, i) => heavy.some((b, k) => k > i && Math.abs(Math.abs(b.n - a.n) - d.n) < 0.06)));
  // A reported gain since yesterday is not explained by equal arithmetic across older weeks.
  // A reported gain since yesterday is not explained by equal arithmetic across older weeks.
  if (listed && /(?:weeks? ago|last month)/.test(s) && /since yesterday/.test(s)) return s;
  // "Monday 184, Wednesday 181, yesterday 181, today up 3": what came on today is told by no two of the old ones. Nor by weights that go up and down.
  const clause = (/** @type {{ at: number, end: number }} */ { at, end }) => (/(?:[^\d,.;，。；、!?！？]|(?<=\d)[.,](?=\d)|\d)*$/.exec(s.slice(0, at))?.[0] ?? "") + s.slice(at, end) + (/^(?:[^\d,.;，。；、!?！？]|(?<=\d)[.,](?=\d))*/.exec(s.slice(end))?.[0] ?? "");
  if (listed && ((light.some((d) => TODAY.test(clause(d))) && !heavy.some((a) => TODAY.test(clause(a)))) || (heavy.some((a, i) => i && a.n > heavy[i - 1].n) && heavy.some((a, i) => i && a.n < heavy[i - 1].n)))) return s;
  if (listed) out = [...out, ...light];
  if (!out.length) return s;
  let done = "", at = 0;
  for (const p of rest.concat(out).sort((a, b) => a.at - b.at)) { if (out.includes(p)) { done += s.slice(at, p.at); at = p.end; } else if (listed && !p.unit && heavy.includes(p)) { done += `${s.slice(at, p.end)} ${unit}`; at = p.end; } }
  return (done + s.slice(at)).replace(/ {2,}/g, " ");
}
