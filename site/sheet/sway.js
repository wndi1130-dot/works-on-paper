// Words that change an amount and are no number: half of it, the same again, one for every meal, a day longer than the first time.
// People can put a sentence in endless ways, but these words are few in any language. So this list can be whole, where a list of sentences never is.
// Before "not over" is said, every one of them has to be accounted for: the first count made something of it, or a word beside it says that it changes nothing.
// For the ones that are left, the largest amount is taken to grow by as much as the word allows. When that could reach the line, the answer stays open.
// The text is folded: no accents, е for ё, traditional characters. Only Vietnamese "nửa" (half) and "nữa" (more) need their tones.

import { wordsBefore } from "./units.js";
import { inName } from "./names.js";
import { numberAt } from "./numbers.js";

/** @typedef {{ kind: "part" | "times" | "again" | "same" | "each" | "than", at: number, end: number, text: string }} Sway */

/** English, Spanish, Korean, Chinese, Vietnamese, Russian. @type {[Sway["kind"], RegExp[]][]} */
const WORDS = [
  // A part of it.
  ["part", [/\b(?:(?:one|a|two|three|\d) )?(?:half(?:way)?|halves|(?:thirds?|quarters?|fourths?|fifths?|sixths?|sevenths?|eighths?|ninths?|tenths?)(?= (?:of|that|as|more|less|again|gone|full|left|the|empty)\b|[,.;:?!]|$))\b(?! (?:past|to|after)\b)|\bper ?cent\b/,
    /\bmitad\b|\bmedi[oa]\b|\b(?:un|dos|tres) (?:tercios?|cuartos?|quintos?|sextos?|octavos?|decimos?)\b|\b(?:tercera|cuarta|quinta|sexta|octava|decima)s? partes?\b|por ciento/,
    /절반|[일이삼사오육칠팔구십\d]+ ?분의 ?[일이삼사오육칠팔구\d]+|(?<![가-힣])반(?=[\s,.만쯤정을은이도씩병컵잔그봉개]|$)|퍼센트|(?<=[\d십백] ?)프로(?!그램|젝트)/,
    /百分之[一二兩三四五六七八九十\d]+|[一二兩三四五六七八九十\d]+分之[一二三四五六七八九\d]+|一半|(?<![一二兩三四五六七八九十\d點個])半(?![天日小年徑途夜]|個(?:小時|鐘|月|多))|[一二三四五六七八九\d]成(?![為了功人])/,
    /\b(?:mot|hai|ba) phan (?:hai|ba|tu|bon|nam|sau|bay|tam|chin|muoi)\b|phan tram/, /половин[а-я]*|(?<![а-я])трет[ьи](?![а-я])|четверт[ьи](?![а-я])|(?:пят|шест|седьм|восьм|девят|десят)(?:ая|ую|ой) (?:част|дол)[а-я]*|процент/]],
  // So many times as much.
  ["times", [/\b(?:twice|double[sd]?|doubling|tripled?|thrice|(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|several|\d+)(?: and a half)? times|\dx)\b/, /\b(?:doble|triple|(?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|varias|\d+) veces|duplic[a-z]+|triplic[a-z]+)\b/,
    /(?<!\d)(?:[두세네]|다섯|여러|몇|[2-9]) ?배|곱절|갑절|(?<!\d)(?:[두세네]|다섯|여섯|일곱|여덟|아홉|열|여러|몇|[2-9]|1\d) ?(?:번(?! ?(?:버스|방|국도|출구|채널|으로))|차례|회)(?![가-힣]*째)/, /[兩二三四五六幾\d](?:點五)?倍半?|加倍|雙倍|[兩二三四五六七八九十幾\d](?:次|回|趟|輪)/,
    /\bgap (?:doi|ruoi|ba|bon|may|\d)\b|\b(?:hai|ba|bon|nam|sau|bay|tam|chin|muoi|may|\d+) (?:lan|dot|chu ky)\b/, /вдвое|втрое|вчетверо|дважды|трижды|(?:(?:два|три|четыре|пять|шесть|семь|восемь|девять|десять|\d+)(?: с половиной)?|полтора|несколько) раза?(?![а-я])|двойн[а-я]+|тройн[а-я]+|удво[а-я]+/]],
  // Once more.
  ["again", [/\b(?:again|once more|one more time|(?:a|the) (?:second|third) time|another|(?<!\b(?:any|no|once|nothing|needs?) )more|extra|additional|refill\w*|re-?fill\w*|repeat\w*|topped|(?:opened|started|poured|cracked|began|grabbed|on) (?:a |my |the )(?:new|fresh|second|third|next)(?= (?:one|bottle|jug|can|cup|glass|packet|pack|carton|pitcher|pot)\b|[.,!?]|$)|(?:the |a |my )(?:second|third|fourth|last|next)(?= (?:(?:\d[\d.,]*|half|one)[- ]?(?:ml|l|lit(?:er|re)s?|oz|ounces?|cups?|quarts?|pints?|gallons?)[- ])?(?:one|bottle|can|cup|glass|pack|bag|bowl|box|time|round|serving|portion|helping|jug|pot)))\b(?! (?:than|or less|question|info|help|advice)\b)/,
    /\b(?:otr[oa]s?|(?:abri|empece|empeze|saque|destape|voy (?:en|por)) (?:una?|la|el|con una?) (?:nuev[oa]|segund[oa]|tercer[oa])|una vez mas|por (?:segunda|tercera) vez|(?<!\b(?:nada|no|ni|que|una vez) )mas|de nuevo|nuevamente|repet[a-z]+|repit[a-z]+|rellen[a-z]+|volvi a|adicional(?:es)?|extra|(?:la|el) (?:segund[oa]|tercer[oa]?|ultim[oa]|siguiente)(?= (?:botell|vas|lat|taz|jarr|porcion|plat|paquet|bols|vez|raci|sobr|toma\b|rond|tand|comid|dosis)))\b(?! (?:de|que|o menos|bien|dia|persona|pregunta)\b)/,
    /(?<![가-힣])(?:또(?!는|한 )|(?<!얼마 ?|얼마나 ?|얼마큼 ?|얼마만큼 ?|몇 ?[가-힣]{1,3} ?)더(?![위운워웠러럽해하한]|니|라|군|\s?(?:이상|적|낮|짧|덜|작))|다시(?! ?(?:들어|켜|돌아|재|잰|잴|확인))|새로 ?(?:하나|한 ?[가-힣]{1,2})|새 ?(?:병|통|캔|팩|물병|생수|거|걸|것)(?:을|를)? ?(?:하나 ?)?(?:땄|뜯|열었|깠|시작|꺼냈|마시)|리필|추가|반복|연달아|연속|거듭|마지막 ?(?=건|것|거|병|컵|잔|팩|봉|개|한 ?(?:병|컵|잔|개|팩|봉)))|[두세네] ?번째/, /又(?![想怕擔聽說問不沒看])|再(?![見說看想問確])|還(?=[有多再喝吃加另又配])|(?<![差不太很這那])多(?=[喝吃加裝倒買拿停放開煮留了一兩二三四五半\d])|續杯|重複|第[二三四五](?![天日週周行條項頁])|最後(?=[一那]?[瓶杯碗份盒包罐條片塊盤鍋袋個組段])|加上|另外|接著|繼續|追加/,
    /\b(?:them|tiep|mo (?:mot )?(?:chai|lon|binh|hop|ly|goi) (?:moi|khac)|bo sung|lap lai|(?:uong|an|rot|do|rut) (?:\S+ )?lai|lai (?:\S+ )?(?:uong|an|rot|do|cham|nau)|(?:cuoi cung|thu hai|thu ba|thu nhi|lan (?:hai|ba|2|3)))\b/, /(?<![а-я])(?:еще(?= (?:\d|од(?:ин|на|ну|но)|дв|тр[еи]|четыр|пят|пол|стол|раз|част|так|стак|бутыл|круж|порци|чаш|лит|час|ден|сут|немного|чуть|по |ча[йю]|сок|вод|суп))|(?:гораздо|намного|значительно|куда|сильно|явно) (?:больше|дольше)|больше обычного|снова|опять|(?:откры|нача|взял|почал)[а-я]* (?:уже )?(?:нов|друг)[а-я]+|(?:во? )?(?:второй|третий) раз|еще раз|повтор[а-я]*|добав[а-я]*|допол[а-я]*|(?:втор(?:ой|ая|ую|ое)|третий|третья|третью)(?! (?:недел|день|сутк|месяц|час|раз))|последн[а-я]*(?= (?:бутыл|стакан|порци|пачк|пакет|банк|чаш|круж|из|наполов|таб))|плюс|(?<!таял[аои]? )сверху(?!,? (?:мягк|чуть|но))|следом)(?![а-я])/]],
  // As much as something else.
  ["same", [/\b(?:(?<!all the )same(?! (?:day|way|question|reason|problem|sheet|paper|nurse|doctor|room|place|house|scale|clothes|hour|week|story|as (?:yesterday|always|usual))\b)|equal(?:ly|s|ed)?|identical|as (?:much|long|many|far|high|hot)(?! as (?:possible|i know|i can|it says))|ditto|likewise)\b/,
    /\b(?:(?<!\b(?:hoy|ahora|ahi|aqui|alli|ya|manana) )mism[oa]s?(?! (?:dia|hora|doctor|hoja|problema|bascula|casa|ropa|lugar|pregunta|semana))|igual(?:es|ita|ito)?|(?<!por lo )tant[oa]s?(?! (?:calor|dolor))|identic[oa]s?)\b/,
    /똑같(?!이 ?(?:먹|지내|지냈|생활|했))|(?<![가-힣])같은(?!데| ?(?:날|병원|종이|체중계|저울|옷|방|집|병실|게|건|문제|질문|주))|만큼|동일|마찬가지/, /一樣(?!嗎)|同樣|相同|同等|等量/,
    /\b(?:y (?:nhu|het|chang|xi)|nhu (?:the|vay) nua|giong (?:nhu|het|nhau|luc|hoi|buoi|bua)|bang (?:voi|dung|chung|ngan|luc|luong|buoi|bua|hoi|nhau|muc)|dung (?:bang|vach|muc|moc|ngan|luong)|tuong tu)\b/, /(?<![а-я])(?:так(?:ой|ая|ое|ую|ие|их|им|ими|ого) же|столько же|стольких же|(?:т(?:от|а|о|е|у|ой|ого|ех)|эт(?:от|а|у|ой|ого|и|их)) же(?! (?:день|врач|час|самый день|весы|вопрос|время))|одинаков[а-я]*|равн(?:ый|ое|ого|о)|аналогичн[а-я]*|идентичн[а-я]*|сколько и)(?![а-я])/]],
  // One for each of them. "One candle burns for two hours" says it too.
  ["each", [/\b(?:(?:a|one|per|each) [a-z]+ (?:[a-z]+ )?(?:holds?|lasts?|burns?|runs?|takes?|gives?|is good for)|(?:each|every)(?! (?:day|morning|night|evening|week|month|year|now|bit|drop|crumb|bite|sip|last|single|mouthful|spoonful|thing)\b| meal (?:is |was )?(?:in|on|included|counted|accounted)\b)|apiece|both|all (?:two|three|four|five|\d)|per (?!day|night|week|cent)|meals|(?<=(?:mg|milligrams|grams|sodium|salt|ml|ounces|oz) )a meal|hourly)\b/, /\b(?:(?:una?|cada) [a-z]+ (?:[a-z]+ )?(?:dura|aguanta|rinde|tarda|trae)|cada(?! (?:dia|noche|manana|tarde|semana|mes|ano|gota|bocado|migaja|cosa)\b)|ambos|ambas|(?:los|las) (?:dos|tres|cuatro|cinco)(?= [a-z])|comidas)\b/,
    /한 ?(?!번|시간|분|달|주|해|살)[가-힣]{1,3}(?:에|당)(?= ?[^.,?!]{0,6}?(?:[\d한두세네반]|다섯|여섯|일곱|여덟|아홉|열))|마다|매 ?(?:끼|식|번|회|잔|컵|병|봉|봉지|그릇|팩|캔|시간)(?![가-힣]*장)|(?:\d+|[한두세네반]) ?(?:시간|분) ?(?:간격|에 ?한 ?(?:번|잔|컵|병|모금))|각각|각자|(?<=[가-힣\d])씩|끼니 ?(?:때|별)|[세네] ?끼|삼시|두 ?끼(?= ?(?:다|모두|전부|각|내내))|둘 ?(?:다|모두)(?![가-힣])|양쪽 ?(?:다|모두)/, /[一每][炷根支顆組包瓶碗杯罐份盒段輪塊副片](?=[^,?!，。？！]{0,5}(?:燒|用|撐|維持|聽|可以|能|是))|每(?![天日週年]|個?月|星期|一?[滴口粒])|各(?![位種方])|[兩三四五]餐|[兩三四五]頓|分別|(?:\d+|[一半兩二三四])[個个]?(?:小時|鐘頭|分鐘)(?=喝?一[次回杯瓶碗])/,
    /\b(?:cu (?:moi )?(?:(?:\d+|nua|mot|hai|ba|bon) )?(?:tieng|gio|phut)|(?:\d+|nua|mot|hai|ba|bon) (?:tieng|gio|phut) (?:mot|1) (?:lan|ly|coc|chai|chen)|tung|ca (?:hai|ba|bon)|(?:bua|lan|chai|ly|goi|hop|coc|lon|tui|mieng|lat|to|chen|tach|binh|dot|cai|phan|mon|o) nao cung|moi (?:bua|lan|chai|ly|goi|hop|coc|lon|tui|mieng|lat|to|chu ky|dot|cai|phan)|mot [a-z]+ (?:[a-z]+ )?(?:chay duoc|chay|dung duoc|do ra|dai|nang))\b/, /одн(?:а|ой|ого|у) [а-я]+ (?:[а-я]+ )?(?:горит|хватает|держит|длит|работает|вмещает)[а-я]*|кажд[а-я]+(?![а-я])(?! (?:день|утро|вечер|недел|месяц|ноч|капл|крошк|короб))|(?<![а-я])об[ае](?![а-я])|(?<![а-я])по (?:одн|две|два|три|полов|бутыл|стакан|\d)[а-я]*|(?<![а-я])все (?:три|четыре|пять|два|две)(?![а-я])/]],
  // Told by the length or the size of another one.
  ["than", [/\bthan\b(?! (?:\d|(?:the|my) (?:limit|sheet|max|paper)|it says|usual|normal|i (?:should|thought)|a? ?(?:one|two|three|four|five)\b))/, /\b(?:mas|menos|mayor|menor)\b[^.?!\d]{0,20}\bque\b(?! (?:\d|(?:el|la) (?:limite|hoja)|lo normal|de costumbre|(?:me|nos) (?:dejan|permit|dice)|debo|puedo|dice))/,
    /(?<=[가-힣])(?<!생각|평소|보통|한도|기준|제한)보다(?=[ ,\d약한])/, /比(?![例較如賽]|平常|平時|想像|單子|規定|上限)/, /\bhon\b(?! (?:k|ko|khong|hong|chang) kem)(?! (?:\d+|nua|muc|gioi han|quy dinh|binh thuong|moi (?:khi|ngay|hom)|thuong (?:le|ngay)|mot|hai|ba|bon|nam)\b)|\bso voi\b/, /(?<![а-я])(?<!(?:прежде|раньше|перед тем) )чем(?![а-я])(?! (?:обычно|положено|указано|можно|написано|\d))/]],
];
/** "On 4/5", 4/5에: a day. */
const ON_A_DATE = [/\b(?:on|since|until|till|dated?|el|del|desde|hasta|ngay|hom|tu ngay)(?: the)? $|(?<![а-я])(?:с|от|до|числа) $/, /^ ?(?:에(?!서)|부터|까지|일(?![가-힣])|\((?:mon|tue|wed|thu|fri|sat|sun|월|화|수|목|금|토|일|[一二三四五六日]))/];
const PERCENT = /per ?cent|por ciento|퍼센트|프로|phan tram|процент/;
/** Without its accents Vietnamese has words that are other ones in English and in Spanish: "them" is more, and "mas" is nothing. */
const [PLAIN, VIETNAMESE] = [4, 1].map((skip) => WORDS.map(([kind, six]) => /** @type {const} */ ([kind, new RegExp(six.filter((_, i) => i !== skip && (skip === 4 || i !== 0)).map((re) => re.source).join("|"), "g")])));

/** Every such word, in the order they stand. @param {string} f the folded text @param {string} raw the same with its accents @param {boolean} vietnamese @returns {Sway[]} */
export function swaysIn(f, raw, vietnamese) {
  /** @type {Sway[]} */ const found = (vietnamese ? VIETNAMESE : PLAIN).flatMap(([kind, re]) => [...f.matchAll(re)].map((m) => ({ kind, at: m.index, end: m.index + m[0].length, text: m[0] })));
  // "Một phần ba" is written as 1/3 by now. A date or a blood pressure is no part.
  for (const m of f.matchAll(/(?<![\d/.])(\d{1,2}) ?\/ ?(\d{1,2})(?![\d/])|(?<![\d.])\d+(?:\.\d+)? ?%/g)) if (!m[1] || (Number(m[1]) < Number(m[2]) && !(Number(m[1]) <= 12 && Number(m[2]) <= 31 && (ON_A_DATE[0].test(wordsBefore(f, m.index, 12)) || ON_A_DATE[1].test(f.slice(m.index + m[0].length)))))) found.push({ kind: "part", at: m.index, end: m.index + m[0].length, text: m[0] });
  // "Mỗi" is each, and "mới" is only now.
  if (vietnamese) for (const m of f.matchAll(/\bmoi [a-z]+/g)) if (raw.slice(m.index, m.index + 3) === "mỗi" && !/^moi (?:minh|ngay|sang|toi|tuan|dem|chieu|trua|thang|nam)/.test(m[0])) found.push({ kind: "each", at: m.index, end: m.index + m[0].length, text: m[0] });
  // Without its tone "nua" may be either.
  if (vietnamese) for (const m of f.matchAll(/\bnua\b/g)) if (!(/\bduoc $/.test(f.slice(0, m.index)) && /^nua ?(?:khong|hong|hok|ko|k|ha|a|chu)?(?: (?:vay|a|ha|nhi|bac si|ban|em|chi|anh))? ?(?:[?.!,]|$)/.test(f.slice(m.index)))) found.push({ kind: raw.slice(m.index, m.index + 3) === "nửa" ? "part" : "again", at: m.index, end: m.index + 3, text: m[0] });
  // "Eighty percent of one", 80퍼센트: the number belongs to it. Without one it may be nearly all of it.
  for (const h of found) if (h.kind === "part" && PERCENT.test(h.text) && !/\d/.test(h.text)) {
    let share = 100, from = h.at;
    for (let i = Math.max(0, h.at - 30); i < h.at; i++) { const n = /[a-zа-я]/.test(f[i - 1] ?? "") && /[a-zа-я]/.test(f[i]) ? null : numberAt(f, raw, i); if (n && !f.slice(n.end, h.at).trim()) { share = n.value; from = i; break; } }
    h.text = `${share}%`; h.at = from;
  }
  // A double cheeseburger is one, and tea with 三分糖 is a whole cup.
  return found.filter((h) => !inName(f, raw, h.at)).sort((a, b) => a.at - b.at);
}

const DIGITS = { one: 1, un: 1, two: 2, dos: 2, three: 3, tres: 3, mot: 1, hai: 2, ba: 3 }, OF = /** @type {[number, RegExp][]} */ ([
  [2, /half|halves|mitad|medi[oa]|절반|반|半|nua|половин|phan hai/], [3, /third|terci|tercera|phan ba|трет/], [4, /quarter|fourth|cuart|phan (?:tu|bon)|четверт/], [5, /fifth|quint|phan nam|пят/], [6, /sixth|sext|phan sau|шест/], [7, /seventh|phan bay|седьм/],
  [8, /eighth|octav|phan tam|восьм/], [9, /ninth|phan chin|девят/], [10, /tenth|decim|phan muoi|десят/]]), HAN = "一二三四五六七八九十", KO = "일이삼사오육칠팔구십";
/** @param {string} s */
const digit = (s) => Number(s) || HAN.indexOf(s.replace("兩", "二")) + 1 || KO.indexOf(s) + 1 || 1;
/** 八十 is 80, 二十五 is 25. @param {string} s */
const tensOf = (s) => { const at = s.indexOf("十"); return Number(s) || (at < 0 ? digit(s) : (at ? digit(s[0]) : 1) * 10 + (s[at + 1] ? digit(s[at + 1]) : 0)); };
/** How much of it: 0.5 for half, 0.67 for two thirds. @param {string} text */
export function partOf(text) {
  const share = /(\d{1,3}(?:\.\d+)?) ?(?:%|percent)/.exec(text), slash = /(\d{1,2}) ?\/ ?(\d{1,2})/.exec(text), hundredth = /百分之([一二兩三四五六七八九十\d]+)/.exec(text), east = /([一二兩三四五六七八九十\d]+)分之([一二三四五六七八九\d]+)|([일이삼사오육칠팔구십\d]+) ?분의 ?([일이삼사오육칠팔구\d]+)/.exec(text), tenths = /([一二三四五六七八九\d])成/.exec(text);
  if (share) return Math.min(1, Number(share[1]) / 100);
  if (hundredth) return Math.min(1, tensOf(hundredth[1]) / 100);
  if (slash) return Number(slash[1]) / Number(slash[2]);
  if (east) return digit(east[2] ?? east[4]) / digit(east[1] ?? east[3]);
  if (tenths) return digit(tenths[1]) / 10;
  const of = OF.find(([, re]) => re.test(text))?.[0] ?? 2, n = /^(one|a|two|three|un|dos|tres|mot|hai|ba|\d) /.exec(text)?.[1] ?? "";
  return Math.min(1, (/** @type {Record<string, number>} */ (DIGITS)[n] ?? (Number(n) || 1)) / of);
}
/** Five for "five times", two for "double". @param {string} text */
export function foldOf(text) {
  const n = Number(/\d+/.exec(text)?.[0] ?? 0) || [[3, /three|tripl|thrice|tres|세|三|\bba\b|втрое|три|тройн/], [4, /four|cuatro|네|四|\bbon\b|четыр|вчетв/], [5, /five|cinco|다섯|五|\bnam\b|пять/], [6, /six|seis|六|여섯|\bsau\b|шесть/], [7, /seven|siete|七|일곱|\bbay\b|семь/], [8, /eight|ocho|八|여덟|\btam\b|восемь/], [9, /nine|nueve|九|아홉|\bchin\b|девять/], [10, /ten|diez|十|열|\bmuoi\b|десять/], [11, /eleven/], [12, /twelve/], [3, /several|varias|여러|몇|幾|\bmay\b|неск/]].find(([, re]) => /** @type {RegExp} */ (re).test(text))?.[0] || 2;
  return /** @type {number} */ (n) + (/половин|half|medi[oa]|반|半|點五|\bruoi\b/.test(text) ? 0.5 : 0);
}
