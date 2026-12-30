// What a typed question holds: amounts, spans, clock times and topics, in six languages, with no model.
// It answers the common questions when there is no model, and it is the witness when a model claims a number was said.
// A number it cannot place is not dropped: it is listed as loose, and a check with something loose never ends in "not over".

import { allowedBy, dry } from "./gaps.js";
import { medicinesAt } from "./medicines.js";
import { inName, unquoted } from "./names.js";
import { DRINKS, FOODS } from "./foods.js";
import { afterMoving, awayFrom, indoors, LEFT_FOR_DAYS, neverBoiled, otherThing } from "./elsewhere.js";
import { numberAt, pairs, settle, TONES, weighed, worked } from "./numbers.js";
import { convert, measures, tidy as round, wordsBefore } from "./units.js";

/** @typedef {{ value: number, unit: string | null, text: string } & Shade} Amount  unit null: a number with no unit we know. "count": bottles, cans or times.
 *  total: they said it is the sum; "day" when they only said "all day". added: it is on top of the one before. quoted: named as a limit, not as a measure; "maybe" when it may also be their own. again: the amount before in other words. each: of one slice or one packet, and nobody said how many in a way we read. whole: what was typed, when they had only a part of it. pack: copies of one "3 bottles of 500 ml" share a number.
 *  day: a day word, not a length with a number. advice: what somebody says people should have in a day. allowed: what they may have, not what they had. only: "only two hours", so it is over. tied: "since" or "in" or "than" binds it. doubt: may be no number at all.
 *  whose: what its clause is about, the nearest word first; see foreign(). so: "that makes 900", a total when it is the sum of the others. later: when something is to come, not how long it has been. ago: counted back from now; with ended, when it was over
 *  guess: degrees with no scale, so the unit is only the likelier one; or a bare number that stands where an amount would, as in "10 from the window". low: the lower end of "3-4". bound: they said less than, no more than, more than, almost or about; a little more is "bit", and "past" is 지났다, so long and maybe a little longer. open: so much or more, because it came on top of something that nobody told. joined: adds to the one before, as in 5 feet 6 inches
 *  aside: it does not count, because it was taken back, is somebody else's, was heard from somebody or is of one of the family, is of yesterday (then) or of an earlier day (past), was only bought, or is worked into a share. copy: one more of a pack. covered: a total has it in it. or: this or the one before. apart: on another day than the others. more: "another" or "again" stands before it. all: the total of a whole day. top: "plus" or "another" puts it on top. same: "the same amount", as much as the one before it. jin: a pound of 500 or of 600 grams. unlikely: it may be of another day. clear: it was set aside in so many words, and no other number is near. counts: cups that also say how often an amount of sodium was eaten. lay: the words say that something lay out that long. untold: none at all, by words and not by a number: water that never boiled, a generator in the kitchen. at: where it stands */
/** @typedef {{ guess?: boolean, low?: number, bound?: "less" | "most" | "more" | "bit" | "almost" | "about" | "past", open?: boolean, joined?: boolean, doubt?: boolean, total?: "all" | "day", added?: "clear" | "comma", quoted?: true | "maybe", again?: boolean, each?: boolean, rate?: boolean, times?: number, whole?: number, pack?: number, day?: boolean, tied?: boolean, advice?: boolean, allowed?: boolean, only?: boolean, whose?: string[], so?: boolean, later?: boolean, ago?: boolean, ended?: boolean, aside?: "back" | "theirs" | "heard" | "then" | "past" | "bought" | "share", kin?: boolean, mine?: boolean, copy?: boolean, covered?: boolean, or?: boolean, apart?: boolean, more?: boolean, all?: boolean, top?: boolean, jin?: boolean, unlikely?: boolean, clear?: boolean, counts?: boolean, lay?: boolean, same?: boolean, food?: boolean, untold?: boolean, at?: number }} Shade */
/** @typedef {{ n: number, unit: string, text: string, of?: "boil" | "boiled" } & Shade} Span  unit: second, minute, hour, day, week, month. joined: as in 3 hours 50 minutes. of: how long water boiled, or how long ago; not how long anything else lasted */
/** @typedef {{ text: string, day: number | null, weekday: number | null, lo: number, hi: number, half: boolean, on?: [number, number], whose?: string[], ended?: boolean, period?: boolean, already?: boolean, began?: boolean, late?: number, over?: boolean, beside?: boolean, at?: number }} Time
 *  day: 0 today, -1 yesterday, null not said. lo and hi: minutes after that day's midnight. half: morning or afternoon was not said. on: a month and a day; month 0: they said only the day. ended: when it was over, so never a beginning. period: one of the two ends of a period. already: it had begun by then. began: it went out at that hour, and no other time ends it. late: it was later than that, by so many hours at most: "a little past eleven". over: it is on again, and nobody says since when. beside: it says when something else happened */
/** @typedef {{ was: number, is: number, unit: string | null, sure: boolean, days?: number }} Pair  sure: the words say which came first. days: from the one to the other, when both have their day */
/** @typedef {{ from: string, to: string, hours: [number, number][], whose: string[] }} Period  two typed times: how long from the one to the other, at least and at most, in every way the words can be read */
/** @typedef {{ amounts: Amount[], times: Time[], spans: Span[], topics: string[], numbers: Set<number>, slots: string[], medicines: string[], now: Time[], loose: { value: number, text: string, at: number, quoted?: boolean, again?: boolean, thing?: boolean, covered?: boolean, whose?: string[], aside?: Shade["aside"] }[], dir: "up" | "down" | null, pair: Pair | null, periods: Period[], sips: number, extra: number }} Heard  sips: drinks they named without a size. extra: how many times as much it may be, by "and then some" or "half of another"; else 0. now: the clock or the date they say it is at this moment. loose: numbers that belong to nothing we understood. thing: it counts something we have no word for, such as 2 pots */

// ---- one shape for all typing ------------------------------------------------------------------------------------

/** Is a quotation still open at this place? A mark right behind a figure is one for inches, unless something was opened before it. @param {string} all @param {number} at */
const inQuotes = (all, at) => { let open = false; for (const m of all.slice(0, at).matchAll(/["“”]/g)) open = open ? false : !/\d ?$/.test(all.slice(0, m.index)); return open; };
/** 7:30 beside a stopwatch: a time of day where a word says so, or where nothing boiled. @param {string} all @param {number} at @param {string} typed @param {number} minutes */
const onAClock = (all, at, typed, minutes) => !(minutes < 10 && /boil|herv|hirv|끓|煮|滾|滚|沸|đun|sôi|nấu|кип|\b(?:dun|soi|nau)\b/iu.test(all) && !/\b[ap]\.?m\b|오전|오후|아침|저녁|점심|새벽|[上下]午|早上|晚上|中午|凌晨|\bde la (?:ma[ñn]ana|tarde|noche)\b|утра|вечера|(?:sáng|trưa|chiều|tối|đêm)/iu.test(all) && !/\d+ ?(?:min|sec|seg|phút|phut|giây|giay|분|초|分鐘|分钟|秒|мин|сек)/iu.test(all) && (all.match(/\d{1,2}:\d\d/g)?.length ?? 0) < 2) && (/(?:(?<!\p{L})(?:at|from|since|until|till|by|around|a las?|desde las?|hasta las?|de las?|lúc|từ|đến|tới|khoảng|в|с|до|от|к|около)|오전|오후|아침|저녁|밤|낮|새벽|점심|上午|下午|早上|晚上|中午|凌晨|從|从|到|在) ?$/iu.test(wordsBefore(all, at, 14)) || /^ ?(?:에|부터|까지|쯤|경|時|时|開始|开始|停電|停电|來電|来电)/.test(all.slice(at + typed.length)) || (minutes > 0 && !/boil|herv|hirv|끓|煮|滾|滚|沸|đun|sôi|nấu|кип|\b(?:dun|soi|nau)\b/iu.test(all)));
/** @param {string} s same length, no accents: đ is d, é is e, ё is е */
const fold = (s) => s.replace(/[\u00c0-\u024f\u1e00-\u1effёЁ]/g, (c) => (c === "đ" ? "d" : c === "ё" ? "е" : c.normalize("NFD")[0])).replace(/[一-龥]/g, (c) => TRADITIONAL.get(c) ?? c).replace(CAREFULLY, (run) => [...run].map((c) => CAREFUL.get(c) ?? c).join(""));
/** 壹仟壹佰伍拾 is 一千一百五十, written so that nobody can add a stroke. One such sign alone is often a word (大陸, 參加, 收拾), so it takes two of them, or a figure before it, or a unit behind it. */
const CAREFUL = new Map(Object.entries({ 壹: "一", 貳: "二", 贰: "二", 參: "三", 叁: "三", 叄: "三", 肆: "四", 伍: "五", 陸: "六", 陆: "六", 柒: "七", 捌: "八", 玖: "九", 拾: "十", 佰: "百", 仟: "千" }));
const CAREFULLY = /[壹貳贰參叁叄肆伍陸陆柒捌玖拾佰仟](?:[零〇萬万點点]?[壹貳贰參叁叄肆伍陸陆柒捌玖拾佰仟])+|(?<=\d ?)[佰仟]|(?:[壹貳贰叁叄肆伍柒捌玖]|參(?!天大)|(?<![大登著着內内水])[陸陆]|(?<!收)拾)(?=[萬万點点]|[個个]?(?:小時|小时|鐘頭|钟头|月|禮拜|星期)|[天日週周]|毫|公[升斤克尺]|[升斤磅克杯瓶碗罐度呎尺分秒顆颗粒]|英[尺吋]| ?(?:mg|ml|cc|kg|l)(?![a-z]))/g;
/** Simplified characters are read as the traditional ones, so a word stands once in the lists below. */
const TRADITIONAL = new Map([..."礼禮个個点點钟鐘电電时時间間柜櫃冻凍坏壞断斷没沒来來开開还還过過几幾两兩体體温溫炉爐药藥医醫号號楼樓门門邻鄰钠鈉盐鹽饮飲汤湯饭飯鸡雞鱼魚猪豬苹蘋车車厨廚离離远遠发發机機滚滾烧燒热熱晒曬凉涼摆擺刚剛将將约約总總计計岁歲块塊条條层層户戶样樣标標签籤装裝说說讲講写寫应應觉覺运運动動买買视視剧劇书書课課学學会會结結猫貓婴嬰儿兒宝寶孙孫钾鉀钙鈣质質维維镁鎂围圍篱籬线線宽寬长長树樹显顯头頭压壓头頭单單纸紙诊診预預贵貴岛島双雙赖賴扑撲"].reduce((all, c, i, s) => (i % 2 ? [...all, [s[i - 1], c]] : all), /** @type {[string, string][]} */ ([])));

const L = "(?<!\\p{L})", R = "(?!\\p{L})", AMOUNT = "\\d[\\d.,]* ?(?:ml|mg|cc|l[ií]t|l(?![a-z])|oz|mil|мл|мг|л(?![а-я])|мил|毫|公升|밀리|미리|리터)", re = (/** @type {string} */ s) => new RegExp(s, "gu");
const TOLD_ONE = re(`${AMOUNT}|(?<![\\d:/.])\\d{3,4}(?![\\d:/])|${L}(?:one|two|three|half|an?|un[ao]?|dos|tres|medi[oa]|một|hai|ba|nửa|один|одну|два|две|три|пол)[ -]?(?:\\p{L}+ )?(?:lit|cup|glass|bott|vaso|taza|botell|jarr|ly|cốc|chai|lít|литр|стакан|чаш|бутыл|круж)|(?:한|두|세|네|반) ?(?:컵|잔|병|리터|캔)|[一二兩两三半][個个大小]?(?:杯|瓶|公升|升|碗)`), OWN_ONE = new RegExp(`^[^.;?!\\d]{0,40}${AMOUNT}`, "u");
/** "The second time" is a word of time where an amount was told before it. Where none was, nobody says how much the first time was, and the words stay for the second count. @param {string} to @returns {(...m: any[]) => string} */
const late = (to) => (...m) => { const s = String(m[m.length - 1]), at = Number(m[m.length - 2]), told = (s.slice(0, at).match(TOLD_ONE) ?? []).length; return /một|mot|nhất|nhat|đầu|dau|перв|primer/.test(m[0]) || told > (OWN_ONE.test(s.slice(at + m[0].length)) ? 0 : 1) ? to : String(m[0]).replace(/thứ hai|thu hai/, "thứ nhì"); };
/** The first one and the second one, each with its own amount beside it: they say when, and not how many. "The second bottle" is left alone, it may well mean two. */
const NTH_ONES = /** @type {[RegExp, string | ((...m: any[]) => string)][]} */ ([
  [/\b(?:(?:my|the|his|her|our|their) )?(first|second|third|next|last|morning|midday|noon|afternoon|evening|night) meal\b/g, (_, w) => /** @type {Record<string, string>} */ ({ first: "breakfast", morning: "breakfast", second: "lunch", next: "lunch", midday: "lunch", noon: "lunch", afternoon: "lunch" })[w] ?? "dinner"],
  [/\b(first|second|other|latter) half of (?:the |my |his |her )?(?:day|morning|afternoon|evening|night)\b/g, (_, w) => (w === "first" ? "morning" : "afternoon")],
  [/첫 ?(?:번째 ?)?(?:끼니?|식사|밥)(?![가-힣]*만)/g, "아침"], [/(?:두|둘) ?번 ?째 ?(?:끼니?|식사|밥)/g, "점심"], [/(?:세|셋) ?번 ?째 ?(?:끼니?|식사|밥)/g, "저녁"], [/조식/g, "아침"], [/석식/g, "저녁"], [/(?<=(?:아침|저녁)[^.?!]{0,60})중식|중식(?=[^.?!]{0,60}(?:아침|저녁))/g, "점심"],
  [re(`(?<![가-힣])첫 ?(?:번째|번)(?:로|에|엔|는|은)?(?=[^.?!\\d]{0,16}${AMOUNT})`), "먼저"], [re(`(?:두|둘|세|셋) ?번 ?째(?:로|에|엔|는|은)(?=[^.?!\\d]{0,16}${AMOUNT})`), late("그다음")],
  [/第一[餐頓顿]/g, "早餐"], [/第二[餐頓顿]/g, "午餐"], [/第三[餐頓顿]/g, "晚餐"], [/早點(?=[^,?!，。？！\d]{0,8}(?:吃|鈉|\d))/g, "早餐"], [/午飯|午饭/g, "午餐"],
  [re(`(?:第一(?:次|趟|輪|轮|批|回合?)|前(?:一)?(?:次|趟|輪|轮|面)(?:那[次趟輪轮])?)(?=[^,?!，。？！\\d]{0,9}${AMOUNT})`), "先"], [re(`(?:(?<=(?:先|\\d|[一二兩两三四五六七八九十百千半](?:公升|升|毫升|毫克|克|個?小時|个?小时|天|磅|公斤))[^]*)第[二三](?:次|趟|輪|轮|批|回合?)|[後后](?:一)?(?:次|趟|輪|轮|面)(?:[那這这][次趟輪轮])?)(?=[^,?!，。？！\\d]{0,9}${AMOUNT})`), "後來"], [/分?[兩两2][次趟輪轮回](?=[^?!。？！\d]*先[^?!。？！]*\d[^?!。？！]*後來[^?!。？！]*\d)/g, ""],
  [/(?:上|前)半[天日]/g, "上午"], [/(?:下|後|后)半[天日]/g, "下午"],
  [re(`(?:en |con )?(?:el |su |mi |la )?primer[oa]? (?:plato|comida|tiempo|vez|ronda|tanda|toma)(?=[^.;?!\\d]{0,40}${AMOUNT})|(?<=${AMOUNT}\\p{L}*(?: \\p{L}+){0,3} )(?:en |con )(?:el |su |mi |la )?primer[oa]? (?:plato|comida|tiempo|vez|ronda|tanda|toma)${R}`), "en el desayuno"],
  [re(`(?:en |con )?(?:el |su |mi |la )?segund[oa] (?:plato|comida|tiempo|vez|ronda|tanda|toma)(?=[^.;?!\\d]{0,40}${AMOUNT})|(?<=${AMOUNT}\\p{L}*(?: \\p{L}+){0,3} )(?:en |con )(?:el |su |mi |la )?segund[oa] (?:plato|comida|tiempo|vez|ronda|tanda|toma)${R}`), late("en el almuerzo")],
  [/(?:en |durante )?la primera mitad del? (?:d[ií]a|la mañana|la manana|la tarde)/g, "en la mañana"], [/(?:en |durante )?la segunda mitad(?: del? (?:d[ií]a|la mañana|la manana|la tarde|la noche)|(?! de))/g, "en la tarde"],
  [re(`${L}(?:trong |vào |vao )?(?:lần|lan|cữ|cu) (?:thứ |thu )?(?:một|mot|nhất|nhat|đầu|dau|1)(?: tiên| tien)?(?=[^.;?!\\d]{0,30}${AMOUNT})`), "đầu tiên"], [re(`${L}(?:trong |vào |vao )?(?:lần|lan|cữ|cu) (?:thứ |thu )?(?:hai|ba|sau|2|3)(?=[^.;?!\\d]{0,30}${AMOUNT})`), late("sau đó")], [re(`(?<=${AMOUNT}(?: \\p{L}+){0,3} )(?:vào |vao |trong )?(?:lần|lan|cữ|cu) (?:thứ |thu )?(?:một|mot|nhất|nhat|đầu|dau|hai|ba)${R}`), late("lúc đó")],
  [/(?<!\p{L})(?:buổi )?nửa (?:đầu|đầu tiên của|đầu của) ngày|nửa ngày đầu(?!\p{L})/gu, "buổi sáng"], [/(?<!\p{L})(?:buổi )?nửa (?:cuối|sau|còn lại)(?: của)? ngày|nửa ngày (?:sau|cuối|còn lại)(?!\p{L})/gu, "buổi chiều"],
  [/(?<!\p{L})в перв(?:ой|ую) половин[еу](?: дня| суток)?(?! (?:литр|стакан|бутыл))/gu, "утром"], [/(?<!\p{L})(?:во|на) втор(?:ой|ую) половин[еу](?: дня| суток| утра| вечера)?(?! (?:литр|стакан|бутыл|таблет|порц|чашк|кружк))/gu, "днем"],
  [re(`${L}(?:(?:в|за|на|с|из) )?перв(?:ый|ая|ой|ую|ого|ом|ое) (?:раз|при[её]м\\p{L}*(?: пищи)?|порци\\p{L}+|трапез\\p{L}+|ед\\p{L}{1,2})(?=[^.;?!\\d]{0,40}${AMOUNT})`), "сначала"], [re(`${L}(?:(?:в|во|за|на|с|со|из) )?(?:втор(?:ой|ая|ую|ого|ом|ое)|следующ\\p{L}+|трет\\p{L}+) (?:раз|при[её]м\\p{L}*(?: пищи)?|порци\\p{L}+|трапез\\p{L}+|ед\\p{L}{1,2})(?=[^.;?!\\d]{0,40}${AMOUNT})`), late("потом")],
  [re(`(?<=${AMOUNT}(?: \\p{L}+){0,3} )(?:в|во|за|на|из|с|со) (?:перв|втор|следующ|трет)\\p{L}+ (?:раз|при[её]м\\p{L}*(?: пищи)?|порци\\p{L}+|трапез\\p{L}+|ед\\p{L}{1,2})${R}`), late("тогда")],
]);
/** Everyday ways to say what the lists below know by another word. */
const SAME_THING = /** @type {[RegExp, string | ((...m: any[]) => string)][]} */ ([
  // Ba is three, and the father, who drinks. Holding water is no drink. 算不算 asks and denies nothing. "Check it again" repeats no number.
  [/(?<!\p{L})(?<!(?:lần|lan|thứ|thu|cữ|cu|ngày|ngay|bữa|bua|cả|ca|một|mot|hai|năm|nam|tháng|thang|mấy|may|\d) )ba (?=(?:uống|uong|ăn|bị|tăng|mới|đã|vừa|đang|được)(?!\p{L}))/gu, "bố "],
  // "Ba tôi uống ...": my father. Three of us would be "ba chúng tôi", and three children have a word like "có" before them.
  [/(?<!\p{L})(?<!(?:lần|lan|thứ|thu|ngày|ngay|bữa|bua|cả|ca|một|mot|hai|tháng|thang|mấy|may|có|co|đủ|du|\d) )ba (?=(?:tôi|toi|tui|em|mình|minh|con|cháu|chau) (?:(?:hôm nay|hom nay|sáng nay|sang nay|tối nay|toi nay|chiều nay|chieu nay|cũng|cung|đã|da|vừa|vua|mới|moi) )?(?:uống|uong|ăn|tăng|tang|nặng|nang|cân|lên|bị|được|đang|vừa|đã)(?!\p{L}))/gu, "bố "], [/(?<!\p{L})(?:tích|giữ|tich|giu) (?:nước|nuoc)(?!\p{L})/gu, "phù"], [/算不算/g, "算"], [/夠不夠/g, "夠"], [/(?<!\p{L})(kiểm tra|kiem tra|coi|xem|nhìn|nhin|hỏi) lại(?!\p{L})/gu, "$1"], [/(?<!\p{L})(kiem tra|coi|xem) lai(?!\p{L})/gu, "$1"],
  [/(?<=\d ?(?:시간|분|일|주|개월|달) ?)지남(?![가-힣])/g, "지났음"], [/(?<=(?:停電|沒電|斷電|跳電)[^,?!，。？！\d]{0,3}\d+(?:\.\d+)? ?(?:個)?(?:小時|鐘頭|hrs?|h|天)了?)(?:之|以)?[後后]/g, "了"],
  // "Up 5 pounds this week should I call": where the question begins.
  [/(?<=[a-z\d])(?<!\b(?:what|when|who|where|how|why|if|or|and|so)) (?=should (?:i|we) (?:call|tell|see|worry|go|be)\b)/g, ", "]
,
  // "The 27th of December" is December 27. The date says more than the day of the week beside it.
  [/\b(?:the )?(\d{1,2})(?:st|nd|rd|th)? of ((?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*)\b/g, "$2 $1"], [/\b(?:mon|tues|wednes|thurs|fri|satur|sun)day,? (?=the \d{1,2}(?:st|nd|rd|th)\b)/g, ""], [/(?<!\p{L})(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo),? (?=(?:el )?\d{1,2} del? )/gu, ""],
  // Weeks and days.
  [/\bover the (?:last |past |whole )?week\b(?<!\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b[^]*)/g, "this week"], [/\bover the (?:last|past) (?:day|24 hours)\b/g, "in one day"], [/\bover (two|three|four|five|six|seven|\d) (?=days\b)/g, "in $1 "],
  [/요번/g, "이번"], [/저번 ?주/g, "지난주"], [/어젠/g, "어제는"], [/자고 ?일어난 (?=내|제|우리|나|남편|아내|엄마|아빠|어머|아버)/g, "자고 일어났더니 "], [/자고일어/g, "자고 일어"],
  [/(?<!\p{L})en una sola (?=semana|noche)/gu, "en una "], [/(?<!\p{L})(?:en un solo d[ií]a|de un d[ií]a (?:para|a) otro)(?!\p{L})/gu, "en un día"], [/tuần (?:vừa )?rồi/g, "tuần qua"], [/tuan (?:vua )?roi(?!\p{L})/gu, "tuan qua"], [/(?:qua|sau) (?=một tuần|mot tuan)/g, "trong "], [/за эт(?:у ночь)/g, "за ночь"],
  // "Forty seconds before I drank it" is no time ago.
  [/((?:giây|giay|phút|phut|tiếng|tieng|ngày|ngay|(?<=\d )giờ)) (?=(?:trước|truoc) (?:khi|lúc|luc))/g, "$1, "],
  // El cuarto is a room, and running water no current.
  [/(?<=(?:del|mi|su|el|al|tu) )cuarto(?! (?:de (?:hora|litro|kilo|taza|libra|gal)|para|vas|tarr|jarr|plat|litr|envas|paquet|sobr|termo|bot|d[ií]a|caf|té|te\b|refresc|jug|taz|cub|gal|lat|vez))/g, "dormitorio"], [/agua corriente/g, "agua de la llave"], [/(?<=(?:luz|corriente|energ[ií]a|electricidad|power)(?!\p{L})[^.?!]{0,70}(?<!\p{L}))(?:vino(?: para atr[aá]s)?|lleg[oó])(?= (?:como |ya )?a las?(?!\p{L}))/gu, "volvió"],
  // "My second 1.1 liter bottle" is two of them, unless the first one was another.
  [/(?<!first[^.?!]{0,80})\b(?:my|the|his|her|a) (second|third|fourth) (?=(?:(?:\d[\d.,]*|half|one)[- ]?(?:ml|l|lit(?:er|re)s?|oz|ounces?|cups?|quarts?|pints?|gallons?)[- ])(?:bottle|jug|cup|glass|mug|can|carton|pitcher|thermos|flask)\b)/g, (_, n) => `${{ second: "two", third: "three", fourth: "four" }[/** @type {"second"} */ (n)]} `],
  [/(?<!\p{L})холодос\p{L}*/gu, "холодильник"],
  // "62 kg de peso" is a noun and says nothing of who writes, and neither does "what shall we do".
  [/(?<=(?<!\p{L})(?:de|el|su|tu|del) )peso(?!\p{L})/gu, "pesaje"], [/(?<!\p{L})(что|как) (?:нам|мне) (?=делать|быть|поступ)/gu, "$1 "],
  // "Mi papá pesaba 62 ayer y hoy peso 64": the accent is missing.
  [/(?<=\b(?:mi|tu|su|el|la) (?:pap[aá]|mam[aá]|papi|mami|espos[oa]|marido|mujer|madre|padre|mai|pai|ap[aá]|am[aá]|jef[ea]|suegr[oa]|abuel[oa]|t[ií][oa]|herman[oa]|hij[oa]|do[nñ]a|se[nñ]ora?)(?!\p{L})[^?!]{0,60}(?<!\p{L})hoy )peso(?= \d)/gu, "pesa"], [/(?<!\p{L})cuando (?:la|lo|me) pes[eé](?!\p{L}),?/gu, "luego"],
  // It came to so much, and nothing is left over.
  [/(?<!\p{L})qued[oó] en(?= (?:como |unos )?\d)/gu, "fue de"], [/\b(total(?:ed|s|led)?|add(?:ed|s)|came|comes) up to(?= (?:about |around )?\d)/g, "$1"], [/(?<!\p{L})(?:làm gì|lam gi) (?:tiếp|tiep)(?: theo)?(?!\p{L})/gu, "làm gì"],
  [/\b(husband|wife|mom|mum|dad|mother|father|son|daughter|brother|sister|grandma|grandpa)s (?=(?:up|down|gained|been|at \d)\b)/gi, "$1 is "], [/(?<!\p{L})(?:bữa|bửa) nay(?!\p{L})/gu, "hôm nay"], [/(?<!\p{L})(?:(?:bữa|bửa) qua|hồi hôm)(?!\p{L})/gu, "hôm qua"],
  [/체중게/g, "체중계"], [/몸무계/g, "몸무게"], [/(?<!\p{L})giỏ(?!\p{L})/gu, "túi"],
  // "Don't count it twice" says that the number is whole.
  [/\b(?:please )?(?:don'?t|do not|no need to) (?:count|add) (?:it|that|them|those)(?: in)?(?: again| twice)\b/gi, ","], [/(?<!\p{L})no (?:me )?(?:l[oa]s?|se l[oa]s?) (?:vayas? a |vaya usted a )?(?:cont|sum)\p{L}+ (?:dos veces|otra vez|de nuevo|doble)(?!\p{L})/giu, ","], [/두 ?번 ?(?:세|더하|계산하|넣)지 ?(?:마|말|않)[가-힣]*/g, ","], [/(?:不要|別|别|不用|不必)(?:(?:再|重[複复])+(?:計算|计算|算|加|計|计)(?:進去|进去|一次|一遍|[兩两]次|[兩两]遍)|重[複复](?:計算|计算|算|加|計|计)(?![兩两一])|(?:計算|计算|算|加|計|计)[兩两][次遍])/g, "，"], [/(?<!\p{L})не (?:считай|считайте|прибавляй|прибавляйте|складывай) (?:это |его |их )?(?:дважды|второй раз|два раза|ещё раз|еще раз)(?!\p{L})/giu, ","], [/(?<!\p{L})(?:đừng|khỏi|khỏi cần|không cần) (?:tính|cộng|đếm) (?:hai lần|thêm lần nữa|lại)(?!\p{L})/giu, ","],
  [/(?<=(?<!\p{L})(?:\d+|một|mot|hai|ba|bốn|bon|năm|nam|sáu|sau|bảy|bay) (?:lần|lan)),? (?:(?:chứ|chu) )?(?:không|khong) (?:phải|phai)(?: (?:là|la))? (?:\d+|một|mot|hai|ba|bốn|bon|năm|nam|sáu|sau|bảy|bay) (?:lần|lan)(?!\p{L})/gu, ""],
  [/(?<=(?<!\p{L})(?:\d+|dos|tres|cuatro|cinco|seis) veces),? (?:y )?no (?:\d+|una|dos|tres|cuatro|cinco|seis) ve(?:ces|z)(?!\p{L})/gu, ""],
  [/(?<!\p{L})(?:(?:hôm |bữa )?(?:mùng|mồng|ngày) )?(\d{1,2}) tây(?!\p{L})/gu, "ngày $1"],
  [/(?<!\p{L})(?:me )?ech[eé](?= (?:como |unos |casi )?\d[\d.,]* ?(?:ml|mililitros|litros?|mg|miligramos))/gu, "tomo"],
  // The meal gave it, and the one who was given it had it.
  [/\b(breakfast|lunch|dinner|supper|snack|meal|which|that) (?:gave|got) (?:me|him|her|them|us|mom|dad|(?:my|his|her|our) \w+)(?= (?:about |around )?\d)/g, "$1 had"],
  [/제(?:너|네)레이터/g, "발전기"],
  [/(?<=[\d一二兩两三四五六七八九十])小[十石食实事]/g, "小時"],
  // In English "once" is one time. In Spanish it is eleven.
  [/(?<=\b(?:it|them|that|this|those|bottle|cup|glass|mug|jug|only|just|refilled|filled|drank|had|ate|than|weighed|out|off) )once\b(?! (?:horas?|dias?|semanas?|vasos?|de la|y (?:media|cuarto)))|\bonce\b(?= (?:today|a (?:day|week|month)|in|at|this|it|the|i|we|for|before|after|already|or|every|per|yesterday|so|but|since)\b)/gi, "one time"],
  // "More than the 2 liters on the sheet", "closer to the house than the 20 feet": the sheet's own number, and they say on which side of it they are.
  [/(?<!n't |\bnot |\bnever )\bexceed(?:ed|s|ing)? (?:(?:the|my|its|that) )?(?:[a-z]+'s )?(?=\d)/g, "more than "],
  [/\b(than|above|past|beyond|under|below|exceed(?:ed|s|ing)?)( only| just| about| even)? (?:the|my|its|that|those|our|your|their)(?: [a-z]+'s)?(?: (?:full|whole|entire|printed|max(?:imum)?|allowed|recommended|suggested))? (?=\d|(?:one|two|three|four|five|ten|twenty|sixty|eighty|ninety)\b)/g, "$1$2 "],
  [/\b(over|within) (?:the|my|its|that|those|our|your)(?: [a-z]+'s)?(?: (?:full|whole|entire|printed|max(?:imum)?|allowed|recommended|suggested))? (?=\d|(?:one|two|three|four|five|ten|twenty|sixty|eighty|ninety)\b)(?![\d.]+ ?(?:hours?|hrs?|days?|weeks?|min(?:ute)?s?)\b(?![^,.;?!]{0,14}\b(?:sheet|limit|allow|paper|says?)))/g, "$1 "],
  [/\b(closer|nearer|farther|further|longer|shorter|lower|higher|hotter|cooler)((?: (?!and\b|but\b|or\b|than\b)[a-z]+){1,6}) than (?=\d|(?:one|two|three|four|five|ten|twenty|sixty|eighty|ninety)\b)/g, (_, how, where) => `${where.trim()} ${how} than `],
  [/(?<!\p{L})(menos|m[aá]s(?: cerca| lejos)?|encima|debajo|arriba|abajo) (de|que) (?:los|esos|el|la|esas|las(?= [\d.,]+ (?:horas|libras|onzas|tazas))) (?=\d|(?:dos|cuatro|veinte|sesenta|ochenta)(?!\p{L}))/gu, "$1 $2 "], [/(?<!\p{L})(menos|m[aá]s) del minuto(?!\p{L})/gu, "$1 de 1 minuto"],
  [/(?<!\p{L})(?<!no (?:me |se |nos )?)(?:pas[eéoó]|pasamos|pasaron|super[eéoó]|exced[iíeé]|excedió|rebas[eéoó]) (?:de )?(?:los|el|la|esos|las(?= [\d.,]+ (?:horas|libras|onzas|tazas))) (?=\d)/gu, "pasé de "],
  [/(?<!\p{L})(больше|более|дольше|дальше|выше|меньше|менее|ближе|короче|ниже),? чем (?:(?:те|эти|самые) )?(?:(?:указанн|положенн|разреш[её]нн|допустим|написанн|нужн)\p{L}+ )?(?=\d|(?:один|одну|два|две|четыре|двадцать)(?!\p{L}))/gu, "$1 "], [/(?<!\p{L})(больше|более|дольше|дальше|выше|меньше|менее|ближе|короче|ниже) (?:(?:тех|этих|самых) )?(?:указанн|положенн|разреш[её]нн|допустим|написанн|нужн)\p{L}+ (?=\d)/gu, "$1 "],
  [/(不到|不足|不[滿满]|未[滿满]|少[於于]|多[於于]|超[過过]了?|低[於于]|高[於于]|短[於于]|近[於于]|大[於于]|小[於于])[^?!，。,.；;？！\d一二兩两三四五六七八九十半]{1,8}的(?=[\d一二兩两三四五六七八九十半百千])/g, "$1"],
  [/(?<![不沒没無无])比(?:[^?!，。,.；;？！\d一二兩两三四五六七八九十半]{0,8}的|那|[這这])?([\d一二兩两三四五六七八九十半百千.]+ ?(?:[個个]半?)?(?:公升|升|毫升|毫克|克|公斤|磅|斤|英?[呎尺]|公尺|米|公分|分[鐘钟]|秒[鐘钟]?|小[時时]|天|度|cc|ml|mg|l|kg)) ?(?:[還还]要?|更|[來来]得|稍微?|略)?([近短少低小多久長长高遠远大])(?=了?(?:[，。,.；;？！!?\s]|$|[嗎吗吧耶啦喔哦]|一[點点]|很多|得多))/g, (_, much, side) => `${/[近短少低小]/.test(side) ? "不到" : "超過"}${much}`],
  [/(?<!\p{L})(hơn|quá|dưới|vượt(?: quá)?) (?:(?:cái|mức|con số|số) )+(?=\d)/gu, "$1 "],
  [/(\bnot (?:even|quite)|n't (?:even|quite)) (?:the|my|its|that|those) (?=\d)/g, "$1 "], [/(?<!\p{L})(?<!не )превы(?:сил|шен|шал)\p{L}* (?:(?:эти|те) )?(?:указанн\p{L}+ )?(?=\d)/gu, "выпил больше "],
  // "Sin dejar nada fuera de la cuenta": all of it.
  [/\bsin dejar nada (?:fuera|aparte|afuera)(?: de (?:la|esa|mi) cuenta)?/gi, "en total"],
  // "Have a good day" is no day of anything.
  [/\bhave an? (?:good|nice|great|lovely|blessed|wonderful) (?:day|one|evening|night|weekend)\b/gi, "thanks"], [/\b(?:que (?:tenga|pase)n? )?(?:un )?(?:buen|lindo|bonito|feliz) d[ií]a\b/gi, "gracias"], [/좋은 하루 ?(?:되|보내)[가-힣]*/g, "고마워요"], [/(?:祝你?有?個?)?美好的一天/g, "謝謝"], [/(?<!\p{L})(?:chúc )?(?:một )?ngày (?:tốt lành|vui vẻ)(?!\p{L})/giu, "cảm ơn"],
  // An electric kettle that switches itself off is no power cut.
  [/전기 ?(?=포트|주전자|밥솥|장판|레인지|그릴|매트|담요|요강|면도)/g, ""], [/[電电](?=熱水壺|热水壶|茶壺|茶壶|磁爐|磁炉|[鍋锅]|熱毯|毯|熱杯)/g, ""], [/(?<!\p{L})(hervidor|tetera|olla|manta) el[eé]ctric[oa](?!\p{L})/gu, "$1"], [/(?<!\p{L})(ấm|nồi|bếp|chăn) (?:siêu tốc|điện)(?!\p{L})/gu, "$1"], [/(?<!\p{L})электро(?=чайник|плит|печ|одеял)/gu, ""], [/\belectric (?=kettle|pot|stove|blanket|cooker|skillet)/g, ""],
  // Milk, soup and water made of rice are drinks, and so is a coffee with syrup in it.
  [/\brice[- ](?=milk|water|drink|tea|wine|soup)/gi, ""], [/玉?米(?=[漿浆酒]|[濃浓]?[湯汤])/g, ""], [/玄米(?=茶)/g, ""], [/\b(agua|leche|atole|bebida) de arroz\b/gi, "$1"], [/쌀 ?(?=음료|우유|주스|라떼)/g, ""], [/(?<!\p{L})(sữa|nước|trà) gạo(?!\p{L})(?: (?:rang|lứt))?/giu, "$1"], [/рисов[а-я]+ (?=молок|отвар|вод|напит)/gi, ""], [/ (?:with|and) (?:\w+ )?syrup\b| con jarabe\b| с сиропом| siro\b(?=[^.?!]*(?:cà phê|trà))/gi, ""], [/시럽 ?(?:을 ?)?(?:넣은|탄|추가한?) ?/g, ""], [/加(?:了)?糖[漿浆]的?/g, ""],
  // Nothing was left, nothing was shared: that is all of it, and no word of taking away.
  [/(?:,? ?(?:and |so |but )?(?:he|she|they|i|we|mom|dad|grandma|grandpa) )?\b(?:did(?:n't| not) leave|left|leaving|with|without leaving) (?:nothing|anything|no (?:crumbs?|drops?|leftovers)|(?:not )?a(?: single)? (?:drop|crumb|bite|thing|sip))\b(?: (?:left|over|behind))?(?: (?:on|in) (?:the|his|her|my) (?:plate|tray|table|glass|cup|bottle|bowl))?(?: off(?: the count)?)?/g, ""],
  [/,? ?\b(?:there (?:was|is|were) )?(?:nothing|no leftovers|not a(?: single)? (?:drop|crumb|bite|sip))(?: (?:was|is|got))? (?:left|shared|spilled|wasted)\b(?: (?:over|off|behind))?(?: the count| the list)?/g, ""],
  [/,? ?(?<!\p{L})(?:sin dejar(?: ni)? (?:nada|(?:una )?(?:sola )?(?:gota|migaja))|no (?:dej[oóeé]|dejaron|dejamos|sobr[oó]|qued[oó]|se le escap[oó])(?: ni)? (?:nada|(?:una )?(?:sola )?(?:gota|migaja))|hasta la [uú]ltima gota)(?!\p{L})/gu, ""],
  [/(?:한 ?방울도 ?|하나도 ?|조금도 ?)?(?:안 ?남[기겼긴았]|남기?지 ?(?:는 ?|도 ?)?(?:않|안|못|말)|남김 ?없이|남(?:긴|은|는) ?(?:거|것|게|건) ?(?:하나 ?)?(?:도 ?)?없|잔반 ?없이)[가-힣]*/g, "다"],
  [/(?:一[滴點点口粒]|全|通通|攏)?(?:都|也)?(?:[沒没無无](?:有)?|不)剩(?:下|啥|餘|余)?(?![多一兩两\d])/g, "光"],
  [/(?<!\p{L})(?:(?:không|hông|chẳng|khong) (?:chừa|sót|để lại|chua lai|de lai)(?: lại)?(?: (?:gì|chút nào|giọt nào|miếng nào|tí nào|một giọt|giọt|miếng))*|(?:không|hông|chẳng) (?:còn|bỏ)(?: lại)? (?:gì|chút nào|giọt nào|miếng nào|một giọt|giọt|miếng))(?!\p{L})/gu, "hết"],
  [/(?<!\p{L})(?:ни (?:одной )?(?:капли|крошки|капельки|грамма)(?: \p{L}+){0,3} не (?:остал|остав|пролил)\p{L}*(?: в \p{L}+)?|ничего не (?:остал|остав)\p{L}*(?: в \p{L}+)?|не остав\p{L}+ ни (?:капли|крошки)|без остатка)(?!\p{L})/gu, "целиком"],
  // "800 do I need to worry": the question begins there. "800 đó" is that much, dù is although, and "là 15 giờ" is no "a las 15".
  [/(?<=\d) (?=(?:do|does|is|are|can|could|may|will|did) (?:i|we|it|that|this|they|he|she|you)\b)/g, ", "], [/(?<=\d) đó(?!\p{L})/gu, ""], [/(?<![\d.,])([2-9]\d\d|\d{4,}) do(?=[,.?!]|$| (?:co|nhieu|la)\b)/g, "$1"],
  [/(?<!\p{L})(?:mặc )?dù(?!\p{L})/gu, "tuy"], [/(?<!\p{L})dư(?!\p{L})/gu, "thừa"], [/(?<!\p{L})(?<!(?:giờ|gio|lúc|luc|nay|tại|tai) )(?:là|la) (?=(?:khoảng |khoang |gần |gan |hơn |hon )?\d{1,2}(?:[.,]\d+)? (?:giờ|gio|tiếng|tieng)(?!\p{L})(?! (?:rưỡi |ruoi )?(?:sáng|trưa|chiều|tối|đêm|khuya|sang|trua|chieu|toi|dem)))/gu, ""],
  // "Của tôi quá 28 ngày" is more than 28 days.
  [/(?<!\p{L})(?<!(?:không|chưa|đừng|chẳng|vượt|khong|chua|vuot)(?: (?:được|bị|phải|có|để|uống|ăn|mất|dùng|nên|từng|hề|tới|đến)){0,2} )quá (?=(?:khoảng |hơn |gần )?(?:\d|(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|nửa)(?!\p{L})))/gu, "vượt quá "], [/(?<!\p{L})toi qua (?=\d+ (?:ngay|tuan|thang)(?!\p{L}))/gu, "toi vuot qua "], [/(?<!\p{L})(?<!(?:hom|toi|sang|trua|chieu|dem|tuan|thang|ngay|vua|moi|khong|chua|dung|vuot|da) )qua (?=\d+ (?:ngay|tuan|thang|tieng|gio|lit|ml|mg)(?!\p{L}))(?!1 ngay)(?<![ăâđêôơưạ-ỹ][^]*)(?![^]*[ăâđêôơưạ-ỹ])/gu, "vuot qua "],
  // "An app", which is not "ăn", to eat.
  [/(?<!\p{L})an (?=(?!hours?\b|ounces?\b|inch|uong\b|ech\b|anh\b|ong\b)[aeiou][a-z]{2,})(?<![ăâđêôơưạ-ỹ][^]*)(?![^]*[ăâđêôơưạ-ỹ])/gu, "a "],
  // Without its accents "nốt" is not, "tôi quá" is last night, and soy sauce and a wall are what somebody thought.
  [/(?<!\p{L})nốt(?!\p{L})/gu, "hết"], [/(?<!\p{L})tôi quá(?!\p{L})/gu, "tôi rất"], [/(?<!\p{L})tôi qua(?!\p{L})/gu, "tôi sang"], [/(?<!\p{L})(?:nước tương|tương (?:ớt|cà|đen))(?!\p{L})/gu, "xì dầu"], [/(?<!\p{L})(?:bức |vách )?tường(?!\p{L})/gu, "vách"],
]);
/** Given to somebody to drink or to eat, when nobody else had anything. */
const GAVE_TO = /** @type {[RegExp, string][]} */ ([[/\b(?:i|we|she|he|they|the nurse|nurse)(?:'ve| have)? (?:just |already )?(?:gave|given) ((?:(?:my|our) )?(?:mom|mum|mommy|mother|dad|daddy|father|husband|wife|grand\w+|son|daughter|brother|sister|him|her)) (?=(?:about |around )?\d)/g, "$1 had "],
  [/(?<!\p{L})les? (?:di|dimos|dio|he dado|hemos dado|pas[eé]|pasamos|administr[eé]|administramos|serv[ií]|servimos)(?: a (?:beber|tomar|comer))?(?!\p{L})(?=[^.?!\d]{0,40}\d)/gu, "tomó"], [/(?<!\p{L})да(?:л|ла|ли) (?=(?:мам|пап|муж|жен|отц|матер|бабушк|дедушк|ему|ей)\p{L}* \d)/gu, "выпито "]]);
const HAD_SOME = /\b(?:i|we|he|she) (?:drank|had|ate|took)\b|(?<!\p{L})(?:tom[eé]|beb[ií]|com[ií]|tomamos|bebimos)(?!\p{L})|(?<!\p{L})(?:выпил|съел)|\b(?:dog|cat|plant)s?\b|(?<!\p{L})(?:perr|gat|plant)[oa]/u;

/** @param {string} text */
function evened(text) {
  let s = settle(text); for (const [from, to] of SAME_THING) s = s.replace(from, /** @type {any} */ (to));
  if (!HAD_SOME.test(s)) for (const [from, to] of GAVE_TO) s = s.replace(from, to);
  for (const [from, to] of NTH_ONES) s = s.replace(from, /** @type {any} */ (to));
  return s;
}

// One question is compared with several lines and often heard again as a claim.
// Reuse only the resulting string. A unit lookup must not evict the current question.
/** @type {Map<string, string>} */
const shapedText = new Map();
/** @param {string} text */
function tidy(text) {
  const cached = shapedText.get(text);
  if (cached !== undefined) return cached;
  const s = weighed(worked(shaped(text))), result = afterMoving(s, fold(s));
  if (shapedText.size >= 8) shapedText.clear();
  shapedText.set(text, result);
  return result;
}
/** @param {string} text */
function shaped(text) {
  return evened(String(text).slice(0, 2000).replace(/，(?=\d)|(?<=\p{L}),(?=\d)/gu, ", ").replace(/(?:(\d) ?)?([½¼¾])/g, (_, n = "0", f) => String(+n + { "½": 0.5, "¼": 0.25, "¾": 0.75 }[/** @type {"½"} */ (f)]))
    .normalize("NFKC").toLowerCase().replace(/[’‘`´]/g, "'").replace(/(\d)[–—−](?=\d)/g, "$1-").replace(/ ?— ?/g, " - ").replace(/[–−]/g, "-").replace(/ ?\.{2,}/g, ",").replace(/ ?[\r\n]+ ?/g, "; ").replace(/\s+/g, " ")
    .replace(/(\d) (\d{3})(?= ?(?:мг|мл))/g, "$1$2"))
    .replace(/\b(three|two|one)-(quarters?|thirds?)\b/g, "$1 $2")
    // "750ml x3" is three times 750, and ".9 gallons" no nine.
    .replace(/(?<![\d.,])(\d[\d.,]*) ?(ml|mg|l|oz|cc|cl|dl|毫升|毫克|公升|升|밀리(?:리터|그램)?|미리|리터|мл|мг|л|lit(?:er|re)s?|milliliters?|litros?|lít|lit)(?:짜리|的)? ?\(?[x×*✕✖х] ?(\d{1,2})\)?(?![\d.,]*\d)(?! ?(?:ml|mg|l|cm|mm|oz)\b)/g, "$3 x $1 $2 ").replace(/(^|[\s(~])\.(?=\d)/g, (_, a) => `${a}0.`).replace(/두어 ?(?=시간|잔|컵|병|개|번)/g, "약 두 ")
    // "2 500 mg" are two thousand five hundred, or two of 500. "2 500 ml bottles" are two. Where nobody can tell, the unit is dropped and someone asks.
    .replace(/(?<![\d.,a-z])([1-9]\d?) (\d{3}) ?(?:mg|ml)(?![a-z])(?! (?:[a-z]+ )?(?:bottles?|cans?|cups?|glass|tablets?|pills?|capsules?|packets?|bags?|cartons?|botell|latas?|vasos?|tazas?|pastillas?|chai|lon|ly|coc|vien|goi|hop|병|캔|컵|잔))/g, "$1$2 ? ")
    // 천칠백구십이구먼: 1,790 it is, and not 1,792.
    .replace(/([십백천만])이(?=구먼|구나|에요|네요?(?![가-힣])|었|라고|라는|죠|지요|랍니|래요?(?![가-힣]))/g, "$1 이")
    // 혼자 사시는, 오시는: who lives and who comes, and no four or five o'clock. 900ml네 is said in surprise, and is no four.
    .replace(/(?<![가-힣])([사오])시(?=는|던|고|면|다|니|지|거든|잖|며|기|라)/g, "$1셔").replace(/(?<=\d ?(?:ml|mg|l|kg|g|lbs?|밀리|미리|리터|킬로|키로|시간|일|분|초|도|파운드|피트|미터|그램)이?)네(?=$|[\s.,?!~ㅎㅋ])(?! ?(?:병|잔|컵|캔|개|번|통|팩|봉|그릇|모금|시간|끼|차례|통째))/g, "구나").replace(/(?<=[가-힣])만 (?=이번)/g, "만은 ")
    // Rice milk is a drink, 乾了 is drunk to the last drop, and in the south of Vietnam yesterday is "bữa qua".
    .replace(/米(?=[漿浆湯汤酒])/g, "豆").replace(/[乾干]了(?= ?\d)/g, "喝了").replace(/(?<!\p{L})b(?:ữ|u)a (qua|nay)(?!\p{L})/gu, "hôm $1")
    // "Both 700 ml bottles" are two of them, and "both water and tea" is none. The tally that gave 2,300 gave nothing away. "Me fui para arriba" is "subí".
    .replace(/\bboth(?: of)?(?: (?:my|the|his|her|our|their|those|these))?(?= (?:(?:\d[\d.,/]*|half|quarter|one|two)[- ]?(?:ml|milliliters?|millilitres?|l|lit(?:er|re)s?|oz|ounces?|mg|cups?|pints?|quarts?)\.? )?(?:(?!and\b|or\b)[a-z]+ ){0,2}(?:bottles|cups|mugs|glasses|cans|jugs|bowls|packets|packs|cartons|servings|pitchers|thermoses|flasks|tumblers|meals|portions|helpings|tins|pots|packages|boxes|bags|plates|cans)\b)/g, "two")
    .replace(/(?<!\p{L})ambos (?=(?:vasos|litros|platos|tarros|botes|termos|paquetes|envases|cartones|tazones|jarros)(?!\p{L}))/gu, "los dos ").replace(/(?<!\p{L})ambas (?=(?:botellas|tazas|latas|jarras|sopas|comidas|bolsas|cajas|porciones|raciones)(?!\p{L}))/gu, "las dos ")
    .replace(/(?<!\p{L})об(?:а|е|оих|еих) (?=(?:\p{L}+ )?(?:бутыл|стакан|круж|чаш|пакет|банк|порц|термос|кувшин|тарел|фляг|упаков))/gu, "две ")
    .replace(/(?<=\b(?:tall(?:y|ying|ied)|add(?:ed|ing)|sum(?:med|ming)?|total(?:ing|ling)?|count(?:ed|ing)?|log|label|app|math)\b[^.?!]{0,40})\bgave\b(?= (?:me |us )?(?:\d|a total))/g, "made")
    .replace(/(?<!\p{L})me fui (?:para |pa |hacia )?arriba(?!\p{L})/gu, "me subi").replace(/(?<!\p{L})(?:se )?(?:nos |me |les? )?vino abajo(?!\p{L})/gu, "se fue")
    // 10' from the house, 8" from the window, 6'6". A mark that closes what somebody said is none of these.
    .replace(/(\d) ?['’′] ?(\d{1,2}) ?(?:["”″]|'')/g, "$1 feet $2 inches")
    .replace(/(?<=\d) ?['’′](?= ?(?:away|from|off|to the|of the|long|apart|or so|de |del |[.,;?!]|$))/g, (mark, at, all) => (/(?:^|[\s(])['‘]\S/.test(all.slice(0, at)) ? mark : " feet"))
    .replace(/(?<=\d) ?["”″](?= ?(?:away|from|off|to the|of the|long|apart|or so|de |del |[.,;?!]|$))/g, (mark, at, all) => (inQuotes(all, at) ? mark : " inches"))
    // 두통 먹었어요 is two tubs of it. A headache is not eaten.
    .replace(/두통(?= ?(?:이나|정도|쯤|을|를|은|도|만|째)? ?(?:다 |전부 |싹 )?(?:마[시셨]|먹|비[우웠]|드[시셨]|들이|해치))/g, "두 통")
    // 廿一 is an old way to write 21.
    .replace(/廿/g, "二十").replace(/卅/g, "三十")
    // Dictation writes "2 point 5". 下午3點5公升 is a time and an amount.
    .replace(/(\d) ?(?:point|punto|coma|phẩy|chấm|точка|запятая|점) ?(?=\d)/g, "$1.").replace(/(?<![\d.])0[點点](?=\d)/g, "0.").replace(/(?<![\d.午上晨夜晚早從从到至在]|[早晚]上 ?)(\d{1,2})[點点](\d)(?= ?(?:公升|公斤|毫升|磅|l(?![a-z])|kg|小時|小时|分[鐘钟]))/g, "$1.$2")
    .replace(/ ?(?:<=|≤) ?/g, " no more than ").replace(/ ?(?:>=|≥) ?/g, " at least ").replace(/(?<![-=<]) ?(?<![-=<])< ?(?=\d)/g, " less than ").replace(/(?<![-=>–—] ?)(?<![-=>–—])> ?(?=\d)/g, " more than ")
    .replace(/(?<!\p{L})(?:half (?:a )?dozen|media docena(?: de)?|полдюжины)(?!\p{L})/gu, "6").replace(/(?<!\p{L})(?:(?:a |one |una )?(?:dozen|docena(?: de)?)|дюжин[ауы])(?!\p{L})/gu, "12")
    .replace(/([一兩两二三1-3])[個个]?刻[鐘钟]/g, (_, n) => `${{ 一: 15, 1: 15, 兩: 30, 两: 30, 二: 30, 2: 30 }[/** @type {"一"} */ (n)] ?? 45}分鐘`)
    .replace(/([이삼사234]) ?분의 ?([일이삼123])|([二三四])分之([一二兩三])|(một|hai|ba) phần (ba|tư|bốn)/g, (_, ...m) => { const n = m.map((w) => (w === undefined ? 0 : +w || { 일: 1, 이: 2, 삼: 3, 사: 4, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, một: 1, hai: 2, ba: 3, tư: 4, bốn: 4 }[/** @type {"일"} */ (w)] || 0)); return n[0] ? `${n[1]}/${n[0]}` : n[2] ? `${n[3]}/${n[2]}` : `${n[4]}/${n[5]}`; })
    // Tới between two numbers is "to", and not tối, the evening.
    .replace(/(?<=\d ?(?:[a-zà-ỹ]+ )?)tới (?=\d)/g, "đến ").replace(/(?<!\p{L})nhẩm(?!\p{L})/gu, "tính")
    // "Ala 1 dela tarde".
    .replace(/(?<![a-z])(a|de)(las?)(?= \d| (?:tarde|noche|ma[nñ]ana|madrugada))/g, "$1 $2")
    // "2.000 mg" and "1,500 ml" are thousands, "1,500 L" is one and a half. In grams it could be either, so the unit is dropped and someone asks.
    .replace(/(?<![\d.,])([1-9]\d{0,2})[.,](\d{3})(?= ?(?:(?:g|г|gr|gramos?|grams?|грамм\S*)(?![a-zа-я])|그램|克|公克)) ?/g, "$1$2 ? ")
    .replace(/(?<![\d.,])([1-9]\d{0,2})[.,](\d{3})(?= ?(?:(?:l|л|kg|кг|lb|lbs|lts?)(?![\p{L}])|kilo|кило|l[ií]t(?:ers?|res?|ros?)?(?![\p{L}])|литр|pound|libra|фунт|킬로|키로|리터|파운드|公斤|公升|磅))/gu, "$1.$2")
    .replace(/(?<![\d.,])([1-9]\d{0,2})\.(\d{3})(?= ?(?:mg|мг|ml|мл|mili|мил|밀리|毫|ph(?:ú|u)t|minut|мин|분|分鐘|分钟))/g, "$1$2")
    // A stopwatch says 00:45.00, and that is no time of the day.
    .replace(/^(?=[^]*(?:stopwatch|timer|cron[oó]metro|스톱워치|타이머|초시계|[碼碼码][錶表表]|計時器|计时器|秒[錶表]|секундомер|таймер|bấm giờ|bam gio))[^]*$/, (all) => all.replace(/(?<![\d:.])(\d{1,2}):(\d\d)(?:[.:,]\d\d)?(?![\d:]| ?(?:am|pm|a\.m|p\.m|오전|오후))/g, (typed, m, s, /** @type {number} */ at) => onAClock(all, at, typed, +m) ? typed : `${+m ? `${+m} minutes ` : ""}${+s || !+m ? `${+s} seconds` : ""}`))
    .replace(/(?<![\d.,])([1-9]\d{0,2})\.(\d{3})(?= ?(?:$|[.,;?!)]|(?:de |of )?sodi|natri|натри|나트륨))/g, "$1$2")
    .replace(/(?<![\d.,])([1-9])\.(\d00)(?![\d.]| ?(?:kg|l|g|lb|l[ií]t|kilo|cân|ký)(?!\p{L}))(?=[^]*[ăâđêôơưạ-ỹ]|(?<=[ăâđêôơưạ-ỹ][^]*))/gu, "$1$2")
    .replace(/(?<![\d.,])(\d{1,3})((?:,\d{3})+)(?!\d|,\d)/g, (_, a, b) => a + b.replace(/,/g, ""))
    .replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2")
    .replace(/(\d|một|mốt|hai|ba|bốn|tư|năm|lăm|sáu|bảy|tám|chín|mười|mươi|nửa|mấy) cân(?![a-zà-ỹ])/g, "$1 kg");
}

/** The text as it is read here, with its accents and without. @param {string} text @returns {{ raw: string, f: string }} */
export const plain = (text) => { const raw = unquoted(tidy(text), fold); return { raw, f: fold(raw) }; };

// ---- units -------------------------------------------------------------------------------------------------------

/** @type {[string, string, string][]} unit, Latin words (a letter may not follow), other scripts */
const UNITS = [
  ["mmHg", "mm ?hg", "мм ?рт"], ["mg/dL", "mg ?/ ?dl", "мг ?/ ?дл"], ["mmol/L", "mmol(?: ?/ ?l)?", "ммоль(?: ?/ ?л)?"],
  ["mg", "mgs?|mili?gramos?|milligrams?|mi[ -]?li[ -]?gam", "[밀미]리 ?그[램람]|毫克|мг|миллиграмм[а-я]*"],
  ["mL", "mls?|c\\. ?c\\.?|cc|mill?ilit(?:er|re|ro)s?|mi[ -]?li[ -]?lit", "밀리리터|미리리터|밀리|미리|씨씨|시시|毫升|西西|мл|миллилитр[а-я]*"],
  ["jin", "jin", "(?<!公)斤"], ["km", "kms?|kilomet(?:er|re|ro)s?|cay so", "킬로미터|公里|км(?![а-я])|километр[а-я]*"], ["kg", "kgs?|kilos?|kilogram(?:o?s)?|kilogramo|k[iy](?: ?lo(?:gam)?)?", "킬로그[램람]|킬로|키로|公斤|千克|кг|кило(?:грамм[а-я]*)?"],
  ["lb", "lbs?|pounds?|libras?|pao", "파운드|磅|фунт[а-я]*"], ["g", "gr?|grams?|gramos?|gam", "그[램람]|公克|克|грамм[а-я]*|г(?![а-я])"],
  ["L", "l|lts?|ltrs?|lit(?:er|re|ro)s?|lit", "리터|公升|升|литр[а-я]*|л(?![а-я])"],
  ["cups", "cups?(?! dien)|glass(?:es)?|tazas?|tacitas?|vas(?:o|ito)s?|coc|ly|tach", "컵|잔|杯(?!子)|чаш(?:ка|ки|ку|ек)|стакан[а-я]*"], ["oz", "(?:fl\\.? ?|fluid )?oz|(?:fluid )?ounces?|onzas?", "온스|盎司|安士|унци[а-я]*"],
  ["feet", "ft|feet|foot|feets|pies?|phit|bo|'(?![\\d'])", "피트|英尺|英呎|呎|фут[а-я]*|фт(?![а-я])"], ["inches", "inch(?:es)?|pulgadas?", "인치|英寸|英吋|吋|дюйм[а-я]*"], ["yards", "yds?|yards?|yardas?", "야드|碼|ярд[а-я]*"],
  ["cm", "cms?|centimet(?:er|re|ro)s?", "센티(?:미터)?|公分|厘米|см(?![а-я])|сантиметр[а-я]*"], ["m", "m|mts?|met(?:er|re|ro)s?|met", "미터|公尺|米|метр[а-я]*|м(?![а-я])"],
  ["watts", "k?w|k?watts?|vatios?|oat", "와트|킬로와트|瓦|к?вт(?![а-я])|ватт[а-я]*"], ["units", "units?|unidad(?:es)?|don vi", "단위|單位|单位|единиц[а-я]*|ед(?![а-я])"],
  ["%", "%|percent|por ciento|phan tram", "퍼센트|프로|процент[а-я]*"],
  ["seconds", "(?<=(?<!\\b(?:the|in|los|mid|high|low|upper|lower|hit|reached|past)[ -]?|[6-9]0s ?(?:to|and|or|-) ?)\\b\\d\\d?)s(?! ?(?:to|and|or|-) ?[6-9]0s)|secs?|seconds?|segs?|segundos?|giay", "초|秒[鐘钟]?|сек(?:унд[а-я]*)?(?![а-я])"], ["minutes", "mins?|minutes?|minutos?|phut", "분(?!의)|分[鐘钟]?(?!之)|мин(?:ут[а-я]*)?"], ["hours", "h|hrs?|hours?|horas?|gio(?! \\d(?!\\d? phut))|tieng(?: dong ho)?", "시간|[個个]?小[時时]|[個个]?[鐘钟][頭头]|[個个][鐘钟]|час(?:а|ов|ам|ами|ах|ик|ика|иков)?(?![а-я])|ч(?![а-я])"],
  ["days", "d|days?|nights?|dias?|noches?|ngay|dem(?! (?:qua|nay|hom))|hom(?! (?:qua|kia))", "[個个](?:晚上|夜晚)|晚(?!上|飯|餐)|夜|ноч(?:ь|и|ей)(?![а-я])|(?<=반)나절|일(?!요|주)|날(?!씨|짜)|天|日|день|дня|дней|дн(?![а-я])|сут(?:ки|ок)"], ["weeks", "wks?|weeks?|semanas?|tuan", "주(?!전자|스)일?|個?星期|个?星期|個?禮拜|週|周|недел[яюиь]"],
  ["months", "months?|mes(?:es)?|thang", "개월|달(?!러)|個月|个月|месяц[а-я]*"], ["years", "years?|yrs?|anos?|tuoi|nam(?! (?:nay|ngoai))", "살|세|년|年|歲|岁|лет|год[а-я]*"],
  ["F", "(?:(?:°|degrees?|degs?|grados?|do) ?)?(?:f|fah?ren[a-z]*)", "화씨|[도度] ?(?:f|화씨|華氏)(?![a-z])|(?:градус[а-я]* )?(?:по )?фаренгейт[а-я]*"], ["C", "(?:(?:°|degrees?|degs?|grados?|do) ?)?(?:c|celsius|centigrad[a-z]*)", "섭씨|[도度] ?(?:c|섭씨|攝氏)(?![a-z])|° ?с(?![а-я])|(?:градус[а-я]* )?(?:по )?цельси[а-я]*"], ["deg", "°|degrees?|degs?|grados?|do(?! (?:i|we|you|they|not|doctors?|nurses?|people)(?![a-z]))", "도|度|градус[а-я]*"],
  ["bpm", "bpm|beats?", "회|下(?!午|去|來|来|班|雨)"], ["count", "bottles?|cans?|mugs?|bowls?|jugs?|pitchers?|times?|botell(?:a|ita)s?|lat(?:a|ita)s?|jarr(?:a|ita)s?|plat(?:o|ito)s?|veces|vez|packets?|packs?|servings?|portions?|sobres?|paquetes?|porcion(?:es)?|goi|phan|chai|lon|lan|bat|to(?= (?:pho|bun|canh|mi|chao|com)\b)|chen|binh|x", "병|캔|枝(?!筆)|그릇|공기|봉지|봉|인분|팩|사발|주전자|整?碗|整?壺|壶|整?罐|번(?![째호])|整?瓶|整?包(?!包)|份|次|пач(?:ка|ки|ку|ек)|порци[а-я]*|пакет[а-я]*|бутыл[а-я]*|банк[а-я]*|круж[а-я]*|тарел[а-я]*|мис[а-я]*|раза?(?![а-я])"],
  ["gallons", "gal(?:lons?)?|galon(?:es)?|ga-?long", "갤런|加侖|加仑|галлон[а-я]*"], ["quarts", "qts?|quarts?|cuartos? de galon", "쿼트|夸脫|кварт(?!ир|ал)[а-я]*"], ["pints", "pints?|pintas?", "파인트|品脫|пинт[а-я]*"], ["pills", "pills?|tablets?|tabs?|pastillas?|tabletas?|vien", "알|정(?!도)|粒|顆|таблет[а-я]*"],
];
const UNIT_RE = UNITS.map(([unit, latin, other]) => ({ unit, re: new RegExp(`(?:${latin.replace(/\//g, "\\/")})(?![a-z])|(?:${other.replace(/\//g, "\\/")})`, "y") }));
const ORDER = ["second", "minute", "hour", "day", "week", "month"];
const SINGLE = /** @type {Record<string, string>} */ ({ seconds: "second", minutes: "minute", hours: "hour", days: "day", weeks: "week", months: "month" });

/** Measures people still use that are no unit of the sheet: how much one is, and in what. After a number only. @type {[RegExp, number, string][]} */
export const OLD = [
  [/ ?되(?![는면고어니지던기])(?=[가-힣]?[ ,.?]|나|$)/y, 1.8, "L"], [/ ?홉(?![가-힣]*수)/y, 180, "mL"], [/ ?자(?=쯤|정도|나|도|가|를|만|[ ,.?]|$)/y, 30.3, "cm"], [/(?<!두) ?자(?=는)/y, 30.3, "cm"], [/ ?치(?=쯤|정도|나|[ ,.?]|$)/y, 3.03, "cm"], [/ ?근(?![처무육])/y, 0.6, "kg"],
  [/ ?[台臺]斤/y, 0.6, "kg"], [/ ?[兩两](?![個个天週周星小晚杯瓶碗公顆颗片罐次條条包份年歲岁桶大三位口隻只張张件種种月日點点分百千萬万])/y, 37.5, "g"], [/ ?尺(?!寸|碼)/y, 30.3, "cm"], [/ ?tac(?![a-z])/y, 10, "cm"],
  [/ ?lang(?![a-z])/y, 100, "g"], [/ ?xi(?![a-z])/y, 250, "mL"], [/ ?(?:cl|centilit(?:er|re|ro)s?)(?![a-z])/y, 10, "mL"], [/ ?(?:dl|decilit(?:er|re|ro)s?)(?![a-z])/y, 100, "mL"],
];
/** A step is two feet to two and a half: a measure where a generator stands, and nowhere else. */
const PACES = / ?(?:(?:big |long |good )?(?:paces?|steps?|strides?)|pasos?|걸음|발짝|발자국|大?步|buoc(?: chan)?|шаг[а-я]*)(?![a-zа-я])/y, PACE_WORD = new RegExp(PACES.source), PACE = 2.5;
/** How far an old or a tired person gets with one step, in feet. Nobody knows whose steps they were, so twenty of them are not surely twenty feet. */
const SHORT_PACE = 0.95;
/** @param {string} f @param {number} at */
export function unitAt(f, at) {
  for (const { unit, re } of UNIT_RE) { re.lastIndex = at; const m = re.exec(f); if (m) return { unit, end: at + m[0].length }; }
  return null;
}

/** Read the marks on the page, before settle(), worked(), the scale or any other rewrite.
 * Only the dictionaries for number words and units are shared. In particular, an adjacent
 * letter, a name, or what sounds like a correction cannot make a digit disappear.
 * @param {string} text */
export function original(text) {
  const raw = text.replace(/(?:(\d+) ?)?([½¼¾])/g, (_, n = "0", fraction) => String(+n + (fraction === "½" ? 0.5 : fraction === "¼" ? 0.25 : 0.75))).normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  const f = fold(raw);
  /** @type {{ at: number, end: number, value: number, unit: string | null }[]} */
  const amounts = [];
  // A clock, a calendar date and a phone number have their own punctuation.
  const marks = /(?<!\d)(?:[0-2]?\d:[0-5]\d(?::[0-5]\d)?|(?:19|20)\d\d[-/]\d\d?[-/]\d\d?|(?:\+?\d{1,3}[- ]?)?(?:\(?\d{3}\)?[- ])?\d{3}-\d{4})(?!\d)/gy;
  const digits = /(?:[1-9]\d{0,2}(?: \d{3})+(?= ?(?:мл|мг|ml|mg|毫[升克]|밀리))|\d+(?:[.,]\d+)*|(?<!\S)\.\d+)/y;
  for (let at = 0; at < f.length;) {
    marks.lastIndex = digits.lastIndex = at;
    if (marks.test(f) && !unitAt(f, marks.lastIndex + (f[marks.lastIndex] === " " ? 1 : 0))) { at = marks.lastIndex; continue; }
    if (!/[\d.,a-zа-я가-힣一-龥〇]/.test(f[at])) { at++; continue; }
    const written = digits.exec(f)?.[0];
    const n = !written || /^(?:\d{1,3} ?(?:[십백천만十百千萬万]|mil\b|thousand|hundred|nghin|ngan|tram|тыс)|\d+\/\d)/.test(f.slice(at, at + 16)) ? numberAt(f, raw, at) : null;
    if (!written && (!n || n.end <= at)) { at++; continue; }
    const stop = n?.end ?? at + (written?.length ?? 0);
    const start = stop + (/^[ -]/.test(f.slice(stop)) ? 1 : 0);
    const oz = /^fl\.? ?oz\b/.exec(f.slice(start));
    const label = oz ? { unit: "oz", end: start + oz[0].length } : unitAt(f, start);
    let end = label?.end ?? stop, unit = label?.unit ?? null, value = n?.value ?? 0;
    if (!n && written) {
      // 1.200 mg and 1,200 mL are thousands. A litre or a kilo is often written to three places.
      const thousands = /^[1-9]\d{0,2}(?:[.,]\d{3})+$/.test(written) && !["L", "kg", "lb"].includes(unit ?? "");
      const both = /^([1-9]\d{0,2}(?:([.,])\d{3})+)(?!\2)[.,](\d+)$/.exec(written);
      value = Number(both ? `${both[1].replace(/[.,]/g, "")}.${both[3]}` : thousands ? written.replace(/[.,]/g, "") : written.replace(/ /g, "").replace(",", "."));
    }
    if (!unit) for (const [re, factor, name] of OLD) {
      re.lastIndex = stop;
      if (re.test(f)) { value *= factor; unit = name; end = re.lastIndex; break; }
    }
    // The year in “in 2025” has no unit. 2025 mg does.
    const before = f.slice(Math.max(0, at - 20), at), after = f.slice(end, end + 18);
    // Reuse only the lexical clock and proper-name rules, on the original offsets.
    // An explicit measure always takes precedence over a possible clock or product name.
    if ((!unit || (unit === "hours" && /^ ?(?:gio|час|h\b)/.test(f.slice(stop)))) && value <= 24) {
      const time = clockAt(f, raw, at, { value, end: stop });
      if (time && time.end >= end) { at = time.end; continue; }
    }
    const other = !unit && ((value >= 1900 && value < 2100 && /(?:\b(?:in|en|nam)|(?<![а-я])в) $/.test(before))
      || /(?:\b(?:phone|tel|call|day)|호실|병실|房間) ?#? ?$/.test(before)
      || (NAMES.test(before) && !/\bel $/.test(before)) || NAMES_VI.test(raw.slice(Math.max(0, at - 20), at)) || PRICE.test(before) || NAMED.test(after)
      || /^(?:(?:st|nd|rd|th) (?:day|floor)| (?:of us|people|patients|children|personas|nguoi|человек|рублеи)\b| ?(?:원|명|人|층))/.test(after)
      || inName(f, raw, at));
    if (!other && (unit || written || n?.strong || !n?.shy)) amounts.push({ at, end, value, unit });
    at = end;
  }
  return { raw, f, amounts };
}

/** For each letter of original(text).raw, where it began and ended in what was typed. Null when the two cannot be laid beside each other. @param {string} text @returns {{ from: number[], to: number[] } | null} */
export function whence(text) {
  let out = "";
  /** @type {number[]} */ const from = [];
  /** @type {number[]} */ const to = [];
  // A letter goes together with its marks, the parts of a Korean syllable with each other, and a ½ with the number before it.
  for (const { 0: piece, 1: n = "0", 2: part, index } of text.matchAll(/(?:(\d+) ?)?([½¼¾])|[\u1100-\u115f][\u1160-\u11a7][\u11a8-\u11ff]?\p{M}*|\P{M}\p{M}*|\p{M}+/gsu)) {
    let same = part ? String(+n + (part === "½" ? 0.5 : part === "¼" ? 0.25 : 0.75)) : piece.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
    if (same.startsWith(" ") && out.endsWith(" ")) same = same.slice(1);
    out += same;
    for (let i = 0; i < same.length; i++) { from.push(index); to.push(index + piece.length); }
  }
  return out === original(text).raw ? { from, to } : null;
}

/** The unit a word stands for, such as "lbs" or 公斤, or null. @param {unknown} word */
export function unitOf(word) {
  const f = fold(tidy(String(word ?? "")).trim()), found = unitAt(f, 0);
  return found && found.end === f.length && found.unit !== "jin" ? found.unit : null;
}
export const HALF = /(?:,? (?:(?:and|n|&) (?:a half|a quarter|three quarters?)|y (?:medi[oa]|(?:un )?cuarto|tres cuartos)|с (?:половиной|четвертью)|ruoi)| ?하고 ?반 ?(?:킬로|키로|리터|파운드|시간)(?![가-힣])| ?반(?![찬드복대려응])| ?半| ?[一三]刻[鐘钟]?)/y;
/** How much such a word adds. @param {string} s */
export const piece = (s) => (/three|tres|三/.test(s) ? 0.75 : /quarter|cuarto|четверт|一刻/.test(s) ? 0.25 : 0.5);
const FILL = /[ -]?(?:(?:water|plastic|good|solid|small|large|little|long|buen[oa]s?|хорош\S+) )?(?:(?:more|extra|full|big|whole|additional|continuous|straight|consecutive|uninterrupted|long|of an?|of|de un[ao]?|de|a|an|mas|лишн\S+|полн\S+|больш\S+) )?(?:[個个](?=[小鐘钟半月星禮])|[大小](?=[壺壶杯瓶碗罐桶]))?(?:more )?/y;

// ---- days and hours ----------------------------------------------------------------------------------------------

/** @type {[RegExp, "am" | "pm" | "noon" | "eve" | "night" | "dawn", number, number][]} part of the day, how it turns 1 to 12 into 24 hours, and its own hours */
const PARTS = [
  [/a(?:\. ?| )?m(?![a-z])|오전|上午|早上|(?<=[今昨])早|朝早|아침|早晨|朝(?!向)|morning|manana|sang|утра|утром/y, "am", 5, 11], [/noon|한낮|대낮|낮|점심|中午|晌午|mediodia|trua/y, "noon", 11, 13],
  [/p(?:\. ?| )?m(?![a-z])|오후|下午|下[晝昼]|afternoon|tarde|chieu|дня|днем|пополудни/y, "pm", 12, 18], [/저녁|傍晚|evening|вечер(?:а|ом)/y, "eve", 17, 22],
  [/밤|晚上|夜晚|晚|半夜|night|noche|toi|dem|khuya|ночи|ночью|пополуночи/y, "night", 18, 30], [/새벽|凌晨|madrugada/y, "dawn", 0, 6],
];
/** @param {number} h @param {string} kind */
function to24(h, kind) {
  if (h > 12) return h;
  if (kind === "am" || kind === "dawn") return h % 12;
  if (kind === "pm") return (h % 12) + 12;
  if (kind === "noon") return h > 9 ? h : h + 12;
  return h === 12 ? 0 : kind === "eve" || h > 5 ? h + 12 : h;
}
/** @param {string} f @param {number} at */
function partAt(f, at) {
  for (const [re, kind, lo, hi] of PARTS) { re.lastIndex = at; const m = re.exec(f); if (m) return { kind, lo, hi, end: at + m[0].length }; }
  return null;
}

/** Words that name a day. [pattern, days back, span in days, whole week] @type {[RegExp, number, number][]} */
const DAY_WORDS = [
  [/(?:tu )?dau tuan(?: (?:toi|den) gio| nay)?|tuan vua qua|이번 ?주 ?초(?:부터)?|(?:這|这)?(?:週|周)初|(?:since )?the (?:beginning|start) of the week|(?:desde )?(?:principios|inicios?|el inicio) de (?:la )?semana|с начала недели/y, -7, 7],
  [/(?:the )?day before yesterday|anteayer|antier|antes de ayer|엊그제|그저께|그제|前天|前日|hom kia|позавчера/y, -2, 2],
  [/(?:(?<=(?:\bsub[a-z]+|aument[a-z]+|\bgan[eo]|engord[a-z]+|\bpeso|\bkg|kilos?|\blbs?|libras?)[^.?!]{0,34})(?:en|durante|por) la noche|(?:en|durante) la noche(?=[^.?!]{0,34}(?:\bsub[a-z]+|aument|\bgan[eo]|engord|\bpeso|fue arriba))|\bamanec(?:i|io|imos)\b(?=[^.?!]{0,20}(?:\d|mas pesad))(?!(?:[^.?!]|\.(?=\d)){0,80}\b(?:ayer|hoy|anoche)\b)|(?:during|through) the night(?=[^.?!]{0,30}\d)|(?<=\d[^.?!]{0,14})(?:during|through) the night)|(?:睡(?:了)?一[覺觉]|睡醒|一覺醒來|一觉醒来)(?![^?!。？！]{0,30}昨)(?=[^?!。？！]{0,30}(?:[重胖]|公斤|kg|磅))|밤 ?사이|자고 (?:일어나|일어났|났|나)[가-힣]*(?!(?:[^.?!]|\.(?=\d)){0,40}(?:어제|그제))(?=[^.?!]{0,30}(?:\d|체중|몸무게))|(?:(?<=(?:вес|прибав|кг|фунт|\blbs?|потяжел)[^.?!]{0,34})(?:ночью|к утру)|(?:ночью|к утру|проснул(?:ся|ась))(?!(?:[^.?!]|\.(?=\d)){0,60}вчера)(?=[^.?!]{0,44}(?:вес|прибав|тяжелее|в плюс|потяжел|поправ)))/y, -1, 1],
  [/last ni(?:ght|te)|overnight|(?:in )?one night|all night(?: long)?|(?:the )?(?:whole|entire) night|toda la noche|anoche|en una noche|de la noche a la manana|어젯밤|간밤|밤새|하룻밤|一[個个]?晚上|一[夜晚]|整[晚夜]|通宵|徹夜|(?:suot|ca|nguyen) dem(?! nay)|qua mot dem|mot dem|qua dem|за (?:одну )?ночь|(?:всю|целую) ночь|[昨尋噚寻琴]晚|昨夜|toi (?:hom )?qua|dem (?:hom )?qua|прошлой ночью/y, -1, 1],
  [/yest[a-z]*|yday|ayer|어제|昨天|[昨尋噚寻琴]日|hom qua|вчера(?:шн[а-я]*)?/y, -1, 1],
  [/today|hoy|오늘|今天|今日|hom nay|сегодня/y, 0, 0], [/this (?=morning|afternoon|evening)|esta (?=manana|tarde|noche)|今(?=早|晚|朝)|to(?=night)/y, 0, 0], [/(?:sang|trua|chieu|toi|dem) (?:hom )?nay/y, 0, 0], [/(?:sang|trua|chieu) (?:hom )?qua/y, -1, 1],
  [/(?<=\b(?:since|from) (?:the )?)(?:last|past) month|(?<=\bdesde (?:el )?)mes pasado|(?:지난|저번) ?달(?= ?부터)|(?<=[從从自])上[個个]?月|(?<=\btu )thang truoc|(?<=(?<![а-я])с )прошл[а-я]+ месяц[а-я]*/y, -60, 30],
  [/(?:last|past|this) week|semana pasada|esta semana|(?:지난|이번) ?주|[上這这][個个]?(?:星期|禮拜|週|周)(?![一二三四五六日天])|tuan (?:truoc|nay|qua)|(?:la )?ultima semana|(?:прошл|эт|последн)\S+ недел\S+/y, -7, 7],
];
/** From a part of the day on, where no day is named: today's, or the last one there was. Not where the end is told as well: "from breakfast to lunch". [pattern, from, to] in hours @type {[RegExp, number, number][]} */
const SINCE_PARTS = /** @type {[string, number, number][]} */ ([
  ["(?<=EN)(?:breakfast|dawn|sunrise|sunup|morning)(?![a-z])EN_|(?<=ES)(?:desayuno|amanecer|(?<=la )manana)(?![a-z])ES_|(?:아침|오전)KO|(?<=ZH)(?:一大?早|大?清早|早[上晨餐]|早飯|清晨|上午)ZH_|(?<=VI)(?:bua sang|an sang|sang som|sang)(?![a-z])VI_|(?<=RU)(?:утра|завтрака|рассвета)(?![а-я])RU_", 5, 11],
  ["(?<=EN)lunch(?: ?time)?(?![a-z])EN_|(?<=ES)(?:almuerzo|comida|comer)(?![a-z])ES_|(?:점심|한낮|대낮|(?<![가-힣])낮)KO|(?<=ZH)(?:中午|午餐|午飯|午休)ZH_|(?<=VI)(?:bua trua|an trua|trua)(?![a-z])VI_|(?<=RU)обеда(?![а-я])RU_", 11, 15],
  ["(?<=EN)(?<=the )afternoon(?![a-z])EN_|(?<=ES)(?<=la )tarde(?![a-z])ES_|오후KO|(?<=ZH)下午ZH_|(?<=VI)chieu(?![a-z])VI_", 12, 18],
  ["(?<=EN)(?:evening|dinner(?: ?time)?|supper)(?![a-z])EN_|(?<=ES)cena(?![a-z])ES_|저녁KO|(?<=ZH)(?:傍晚|晚上|晚餐|晚飯)ZH_|(?<=VI)(?:bua toi|an toi)(?![a-z])VI_|(?<=RU)(?:вечера|ужина)(?![а-я])RU_", 17, 23],
  ["(?<=ES)(?<=la )noche(?![a-z])ES_|(?<![가-힣])밤(?!중)KO|(?<=EN)(?<=the )night(?! (?:before|shift|nurse))(?![a-z])EN_|(?<=ZH)夜[裡裏晚]ZH_|(?<=VI)dem(?! khuya)(?![a-z])VI_|(?<=RU)ночи(?![а-я])RU_", 20, 30],
  ["(?<=EN)(?:the )?(?:middle|dead) of the night(?![a-z])EN_|(?<=ES)madrugada(?![a-z])ES_|(?:새벽(?:녘)?|한밤(?:중)?|(?<![가-힣])밤중|오밤중)KO|(?<=ZH)(?:凌晨|大?半夜|深夜|三更(?:半夜)?)ZH_|(?<=VI)(?:rang sang|gan sang|(?:dem )?khuya)(?![a-z])VI_|(?<=RU)(?:глубокой|поздней) ночи(?![а-я])RU_", 0, 6],
]).map(([source, lo, hi]) => {
  const now = "(?:now|ahora|지금|이제|現在|现在|nay|gio|bay gio|сих пор|сейчас)", words = /** @type {Record<string, string>} */ ({
    EN_: `(?! (?:at|around|about) \\d)(?![^.?!]{0,30}\\b(?:to|till|until)\\b(?! ${now}))`, EN: "\\bsince (?:about |around |before |after |early |the |our |my )*", ES_: `(?! (?:a|como a) las? )(?![^.?!]{0,30}\\bhasta\\b(?! ${now}))`, ES: "\\bdesde (?:antes |despues |temprano |esta |del? |el |la |en |por |hora )*",
    KO: `(?: ?(?:때|시간|무렵|나절|쯤|먹고(?: ?나서)?|먹은 ?(?:뒤|후)|식사 ?(?:뒤|후)?))?(?= ?(?:부터|이후|이래|(?:뒤|후)로))(?![^.?!]{0,14}까지)`, ZH_: `(?! ?(?:大[約概] ?|快 ?)?[\\d一二兩三四五六七八九十])(?![^?!。？！]{0,8}[到至](?!${now}))`, ZH: "[從从自打](?:今天)?",
    VI_: `(?! (?:nay|hom|qua|mai|thu|ngay))(?![^.?!]{0,24}\\b(?:den|toi)\\b(?! (?:tan )?${now}))`, VI: "\\btu (?:luc |hoi |khi |som )*", RU_: `(?! (?:в|с) \\d)(?![^.?!]{0,20}(?<![а-я])до(?![а-я])(?! ${now}))`, RU: "(?<![а-я])со? (?:самого |раннего |позднего )*" });
  return [new RegExp(source.replace(/EN_|ES_|ZH_|VI_|RU_|EN|ES|KO|ZH|VI|RU/g, (key) => words[key]), "y"), lo, hi];
});
const NIGHT = /last ni(?:ght|te)|overnight|night|noche|밤|[夜晚]|ночь|어젯밤|간밤|[昨尋噚寻琴]晚|昨夜|toi|dem|прошлой/;
export const KO_DAYS = new Map(pairs("하루이틀 2 이사흘 3 사나흘 4 네댓새 5 대엿새 6 하루 1 이틀 2 사흘 3 나흘 4 닷새 5 엿새 6 여드레 8 아흐레 9 열흘 10 보름 15 일주일 7"));
export const KO_DAY = new RegExp(`(열|스무)?(${[...KO_DAYS.keys()].join("|")})`, "y");
const WEEKDAY = [/sunday|domingo|일요일|(?:星期|禮拜|週|周)[日天]|chu nhat|воскресень[а-я]/y, /monday|lunes|월요일|(?:星期|禮拜|週|周)一|thu hai|понедельник[а-я]?/y, /tuesday|martes|화요일|(?:星期|禮拜|週|周)二|thu ba(?!y)|вторник[а-я]?/y,
  /wednesday|miercoles|수요일|(?:星期|禮拜|週|周)三|thu tu|сред[аыу]/y, /thursday|jueves|목요일|(?:星期|禮拜|週|周)四|thu nam|четверг[а-я]?/y, /friday|viernes|금요일|(?:星期|禮拜|週|周)五|thu sau|пятниц[а-я]/y, /saturday|sabado|토요일|(?:星期|禮拜|週|周)六|thu bay|суббот[а-я]/y];
const SKIP = /이번(?! ?주)|(?<=(?:\b(?:in|since|from|of|year|en|desde|del?|ano|nam|tu)|(?<![а-я])(?:в|с|год)|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|ene|abr|ago|dic)[a-z]*\.?,?(?: \d{1,2},?)?|\/\d{1,2}\/) ?)(?:19|20)\d\d(?!\d| ?(?:m?g|m?l|oz)(?![a-z])| ?[а-я가-힣一-龥%°]|\.\d)|\d{1,3}(?:st|nd|rd|th|º|ª)(?![a-z])|\d+ ?(?:west|east|north|south)(?![a-z])|(?:ward|room|rm|apt|unit|floor|phong|habitacion|sala|piso|cuarto|палат[а-я]*|этаж[а-я]*) (?:no )?\d+(?!\d|\.\d| ?(?:do\b|°|degree|grado|градус|도|度|[fc]\b))|\d+ ?[호층號号樓楼](?!텔)|[$€]\d+(?:\.\d+)?|24\/7|[3-7]'(?:1[01]|\d)(?!\d)(?:"|'')?|1 ?(?:m|met|metro|미터|米|м|метр) ?[4-9]\d(?!\d)|otra vez|(?<![上下午早晚夜晨到從从\d])一[點点](?![一二兩三四五六七八九十零過半鐘钟\d到至前後停斷開来來整])|一(.)一\1|\d{4}-\d\d-\d\d|(?:\d-)?\d{3}-\d{3}-\d{4}|\d{3}-\d{4}(?! ?(?:m?g|m?l|oz|cc|мг|мл|毫|公|밀리|그램)(?![a-z]))|(?!(?:mid|high|low|upper|lower|over|under|past|about|like)-\d|\d{1,2}(?::?\d\d)?(?:[ap]m?|hr?s?)-\d)(?=[\d-]*[a-z])[a-z\d]+(?:-[a-z\d]+)*-\d+|(?:line|linea|dong|строк[аеиу]|#|第) ?\d{1,2}(?! ?[a-z가-힣]*g)|\d{1,2}번 ?(?:줄|항목)|\d{1,4}번 ?(?:버스|마을|출구|채널|방)|(?:911|(?<=(?:call|dial|text|ring|phone|marc[a-z]*|llam[a-z]*|전화|打|撥|goi|звон[а-я]*|набра[а-я]*)(?: (?:to|a|al|for|в|по))? ?)211)(?![\d.]| ?m?g)|\d{3} \d{4}(?!\d)/y;

/** Up to 59, as Chinese writes it. @param {string} s */
const zhNumber = (s) => { const m = /^(?:([二三四五])?(十))?([一二三四五六七八九])?$/.exec(s), digit = (/** @type {string} */ c) => "一二三四五六七八九".indexOf(c) + 1; return /^\d+$/.test(s) ? +s : m ? (m[2] ? (m[1] ? digit(m[1]) : 1) * 10 : 0) + (m[3] ? digit(m[3]) : 0) : 0; };
const ZH_MINUTES = /([二三四五]?十[一二三四五六七八九]?|[一二三四五六七八九]|\d{1,2})/.source;
/** 八點二十, 八點一刻, 八點差十分, 八點零五. */
const ZH_AFTER = new RegExp(`^ ?(差|過|零|又)?(?:([一三])刻[鐘钟]?|${ZH_MINUTES}(分[鐘钟]?)?)`), ZH_BEFORE = new RegExp(`^差(?:(一刻)|${ZH_MINUTES}分)[鐘钟]?[到就]? ?`);
/** Minutes that are words, or stand without a colon: "eight thirty", "las ocho y veinte", "ocho menos cuarto", "восемь двадцать", "chín giờ kém mười". @param {string} f @param {string} raw @param {number} from right behind the hour @returns {{ n: number, end: number, own: boolean } | null} own: nothing but a clock is said that way */
function minutesAt(f, raw, from) {
  const quarter = /^ menos (?:un )?cuarto(?![a-z])/.exec(f.slice(from, from + 18));
  if (quarter) return { n: -15, end: from + quarter[0].length, own: true };
  const gap = /^(?: y | menos | con | час(?:ам|ов|а)? | ?(?:gio|h) ?(?:kem )?|-(?=[a-z])| (?:oh |o )?(?=[a-zа-я\d]))/.exec(f.slice(from, from + 12));
  const n = gap && numberAt(f, raw, from + gap[0].length), unit = n && /^ ?(?:minut[eo]s?|min|минут[аыу]?|мин|phut)(?![a-zа-я])/.exec(f.slice(n.end, n.end + 9));
  if (!gap || !n || !Number.isInteger(n.value) || n.value < 1 || n.value > 59 || (n.value < 10 && !unit && !/oh?|kem|menos| y /.test(gap[0])) || (!unit && (unitAt(f, n.end) || unitAt(f, n.end + 1) || /^[\d.,:%/]\d|^ ?(?:시(?!간)|[點点時时]|(?:h|g|gio|час[а-я]*|o'clock)(?![a-zа-я]))/.test(f.slice(n.end))))) return null;
  return { n: /menos|kem/.test(gap[0]) ? -n.value : n.value, end: n.end + (unit?.[0].length ?? 0), own: /menos|kem/.test(gap[0]) };
}
/** Right before an hour. */
const AT_HOUR = /(?:^| )(?:las?|tu|luc|hoi|bay gio|gio la|moi|dung|tan|vao|den|gan|с|со|в|к|до|since|at|from|after|before|by|until|till|past|night|nite|anoche|it'?s|о|сейчас|now) (?:(?:about|almost|nearly|exactly|like|почти|уже|где-то|примерно|casi|como|around|около|hon|gan|khoang) )?$/;

/** @param {string} f @param {string} raw @param {number} at @param {{ value: number, end: number }} num a number that may be an hour @param {boolean} [linked] another clock stands before it: 7 to 11 @returns {{ time: Time & { part?: string }, start: number, end: number } | null} */
function clockAt(f, raw, at, { value: h, end }, linked = false) {
  if (!Number.isInteger(h) || h > 24 || /^одн[ойму]+(?! час)/.test(f.slice(at)) || /^\/\d/.test(f.slice(end, end + 2)) || /^(?:an?|another|un|otr[oa]|еще) /.test(f.slice(at))) return null;
  const before = wordsBefore(f, at, 14), after = f.slice(end, end + 30), glued = /^:([0-5]\d)/.exec(after);
  // "В пяти с половиной метрах" is how far.
  const more = /^ с (?:половиной|четвертью) /.exec(after);
  if (more && unitAt(f, end + more[0].length)) return null;
  /** Tối is the evening, tôi is I, tới is up to. Without a tone it is up to when another time follows: "9h toi 11h". @param {number} from */
  const partOf = (from) => { const part = partAt(f, from), word = part && f.slice(from, part.end) === "toi" ? raw.slice(from, part.end).toLowerCase() : ""; return part && (["tôi", "tới"].includes(word) || (word === "toi" && /^ (?:khoang |gan |hon |tam |luc )?\d{1,2}(?: ?(?:h|g|gio)(?![a-z])|[:h]\d\d)/.test(f.slice(part.end, part.end + 20)))) ? null : part; };
  let kind = "", minutes = glued ? +glued[1] : 0, start = at, stop = end + (glued ? 3 : 0), sure = !!glued;
  const lead = /(오전|오후|새벽|아침|점심|저녁|한낮|대낮|한밤|밤|낮|上午|早上|凌晨|中午|下午|下晝|傍晚|晚上|夜晚|半夜|晚) ?$/.exec(before);
  const tail = f.slice(stop, stop + 30);
  const mark = /^ ?(?:시(?!간|시)(?: ?(반)| ?(\d{1,2}) ?분)?|[點点時时](?![\d.]*(?:公|千|磅|升|毫))[鐘钟]?(?:(半)|(\d{1,2})分?)?)/.exec(tail);
  const named = /^(?: ?o'clock)?(?: y (media|cuarto))?(?: ?h(?![a-z])| gio| час(?:ам|ов|а)?)?(?: ?(ruoi)| ?(\d\d|\d(?= (?:sang|trua|chieu|toi|dem)\b))(?=[ ,;?!]|\.(?!\d)|$)(?! ?(?:kg|k[iy]|mg|ml|l|ly|coc|lb|pound)(?![a-z])))?,?(?: (?:in the|at|de la|del) | )?/.exec(tail);
  // 한 11시 is about eleven: a Korean word is an hour only with 시 behind it.
  if (!mark && /[가-힣]/.test(f[at])) return null;
  if (mark) { sure = true; stop += mark[0].length; minutes = mark[1] || mark[3] ? 30 : +(mark[2] ?? mark[4] ?? minutes); }
  else if (named) {
    const core = named[0].replace(/[ ,]+$/, "").length, part = /,/.test(named[0]) ? null : partOf(stop + named[0].length), early = linked || (/ gio/.test(named[0]) && /(?:^|[,.;] )$/.test(before) && /^ (?:la |thi )?(?:toi|em|minh|thi|moi|co|dien|da|lai)\b/.test(tail.slice(core)) && /\bluc \d|gio (?:sang|trua|chieu|toi|dem)\b/.test(f.slice(0, at))) || (/ (?:past|after|by|until|till|before) $/.test(before) && ENDED_HERE.test(wordsBefore(f, at, 60))) || (/ de(?: las?)? $/.test(before) && /^(?::\d\d)? a (?:las? )?\d/.test(tail)) || /(?:^| )(?:las?|tu|luc|hoi|vao|с|со|в|since|at|from|after|night|nite|anoche|it'?s|о|сейчас|now) (?:(?:about|almost|like|почти|уже|где-то|casi|como|around|около) )?$/.test(before) || (/(?:^| )(?:около|around) $/.test(before) && (!/час|h(?![a-z])|gio/.test(named[0]) || /(?:пропал|погас|отключ|выключ|выруби|исчез|went (?:out|off)|died)[а-я]* (?:около|around) $/.test(wordsBefore(f, at, 30))));
    // "2 giờ" and "2 часа" are hours unless a part of the day or a "since" makes them a time.
    const spanned = !early || (/^ (?:roi|truoc|nay|dong|назад)|^ ?(?:ago|hours|days?|horas?|dias?)/.test(tail.slice(core)) && !(/(?:luc|hoi) $/.test(before) && /^ roi/.test(tail.slice(core)))) || (/^ [а-я]+(?: [а-я]+)? минут/.test(tail.slice(core)) && /у (?:нас|меня)|без света|не было|нет/.test(wordsBefore(f, at, 60)));
    const shared = /^ ?(?:sang|trua|chieu|toi|dem) (?:hom )?(?:qua|nay)/.test(f.slice(stop + core));
    if (shared && /gio|h/.test(named[0])) { sure = true; stop += core; }
    // "Ba đêm" and "три ночи уже" are nights, unless something asks for a clock.
    else if (part && !early && !/gio|час|h/.test(named[0]) && /^(?:dem|ноч)/.test(f.slice(stop + named[0].length))) return null;
    else if (part && (named[0].includes("час") || early || f.slice(part.end - 3, part.end) !== "дня") && !/^noon$/.test(part.kind === "noon" ? "" : part.kind) && (part.end >= f.length || !/[a-z]/.test(f[part.end]))) { sure = true; kind = part.kind; stop = part.end; }
    else if (!spanned && (/o'clock|gio|час|h|media|ruoi/.test(named[0]) || !unitAt(f, stop + (tail[0] === " " ? 1 : 0)))) { sure = true; stop += core; }
    else if (/^ ?o'clock/.test(tail)) { sure = true; stop += core; }
    if (sure && (named[1] || named[2] || named[3])) minutes = named[1] === "cuarto" ? 15 : named[3] ? +named[3] : 30;
  }
  // "At eight thirty": the minutes are words.
  // "У нас сейчас три часа сорок минут" is how long it has been.
  const lasting = /^ час/.test(after) && !/(?:^| )(?:в|с|со|к|до|о) $/.test(before) && /у (?:нас|меня|них)|без света|не было|нет/.test(wordsBefore(f, at, 60));
  // "From one fifty-two to one fifty-six" are pounds.
  const heavy = h < 4 && /[a-z]/.test(f[at]) && /weigh|pound|\blbs?\b|\bscale|gain|pressure|sugar|\bpes[oa]|\blibras/.test(f);
  if (!glued && !mark && !minutes && h < 25 && !lasting && !heavy) {
    const told = minutesAt(f, raw, end), gap = told ? (/^,? ?(?:(?:in the|at|de la|por la|del) )?/.exec(f.slice(told.end, told.end + 10))?.[0].length ?? 0) : 0, part = told && partOf(told.end + gap);
    if (told && (told.own || part || linked || AT_HOUR.test(before))) { sure = true; minutes = told.n; stop = told.end; kind = ""; if (part && (part.end >= f.length || !/[a-z]/.test(f[part.end]))) { kind = part.kind; stop = part.end; } }
  }
  const zh = mark && !minutes && /[點点時时]/.test(mark[0]) ? ZH_AFTER.exec(f.slice(stop, stop + 8)) : null, some = zh ? (zh[2] ? (zh[2] === "一" ? 15 : 45) : zhNumber(zh[3])) : 0;
  if (zh && some > 0 && some < 60 && (zh[2] || zh[4] || /[差零]/.test(zh[1] ?? "") || (some > 9 && !/^[個个人公毫克度歲岁次天小時时月日號号元塊块杯瓶碗升斤磅分]/.test(f.slice(stop + zh[0].length))))) { minutes = zh[1] === "差" ? -some : some; stop += zh[0].length; }
  // "8시 10분 전부터" is since ten to eight.
  if (mark?.[2] && /^ ?전(?!에|[가-힣]*기)/.test(f.slice(stop, stop + 6))) minutes = -minutes;
  // 일곱 시 십오 분 전, 七點十五分.
  if (mark && !minutes) {
    const from = f[stop] === " " ? stop + 1 : stop, n = numberAt(f, f, from), unit = n && /^ ?(?:분|分[鐘钟]?)( ?전)?/.exec(f.slice(n.end, n.end + 5));
    if (n && unit && n.value < 60) { minutes = unit[1] ? -n.value : n.value; stop = n.end + unit[0].length; }
  }
  if (!sure || minutes > 59) return null;
  if (lead) { kind = partAt(f, start - lead[0].length)?.kind ?? kind; start -= lead[0].length; }
  // 07:30 is in the morning, and so is 9:00 in Russian, where the day has 24 hours.
  const written = /^\d{1,2}:\d\d/.exec(f.slice(at, at + 5)), half = !kind && h > 0 && h < 13 && !(written && (written[0][0] === "0" || /[а-я]/.test(f))), lo = ((kind ? to24(h, kind) : h % 24) * 60 + minutes + 1440) % 1440;
  return { time: { text: f.slice(start, stop), day: null, weekday: null, lo: half ? lo % 720 : lo, hi: half ? lo % 720 : lo, half, ...(kind && { part: kind }) }, start, end: stop };
}

const PAST = /(?:(half|(?:a )?quarter|five|ten|twenty|twenty-five|5|10|20|25)(?: min(?:ute)?s?)? (past|after|to|till|before|of) |(половин[аеуы]) )/y;
const NTH = new Map(pairs(`первого 1 второго 2 третьего 3 четвертого 4 пятого 5 шестого 6 седьмого 7 восьмого 8 девятого 9 десятого 10 одиннадцатого 11 двенадцатого 12 тринадцатого 13 четырнадцатого 14 пятнадцатого 15 шестнадцатого 16 семнадцатого 17 восемнадцатого 18 девятнадцатого 19 двадцатого 20 тридцатого 30
first 1 second 2 third 3 fourth 4 fifth 5 sixth 6 seventh 7 eighth 8 ninth 9 tenth 10 eleventh 11 twelfth 12 thirteenth 13 fourteenth 14 fifteenth 15 sixteenth 16 seventeenth 17 eighteenth 18 nineteenth 19 twentieth 20 thirtieth 30 primero 1`));
const NTH_HOUR = /(?:перв|втор|четверт|пят|шест|седьм|восьм|девят|десят|(?:оди|две)надцат|одиннадцат)ого|третьего/.source;
/** Minutes in the genitive: "без двадцати пяти семь". */
const TO_GO = new Map(pairs("одной 1 двух 2 трех 3 четырех 4 пяти 5 шести 6 семи 7 восьми 8 девяти 9 десяти 10 одиннадцати 11 двенадцати 12 тринадцати 13 четырнадцати 14 пятнадцати 15 четверти 15 шестнадцати 16 семнадцати 17 восемнадцати 18 девятнадцати 19 двадцати 20"));
const WITHOUT = new RegExp(`^без (?:(двадцати )(?=(?:одной|двух|трех|четырех|пяти|шести|семи|восьми|девяти)(?![а-я])))?(${[...TO_GO.keys()].join("|")}|\\d\\d?)(?: мин(?:ут[аыу]?)?\\.?)? (?=[а-я\\d])`);
/** "Двадцать минут третьего" is twenty minutes into the third hour, 2:20, and "четверть десятого" is 9:15. "Полвосьмого" is 7:30, and "в двенадцатом часу" is after eleven. */
const INTO = new RegExp(`^(?:(четверт[ьи])|([а-я]+(?: [а-я]+)?|\\d\\d?) мин(?:ут[аыу]?|утам)?\\.?) (${NTH_HOUR})(?![а-я])`), HALF_INTO = new RegExp(`^пол[- ]?(${NTH_HOUR})(?![а-я])`), IN_HOUR = /^(перв|втор|треть|четверт|пят|шест|седьм|восьм|девят|десят|одиннадцат|двенадцат)ом часу(?![а-я])/;
/** The clocks that begin with the minutes. @param {string} f @param {number} at @returns {{ hour: number, minutes: number, end: number, late?: boolean } | null} */
function minutesFirst(f, at) {
  if (/[a-zа-я\d.]/.test(f[at - 1] ?? " ")) return null;
  const s = f.slice(at, at + 48), before = wordsBefore(f, at, 14);
  const hourAt = (/** @type {number} */ from) => { const one = /^(?:час|la una|una)(?![a-zа-я])/.exec(f.slice(from, from + 6)), n = one ? { value: 1, end: from + one[0].length } : numberAt(f, f, from); return n && Number.isInteger(n.value) && n.value > 0 && n.value < 13 && !unitAt(f, n.end) && !(unitAt(f, n.end + 1) && !/^ (?:час|дня|ночи)/.test(f.slice(n.end, n.end + 5))) ? n : null; };
  const without = WITHOUT.exec(s), to = without && hourAt(at + without[0].length);
  if (without && to) return { hour: to.value, minutes: -((without[1] ? 20 : 0) + (TO_GO.get(without[2]) ?? +without[2])), end: to.end };
  const into = INTO.exec(s), some = into && (into[1] ? 15 : numberAt(f, f, at)?.value ?? 0), nth = into && NTH.get(into[3]);
  if (into && nth && some && some < 60 && !(unitAt(f, at + into[0].length + 1) && !/^ (?:час|дня|ночи)/.test(f.slice(at + into[0].length)))) return { hour: nth - 1 || 12, minutes: some, end: at + into[0].length };
  const half = HALF_INTO.exec(s), th = half && NTH.get(half[1]);
  if (half && th) return { hour: th - 1 || 12, minutes: 30, end: at + half[0].length };
  const within = IN_HOUR.exec(s);
  if (within) return { hour: "перв втор треть четверт пят шест седьм восьм девят десят одиннадцат двенадцат".split(" ").indexOf(within[1]) || 12, minutes: 0, end: at + within[0].length, late: true };
  // "Veinte para las ocho", "un cuarto para las cinco".
  const para = /^(?:(?:un )?cuarto|[a-z]+(?: y [a-z]+)?|\d\d?)(?: minutos)? para las? /.exec(s), few = para && (/cuarto/.test(para[0]) ? 15 : numberAt(f, f, at)?.value ?? 0), hour = para && few && few < 45 ? hourAt(at + para[0].length) : null;
  if (few && hour && !/^ (?:personas|pastillas|comidas|noches|casas)/.test(f.slice(hour.end))) return { hour: hour.value, minutes: -few, end: hour.end };
  const zh = ZH_BEFORE.exec(s), of = zh && numberAt(f, f, at + zh[0].length), dot = of && /^ ?[點点][鐘钟]?/.exec(f.slice(of.end, of.end + 3));
  if (zh && of && dot && of.value > 0 && of.value < 13) return { hour: of.value, minutes: -(zh[1] ? 15 : zhNumber(zh[2])), end: of.end + dot[0].length };
  // "At half eight" is half past eight.
  const eight = /^half (?=[a-z\d])/.test(s) && AT_HOUR.test(before) ? hourAt(at + 5) : null;
  return eight ? { hour: eight.value, minutes: 30, end: eight.end } : null;
}
/** Half past one, quarter to seven, половина второго, без десяти семь. @param {string} f @param {number} at @returns {{ time: Time & { part?: string }, end: number } | null} */
function spokenClock(f, at) {
  const first = minutesFirst(f, at);
  if (first) {
    const gap = /^ ?(?:(?:in the|at|de la|por la) )?/.exec(f.slice(first.end, first.end + 9))?.[0].length ?? 0, part = partAt(f, first.end + gap) ?? partAt(f, at - (/(?:上午|早上|凌晨|中午|下午|傍晚|晚上|半夜|晚)$/.exec(f.slice(Math.max(0, at - 2), at))?.[0].length ?? -999)), end = part && part.end > first.end ? part.end : first.end;
    const lo = ((part ? to24(first.hour, part.kind) : first.hour % 24) * 60 + first.minutes + 1440) % 1440, half = !part;
    return { time: { text: f.slice(at, end), day: null, weekday: null, lo: half ? lo % 720 : lo, hi: half ? lo % 720 : lo, half, ...(part && { part: part.kind }), ...(first.late && { late: 1 }) }, end };
  }
  const one = /[а-я]/.test(f[at - 1] ?? " ") ? null : /^час[ау]? (ночи|дня)/.exec(f.slice(at, at + 9));
  if (one) { const lo = one[1] === "дня" ? 780 : 60; return { time: { text: one[0], day: null, weekday: null, lo, hi: lo, half: false, part: lo > 60 ? "pm" : "night" }, end: at + one[0].length }; }
  PAST.lastIndex = at;
  const m = /[a-zа-я\d.]/.test(f[at - 1] ?? " ") ? null : PAST.exec(f);
  if (!m) return null;
  const from = PAST.lastIndex, nth = NTH.get(/^[а-я]+/.exec(f.slice(from, from + 14))?.[0] ?? ""), n = nth ? null : numberAt(f, f, from), hour = nth ?? n?.value ?? 0;
  let end = nth ? from + (/^[а-я]+/.exec(f.slice(from, from + 14))?.[0].length ?? 0) : (n?.end ?? from);
  if (!Number.isInteger(hour) || hour < 1 || hour > 12 || unitAt(f, end) || (unitAt(f, end + 1) && !/^ (?:час|дня|ночи)/.test(f.slice(end, end + 5)))) return null;
  // "10 to 12" is also a range, so it needs a word that asks for a clock.
  if ((m[2] === "of" || (/^\d|five|ten|twenty/.test(m[1] ?? "") && !/minute/.test(m[0]) && !/past|after/.test(m[2]))) && !/(?:it'?s|it is|it was|now|at|since|from|around|about|until|till|by) $/.test(wordsBefore(f, at, 8))) return null;
  const word = m[1] ?? m[3], size = /half|полов/.test(word) ? 30 : /quarter|четверт/.test(word) ? 15 : /twenty-five|25/.test(word) ? 25 : /twenty|20|двадц/.test(word) ? 20 : /ten|10|десят/.test(word) ? 10 : 5;
  const early = m[3] || /to|till|before|of/.test(m[2]), part = partAt(f, end + 1), kind = part && f[end] === " " ? part.kind : "";
  if (kind && part) end = part.end;
  const lo = ((kind ? to24(hour, kind) : hour % 24) * 60 + (early ? -size : size) + 1440) % 1440, half = !kind;
  return { time: { text: f.slice(at, end), day: null, weekday: null, lo: half ? lo % 720 : lo, hi: half ? lo % 720 : lo, half, ...(kind && { part: kind }) }, end };
}

const MONTH = /(?:jan(?:uary)?|ene(?:ro)?|январ[яь]|feb(?:ruary|rero)?|феврал[яь]|mar(?:ch|zo)?|марта?|apr(?:il)?|abr(?:il)?|апрел[яь]|may(?:o)?|ма[яй]|june?|junio|июн[яь]|july?|julio|июл[яь]|aug(?:ust)?|ago(?:sto)?|августа?|sep(?:t(?:ember)?|tiembre)?|сентябр[яь]|oct(?:ober|ubre)?|октябр[яь]|nov(?:ember|iembre)?|ноябр[яь]|dec(?:ember)?|dic(?:iembre)?|декабр[яь])(?![a-zа-я])/.source;
const MONTH_KEYS = ["jan ene янв", "feb фев", "mar мар", "apr abr апр", "may мая май", "jun июн", "jul июл", "aug ago авг", "sep сен", "oct окт", "nov ноя", "dec dic дек"];
const DATE = [new RegExp(`(${MONTH})\\.? (\\d{1,2})(?:st|nd|rd|th)?(?![\\d:]|\\.\\d)`, "y"), new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?(?: de| of)? (${MONTH})`, "y"), /(\d{1,2}) ?[월月] ?(\d{1,2}) ?[일日號号]/y, /(\d{1,2}) thang (\d{1,2})(?!\d)(?! ?(?:ngay|hom|tuan|gio|tieng|phut|nam)\b)/y];
/** The same in words: "September first", "cinco de octubre", "пятого октября", 十月五號. */
const DATE_WORDS = [new RegExp(`(${MONTH}) (?:the )?(?=(?:twenty|thirty|[a-z]+(?:st|nd|rd|th))(?![a-z]))`, "y"), new RegExp(`((?:[a-zа-я]+[ -]){1,3}?)(?:(?:of|de) |(?<=[а-я] ))(${MONTH})`, "y"), /[一二三四五六七八九十]{1,2}(?=月[一二三四五六七八九十]{1,3}[日號号])/y];
/** @param {string} f @param {number} at @returns {{ value: number, end: number } | null} */
function nth(f, at) {
  const m = /^(?:(twenty|thirty|двадцать|тридцать)[ -])?([a-zа-я]+)/.exec(f.slice(at, at + 26)), n = m && NTH.get(m[2].replace(/ое$/, "ого").replace(/ье$/, "ьего"));
  return m && n ? { value: n + (!m[1] ? 0 : /^(?:tw|дв)/.test(m[1]) ? 20 : 30), end: at + m[0].length } : numberAt(f, f, at);
}
/** A liter, a bottle or a glass by its number: "third", "tercer", 第三, 세 번째, "lít thứ ba", "третий". */
const NTHS = [/^(?:second|segund[oa]|第?[二2兩]|두 ?번째|втор|hai|2)/, /^(?:third|tercera?o?|第?[三3]|세 ?번째|трет|ba|3)/, /^(?:fourth|cuart[oa]|第?[四4]|네 ?번째|четверт|tu|4)/, /^(?:fifth|quint[oa]|第?[五5]|다섯 ?번째|пят|nam|5)/, /^(?:sixth|sext[oa]|第?[六6]|여섯 ?번째|шест|sau|6)/];
const NTH_OF = /^(second|third|fourth|fifth|sixth|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|sext[oa]|第[二三四五六2-6]|(?:두|세|네|다섯|여섯) ?번째|(?:втор|трет|четверт|пят|шест)(?:ой|ий|ый|ую|ью|ая|ья))(?: (?:full |whole |big )?|[個个]?)|^(?:lit|chai|ly|coc|binh) thu (hai|ba|tu|nam|sau|[2-6])(?![a-z\d])/;
/** The day alone: "since the 3rd", "desde el 3", 從3號, "3 числа". */
const DAY_ONLY = /(?<=(?:on|since|from|until|till|to|by|is) the )(\d{1,2})(?:st|nd|rd|th)(?! (?:floor|street|st\b|ave|time|grade|bottle|cup|day)| (?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))|(?<=\bel )(\d{1,2})(?= (?:del mes pasado|de este mes|del presente|del corriente))|(?<=(?:ngay|mung|mong) )(\d{1,2})(?= thang (?:truoc|nay|roi|vua))|(?<=[上這本][個个]?月)(\d{1,2})[號号日]|(?<=(?:desde|hasta) el |hoy es (?:el )?)(\d{1,2})(?![\d:/%]| ?(?:de(?! este mes)|por)\b)|(?<=(?:tu|den|nay|la) ngay )(\d{1,2})(?![\d:/-]| ?thang)|(?<=(?:mung|mong) )(\d{1,2})(?![\d:/-]| ?thang)|(?<=hom nay (?:da )?la )(\d{1,2})(?![\d:.,/]*\d| ?[a-z%])|(?<=(?:el|del|al) dia )(\d{1,2})(?!\d)|(\d{1,2})(?:-?го)? числа|(?<![\d第月])(\d{1,2})號(?=[拿開停起到就早晚上下的，,。]|$)|(?<=[從自])(\d{1,2})日|(?<![\d第月.])(\d{1,2})日(?=拿|開始|起)|(?<=今天(?:是)?)(\d{1,2})日(?=$|[，,。?？])/y;
/** "Day 19", "the 19th day", 第19天, 19일차, "ngày thứ 19", "девятнадцатый день", "hoy es el día 19 de la insulina": so many days, and the last of them is not full. "El día 19" by itself is a date, and "thứ 2" is a Monday.
 * @param {string} f @param {string} raw @param {number} at @returns {{ n: number, end: number } | null} */
function dayCount(f, raw, at) {
  if (/[a-zа-я\d.]/.test(f[at - 1] ?? "")) return null;
  const s = f.slice(at, at + 40), lead = wordsBefore(f, at, 34), whole = (/** @type {{ value: number, end: number } | null} */ n, most = 100) => (n && Number.isInteger(n.value) && n.value > 0 && n.value < most ? n : null);
  const front = /^(?:day (?:number |no\.? ?|# ?)?|dia (?:numero |# ?)?|第 ?|ngay thu )/.exec(s);
  if (front) {
    const n = whole(numberAt(f, raw, at + front[0].length)), rest = n ? f.slice(n.end, n.end + 30) : "";
    if (!n || /^[\d:/%]|^\.\d/.test(rest)) return null;
    if (front[0][0] === "第") return /^ ?[天日]/.test(rest) ? { n: n.value, end: n.end + (/** @type {RegExpExecArray} */ (/^ ?[天日]/.exec(rest)))[0].length } : null;
    if (front[0] === "ngay thu ") return n.value > 7 && !unitAt(f, n.end + 1) ? { n: n.value, end: n.end } : null;
    if (/^day/.test(front[0])) return /(?:\b(?:every|each|per|an?|one|that|other|all|last|next|same|which|what|whole|this|half) )$/.test(lead.replace(/\bthis is $/, "")) || (rest[0] === " " && unitAt(f, n.end + 1)) || /^ (?:times|pills|glasses|cups|bottles|meals|of (?:the month|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/.test(rest) ? null : { n: n.value, end: n.end };
    // Spanish names the days of the month like this. It is a count when it goes on from today, or says of what.
    const others = [...f.matchAll(/\b(?:dia|el) \d{1,2}\b(?! ?(?:de la noche|horas))/g)].filter((m) => m.index + m[0].length !== n.end).length;
    return !others && (/(?:\bhoy (?:ya )?(?:es|va|vamos|voy|cumple|hace)(?: en| por| para)?|\bya (?:es|va|vamos|voy)(?: en| por| para)?|\b(?:va|vamos|voy|anda|andamos) (?:en|por|para)|\b(?:este|ese) es)(?: el| mi| su)? ?$/.test(lead) || /^ (?:de (?:la insulina|mi insulina|su insulina|estar|tener|haber|llevar|que)|fuera|afuera|sin |desde que)/.test(rest)) && !/^ de (?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic|este|cada)/.test(rest) ? { n: n.value, end: n.end } : null;
  }
  const digits = /^(\d{1,3})(?:(?:st|nd|rd|th) day\b(?! of (?:the month|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))|-? ?(?:й|ый|ой|ий|е|ые|и) (?:день|сутки)(?![а-я])| день(?![а-я])| ?일 ?차(?![가-힣]*(?:이|편)))/.exec(s);
  if (digits && !(/^\d+ день/.test(digits[0]) && +digits[1] % 10 === 1 && +digits[1] !== 11)) return +digits[1] > 0 && +digits[1] < 100 ? { n: +digits[1], end: at + digits[0].length } : null;
  const word = /^(?:(twenty|thirty|двадцать|тридцать)[ -])?([a-z]+(?:th|st|nd|rd)|[а-я]+(?:ый|ой|ий|ые|ьи)) (?:day\b|день(?![а-я])|сутки(?![а-я]))/.exec(s), last = word && NTH.get(word[2].replace(/третий|третьи/, "третьего").replace(/(?:ый|ой|ий|ые)$/, "ого"));
  return word && last ? { n: last + (!word[1] ? 0 : /^(?:tw|дв)/.test(word[1]) ? 20 : 30), end: at + word[0].length } : null;
}
/** March 1, 1 de marzo, 3월 1일, 11/2. @param {string} f @param {string} raw @param {number} at @returns {{ on: [number, number], end: number } | null} */
function dateAt(f, raw, at) {
  if (/[a-zа-я\d.]/.test(f[at - 1] ?? "")) return null;
  for (const [i, re] of DATE.entries()) {
    re.lastIndex = at;
    const m = re.exec(f);
    // "Nước máy 20 giây" is tap water and 20 seconds.
    if (!m || (i === 0 && f[at + m[0].length] === " " && unitAt(f, at + m[0].length + 1))) continue;
    const word = i === 0 ? m[1] : m[2], named = MONTH_KEYS.findIndex((keys) => keys.split(" ").includes(word.slice(0, 3))) + 1;
    const on = /** @type {[number, number]} */ (i === 0 ? [named, +m[2]] : i === 1 ? [named, +m[1]] : i === 2 ? [+m[1], +m[2]] : [+m[2], +m[1]]);
    if (on[0] >= 1 && on[0] <= 12 && on[1] >= 1 && on[1] <= 31) return { on, end: at + m[0].length };
  }
  const slash = /^(\d{1,2})\/(\d{1,2})(\/(?:\d{4}|\d\d))?(?![\d/]|\.\d)/.exec(f.slice(at, at + 12));
  if (slash) {
    const [a, b] = [+slash[1], +slash[2]], led = !!slash[3] || /(?:since|on|from|today|today is|desde|el|hoy|hoy es|오늘은?|tu|ngay|hom nay|hom nay la|[从從自是]|今天|(?<![а-я])со?|сегодня)[ ,]*$/.test(wordsBefore(f, at, 12));
    // A half, two thirds, or a pain of 7/10 is no day.
    if (!led && ((a < b && b < 5) || b === 10)) return null;
    // The day comes first in Vietnamese and Russian, the month in English, Korean and Chinese. In Spanish nobody can tell, unless a number says it.
    const others = [...f.matchAll(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?!\d)/g)].filter((m) => +m[1] <= 31 && +m[2] <= 31 && m[0] !== "24/7"), front = others.some((m) => +m[1] > 12) || /[а-я]|\bngay\b|\bhom (?:qua|nay)\b/.test(f) || TONES.test(raw), back = others.some((m) => +m[2] > 12) || !/\b(?:el|la|los|las|desde|hoy|que|del?|mis?|sin|con|por|para|esta|estuvo|fue|lleva|afuera|sirve|todavia|insulina|refri|nevera|luz|leche|medicina)\b/.test(f), day = front ? a : b, month = front ? b : a;
    return (front || back) && month >= 1 && month <= 12 && day >= 1 && day <= 31 ? { on: [month, day], end: at + slash[0].length } : null;
  }
  for (const [i, re] of DATE_WORDS.entries()) {
    re.lastIndex = at;
    const m = re.exec(f), day = m && nth(f, i === 1 ? at : at + m[0].length + (i === 2 ? 1 : 0));
    if (!m || !day || day.value < 1 || day.value > 31 || (i === 1 && !/^ (?:(?:of|de) )?$/.test(f.slice(day.end, at + m[0].length - m[2].length)))) continue;
    const month = i === 2 ? (numberAt(f, f, at)?.value ?? 0) : MONTH_KEYS.findIndex((keys) => keys.split(" ").includes(m[i === 0 ? 1 : 2].slice(0, 3))) + 1;
    if (month >= 1 && month <= 12) return { on: [month, day.value], end: i === 1 ? at + m[0].length : day.end + (i === 2 ? 1 : 0) };
  }
  return null;
}

/** How many hours ago a time was: at least and at most. Real hours, so a clock change is counted. @param {Time} time @param {Date} now @returns {[number, number]} */
export function hoursSince(time, now) {
  const ago = (/** @type {number} */ day, /** @type {number} */ minute) => (now.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, 0, minute).getTime()) / 36e5;
  if (time.on) {
    // The 14th, and no month: the last one there was. On the 10th of May the 31st is that of March.
    let [month, date] = time.on[0] > 0 ? time.on : [now.getMonth() + (time.on[0] < 0 || time.on[1] > now.getDate() ? 0 : 1), time.on[1]];
    if (time.on[0] <= 0) while (new Date(now.getFullYear(), month - 1, date).getDate() !== date) month--;
    const start = (/** @type {number} */ year) => new Date(year, month - 1, date).getTime();
    const year = now.getFullYear() - (start(now.getFullYear()) > now.getTime() ? 1 : 0), since = (now.getTime() - start(year)) / 36e5;
    return [Math.max(0, since - (time.hi + 1) / 60), since - time.lo / 60];
  }
  if (time.weekday !== null) {
    const back = (now.getDay() - time.weekday + 7) % 7;
    // "Monday at 9", told on a Monday: this morning, or an evening or a morning a week ago. Never an hour that has not come yet.
    const all = time.hi - time.lo > 120 ? [] : (time.half ? [time.lo, time.lo + 720] : [time.lo, time.hi]).flatMap((m) => (back ? [ago(-back, m)] : [ago(0, m), ago(-7, m)])).filter((hours) => hours >= 0);
    return all.length ? [Math.min(...all), Math.max(...all)] : [Math.max(0, ago(-back, time.hi)), ago(-(back || 7), time.lo)];
  }
  // "It went out tonight at eight", told at one in the morning: that was the evening before.
  if (time.day === 0 && now.getHours() < 6 && ago(0, time.lo) < 0) return hoursSince({ ...time, day: -1 }, now);
  // In the middle of the morning, "since breakfast" is today's. At ten in the evening "since the night" may be this one or the last.
  if (time.day === null && !time.half && time.lo < time.hi && ago(0, time.lo) >= 0 && ago(0, time.hi) < 0) return [0, ago(time.lo >= 1200 ? -1 : 0, time.lo)];
  const starts = time.half ? [time.lo, time.lo + 720] : [time.lo, time.hi];
  const all = time.day === null ? starts.map((m) => (ago(0, m) >= 0 ? ago(0, m) : ago(-1, m))) : starts.map((m) => Math.max(0, ago(/** @type {number} */ (time.day), m)));
  return [Math.max(0, Math.min(...all)), Math.max(...all)];
}

// ---- topics ------------------------------------------------------------------------------------------------------

/** 약 is a medicine, and also "about": 약 5시간. Safari's engine writes 약 as \uC57D in RegExp.source, so the pattern is put together from its words and never from another pattern. @param {string} [never] what may not follow 약 beside 약국 and 약속 */
const medicineWords = (never = "") => new RegExp(String.raw`ампул|(?<![а-я])препарат|\bpills?|medicin|medication|\bmeds?\b|tablet|\bdose|pastilla|medicament|약(?!${never}국|속|간|사)|藥(?!房)|药|thuoc|таблет|лекарств`, "g".repeat(never ? 1 : 0));
/** @type {Record<string, RegExp>} */
const TOPICS = {
  weight: /weigh|weight|\bgain|(?:kg|킬로|키로|그램|파운드)(?:이나|쯤|정도)? ?더 ?나[가갔]|engord|\bpes[oaeé]|체중|몸무게|살이? ?[찌쪘찐빠]|體重|体重|胖|can nang|\bcan (?:duoc|len)|(?:tang|sut|len) (?:\S+ )?(?:can|ky|ki|kg)|(?<![а-я])вес(?:а|у|ом|ит|ил[аи]?|ы)?(?![а-я])|взвеси|набрал|поправил|похуд/,
  sodium: /sodium|sodio|나트륨|鈉|钠|натри|natri/, salt: /\bsalt|\bsal\b|\bsalad[oa]|소금|염분|짜게|짠|鹽|盐|muối|(?<![а-я])сол[ьиё]/,
  drinks: /dr[iau]nk|fluid|water|liquid|beb[eií]|\bagua|마[시셨신실]|물(?=[을은도이만 ]|$)|수분|음료|喝|水分|uống nước|uong nuoc|nước|\bnuoc|(?<![а-я])пи[тл]|выпи|жидкост|вод[аыу]/,
  "power-out": /suministro|\bhubo (?:un |otro )?corte\b(?! (?:(?:programado|general|del? servicio) )?del? (?:agua|gas|internet|cable|pelo|trafico|transito))|\bcortes? (?:programad[a-z]*|general|del? servicio)\b(?! del? (?:agua|gas|internet))|꺼[진졌]던? ?불|불(?:이|은|도)? ?(?:다 ?)?(?:꺼[졌진져]|나갔|안 ?들어)|\b(?:het|sap|dut|chet|tit|teo) dien\b|\bdien (?:\S+ ){0,3}(?:chet|teo|sap|dut|im|di tong)\b|(?:freezer|fridge|refrigerator|ice ?box)[^.?!]{0,20}(?:dead\b|\bdown\b|\bout (?:for|since)\b|\boff\b|not working|stopped|died)|(?:congelador|nevera|refri[a-z]*)[^.?!]{0,20}(?:apagad|no funciona|muert)|냉[장동][^.?!]{0,18}(?:꺼[져졌]|안 돌|안 켜|멈)|[冰冷][箱凍冻][^?!。？！]{0,8}[停壞坏]|tu (?:dong|lanh)[^.?!]{0,12}(?:\btat\b|\bhong\b|ngung|khong chay)|(?:морозил|холодильн)[^.?!]{0,20}(?:не работ|отключ|сломал|выключ)|power|\bpwr\b|(?<!plant(?:a|ita) )electric|(?<!plant(?:a|ita) )eléctric|outage|blackout|lights? (?:[a-z]+ ){0,2}o(?:ut|ff)\b|lights? (?:went|died|cut|came|come|were|was|been)|단전|통전|차단기|[斷断跳][電电]|供[電电]|電從|電[^,?!，。？！\d]{0,3}(?:從|在)?[^,?!，。？！]{0,16}(?:斷|跳)|ngat dien|dien [^.?!,]{0,14}\bngat\b|обесточ|(?<![а-я])ток (?:отключ|пропал|выключ|выруб|дали|исчез|появ|верну|включ)|(?:нет|не было|без|дали|отключили|вырубили|пропал|верн\S+|включили) тока?(?![а-я])|\bsin energ[ií]a|\bno (?:lights?|power|electricity)\b|энерги|a oscuras|電(?![池視梯話腦鍋扇風冰影子車器燈])[^,?!，。？！]{0,12}停(?:的|了|掉)|電[^,?!，。？！]{0,8}來了|电[^,?!，。？！]{0,8}来了|復電|返[嚟來]?電|dien [^.?!]{0,8}co lai|co dien lai|apag[oó]n|\bcorriente\b|(?:fue|cort[oó]|volvi[oó]) la energ[ií]a|(?<!plant(?:a|ita) de )\bluz\b|정전|(?<!발)전기|停電|停电|[停沒没斷断]了?[^，。,]{0,4}電|停(?:到|了)(?=[^?!？！]{0,40}(?:冰箱|冷凍|冷藏))|(?:冰箱|冷凍)[^?!？！]{0,24}停[到了]|(?:mat|cup|co|cat|tat) dien|dien [^.?!,]{0,14}(?:mat|cup|cat|tat)|свет|электрич/,
  "insulin-warm": /шприц-? ?ручк|диабетическ|инсулинов|(?:лекарств|укол|препарат|ампул|шприц|картридж|ручк)[а-я]*(?: [а-я]+){1,2} (?:от|для) диабет|\bpens?\b(?=[^?!]*(?:fridge|refrigerat))|펜(?=[^?!]*냉장)|筆(?=[^?!？！]*冰箱)|\bpluma(?=[^?!]*(?:nevera|refri))|\bbut tiem|ручк[аиу](?=[^?!]*холодильник)|insulin|인슐|胰島素|胰岛素|инсулин|(?<![а-я])инс(?![а-я])|\bdiabet[a-z]* (?:shots?|pens?|vials?|injections?|medicines?|meds?)\b|(?:medicina|inyecc?i[oó]n|medicamento|ampolleta|frasco)[a-z]*[^.?!]{0,16}(?:az[uú]car|diabetes)|당뇨 ?(?:약|주사)|糖尿病?的?(?:藥|針)|thuoc tieu duong|(?:лекарств|укол|препарат)[а-я]* (?:от|для) диабет/, fever: /fever|temperature|\btemp\b|fiebre|calentura|temperatura|열[이은나도]|체온|發燒|发烧|體溫|体温|\bsot\b|температур|жар(?![а-я])/,
  "blood-sugar": /sugar|gluco|azucar|혈당|血糖|duong huyet|сахар|глюкоз/, "blood-pressure": /blood pressure|\bbp\b|\b(?:my|his|her|dad's|mom's) pressure\b|presion|혈압|血壓|血压|huyet ap|давлени/,
  pulse: /pulse|heart ?(?:rate|beat)|\bpulso|맥박|심박|脈搏|脉搏|心跳|\bmach\b|nhip tim|пульс/, oxygen: /oxygen|spo2|oxigen|산소|血氧|\boxy\b|кислород|сатурац/,
  lifting: /\blift|\bcarry|levantar|cargar|무거운|提重|搬|\bnang\b.{0,20}(?:do|vat|nang)|mang vac|поднима|тяжест/,
  "no-urine": /urin|\bpee|\borin|소변|오줌|小便|尿|di tieu|di dai|моч[иуе]|писа[тл]/, "no-stool": /bowel|poop|stool|constipat|evacuar|estren|대변|변비|大便|便秘|di cau|di ngoai|tao bon|стул|запор/,
  vomiting: /vomit|thr[oe]w(?:n|ing)? up|구토|토하|토했|吐|\bnon\b|рвот|рвет|тошн/, pills: medicineWords(),
  stop: /pain ?(?:killer|pill|med|relie)|analgesic|pastillas? para el dolor|진통제|止痛|giam dau|обезболив/, call: /\bcall|\bphone|\bllam|telefono|numero|전화|연락|電話|电话|\bgoi\b|dien thoai|звон|телефон/,
  visit: /appointment|clinic|클리닉|診間|诊间|心臟科|\bvisit|doctor|check-?up|\bcitas?\b|consulta|예약|진료|외래|門診|预约|預約|看醫生|複診|回診|lich hen|tai kham|phong kham|прием|врач/,
  emergency: /chest|breath|faint|passed out|emergency|\b911\b|pecho|respira|desmay|emergencia|가슴|숨|기절|실신|쓰러|응급|胸|呼吸|暈倒|晕倒|急診|緊急|dau nguc|kho tho|\bngat\b|cap cuu|груд|дыш|обморок|задых|скор(?:ая|ую)|smell[^.?!]{0,30}gas|gas smell|(?:olor|huele) a gas|가스|瓦斯|煤氣|mui (?:khi )?ga|газ/,
  shelter: /shelter|укрыти|tru bao|refugio|albergue|대피|避難|避难|tru an|so tan|убежищ|эваку/, pets: /\bpets?\b|\bdogs?\b|\bcats?\b|mascota|\bperr[oa]|\bgat[oa]|반려|강아지|고양이|寵物|宠物|狗|貓|thu cung|chó|mèo|животн|собак|кошк/,
  food: /food|fridge|refriger|freezer|\bmeat|\bmilk|\beggs?|leftover|spoil|comida|nevera|\bcarne|leche|huevo|음식|냉장고|냉동|고기|우유|달걀|계란|食物|冰箱|肉|牛奶|雞蛋|thuc an|do an|tu lanh|\bthit\b|(?<![а-я])ед[аыу](?![а-я])|продукт|холодильник|мяс|молок/,
  freezer: /freezer|\bfre?ezers?\b|deep ?-?freeze|\bfrezzer|frozen|(?<!冷)[冰凍冻]庫|[冰凍冻]库|congelador|congelad[oa]s?\b|dong lanh|замороз|заморож|냉동|冷凍|冷冻|冰格|冰櫃|(?:ngan|tu|hoc) (?:da|dong|cap dong)(?![a-z])|морозил|морозк/, fridge: /fridg|ice ?box|frige?\b|refri(?!gera(?:ci[oó]n|tion|ted\b|d[oa]s?\b))|frigo|nevera|heladera|냉장|冰箱|冷藏|雪櫃|雪柜|(?:tu|ngan) (?:lanh|mat)(?![a-z])|(?<!сумк[а-я]{0,2}[- ])холодильник/,
  water: /\bboil|tap water|agua de la (?:llave|pluma|canilla)|borboll|borbot|herv|hierv|hirv|끓|수돗물|煮沸|自來水|dun soi|nuoc may|кип[яеиа]|из-под крана/, generator: /generator|\bmaquina de (?:la )?luz\b|發電[^,?!，。？！]{0,6}機|\bgen(?:n(?:y|ie))?\b|\bgenset|\bplant(?:a|ita) (?:de luz|electrica)|\b(?:la|mi|una|nuestra) planta(?! baja| alta| del pie)|may no|generador|발전기|發電機|发电机|may phat|генератор/, flood: /flood|(?:ankle|knee|waist)[- ]deep|agua [^.?!]{0,24}(?:llega|rodilla|tobillo)|물에 잠|물[이]? ?(?:들어|차올)|積水|积水|по (?:колено|щиколотку)|залил|inunda|홍수|침수|淹水|洪水|nước lũ|\blu lut|\bngap|наводнен|затопл/,
  current: /still (?:good|current|valid|ok)|expire|out of date|vigente|vencid|valid[oa]|유효|최신|過期|有效|con hieu luc|het han|действител|просроч|устарел/,
};
/** Water on the boil. 煮 alone is also cooking, so it needs its water. */
const BOIL = /水[滾滚]|煲水|[滾滚](?:[了咗過过]| ?\d|[^,，。\d]{0,3}\d+ ?[秒分])|\bboil|bubbl|burbuj|borboll|borbot|(?:dio|di|puse|puso|deje|dejo)[^.?!]{0,14}(?:al fuego|en la lumbre|a la lumbre)|dio fuego|보글|冒泡|sui bot|sung suc|бульк|пузыр|\bherv|\bhierv|\bhierb[oe]\b|\bhirv|끓|煮[沸滾滚開开]|水.{0,8}煮|煮.{0,4}水|燒開|烧开|\bdun\b|\bsoi\b|кип[яеиа]/g;
/** What else a length of time can belong to. */
const LASTING = new RegExp(["power-out", "insulin-warm", "no-urine", "no-stool", "vomiting"].map((id) => TOPICS[id].source).join("|"), "g");
export const HEAT = /\bit'?s (?:about |like |around |only )?\d\d(?! ?(?:[ap]\.?m|days?|hours?|min|weeks?|o'clock|[:.\d]))|thermo|\btermo|온도계|溫度計|温度计|nhiet ke|термо|(?:llego a|marca|got to|reached|hit|says|reads) \d\d|\bhot|heat|\bwarm|temperat|degree|\bsun\b|got (?:up )?to|outside|\b(?:at|is|was|hit) \d\d(?:\.\d)?(?![\d.]| ?(?:day|unit|hour|week|min|am|pm|year))|calor|calien|\bsol\b|grados|덥|더운|더웠|더워|뜨거|뜨겁|온도|화씨|섭씨|\d ?도|\d do\b|熱|热|溫度|温度|曬|晒|\d ?度|\bnong\b|nhiet do|жар[аекуы]|тепл|температур|градус|нагрел|\+\d\d/;
const FAR = /\bfar\b|away|distance|\bfrom\b|\bclose|\bnear|lejos|distancia|cerca|\bde (?:la|las|una|mi) (?:puerta|ventana|casa)|거리|떨어|가까|창문|[離离]|距|遠|远|\bcach\b|\bxa\b|далеко|расстоян|близко|(?<![а-я])от (?:окн|двер|дом|вход)/;
/** Water that is heated, and something that is kept away from doors and windows, when nobody names the pot or the machine. */
const ON_FIRE = /(?:agua|water|nuoc|вод[ауы])[^.?!]{0,24}(?:al fuego|on the (?:stove|burner)|tren bep|на (?:огне|плите))|물을? [^.?!]{0,10}불에|水[^?!。？！]{0,8}(?:火上|爐上)/, FROM_HOUSE = /\b(?:closest|nearest)\b[^.?!]{0,20}(?:doors?|windows?|vents?|openings?)\b|(?:doors?|windows?|vents?)\b[^.?!]{0,24}\b(?:closest|nearest)\b|(?:puertas?|ventanas?|rejillas?)\b[^.?!]{0,20}\bmas cercan[oa]|(?:제일|가장) ?가까운[^.?!]{0,10}(?:문|창|환기|환풍)|(?:문|창문|환풍구|환기구)[^.?!]{0,30}(?:제일|가장) ?가까|最(?:近|靠近)[^?!。？！]{0,10}(?:門|窗|通風|排氣)|(?:門|窗|通風口|排氣孔)[^?!。？！]{0,8}最(?:近|靠近)|\b(?:cua so|cua|lo thong)\b[^.?!]{0,14}\bgan nhat\b|\bgan nhat\b[^.?!]{0,16}\b(?:cua|lo thong)\b|(?:ближайш)[а-я]* [^.?!]{0,10}(?:двер|окн|вентил)|(?:from|away|clear of)[^.?!]{0,40}(?:doors?|windows?)\b|\b(?:de|lejos de)[^.?!]{0,30}(?:puertas?|ventanas?)\b[^.?!]{0,20}(?:y|ni)[^.?!]{0,10}(?:puertas?|ventanas?)|(?:문|창문)[^.?!]{0,8}(?:창문|문)[^.?!]{0,8}(?:에서|떨어)|離[^?!。？！]{0,6}(?:門|窗)[^?!。？！]{0,4}(?:門|窗)|cach [^.?!]{0,20}cua [^.?!]{0,16}cua |от [^.?!]{0,14}(?:двер|окн)[^.?!]{0,14}(?:двер|окн)/;
/** Said of a place this warm, a number up to 60 is Celsius: 36 F is a fridge. */
const HOT = /up to|\bcuarto\b|habitacion|dormitorio|bedroom|drawer|cajon|서랍|抽屜|ngan keo|\bphong\b|ящик|шкаф|полк|올라갔|llego a|subio a|len (?:toi|den)|garage|garaje|차고|車庫|车库|\bgara\b|гараж|truck|kitchen|stove|estufa|가스레인지|[爐炉]|плит[аыуе]|living|\bsala\b|recamara|거실|客廳|phong khach|counter|\btable\b|\bcar\b|\broom\b|window|shelf|cocina|ventana|repisa|\bmesa\b|\bcarro\b|부엌|주방|식탁|방[에이은 ]|차 ?안|廚房|厨房|桌|車[上裡內]|車子|房間|창가|창문|선반|窗|架|\bbep\b|cua so|tren ke|tren ban|trong xe|кухн|стол|машин|комнат|\bhot\b|\bheat|calor|calien|덥|더운|더웠|더워|뜨거|뜨겁|熱|热|\bnong\b|жар[аекуы]|горяч/;
/** What people read off a device with no unit. There a number is not somebody's age. */
const READINGS = ["fever", "blood-sugar", "blood-pressure", "pulse", "oxygen"];
/** @param {string} f @param {number} at */
const sentenceAt = (f, at) => f.slice(Math.max(...[". ", "; ", "? ", "! ", "。", "？", "；"].map((end) => f.lastIndexOf(end, at)), 0), at + (f.slice(at).search(/[.;?!](?= |$)|[。？；]/) + 1 || f.length));
/** Another number of about the same size: "I'm 72 today, 70 yesterday" is weight. @param {string} f @param {number} value */
const hasPeer = (f, value) => [...f.matchAll(/\d{2,3}(?:\.\d+)?/g)].some(([n]) => +n !== value && Math.abs(+n - value) < value * 0.15);
/** Said not to be: "wasn't lower than", "never went below", "no estuvo a menos de", 沒有低於, "không thấp hơn", "не опускалась ниже". */
const NOT_EN = "(?:\\b(?:no|not|never)|n't)(?: (?:had|have|having|drunk|drank|drink|eaten|ate|eat|taken|take|took|gained|gain|used|consumed|put on|it|them|been|gone|go|went|get|got|gotten|drop|dropped|fall|fell|fallen|dip|dipped|stay|stayed|sat|sit|out|lasted|even|ever|really|quite|any|at))*", NOT_ES = "\\bno (?:(?:se |me |nos |la |lo )?(?:fue(?:ron)?|es|son|eran?|han? sido|estuvo|esta|duro|hubo|dura|ha estado|he tomado|tome|bebi|llego|baja|bajo|lleva(?:ba|n|mos)?|ha pasado|han pasado|paso|pasaron|he bebido|he comido|comi|subi|he subido|aumente|tuve|tomo|tomamos|bebio|comio|tiene|tengo|ha tomado|ha bebido) )?(?:a |por )?", NOT_VI = "\\b(?:khong|chua|chang)(?: (?:he|co|bao gio|xuong|duoc|bi|den))? ", NOT_RU = "(?<![а-я])не(?: (?:опуска|пада|снижа|сто[иярй]|наход|подход|было|был|была|бывает)[а-я]*)? ";
/** The words for "not" of every language, put into a pattern by their names. */
const spelled = (/** @type {string} */ pattern) => new RegExp(pattern.replace(/NOT_(?:EN|ES|VI|RU|KO)/g, (word) => /** @type {Record<string, string>} */ ({ NOT_EN, NOT_ES, NOT_VI, NOT_RU, NOT_KO: "(?:로|으로)? ?(?:는 ?|도 ?)?(?:안|못|[가-힣]{2,4}지 ?(?:는 ?|도 ?)?(?:않|못)|[가-힣]+ ?적 ?(?:이 ?)?없)" })[word]));
/** Words beside a number that make it a bound. "At most" holds the number itself, "less than" does not. The first list that fits counts. @type {[NonNullable<Shade["bound"]>, RegExp, RegExp][]} */
const BOUNDS = [
  ["most", spelled(String.raw`(?:NOT_EN (?:more than|over|above|past|longer than|beyond|higher than|farther than|further than|exceed(?:ed|ing)?)|\bat (?:the )?most|\bno (?:(?:se |me |nos |lo |la )?(?:fue(?:ron)?|es|son|eran?|han? sido|duro|dura|tome|bebi|comi|he tomado|tardo|estuvo a|estuvo|esta|lleva(?:ba|n|mos)?|ha pasado|han pasado|paso|pasaron|he bebido|he comido|subi|he subido|aumente|tuve|tomo|tomamos|bebio|comio|tiene|tengo|ha tomado|ha bebido|ha estado) )?(?:mas (?:de|lejos (?:de|que))|arriba de)|\b(?:como|a lo) (?:mucho|maximo|mas)|\bno (?:me |se |ha |he )?(?:pas|sup|exced|rebas)[a-z]* (?:de )?(?:los |las |el |la )?(?:de )?|[不沒没未]有?(?:喝|吃|攝取|停|放)?(?:到|了)?超[過过]|不[多大]於|\b(?:khong|chua|chang|dung)(?: (?:he|den|phai|bi|uong|an|dung|nen|tung)){0,2} (?:vuot(?: qua)?|qua|hon|tren)|(?<![а-я])не (?:(?:выпи|пил|съе|ел|набра|прибав|был|превы)[а-я]* )?(?:дольше|больше|более)|NOT_RU(?:дальше|выше)|(?<![а-я])не превы[а-я]+) ?$`), spelled(String.raw`^ ?(?:[도가이은는을를] ?)?(?:아직 ?)?(?:(?:조금|살짝|약간|좀) ?)?(?:안 ?넘|못 ?넘|넘지 ?(?:는 ?|도 ?)?(?:않|안|못)|이하(?!NOT_KO)|이내|[以之][內内下]|or (?:less|fewer|under)\b|,? (?:at (?:the )?most|max(?:imum)?|tops)\b|o menos|(?:como|a lo) (?:mucho|maximo|mas)\b|tro xuong|или (?:меньше|менее)|максимум)`)],
  ["less", spelled(String.raw`(?:нет(?: еще)? и|(?<!NOT_EN )(?:less|closer|nearer|shorter|lower|fewer|cooler|colder) than|(?<!NOT_ES)mas (?:cerca|corto) (?:de|que)|(?<![不沒没未]有?)[小近短低][於于]|(?<!NOT_VI)\b(?:gan|ngan|thap|nho) hon|(?<!NOT_RU)(?:ближе|короче)(?: чем)?|(?<!NOT_EN )(?:\bunder|below)|\bnot(?: even| quite| yet)?(?: been)?(?: even| quite)?(?: for)?|n't(?: even| quite)?(?: been)?(?: even| quite)?|(?<!NOT_ES)menos de|no lleg(?:an?|o|amos|aron|aba|ue) a|no han? pasado(?: ni)?|\bni(?: a)?|(?<!NOT_ES)(?:por )?debajo de(?: l[oa]s?)?|(?<!NOT_EN )(?:\bwithin|\binside)|nowhere (?:near|close to)|ni cerca de|far from|далеко до|dentro de(?: l[oa]s?)?|不到|不足|不滿|不满|[未沒没]有?(?:煮沸|煮|燒|滾|沸騰|放|離|隔|撐)?(?:到|夠|够|滿|满|足)|唔夠|(?<![不沒没未]有?)少[於于]|[沒没]有?|(?<!NOT_VI)(?:\bduoi|\bit hon)|chua (?:den|toi|day|duoc)|khong (?:den|toi|duoc)|(?<!не )(?:меньше|менее)|не прошло(?: и)?|(?<![а-я])не|нет и|(?<!NOT_RU)ниже|\bchua (?:\S+ ){0,4}du) ?$`), spelled(String.raw`^ ?(?:[도가이은는을를] ?)?(?:아직 ?)?(?:채 ?)?(?:(?:조금|살짝|약간|좀) ?)?(?:(?:다 ?)?(?:안|못) ?채[우웠워운]|안 ?[되돼된됐]|못 ?[되미]|(?<=도 ?)(?:안|못) |보다 ?(?:더 ?|좀 ?|조금 ?)?(?:적|덜|짧|낮|가까)(?!지 ?(?:는 ?|도 ?)?(?:않|못|안))|미만(?!NOT_KO)|아래(?!NOT_KO)|不到|не прошло)`)],
  ["bit", /(?:(?:a (?:bit|little|touch|hair)|slightly|just) (?:over|more than|above|past)|(?:un |a |por )?(?:poco|poquito) mas de|稍微超過|剛過|刚过|剛超過|nhinh hon|чуть (?:больше|более)|немного больше) ?$/, /^ ?(?:(?:and )?(?:a (?:bit|little)|slightly|un p[a-z]+|чуть|немного) (?:more|over|mas|больше|более)|and (?:a bit|a little|change|some)|y pico|y (?:un )?(?:poco|poquito)|and then some|long\b|largos\b|co (?:du|thua)\b|(?:이 ?)?남짓|(?:[을를이은는] ?)?(?:조금|좀|살짝|약간) ?(?:넘|더|이상)|多一[點点]|多[點点]|[出超]頭|hon (?:mot )?(?:chut|ti)|с (?:лишним|небольшим|хвостиком|чем-то|копейками)|и (?:чуть|немного))/],
  ["more", spelled(String.raw`(?:more than|\bover|above|(?<!the |last )\bpast|at least|longer than|upwards of|NOT_EN (?:less|fewer|lower|shorter|closer|nearer|cooler|colder) than|NOT_EN (?:under|below|within|inside)|NOT_ES(?:menos de|debajo de|mas cerca (?:de|que))|\bno (?:ha |han )?baj(?:a|o|aba|ado|aron) (?:nunca )?de|[不沒没未]有?[少低小短近][於于]|NOT_VI(?:duoi|it hon|thap hon|gan hon|ngan hon|nho hon)|NOT_RU(?:ниже|ближе|короче)|mas de|(?:por lo menos|al menos|(?:como |de )?minimo)(?: (?!no\b)[a-z]+){0,2}|pas[aoe]n? de|(?:최소(?:한|로)?|적어도|못해도)(?: ?(?:한|약|대략))?|\bnot (?:just|only)|\bno solo|khong chi|не (?:только|просто)|超過|超过|[多大]於|[多大]于|(?:至少|起碼|最少|少說)(?:也|都)?(?:有|喝|吃|停|放|離|過)?(?:了|掉|過|有)?|不[只止]|\bhon|\btren|it nhat(?: (?!khong\b)[a-z]+){0,3}|vuot(?: qua)?|больше|более|свыше|дольше|(?:минимум|по (?:крайней|меньшей) мере)(?: (?!не )[а-я]+){0,2}|не меньше|не менее) ?$`), spelled(String.raw`^ ?(?:[을를이은는도] ?)?(?:(?:훌쩍|한참|훨씬|가볍게|거뜬히|충분히) ?)?(?:이상|넘[게는었은어겼긴김음고네]|(?:아래|미만|이하|밑)NOT_KO)|^ ?보다 ?(?:더 ?)?(?:적지|짧지|낮지|가깝지|덜하지)(?:는|도)? ?(?:않|못|안)|^ ?보다 ?(?:더|훨씬|좀 더|많|오래|멀|길|높)|^ ?(?:以上|有[多餘余]|多(?!久|[遠远]|少|了| ?[\d一二兩两三四五六七八九十半]|[這那麼喝吃重出煮])|plus\b(?! ?\d)|\+(?! ?\d)|or (?:maybe )?(?:more|longer)|,? ?(?:maybe|if not|probably|quiza|a lo mejor|tal vez) (?:more|longer|mas)|o mas|tro len|hon(?! (?:hom|hoi|truoc|luc|tuan|thang|so|binh|moi))|(?:или|а то и|может|может быть),? (?:больше|дольше))`)],
  ["almost", /(?:almost|nearly|close to|getting on for|\bcasi|거의|差不多(?:要|快)?到|快(?:要|到)?|將近|将近|接近|\bgan(?: (?:toi|den|duoc))?|\bsap|почти|без малого) ?$/, /^ ?(?:가까이|다 ?되|다 ?돼)/],
  ["about", /(?:about|around|roughly|like|~|\bunos|\bcomo|약|대략|大概|大[約约]|差不多|khoang|\btam|около|примерно|где-то) ?$/, /^ ?(?:정도|쯤|左右|or so|mas o menos|примерно)/],
  // "28일 지났어요": so long at the least, and a little more, maybe.
  ["past", /\bda (?:troi )?qua ?$/, /^(?:이|도|은|는)? ?(?:다 ?|벌써 ?|이미 ?)?(?:지났|지나 ?버|지난 ?(?:거|것|게|건|인슐린|상태|뒤|후|지)|경과)/],
];
/** Said of the limit when it stands in front of it: "less than", "no more than". @param {string} front */
const belowIt = (front) => BOUNDS[0][1].test(front) || BOUNDS[1][1].test(front);

/** "One pound short of three pounds", 還差一磅才到三磅. The three was not reached, and the one is no amount of its own. */
const SHORT_OF = /(?:(?:short|shy) of(?: the)?|\blejos de(?: l[oa]s?)?|\bfalta(?:n|ba|ban)? [^.;?!]{1,28} (?:para|a)(?: (?:llegar|completar|cumplir|alcanzar))?(?: a)?(?: l[oa]s?)?|差(?!不多)[^，。,；;?!？！]{0,10}(?:才|就)?[到滿满夠够達达]|\bthieu [^,.;?!]{1,24} (?:moi|la) (?:du|toi|den|duoc|dat)|\bcon [^,.;?!]{1,20} nua (?:moi|la) (?:du|toi|den|duoc|dat)|не (?:хватает|хватило) [^.;?!]{1,24} до) ?$/;
const SHORT_OF_AFTER = /^ ?(?:(?:까지|에)(?:는|은|도|서)? ?(?:아직(?:도|은)? ?)?(?:(?:한 ?)?(?:조금|좀|약간|살짝|[\d.]+|[가-힣]{1,4}) ?(?:킬로(?:그[램람])?|파운드|리터|밀리(?:리터|그[램람])?|시간|분|도|일)?(?:이|가|은|정도|쯤)? ?)?(?:더 ?)?(?:못 ?미|미달|남[았아]|모자[라랍란]|부족|멀[었리])|не (?:хватает|хватило|дотя|дош|дох|доб))/;
const SHORT_BY = /(?:(?:還|还|只|就|仍)?差|\b(?:con )?thieu|\bfalta(?:n|ba|ban)?|не (?:хватает|хватило))(?:了| ?大?[概約约]| khoang| chung| solo| como| un[oa]s?| еще| всего| только)? ?$/;
const SHORT_BY_AFTER = /^ ?(?:(?:short|shy) of|to go\b|nua (?:moi|la) (?:du|toi|den|duoc|dat)|(?:이|가|은)? ?(?:정도|쯤)? ?(?:모자[라랍란]|부족|남[았은아])|не (?:хватает|хватило))/;

/** What is left in the bottle, before and behind its amount. The first ones say that it comes off the amount before. */
const BUT_FOR = /(?:\ball but(?: the last| about)?|(?<!nothing )\bexcept(?: for)?(?: the last| about)?|\bminus|(?<!\bal |\blo |\bo )\bmenos|(?<!nada )\b(?:salvo|excepto)|\btru|(?<!ничего )кроме|минус)(?: (?:como|unos|khoang|примерно|около|about|the))? ?$/;
const LEFT = /(?:\ball but(?: the last| about)?|(?<!nothing )\bexcept(?: for)?(?: the last| about)?|\bminus|\bleaving|\bleft|(?<!\bal |\blo |\bo )\bmenos|(?<!nada )\b(?:salvo|excepto)|\bqued(?:o|aron|a|an)|\bsobr(?:o|aron)|\bdej(?:e|o|ando)|[剩][下了]?|\b(?:con lai|chua lai|de lai|tru|chi con)|(?:остал[а-я]+|оставил[а-я]*|кроме|минус))(?: (?:como|unos|solo|khoang|примерно|около|about|the))? ?$/, LEFT_AFTER = /^(?:[^\d,.;?!]{0,12}(?:만|은|정도|쯤|이) ?남(?:기|겼|긴|았(?!던))| ?남(?:기|겼|긴|았(?!던)))|^ ?(?:[沒没]喝完(?!的)|剩下(?!的)|(?:was |were |is )?left\b(?! (?:to|until|before))|con lai|chua uong|(?:не допил|остал[а-я]+|оставил))/;
/** Put into a bottle, which is not yet drinking it. */
const FILLED = /\b(?:(?:re)?fill(?:ed)?|poured|made|brewed|mixed|started (?:out )?with|took|brought|carried)\b|담[아았]|채[웠워우]|따[라랐]|부[어었]|[裝装倒盛泡沖冲][了滿满]|\b(?:re)?llen[eoa]|\bserv[ií]|\bprepar[eoé]|\bhice\b|\brot\b|\bdo day\b|\bpha\b|нали[а-я]+|наполн[а-я]+|завари[а-я]+|развел/;
/** And then it was drunk after all: "the 800 mL left in the jug I had this afternoon". */
const DRUNK_UP = /\bdrank\b|\bhad\b|(?<!n't |not |never )\bfinish|\bthis (?:morning|afternoon|evening)\b|(?<!안 ?|못 ?)(?:마[셨시]|먹)|비[웠우]|(?<![沒没不未]|[沒没]有)[喝吃飲饮]|(?<!(?:chua|khong) )\buong\b|\bhet\b|(?<!не )(?:выпи|допи)[а-я]*|\btom[eoé]\b|\bbeb[iíe]|\btermin/;

/** So much is still allowed, before and behind its amount. */
const STILL_LEFT = [/(?:\bqued(?:an?|aban?)|\bfaltan?|\bfaltaban?|還剩|还剩|[還还]可以喝|[還还]能喝|\bcon lai|остава[а-я]+|оста[её]тся)(?: (?:solo|unos|como|только|около|khoang))? ?$/, /^ ?(?:more )?(?:left|to go|remaining|until|before)\b|^ ?nua\b|^ ?(?:이|가|은|는|만)? ?남/];
/** The same, said before it: "and drank 800 mL left from lunch". */
const DRANK = /\b(?:drank|drunk|finished|downed)\b|마[셨시]|먹|[喝吃飲饮]|\buong\b|(?<!не )(?:выпи|допи)[а-я]*|\btom[eoé]\b|\bbeb[iíe]|\btermin/;
/** Any verb that takes it in. */
const ATE = new RegExp(`${DRANK.source}|\\bhad\\b|\\bate\\b|\\beaten\\b|\\bcomi|\\ban\\b|съе|\\bused\\b|\\bwent through\\b`);
/** Whatever may still have happened to it. */
const GONE_TOO = /\b(?:also|too|then|gone|finished|empty|later)\b|도 |[也又再]|後來|tambien|luego|\bcung\b|\broi\b|тоже|потом|затем/;

/** "I didn't boil it a full minute." Only for minutes: nobody boils for five hours. */
const UNBOILED = /(?:n't (?:let it )?(?:boil|cook|heat)(?: it| the water)?(?: for)?|\bno (?:la |lo |le )?(?:herv\S+|deje hervir)(?: el agua)?(?: por| durante)?|не (?:про|вс)?кипят[а-я]+(?: [а-я]+)?) ?$/;

/** Words around an amount that say how it goes with the others. */
const TOTAL = /total|altogether|all together|all told|in all\b|combined|adds? up|came to|comes to|\bsum\b|sumando|juntando|todo junto|총|합쳐|합치|합해|합하|합계|전부(?= ?(?:다 ?)?(?:합|해서|더하|$))|다 해서|계산해|共|總計|总计|合計|加起來|加起来|全部(?=(?:加|合|共|是|有)*$)|tong cong|ca thay|tat ca|cong lai|gop lai|всего(?! лишь)|итого|в сумме|общей сложности|все вместе/;
/** The total of more than one meal. */
const SO_FAR = /\b(?:the day|today|so far|altogether|all together|combined|both|by now)\b|all day|\bhoy\b|\bdia\b|hasta ahora|\bjunt|\bambas|오늘|하루|지금까지|합쳐|합해|합하|今天|一天|整天|到現在|目前|加起來|\bhom nay\b|\bca ngay\b|cong lai|gop lai|сегодня|за день|вместе|на сейчас/;
const TODAY_TOO = /\b(?:today|hoy|hom nay)\b|오늘|今天|сегодня/g;
/** "By dinner it was 1,400 in total." */
const UP_TO = /\b(?:after|by|until|till|before|hasta|despues de|antes de|para (?:la|el)|den|sau|truoc)\b(?: \S+)? (?:\S+ )?(?:breakfast|lunch|dinner|supper|noon|bed|night|evening|desayuno|almuerzo|cena|comida|noche|bua|sang|trua|chieu|toi|dem)|(?:아침|점심|저녁|밤)(?:까지|을? ?먹고| ?후| ?이후)|(?:到|直到)[早午晚]|[早午晚][餐飯上]?(?:之?後|以後|為止)|(?:до|после|к) (?:завтрак|обед|ужин|вечер|утр|ноч)/;
/** Named together, and then one number for all of it: "entre el agua y el café junté", 水加上湯大概是. */
const TOGETHER = /\b(?:between|counting|including) (?:the|my|all|everything)\b[^\d.;]{4,60}$|\bentre (?:el|la|lo|los|las|agua|cafe|todo)\b[^\d.;]{2,60}$|\bcontando\b[^\d.;]{2,40}$|포함해?[^\d.]{0,20}$|(?:加上|連|包括)[^,;\d，。；]{1,12}(?:是|有|共|內|到|了)[^,;\d，。；]{0,6}$|\b(?:tinh (?:ca|luon)|ke ca|gom ca)\b[^\d.;]{2,50}$|(?:вместе с|считая|включая|с учетом) [^\d.;]{2,50}$/;
/** "So that is", "son", "вышло": a total, when it is the sum of the others. */
const SO = /\bso\b(?! (?:dien|nha|phong|do|luong|xe))|that'?s|that is|\bmak(?:es|ing)\b|which is|equals?|=| - |\bson\b|o sea|es decir|\bhacen?\b|\bdan?\b|[이으]?니까|그럼|그러면|해서|즉|就是|等於|等于|\bla\b|\btuc\b|\bthanh\b|tinh ra|算下來|算起來|셈|llevo\b|вышл|выход|получ|набра|набеж|это|то есть/;
/** The total of a day, so what is told of its hours is in it. */
const WHOLE_DAY = /all day|whole day|entire day|en todo el dia|al dia|하루|一天|整天|ca ngay|mot ngay|за (?:весь )?день|за сутки/;
/** Weaker: the day is named, not the sum. */
const DAYLONG = /all day|whole day|for the day|en todo el dia|모두|하루 종일|一整天|整天|ca ngay|за весь день|за день|за сутки/;
const MORE = /에다|(?:병|컵|잔|그릇|봉지|통)에 |까지|\bwith\b|\bcon\b|\bvoi\b|another|one more|\bplus\b|\bthen\b|\band\b| n |&|on top|\balso\b|again|\by\b|\bluego|\bmas\b(?! de| o menos)|despues|\botr[oa]|ademas|tambien|그리고|하고|(?:먹|마시|비우|들|[였었았셨])고 |이랑|랑 |과 |와 |또|추가|더 |다음에|이어서|이어 |跟|與|以及|還有|还有|又|再|和|同埋|加|另外|然後|\broi\b|\bva\b|\bthem\b|\bnua\b|\bcong\b|(?<![а-я])и(?![а-я])|еще|потом|плюс|затем/;
/** "1,850 mg is under it, right?", 1,200 mg như vậy: the one that was told already. */
const THEN_SO = /^ ?(?:nhu vay|nhu the|vay|thi|la |이면|정도|면 |이라|這樣|的話|is\b|stays|isn't|would|es\b|esta\b|это|так|- это)/;
/** Of these, the ones that put something on top of what was counted. */
const ONTOP = /another|one more|\bmore\b(?! or less)|\bplus\b|on top|\botr[oa]|\bmas\b(?! de| o menos)|ademas|또|추가|더 |그 ?(?:뒤|다음)|거기에|又|再|另外|加|\bthem\b|\bnua\b|\bcong\b|еще|плюс/;
/** A limit named as one. */
const LIMIT = /not? (?:to )?(?:go|exceed|pas[oae]|puedo|debo|debe)|(?:don'?t|can'?t|shouldn'?t) (?:go|have|drink|exceed)|\bstay\b|不[能可要得准](?:以)?[超喝吃]|別超|别超|нельзя|велел|[離离距] ?$|(?<![а-я])до ?$|limit|maxim|\bmax\b|\bcap\b|\bcaps\b|cut-?off|threshold|\btope\b|\bmarca\b(?= (?:los |las )?\d)|umbral|(?<!sw)allowed|supposed|paper|sheet|\bsays?\b|\btold me|\brule|limite|papel|hoja|\bdice|\bdijo|한도|제한|기준|종이|최대|上限|限[制度]|紙|单子|單子|gioi han|to giay|giay (?:ghi|noi|dan|bao)|\bmuc\b|(?<!\b(?:toi|minh|em|da|me|bo|vo|chong|nha|vua) )\bghi\b(?! (?:lai|chep|nhan|so))|\bdan\b(?! dien)|aguant|\bdura\b|good for|\blasts?\b|버티|버틸|能放|可放|(?:de|giu) duoc|хран|годен|лимит|предел|норм|бумаг|лист(?:е|ке|ок)|памятк|инструкци|написано|указано|сказано|規定|上面[寫說]|\bhow (?:far|long|much|hot) (?:is|are)\b|(?:doctor|\bdr|nurse|ward|hospital|clinic|pharmacist)[a-z.']*(?: [a-z]+){0,2} (?:said|wants?|wrote|asked|set)\b|(?:bac si|y ta|benh vien)(?: [a-z]+){0,2} (?:noi|bao|cho phep|yeu cau)\b|(?:醫生|護士|醫院|護理師|大夫)[^,，。\d]{0,3}(?:說|講|交代|要求|叫)(?!話|[^。\d]*[，,；;][^。\d]*我(?![^。\d]*(?:可以|只能|最多|能|該|要)))|(?:врач|доктор|медсестр)[а-я]*(?: [а-я]+){0,2} (?:сказал|назначил|разреш|просил)[а-я]*/;
/** What a can or a packet says is no limit. */
const LABEL = /label|bao bi|\bcan\b(?!')|\bbox|pack|\bbag|etiqueta|\blata\b|sobre|라벨|봉지|포장|캔|標籤|标签|包裝|包装|罐|nhan\b|\bgoi\b|\blon\b|этикет|упаков|пачк|банк/;
/** What a scale or a clock says is no limit either. */
const DEVICE = /scale|meter|thermo|watch|phone|clock|bascula|balanza|\btermo|reloj|체중계|저울|온도계|體重[計機]|溫度計|秤|cai can|nhiet ke|dong ho|весы|термо|градусник|часы/;
/** Words that compare. What follows is the limit when their own amount came before. */
const AGAINST = /under|below|debajo de|encima de|dentro de|\bover\b|past|more than|less than|\bpas[aoeé]|mas de|menos de|未到|不到|沒到|超過|超过|\bhon\b(?! hom)|(?<!hom |toi |dem )\bqua\b|\bduoi\b|vuot|chua (?:toi|den)|больше|меньше|(?<![а-я])до(?![а-я])(?! (?:того|этого))/;
/** What somebody may have: "I can have 2 liters", 2리터까지 마셔도 된대요, 可以喝兩公升. Right before the number, and right behind it. Folded text. */
const ALLOWED = [new RegExp([
  String.raw`\b(?:can|may|(?:am|is|are|was|were|'m|'re|'s) allowed(?: to)?|get to|got to|lets? (?:me|us|him|her|them)|allow(?:s|ed)? (?:me|us|him|her|them)(?: to)?|(?:said|says|told me|told us)(?: that)? (?:i|we|he|she) could|(?:ok|okay|fine|safe|alright|all right|permission) (?:for (?:me|us|him|her) )?to)(?: (?:only|safely|still|just|probably|easily))*(?: (?:drink|have|eat|take|use|gain|put on|go|be|be out|sit|sit out|stay|stay out|keep(?: it)?|leave it|last|boil|wait)(?: (?:it|out|up|to|about|around|at|most|for|as|much|many|a|day|total|only|water|salt|sodium))*) $`,
  String.raw`\b(?:allowed|permitted) (?:about |up to |only )?$`,
  String.raw`(?<!\bno )\b(?:pued[oae]n?|podemos|podria|(?:me|nos|le) (?:deja|dejan|dejo|dejaron|permite|permiten|permitio|autorizo|autoriza)|esta (?:bien|permitido)|se puede|(?:tengo|dio|dieron) permiso (?:de|para))(?: (?:solo|tranquilamente))*(?: (?:tomar|beber|comer|consumir|ingerir|subir|estar|dejar(?:la|lo)?|quedar(?:se)?|pasar|durar|aguantar|hervir)(?: (?:fuera|hasta|unos|unas|como|maximo|solo|al|dia|un|total|agua|sal|sodio|de))*) $`,
  String.raw`(?:可以|(?<!可)能夠?|讓[我他她您]|[允准]許?[我他她您]?|容許)(?:[我他她您]|每天|一天|一日|再|只|大概|大約|最多|到|的|水|鈉|鹽|在|外面|室溫)*(?:喝|吃|攝取|放|擺|胖|重|增加|煮|停)(?:到|的|水|鈉|鹽|在|外面|室溫|大概|大約|最多|個|了(?!\d))* ?$`,
  String.raw`\b(?:duoc(?: phep)?|co the|cho(?: phep)?(?: toi| em| con| minh| chau)?)(?: chi)? (?:uong|an|de|dung|nap|tang|giu|bao quan)(?: (?:nuoc|muoi|natri|ngoai|ben|trong|toi da|toi|den|khoang|nhieu nhat|moi ngay|mot ngay|them|o|phong))* $`,
  String.raw`(?<![а-я])(?:можно|разреш[а-я]+|позвол[а-я]+|(?:могу|может|можем) (?=[а-я]))(?: (?:мне|ей|ему|нам|пить|выпить|выпивать|есть|съесть|съедать|употреблять|держать|хранить|лежать|стоять|прибавлять|набирать|до|по|только|около|примерно|максимум|воды|соли|натрия|в день|без холодильника|вне холодильника|при комнатной температуре))* $`,
].join("|")), new RegExp([
  String.raw`^ ?(?:of [a-z]+ )?(?:(?:a|per|each) day |daily |total |outside |out )?(?:is|are|'s|was|would be|should be)(?: (?:perfectly|totally|still|just|probably|all|quite|about))* (?:ok|okay|fine|allowed|enough|safe|good|alright|right|plenty|permitted|no problem)\b`,
  String.raw`^ ?(?:de [a-z]+ )?(?:al dia |por dia |diarios? |fuera )?(?:esta|estan|es|son) (?:bien|permitid|suficiente|segur|aceptable)`,
  String.raw`^ ?(?:(?:물|소금|나트륨|하루에?|매일|정도|쯤|씩|밖에|실온에|상온에)[을를은는도]? ?|까지[는도]? ?|[만은는를을도] ?)*(?:마셔|먹어|드셔|둬|놔|있어|나가|늘어|쪄|끓여|내버려 ?둬|보관해|섭취해)도 ?(?:된|됨|돼|되|괜찮|좋|상관 ?없)|^ ?(?:정도)?까지[는도]? ?(?:된|돼|되|괜찮|허용|가능)|^ ?(?:정도)?(?:이면|면) ?(?:된[다대]|돼|충분|괜찮)|^[^.?!\d,]{0,8}(?:허용|허락)`,
  String.raw`^ ?(?:的?(?:水|鈉|鹽))?(?:以內|之內)?(?:就|都|也|是|還)*(?:可以|沒問題|沒關係|足夠|安全|還好|允許)`,
  String.raw`^ ?(?:nuoc |natri |ben ngoai )?(?:moi ngay |mot ngay )?(?:la |thi )?(?:duoc(?! (?:hom|roi))|khong sao|an toan|cho phep)\b`,
  String.raw`^ ?(?:воды |соли |натрия )?(?:в день |в сутки )?(?:[—-] ?|это )?(?:можно|разреш|нормально|допустим|достаточно|хватит|безопасно|не страшно)`,
].join("|"))];
/** "The doctor said", "she lets me": then it is somebody's word, also when the sentence ends in a question. */
const GRANTED = /\blets?\b|\ballow|\bpermit|\bdej(?:a|an|o|aron)\b|\bpermit|\bautoriz|대요|다고|다는|라고|래요|허락|허용|[讓准]|允許|\bcho (?:phep|toi|em)\b|разреш|позвол/;
const LIMIT_AFTER = /^ ?(?:(?:is|es|[이가은는]|是|la|это|-)? ?(?:the |my |el |mi )?(?:limit|max|제한|기준|한도|上限|gioi han|предел|норма)|(?:의|的)? ?(?:limit|max|한도|기준|上限|標準)|이하|미만|[이가]? ?(?:넘어야|되어야|돼야|넘으면)|까지(?! ?(?:마셨|마시고|먹었|먹고|더|했))|이?라[고는던]|之內|以內|[를을은는]? ?(?:안 ?)?넘(?:기지|지|으면)|(?:이상|넘게)? ?(?:더 ?)?(?:늘|찌|불|오르|올라가|나가)[가-힣]{0,2}면[^.?!\d]{0,12}(?:전화|연락|병원|부르|알리|오라))/, AGAINST_AFTER = /^ ?(?:(?:vs\.?|versus|against)(?![a-z])|[를을은는이가]? ?(?:안 ?)?넘|이상|以上|or (?:more|less|over|under)|o (?:mas|menos)|tro (?:len|xuong)|или (?:больше|меньше))/;
/** Asked, not told: "am I over 2 liters". */
const IS_IT = /\bco (?:bi )?(?:qua|vuot)|\b(?:is|am|are|that's|did|does)(?: [a-z]+){0,3} (?:over|past|above|more than|under|below)|(?:有[沒没]有|是不是|算不算)[超過过到]|\b(?:me )?(?:pase|paso) de|это (?:больше|меньше)/;
/** The amount before in other words: "64 oz, that is 1.9 liters". */
const AGAIN = /that'?s|that is|which is|\bi\.?e\b|equals?|=|o sea|es decir|eso es|\bson ?$|mas bien|즉|그러니까|이?니까|就是|等於|即|\btuc\b|\bla ?$|то есть|т\.? ?е\.|это/;
/** Nothing between two numbers but doubt about the first: "about 1.8, maybe almost 2". Any other word may be one more thing that was eaten. */
const DOUBTS = /^(?:[\s,.;:()~]| -|的?[水鈉钠]|(?:of|water|sodium|fluids?|today|so far|de agua|de sodio|agua|sodio|hoy|воды|натрия|жидкости|сегодня|nuoc|natri|hom nay|물|나트륨|오늘|今天|well|maybe|perhaps|probably|possibly|if not|or|like|about|around|almost|nearly|roughly|close to|more|less|than|over|under|an?|bit|little|just|slightly|at least|say|i think|actually|really|exactly|it was|it'?s|is|even|not quite|exact[a-z]*|dung|vua|ровно|정확히|剛好|正好|bueno|quizas?|tal vez|a lo mejor|como|casi|un[oa]s|mas|menos|de|o|un|poco|cerca|al menos|아마|약|거의|대략|한|조금|좀|더|정도|쯤|또는|혹은|아니면|이나|大概|大[約约]|差不多|快要?|[將将]近|接近|可能|也許|或者?|左右|還是|还是|稍微|多|khoang|tam|chac|co le|gan|hon|hay|hoac|duoi|tren|chung|около|почти|примерно|где-то|ну|или|может|быть|чуть|больше|меньше|даже|наверное)(?![a-zа-я]))*$/;
/** @param {string} gap between two numbers */
const doubted = (gap) => DOUBTS.test(gap) && /\p{L}/u.test(gap.replace(/的?[水鈉钠]|(?<!\p{L})(?:of|water|sodium|fluids?|today|so far|de|agua|sodio|hoy|воды|натрия|жидкости|сегодня|nuoc|natri|hom nay|물|나트륨|오늘|今天)(?!\p{L})/gu, " "));
/** What comes after a number and says that it is of something else: "1,000 mg from the chips". */
const OF = /^ ?(?:from|in (?!total|all)|for|with|of (?!it|sodium|salt|water|fluid|liquid)|en (?!total)|de (?!sodio|sal\b|agua|liquido)|del\b|por |из|от |в (?!день|сумме|общей|сутки)|на |за (?!день|сутки|сегодня)|에서|에 |짜리|trong|cua|tu )/;
/** Words that put their own amount, or someone's say, after a comma: not one more item of a list. */
const SAYS = /\b(?:drank|had|have|said|says|told|yes|yeah|only|tome|bebi|tengo|dice|dijo|si|solo|la|noi|uong|ghi|giay)\b|마셨|라고|네 |예 |喝|是|寫|说|說|對|выпил|говор|да|это/;
const YES = /\b(?:yes|yeah|yep|si|dung|vang)\b|네|예 |[對对]|是的|(?<![а-я])да(?![а-я])/;
const MEAL = /mediodia|midday|\bbed|睡前|перед сном|на ночь|자기 전|잠들기 전|antes de (?:dormir|acostar)|truoc khi ngu|정오|полдень|breakfast|lunch|dinner|supper|noon|morning|evening|night|desayuno|almuerzo|cena|comida|merienda|manana|tarde|noche|아침|점심|저녁|간식|밤|早|午|晚|\b(?:sang|trua|chieu|tối|buoi toi)\b|утр|обед|ужин|завтрак|днем|вечер|ночью/;
/** An hour of its own: "20 oz at 8, 20 oz at 3". */
const CLOCKED = /\b(?:at|a las?|luc) \d|(?<![а-я])в \d|\d ?(?:시(?!간)|[點点]|gio|:\d\d)/;
/** Ate or drank a part of it: "the can says 2,200, but I only had a third". */
const PARTLY = /\bonly|\bjust|\bhalf|\bthird|quarter|\bsolo\b|mitad|tercio|\d만|반만|조금만|只|一半|\bchi\b|\bnua\b|только|половин|треть|четверт/;
/** A part of what is named: "half of a 2 liter bottle", 2公升的水壺喝了一半. */
const PART = /(half(?! past)|mitad|половин[а-я]*|nửa|(?:a|one) third|tercio|треть)(?: (?:of|de))?(?: [^\s\d,.;?!]+){0,3} $/, PART_AFTER = /^[^\d,.;?!，。]{0,9}(?:一半|절반| 반(?=[ 만쯤]|$))|^[^\d.;?!]{0,20}(?:drank|had|ate|tome|comi|uong|an|выпил[а]?|съел[а]?) (?:about |only |just |solo |chi |только )?(?:half|(?:la )?mitad|nửa|половину)(?: of it)?(?= ?(?:[.,;?!]|$))/;
/** What may stand between two numbers when the second puts the first right. */
const INSTEAD = /^,? ?(?:(?:maybe|or|or maybe|perhaps|no|actually|well|quiza|quizas|o|tal vez|a lo mejor|o tal vez|mejor dicho|아니|아니면|아마|或|或者|還是|还是|可能|也許|不對|hoac|hay|co the|hay la|может|может быть|или|нет|вернее|а то и),? ?){1,2}$/;
/** Numbers that name a house, a bus or a person's years, before and after. */
export const NAMES = /(?:\b(?:el|ward|apartment|apt|unit|suite|house|building|number|bus|route|highway|exit|channel|gate|page|size|talla|zapatos? del|floor|room|bed|train|tram|chapter|autobus|bus|ruta|calle|avenida|carrera|casa|edificio|numero|num|piso|apartamento|apto|departamento|depto|habitacion|cuarto|pagina|canal|puerta|xe buyt|can ho|phong)|номер[а-я]*|дом[аеу]?|квартир[а-я]*|кв\.?|автобус[а-я]*|маршрут[а-я]*|трамва[а-я]*|этаж[а-я]*|кабинет[а-я]*|палат[а-я]*|канал[а-я]*|подъезд[а-я]*|размер[а-я]*|страниц[а-я]*|рост[а-я]*|\bheight|\bestatura|\bmido|\bcao|키[가는]?|身高)(?: (?:number |numero |номер |so |#)?)?$/;
/** The same in Vietnamese, read with its tones: số is a number, so compares. */
const NAMES_VI = /(?:số(?: nhà| xe| phòng)?|tầng|phòng|quận|kênh|trang|tuyến|đường|(?:tới|đến|vào|hẹn|là|hôm|từ|hồi|ra|lạnh|mở|lấy|mua|bữa|mùng|mồng) ngày) ?$/;
const NAMED = /^(?:[a-rt-z](?![a-z])|(?:st|nd|rd|th)? (?:[a-z'.]+ ){1,2}(?:street|st|road|rd|avenue|ave|drive|lane|blvd|boulevard|court|place|way|terrace)\b| ?(?:bus|train|tram|percent off)\b| ?번 ?(?:버스|출구|방|채널)| ?동(?![안네생])| ?호(?![텔])| ?(?:號|号|路|巷|弄|室)|-?й(?![а-я])|-?го(?![а-я])|-?е(?![а-я])| числа|-?я (?:квартир|улиц))/;
export const PRICE = /(?:\b(?:costs?|paid|pay|spent|charged|costo|cuesta|pague|gaste)(?: (?:it|me|us|about|only|like|unos|como|khoang))?|стои[а-я]*(?: он[аои]?)?|заплати[а-я]*|потрати[а-я]*) ?$/;
const AGED = /(?:\b(?:son|daughter|boy|girl|child|kid|cousin|aunt|uncle|friend|grand(?:son|daughter|child|kid)|baby|husband|wife|mother|father|mom|mum|dad|sister|brother|niece|nephew|neighbou?r|he|she|i)(?:-in-law)?(?:'s| is|'m| am)?(?: now| only| just| about| almost| already)?(?: turned| turning)?|\b(?:turned|turning|aged?|cumpli[oa]|cumple|cumplir|cumpli)|나이[는가]? ?|今年|年紀|\bedad:?|\btuoi la|возраст:?|(?:внук[уе]?|внучк[еу]|сын[уе]?|доч(?:ери|ке)|муж[уе]?|жен[еу]|мне|ему|ей)(?: уже| скоро| исполнилось| всего)?) ?$/;
/** "She is 72" may be a weight or a pulse; "my mother is 72" is her age. */
const PRONOUN = /(?:\b(?:he|she|i)(?:'s| is|'m| am)?|мне|ему|ей)(?: now| only| just| about| almost| already| уже| скоро| всего)? ?$/;
export const MANY = /(?:\b(?:somos|quedamos|eramos|we are|we're|there(?:'s| are| were)|hay)|(?<![а-я])нас) ?$/;
/** More of it, with no number: "2 liters and then some". */
/** "A 2-liter bottle and half of another": half as much again. */
const HALF_MORE = /\bhalf (?:of )?(?:another|one more|the (?:next|other|second))(?: one)?\b(?! (?:lit|l\b|gal|quart|pint|cup|glass|oz|ounce|pound|kilo|hour))|\bmitad de (?:otr[oa]|la (?:otra|segunda|siguiente))|(?:다른|또|하나 ?더) ?(?:한 ?)?(?:병|컵|잔|통|거|것|하나)?(?:도|은|을|의)? ?(?:절반|반)(?![가-힣]*찬)|另外?一?[瓶杯壺壶罐]的?一半|половин[а-я]* (?:другой|второй|следующ|еще одной)|\bnua (?:chai|ly|coc|binh|lon) (?:khac|thu hai)/;
/** "A bottle of 1.1 L, and later another one": what it is one more of was not counted. */
const SAME_AGAIN = /\b(?:another(?: one)?|one more)(?= ?(?:$|[.,;!?]|(?:with|at|for|in|after|before|and|later|today|tonight|this|that|just|like|of)\b))|\b(?:otr[oa]|un[oa] mas)(?: (?:igual|mas))?(?= ?(?:$|[.,;!?]|(?:a|en|con|por|al|despues|de es[oa]s|y)\b))|еще од(?:ин|на|ну|но)(?: так(?:ой|ая|ую|ое) же)?(?= ?(?:$|[.,;!?]|(?:на|в|за|к|перед|после|и|вечером|утром|днем)(?![а-я])))|(?:하나|한 ?(?:병|컵|잔|통|캔)) ?더|[又再][^,，。\d]{0,3}一[瓶罐壺個个](?=$|[，。,.;!?！？])|\bmot (?:(?:chai|ly|coc|lon|binh|cai) )?(?:nua|nhu vay|y vay)\b/;
const EXTRA = /and then some|started (?:on )?(?:another|a second)|(?<!\b(?:should|can|could|may|must|do|does) (?:i|he|she|we|they) (?:drink|have|eat|get|need) )(?<!\b(?:want|need|have|like|ok|okay|safe|allowed)s? to (?:drink|have|eat|get) )\b(?:a (?:bit|little)|some|few) more\b|and (?:a few|some|a couple) (?:sips|bites|chips|crackers|pickles)|(?<!\b(?:deb[oe]|deberia|pued[oe]|podemos|podria|quier[oe]|que) (?:tomar|beber|comer)(?:me|se)? (?:un )?)(?:poc[oa] mas|algo mas|poquito mas)|(?:조금|좀|약간) 더(?! ?(?:마셔|먹어)(?:야|도) ?(?:하|되|돼|할|괜))|多[喝吃]了|(?<!(?:要|可以|能|該|想|需)[^,?!，。？！]{0,2})[又再還还][喝吃]了?一?[點点些]|(?:them|chut) (?:chut|nua|it)|them mot (?:chut|it)|еще (?:немно|чут|пар[уы] глот)|добавк/;
/** "20 units twice a day", 하루에 세 번: how often, not how long. */
const OFTEN = /(?:\b(?:once|twice|thrice|times|every|units?|pills?|mg|veces|vez|unidades|pastillas?|cada|lan|vien|don vi|mỗi)|раза?|единиц[а-я]*|таблет[а-я]*|дважды|трижды|кажд[а-я]+) ?(?:an?|per|al?|por|в|mot|moi)? ?$/;
export const OFTEN_AFTER = /^에?(?:만)? ?(?:\S{1,6} ?)?(?:번|회|알|단위|정(?!도))(?!째)|^[\d一二兩两三四五六]+ ?(?:次|顆|颗|粒|單位|单位)/;
/** Water that stands or cools is not on the boil. */
/** How long it took until the water boiled. What stands before the length and behind it; both of a pair, or one alone. Folded text. @type {[RegExp | null, RegExp | null][]} */
const UNTIL_BOIL = [
  [/\b(?:took|takes|taking|need(?:ed|s)?|wait(?:ed)?|been)(?: (?:me|us|it|for|about|almost|nearly|like|around|over|maybe|only|just|a|good|another))* $/, /^,? (?:to|for it to|for the \w+ to|until (?:it|the \w+)|till (?:it|the \w+)|before (?:it|the \w+))(?: (?:get|bring|heat|come|came|reach|reached|start|started|finally|even))*(?: (?:it|the \w+|my \w+|a \w+ of water))?(?: (?:up )?(?:to|at))?(?: (?:a|the))?(?: (?:full|rolling|hard|good))* ?(?:boil|bubbl)/],
  [null, /^,? (?:before|until|till) (?:it|the (?:water|pot|kettle))(?: \w+){0,3} (?:boil|bubbl)/],
  [/\b(?:after|in|within)(?: (?:about|almost|like|around|only|just|maybe))* $/, /^,? (?:it|the (?:water|pot|kettle))(?: (?:finally|was|came|started|began|got|to|at|a|had))* (?:boil|bubbl)/],
  [/\b(?:boil(?:ed|ing)?|bubbling)(?: (?:only|just|finally))? (?:after|in|within)(?: (?:about|like|around|only|just))* $/, null],
  [/\b(?:tardo|tarda|demoro|tomo|costo|necesito|espere|esperamos)(?: (?:como|unos|casi|mas|de|alrededor|solo|apenas))* $/, /^ (?:en|para|a|hasta)(?: \w+){0,3} (?:herv|hirv|hierv|romp|solt|burbuj)|^ (?:en|para|a|hasta) (?:herv|hirv|hierv|romp|solt|burbuj)/],
  [null, /^ (?:hasta que|antes de que|antes de)(?: \w+){0,3} (?:hirv|herv|hierv|romp|solt|burbuj)|^ (?:hasta que|antes de que|antes de) (?:hirv|herv|hierv|romp|solt)/],
  [/\b(?:a los|al|despues de|tras|en)(?: (?:como|unos|casi|solo))* $/, /^,?(?: (?:ya|el agua|apenas|por fin))* (?:empezo a (?:herv|burb)|hirvio|rompio|solto)/],
  [/\b(?:hirvio|rompio a hervir|solto el hervor|empezo a hervir) (?:a los|al|despues de|tras|en|como a los)(?: (?:unos|como))? $/, null],
  [/(?:끓는|끓기|끓이는|끓을|끓일|끓어오르는|끓기까지)[^.?!\d]{0,16}$/, /^ ?(?:쯤|정도|이나|넘게|은|는|이|가)? ?(?:걸[렸리려]|소요|들었|기다)/],
  [null, /^ ?(?:쯤|정도|이나)? ?(?:만에|걸려서?|지나서?|지나니까?|지나자|뒤에?|후에?|있다가|있으니까?|기다리니까?)[^.?!\d]{0,12}끓(?:었|기 ?시작|어 ?올|더|는|고|자|은|으면서)/],
  [null, /^[鐘钟]?(?:左右|多)?[，,]? ?(?:以?後|之後)?(?:水|鍋子?|它)?(?:才|就|終於|總算|便)*(?:煮|燒)?(?:開|滾|沸)(?![著了]?(?:\d|[一二兩三四五六七八九十半])|水)/],
  [/(?:煮開|燒開|煮滾|燒滾|煮沸|水滾|水開|沸騰)(?:總共|一共|大概|約)?(?:花|用|要|等|需要?)了?(?:大概|約|差不多)?$/, null],
  [null, /^(?: (?:sau|thi|la|roi|nuoc|no|moi|bat dau|do))* soi\b(?! (?:sung|lien|ky|deu|bung|manh|them|duoc))/],
  [/\b(?:mat|can|cho|het|dun)(?: (?:khoang|gan|hon|tam|toi|den))* $/, /^ (?:de |cho |thi |cho den khi )?(?:nuoc )?(?:(?:dun|nau) )?(?:den khi )?soi\b(?! (?:sung|lien|ky|deu|bung|manh))/],
  [/(?:закипал|нагревал|подогревал|грел)[а-я]*(?: (?:около|примерно|целых|минимум|вода|она|почти))* $/, null],
  [/(?:закип|вскип)[а-я]*(?: (?:только|лишь|примерно|где-то|наконец|вода|она|аж))* (?:через|за|спустя)(?: (?:примерно|где-то|целых))? $/, null],
  [/(?<![а-я])(?:через|спустя|после|за)(?: (?:примерно|где-то|целых))? $/, /^,?(?: (?:вода|она|чайник|кастрюля|наконец|только))* (?:закип|вскип|забурлил|начал[аи]? кипеть|дошла)/],
  [null, /^ (?:до (?:кипения|закипания|кипятка)|закипал|(?:ждал[аи]?,? )?пока (?:не )?(?:\S+ )?(?:закип|вскип)|(?:ушло,? )?чтобы (?:\S+ )?(?:закип|вскип|довести))/],
];
const STANDS = /\bsit\b|\bsat\b|sitting|\bstand|\bcool|repos|enfri|뒀|두었|식[혀히었]|[放擺摆涼凉]|de do\b|стоя|остыв|остыл/g;
/** One time after another: "2 weeks there and 3 more weeks here". */
/** Between a number and the same number once more, when somebody only stammers. */
const TRIP = /\btrip\b|\btravel|\bvacation|\bholidays?\b|\bviaj|\bvacaciones|여행|출장|휴가|旅行|旅遊|出差|出國|\bdu lich\b|\bdi choi\b|\bchuyen di\b|поездк|отпуск|командировк/;
/** The insulin lay somewhere that long, and nobody says that it may. */
const LAY = /\b(?:out|left|sat|sitting|lay|lying|kept)\b|fuera\b|\bdej|밖|꺼내|뒀|두었|놔|놓|[放擺摆拿]|\bngoai\b|лежа|простоя/, MAY = /\b(?:can|may|good|allowed|okay|ok|has|lasts?|keeps|up to)\b|\bpuede|\bdura|\baguanta|\bhasta\b|된다|돼요|되는|가능|까지|可以|能放|最多|\bduoc\b|\bco the\b|можно|может|хранит/;
/** "It has not passed 28 days": said of a limit. */
const NOT_OVER = /안 ?넘|못 ?넘|넘지 ?[않안]|\bnot (?:over|past|exceed|gone over)|n't (?:exceed|passed|gone over)|\bno (?:pas[aeo]|ha pasado|supera|llega)|[沒没不]有?超[過过]|\b(?:khong|chua) (?:qua|vuot)|не (?:больше|превы|прошло)/;
const LATER_ON = /\blater\b|\bafterwards?\b|after that|mas tarde|나중|이후|후에|後來|之後|然後|sau do|позже/;
/** An hour or a meal. */
const AN_HOUR = /\b(?:at|around|by) (?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|\ba las? (?:\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b|\b(?:luc )?\d{1,2} ?(?:gio|h)\b|(?<![а-я])в (?:\d{1,2}|час|два|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать)(?![а-я])|(?:\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두) ?시(?!간)|(?:\d{1,2}|[一二兩三四五六七八九十]{1,2})[點点]|\b(?:breakfast|lunch|dinner|supper|bedtime|noon|morning|evening|afternoon|desayuno|almuerzo|cena|mediodia|manana|tarde|noche)\b|아침|점심|저녁|낮|오전|오후|睡前|上午|早上|早餐|中午|午餐|下午|晚上|晚餐|\b(?:sang|trua|chieu)\b|полдень|утром|завтрак|обед|ужин|днем|вечером/, HOURS_NAMED = new RegExp(AN_HOUR, "g");
/** So much by then, all in all: the second number has the first one in it. */
const BY_THEN = /\b(?:still|by|until|till|so far|total|altogether|in all|already|it was|hasta|todavia|sigue|aun|en total|van|ya)\b|까지|아직|여전|그대로|총|합|還是|仍|到|總|共|一直|\b(?:den|van con|tong|cho toi|da)\b|(?<![а-я])(?:все еще|до|к|итого|всего|уже)(?![а-я])/;
/** Whether two amounts stand at two times of the day, each beside its own. @param {string} f @param {{ at?: number, text: string }} a @param {{ at?: number, text: string }} b */
function twoTimes(f, a, b) {
  const own = (/** @type {{ at?: number, text: string }} */ x) => { const at = /** @type {number} */ (x.at), end = at + x.text.length, SEP = /[,;。，；、？！?!]|\.(?!\d)| (?:and|y|и|va|roi|then|luego) |그리고/g; let from = 0, to = f.length; for (const m of f.matchAll(SEP)) { if (m.index + m[0].length <= at) from = m.index + m[0].length; else if (m.index >= end) { to = m.index; break; } } return f.slice(from, to); };
  const [one, two] = [own(a), own(b)], [first, second] = [one, two].map((s) => [...s.matchAll(HOURS_NAMED)].map((m) => m[0]));
  return one !== two && first.length > 0 && second.length > 0 && !second.some((w) => first.includes(w)) && !BY_THEN.test(two);
}
const STAMMER = /^ ?(?:(?:roi|la|a|ah?|uh+|um+|er|eh|este|pues|o sea|like|yeah|음|어|그|뭐|네|那個|就是|嗯|對|ну|это|вот|да) ?)?$/;
const NEXT = /another|\bmore\b|\bplus\b|\bthen\b|\bmas\b|\botr[oa]s?\b|luego|despues|더|또|다시|又|再|加上|\bsecond\b|segunda|두 ?번째|第二|lan (?:sau|hai)|그 ?뒤|그 ?다음|\bthem\b|\broi\b(?! (?:ma|nhung)\b| ?[,.;?!])|\bnua\b|\bcong\b|еще|потом|плюс|затем/;
/** "In the morning two hours, in the evening three", "20 days last month and 10 this week": one stretch and another. */
const DAYTIME = /morning|afternoon|evening|tonight|at night|en la (?:manana|tarde|noche)|오전|오후|아침|낮|저녁|밤|새벽|上午|下午|早上|中午|晚上|凌晨|(?<!\p{L})(?:sang|trua|chieu|toi)(?!\p{L})(?! nay)|утром|днем|вечером|ночью/u, SPELL = /last|this|week|month|\bin [a-z]+|pasad|이번|지난|上|這|下|truoc|nay|прошл|эт/;
/** "Does it need a full minute", 1분을 채워야: the length that is asked for. */
const NEEDED = /\bneeds?\b|\bmust\b|\b(?:have|has|had) to\b|\bshould\b|\brequired|\btengo que|\btiene que|\bhay que|\bdebe|要|得|必須|\bphai\b|\bcu\b|надо|нужно|должн|положено|поставил/, FULL = /\bfull\b|\bwhole\b|completo|entero|滿|整|цел(?:ую|ый|ые)|полн(?:ую|ый)|tron|\bdu\b/, NEEDED_AFTER = /^ ?(?:[을를이가은는] ?)?(?:채워|채우|해야|되어야|돼야|이상 ?(?:해야|돼)|才|la phai|thi (?:phai|bo)|mark\b|rule\b)/;
/** Drinks by name. Water is what amounts measure. */
const SIPS = /\b(?:coffees?|teas?|sodas?|juices?|beers?|milk|soups?|broth|smoothies?|wine|cokes?|lemonade|gatorade|cafes?|cafecitos?|refrescos?|jugos?|cervezas?|leche|sopas?|caldos?|vino|ca phe|tra|canh|sua|bia|nuoc (?:ngot|cam|mia|dua)|chao)\b|커피|녹차|홍차|주스|우유|국물|맥주|콜라|사이다|숭늉|미역국|咖啡|茶|果汁|湯|汤|牛奶|豆漿|啤酒|可樂|粥|чай|чаю|чая|коф[её]|сок[а]?(?![а-я])|суп[а]?(?![а-я])|молок[оа]|пив[оа]|компот[а]?|кефир[а]?|бульон[а]?/g;
/** "A few glasses", 몇 사발: nobody knows how many. */
const SOME = /(?:몇|여러|수) ?(?:잔|컵|병|사발|캔|그릇|봉지|팩|봉)(?! ?(?:이나? ?)?(?:더 ?)?(?:마실|먹을|마셔도|먹어도))|(?:好?[幾几]|[數数]|很多|[許许]多|好多)[杯瓶碗罐包](?![^,，。？?]{0,6}[?？嗎吗])|(?:several|a few|some|many|lots of|plenty of|a bunch of|a number of|multiple|countless) (?:more |big |small |large |full )?(?:cups|glasses|bottles|cans|mugs|bowls|packets|packs|servings|portions)|(?:vari[oa]s|un[oa]s(?: cuant[oa]s)?|algun[oa]s|much[oa]s|bastantes) (?:vasos|tazas|botellas|latas|jarras|sobres|paquetes|porciones|platos)|\b(?:may|vai|nhieu) (?:ly|coc|chai|lon|chen|bat|binh|goi|hop)|(?:нескольк[а-я]+|много) (?:стакан|чаш|бутыл|круж|бан|пакет|пач|порци)/g;
/** Several of them, and nobody has counted. Folded text. */
export const SEVERAL = new RegExp(SOME.source);
/** What binds a day or a length to a change: since, in, than. */
const TIE = /(?:\bthan|\bsince|\bfrom|\bin|\bin the last|\bin the past|\bwithin|\bover|\bque|\bdesde|\ben|\bhon|\btu|\bso voi|\btrong|比|從|从|自|(?<![а-я])(?:со?|чем|за)) (?:about |just |only |the |los ultimos |las ultimas )?$|[比從从自]$/, TIE_AFTER = /^ ?(?:(?:就|又|內|内)?[胖重多增長长]|(?:da |toi )?(?:tang|len)\b|(?:늘|쪘|불)|보다|부터|에 비해|만에|동안|사이|안에|새|以來|以来|到現在|到今|開始|开始|之?[內内]|來|来)/;
const TIMES = "hours minutes seconds days weeks months feet meters yards pounds kilos ounces degrees liters glasses bottles horas minutos segundos dias semanas meses pies metros libras onzas grados litros vasos часов часа минут минуты секунд дней недель месяца месяцев метров метра футов фунтов фунта градусов литров литра".split(" ");
/** Is it a word people could have meant by one of these? @param {string} a @param {string} b */
function near(a, b) {
  if (Math.abs(a.length - b.length) > 2) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))); row = next; }
  return row[b.length] <= (b.length > 5 ? 2 : 1);
}
/** "2 pots", "2 ollas", "две кастрюли", "a 5-burner stove": what is counted, and no slip of a unit. @param {string} tail */
function isThing(tail) {
  const m = /^(?: (?:(?:new|old|big|small|extra|extension|grandes?|больш[а-я]+) )?([a-z]{3,}s|[а-я]{4,}(?:и|ы|а|я|ов|ей|ек|ок))|-([a-z]{4,}))(?![a-zа-я])/.exec(tail), word = m?.[1] ?? m?.[2];
  return !!word && !/^(?:less|miss|ones|others|plus|mas|его|раза|или|если|когда|была|были|назад|всего|нормы)$|(?:[ou]us|ss|is)$/.test(word) && !TIMES.some((unit) => near(word, unit));
}
/** What may be a measure we have no word for, after a small number that stands alone in words. */
const MEASURE = /^ (?:of |de )?[a-zа-я]{2,}|^ [가-힣]|^(?:[大小海]|水|保[溫温])?[碗鍋锅盆缸桶盅勺罈壇壺壶筒瓢盤盘碟]/;
/** Things a number may count that are no measure. */
const COUNTED = /^[ -]?(?:[a-zа-я]+ )?(?:people|persons?|kids?|child|grand|sons?|daughters?|m[ea]n\b|wom[ea]n|eggs?|slices?|pieces?|bites?|steps?|stairs|flights?|floors?|rooms?|doors?|windows?|cats?|dogs?|pets?|houses?|homes?|customers?|households?|famil|generators?|pens?|vials?|kinds?|things?|of (?:us|them|my)|dollars?|bucks|cents?|euros?|pesos?|percent|blocks?|miles?|neighbou?rs?|bags?|cookies|crackers|meals?|chickens?|friends?|phones?|flashlights?|candles?|batter|vents?|personas?|hij[oa]s?|niet[oa]s?|nin[oa]s?|huevos?|rebanad|pedazos?|pasos|pisos|cuartos? de|puertas?|ventanas?|gat[oa]s?|perr[oa]s?|casas?|veces|cosas?|vecin|dolares|cuadras|galletas?|plumas?|frascos?|nguoi|dua|do la|(?<!\bbi )dong\b|euro|con\b|chau|cai|chiec|mieng|qua\b|trung|khach|buoc|tang|phong|cua|bua|lo\b|bao\b|tui\b|nha\b|noi\b|but (?:bi|chi|tiem|muc)\b|human|человек|дет|внук|яиц|яйц|кус|шаг|этаж|комнат|двер|окн|кош|рубл|руб|доллар|евро|цент|собак|дом|вещ|сосед|ручк|раз)|^ ?(?:trieu|k\b|million|millones|миллион)|^ ?(?:명|원(?!래|하|인)|만 ?원|천 ?원|보(?![가-힣])|보[를 ]|걸음|달러|불(?![가-힣])|사람|마리|개|채|식구|층|칸|켤레|조각|숟|끼|가지|군데|가구|세대|집|대(?!접)|분이|위|[個个](?![小鐘钟半月星禮])|位|隻|只|元|塊錢|块钱|歲|岁|顆|颗|塊|块|片|條|条|支|層|层|間|间|次|家|戶|種|种|樣|样|口|枝|碟|餐|盒|步|袋|號|号|兩個字|個字)/;

/** @type {Record<string, RegExp>} */
const SLOTS = { now: /\bnow\b|\bahora\b|지금|現在|现在|bay gio|сейчас/, morning: /morning|breakfast|manana|desayuno|아침|早上|早晨|buoi sang|утр/, noon: /\bnoon|lunch|mediodia|almuerzo|점심|정오|中午|\btrua\b|полдень|обед/,
  evening: /evening|dinner|tonight|atardecer|\bcena|esta noche|저녁|오늘 ?밤|傍晚|今晚|晚飯|(?:buoi )?toi nay|buoi toi|вечер/, bedtime: /\bbed|tonight|esta noche|acostar|dormir|자기 ?전|취침|오늘 ?밤|睡前|睡覺|今晚|toi nay|truoc khi (?:di )?ngu|перед сном|на ночь|сегодня вечером/ };
const UP = /gain|\bput on|\bup\b|heavier|\bsub[ií]|\bsubido|aument|engord|(?<!오)늘|쪘|찐|찌|증가|불었|더 ?나[가갔]|胖|增|重[了咗]|多[了咗]|\btang\b|\blen\b|набрал|поправ|прибав|вырос|плюс|\bmas que\b/;
const DOWN = /\bdown (?:about |around |almost |by |like )?(?=\d|(?:one|two|three|four|five|six|seven|half|a pound)\b)|(?:lbs?|pounds?|kg|kilos?) down\b|\blost\b|\blose\b|\blosing\b|(?:went|gone|is|am|'m|weight) down|dropped|\bbaj[eoóa]|\bperd[ií]|adelgac|빠졌|빠진|줄었|감소|瘦|減|减|輕[了咗]|\bgiam\b|\bsut\b|похуд|сброс|потерял|снизил|минус|\bminus\b|menos que/;
const THEN = /\bago\b|\bhace\b|назад|(?<![睡飯餐目])前|\bwas\b|\bfrom\b|yesterday|before|last week|\bayer\b|\bantes\b|\bera\b|pesaba|어제|전에|지난|였|이었|昨天|[尋噚琴]日|之前|上週|原本|hom qua|\btruoc|вчера|(?<![а-я])был|раньше|был[оа]? /g;
const NOW = /剛剛?(?=[^,?!，。？！\d]{0,9}量)|с утра|\bis\b(?! (?:my|the|an?|it|that|this|he|she)\b)|目前|\bnow\b|today|this morning|esta manana|\bgio(?= \d)|\bahora\b|\bhoy\b|지금|오늘|現在|现在|而家|今天|今早|今朝|bay gio|hom nay|sang nay|сейчас|сегодня|теперь/g;

// ---- whose number it is -------------------------------------------------------------------------------------------

/** One pattern out of a row of words. "walk*" is a beginning, "_" a space. Chinese and Korean stand anywhere in a text. @param {string} row */
function lexicon(row) {
  const words = row.trim().split(/\s+/).map((w) => w.replace(/_/g, " ")), free = words.filter((w) => /[가-힣一-龥]/.test(w)), bound = words.filter((w) => !free.includes(w));
  const whole = bound.filter((w) => !w.endsWith("*")), begun = bound.filter((w) => w.endsWith("*")).map((w) => w.slice(0, -1));
  // "No letter after it" stands here once and not behind every word. The class of all letters is long, and a phone would take seconds for the first question.
  return new RegExp([`(?<!\\p{L})(?:${[...(whole.length ? [`(?:${whole.join("|")})(?!\\p{L})`] : []), ...begun].join("|")})`, ...free].join("|"), "gu");
}
/** What else in ordinary talk has a length, an hour, a weight or a size. None of these words can be said of the power, of insulin or of a drink. Vietnamese has its tones where the word without them is another one. */
export const ELSE = {
  // What takes time.
  doing: lexicon(`sleep* slept nap napped walk walked walks walking jog* exercis* gym swim* swam hike* hiking bike* gardening drive drove drives driving trip flight travel* bus train tram show movie film episode series tv televis* watched watching game book church meeting class school at_work shift phone_with on_the_phone by_phone talked chatted cough* a_cold flu headache* ache* pain* sore dizz* rash bought purchased surger* hospital visit* guest* staying_with stays_with stayed_with vacation holiday lived live_here living_here live_in married retired cooked cooking baked baking roasted oven simmer* fried laundry shower* birthday
dormi dormí dormimos dormido dormir durm* siesta camine camino caminar caminamos caminando caminata ejercicio* gimnasio compre compramos compro nade manej* viaj* vuelo autobus tren programa pelicula serie novela capitulo television tele partido misa iglesia reunion clases escuela trabaje turno por_telefono hable hablamos hablando platic* tos gripe resfri* dolor* duele* maread* cirugia operaron visita se_queda_con quedarse_con vacaciones vivo vive vivimos viven casad* jubilad* cocine cocinando cocinamos horne* horno lavadora ducha* cumple*
잤 자고 낮잠 잠을 걸었 걸어 걸으 산책 운동 헬스 수영 등산 운전 여행 비행기 버스 기차 지하철 텔레비 티비 영화 드라마 방송 유튜브 게임 책을 교회 성당 회의 수업 학교 출근 퇴근 근무 일했 통화 전화를 전화로 기침 감기 몸살 두통 통증 아프 아파(?!트) 아팠 어지러 수술 입원 병원 놀러 와_있어 와_있는 머물 휴가 살았 살고_있 결혼 은퇴 요리 밥을 샀어 산_거 사_온 구웠 오븐 샤워 목욕 빨래 생일
睡 午覺 散步 走路 跑步 運動 运动 健身 游泳 爬山 開車 开车 旅行 旅遊 飛機 公車 公交 火車 捷運 電視 电视 電影 电影 影集 連續劇 節目 看劇 追劇 看書 教堂 教會 開會 开会 買的 买的 買了 买了 上課 下課 放學 學校 上班 下班 值班 電話 电话 聊天 咳 感冒 頭痛 头痛 疼 痛 頭暈 头晕 手術 手术 住院 醫院 医院 來住 来住 作客 度假 放假 住了 住在 結婚 结婚 退休 煮飯 煮饭 飯煮 饭煮 煮麵 烤 燉 洗澡 洗衣 生日 搬家
tôi_ngủ ngủ_được ngủ_trưa ngủ_dậy đã_ngủ con_ngủ mua di_ngu di_bo tap_the_duc boi_loi lai_xe di_xe xe_buyt tau_hoa may_bay du_lich xem_phim xem_ti_vi xem_tivi xem_tv ti_vi tivi phim chuong_trinh doc_sach nha_tho họp lop_hoc truong_hoc di_hoc di_lam lam_viec dien_thoai noi_chuyen bi_ho cam_cum cam_lanh dau_dau nhuc_dau dau_lung dau_bung dau_khop chong_mat phau_thuat benh_vien o_choi den_choi toi_choi nghi_phep ky_nghi song_o ket_hon nghi_huu nau_com nau_canh nau_an nướng tắm giat_do sinh_nhat
купил* спал спала спали сплю сон поспал спала спали гулял* гуляю прогул* ходил* пешком пробеж* зарядк* спорт* бассейн* ехал* ехать езд* поездк* самолет* автобус* поезд* электричк* смотрел* досмотрел* передач* фильм* сериал* серию серии кино телевизор* матч* книг* читал* церк* собрани* урок* школ* на_работе смен* по_телефону болтал* разговар* кашля* кашель* простуд* грипп* боль болит болел* голова операци* больниц* гостит гости отпуск* живу живем живет женат* замужем пенси* готовил* варил* пекла жарил* духовк* стирал* ванн* рождения`),
  // What happens at an hour.
  hour: lexicon(`dinner lunch breakfast supper ate eat alarm woke wake got_up bed weighed scale cene cena cenamos cenar almorc* almuerz* desayun* comimos despert* levant* acost* alarma pese 저녁은 저녁을 저녁밥 점심을 점심은 아침을 아침밥 먹었 일어났 일어나 깼 누웠 알람 吃晚飯 吃午飯 吃早飯 晚餐 午餐 早餐 吃飯 起床 醒 鬧鐘 an_toi an_trua an_sang bua_toi bua_trua bua_sang an_com thuc_day bao_thuc ужин* обед* завтрак* поел* встал встала встаю проснул* легла будильник*`),
  // What has pounds and kilos.
  goods: lexicon(`potato* rice flour sugar meat beef pork chicken turkey ham fish fillet roast meatloaf sausage* peas beans apples oranges onions carrots cheese butter nuts vegetables fruit groceries bag bags box package sack suitcase luggage dumbbell* papas arroz harina azucar carne res cerdo puerco pollo pavo jamon pescado frijol* cebolla* manzana* naranja* queso mantequilla verdura* fruta* mandado compras bolsa* caja costal maleta* pesas
감자 고구마 쌀 밀가루 설탕 고기 돼지 닭 생선 햄 양파 당근 사과 귤 배추 김치 과일 채소 야채 장바구니 가방 봉투 상자 아령 馬鈴薯 土豆 地瓜 米 麵粉 糖 肉 雞 豬 魚 蝦 火腿 洋蔥 蘿蔔 蘋果 橘子 菜 水果 行李 箱子 啞鈴
khoai* gạo bot_mi đường thịt cá gà heo bò tôm hành ca_rot táo rau trai_cay hoa_qua túi thùng vali картош* картоф* рис рису риса мук* сахар* мяс* говядин* свинин* куриц* курин* индейк* рыб* ветчин* лук морков* яблок* апельсин* капуст* сыр* овощ* фрукт* продукт* сумк* пакет* чемодан* коробк* гантел*`),
  // Whose weight is not the reader's.
  another: lexicon(`dog dogs puppy cat cats kitten baby newborn grandson granddaughter grandkid* grandchild perro perra gato gata bebe nieto nieta 강아지 개가 개는 고양이 아기 손자 손녀 狗 貓 猫 嬰兒 寶寶 孫子 孫女 chó mèo em_be chau_noi chau_ngoai собак* кошк* кот щен* малыш* младен* внук* внучк*`),
  person: lexicon(`husband wife my_son our_son his_son her_son son's daughter mom mother dad father sister brother friend marido esposo esposa hijo hija mama mi_papa su_papa madre padre hermano hermana amig* 남편 아내 아들 딸 엄마 아빠 어머니 아버지 친구 언니 오빠 누나 동생 丈夫 先生 太太 老公 老婆 兒子 女兒 媽媽 爸爸 朋友 chồng vợ con_trai con_gai муж* жена мама папа сын* доч* сестр* брат* подруг*`),
  // What else is on a label.
  nutrient: lexicon(`fish_oil omega* aceite_de_pescado 오메가 생선_기름 魚油 鱼油 dầu_cá рыб*_жир* potassium calcium protein sugar* caffeine cholesterol carb* fiber vitamin* magnesium potasio calcio proteina* azucar* cafeina colesterol vitamina* magnesio 칼륨 칼슘 단백질 설탕 당류 카페인 콜레스테롤 비타민 마그네슘 탄수화물 鉀 钾 鈣 钙 蛋白質 蛋白质 糖 咖啡因 膽固醇 胆固醇 維他命 維生素 维生素 鎂 kali canxi đạm đường калий калия кальци* белк* белок сахар* кофеин* холестерин* витамин* магни* углевод*`),
  // What is poured and not drunk.
  fluid: lexicon(`oil gas gasoline fuel diesel paint bleach detergent syrup tank bucket rice flour plants garden lawn aceite gasolina pintura cloro detergente jarabe tanque cubeta arroz harina plantas 오일 기름 휘발유 경유 등유 페인트 세제 표백제 시럽 양동이 쌀 화분 機油 油 漂白水 糖漿 水箱 水桶 米 花盆 dầu nhớt xăng sơn gạo siro мотор* масл* бензин* солярк* дизел* краск* отбеливател* сироп* бак ведр* рис рису мук*`),
  // What a number of degrees is read from.
  heat: lexicon(`thermostat* thermometer* temp temperature* degrees termostato* termometro* temperatura* grados 온도 도씨 溫度 温度 nhiet_do nhiet_ke термометр* термостат* температур* градус*`),
  outdoors: lexicon(`forecast* pronóstico pronostico 예보 預報 预报 dự_báo прогноз* outside outdoors outdoor afuera 바깥 바깥은 외부 外面 戶外 室外 户外 ngoai_troi на_улице снаружи 밖은 밖엔`),
  // What has a height, or stands somewhere else.
  size: lexicon(`extensión extension провод* gas_can fuel_can gas_tank tank tanque bình_ga neighbor's_is neighbor's_generator de_mi_vecino del_vecino 옆집_건 이웃집_건 鄰居的 của_hàng_xóm у_соседа fence cord cable tree truck shed store pharmacy tall high long wide deep ladder rope hose snow bidon la_cerca una_cerca arbol tienda farmacia alto largo ancho escalera manguera 기름통 울타리 담장 전선 연장선 나무 약국 가게 높이 길이 너비 깊이 사다리 호스 油桶 圍籬 籬笆 圍牆 延長線 電線 樹 藥局 藥房 商店 高 長 寬 深 梯子 水管 bình_xăng hang_rao day_dien cây nhà_thuốc cua_hang cao dài rộng sâu cái_thang канистр* забор* шнур* кабел* удлинител* дерев* аптек* магазин* высот* длин* ширин* глубин* лестниц* шланг*`),
};
/** Any medicine by the end of its name: metoprolol, 美托洛爾, 에날라프릴. */
const STEMS = /[a-z]{3,}(?:pril|olol|statina?|sartan|semide|thiazide|prazole?|formin|cillin|mycin|azepam|dipino?)(?![a-z])|[가-힣]{2,}(?:프릴|롤롤|올롤|스타틴|사르탄|세미드|프라졸|포르민|실린|마이신|디핀)|[一-龥]{1,2}(?:普利|洛[爾尔]|他汀|沙坦|塞米|拉唑|雙胍|双胍|西林|[黴霉]素|地平)|[а-я]{3,}(?:прил|олол|статин|сартан|семид|тиазид|празол|формин|циллин|мицин)/g;
export const BODY_HEAT = /体温|體溫|체온|\bfever|\b(?:my|his|her|body)(?: own)? temp|mi temperatura|fiebre|calentura|de temperatura|發燒|发烧|\bsot\b|than nhiet|nhiet do co the|температур[а-я]* (?:тела|у )/;
/** "My son came back at 8" says nothing about the power. */
const COMING = /\b(?:i|he|she|we|(?:my|our|his|her) [a-z]+) (?:just |only |finally )?(?:came|got|went|returned|left|arrived|drove)\b(?! (?:out|off|dark|dead|up|down|from|to \d)\b)|(?<!\p{L})(?:volvi|regrese|llegue|sali|me fui)(?!\p{L})|\b(?:mi|su) [a-z]+ (?:volvio|regreso|llego|salio|vino)\b|(?:volvio|regreso|llego|salio|vino) (?:mi|el|la) (?:hij|espos|niet|herman|vecin)[oa]|(?:아들|딸|남편|아내|친구|손자|손녀|이웃|동생|언니|누나|오빠|엄마|아빠|어머니|아버지|제가|저는|나는|내가)[^.,?!]{0,14}(?:왔|갔|돌아|들어|도착)|(?:집에|퇴근|외출)[^.,?!]{0,8}(?:왔|갔|돌아|들어|도착)|(?:[我他她]|兒子|女兒|先生|太太|老公|老婆|孫子|朋友|鄰居)[^電电，。,.]{0,8}(?:回來|回来|回家|出門|出门|到家|離開)|(?<!\p{L})(?:tôi|con|cháu|chồng|vợ|anh|chị)(?: [^\s,.]+)? (?:về|đi|ra ngoài)(?!\p{L})|(?<![а-я])(?:я|он|она|мы|муж|жена|сын|дочь|внук|внучка|сосед[а-я]*)[^.,]{0,14}(?:приш|верну(?:лс|лас|лис)|уш[её]?л|уехал|приехал|выш[её]?л)/gu;
/** Something stood beside the refrigerator, and the refrigerator was running. */
/** What a sheet can be asked about. */
const MATTERS = ["power-out", "insulin-warm", "weight", "sodium", "drinks", "generator", "boil-time", "water", "fever", "pills", "no-urine", "no-stool", "vomiting", "visit", "blood-pressure", "blood-sugar", "pulse", "oxygen"];
/** It went out and came back, and nobody says what. */
const UNNAMED_CUT = /\b(?:it|that) (?:was|went|has been|had been) (?:out|off)\b|\b(?:se (?:nos )?fue|estuvo sin)\b[^?!]{0,60}\b(?:regres|volvi|llego|vino)\w*|\b(?:regreso|volvio)\b[^?!]{0,40}\bse (?:nos )?fue\b|(?:꺼[졌졋]|나갔|끊[겼겻])[^?!]{0,20}들어[왔오]|(?:시간|분)[^?!]{0,8}만에 ?(?:다시 ?)?들어[왔오]|(?:停|(?<!斷)斷(?!斷|續))(?:電)?(?:了)?(?:大概|大約|差不多|整整|快)?(?:\d+|[一二兩三四五六七八九十半]+)(?:點\d)?個?(?:多|半)?(?:小時|鐘頭|分鐘)|\bcup (?:co |het |mat |khoang )?(?:\d|mot|hai|ba|bon|nua|may)|(?<![а-я])(?:не было|пропадал|отключали|вырубали)[а-я]* [^.?!]{0,16}(?:час|минут)/;
/** Taken out and left standing, for days: in Chinese, Russian and Vietnamese the fridge itself is often not named. Of a pen or a bottle that was opened, too. */
const OUT_FOR_DAYS = /\bout (?:of )?(?:the )?fridge\b|\b(?:on|off) the counter\b|\bdays out\b|\bback in(?:to|side)? the fridge\b|\bfuera\b[^.?!]{0,12}\brefri\w*|拿出(?:來|冰箱)|放(?:在)?(?:外面|室溫|桌上)|\bde ngoai\b|\blay ra\b|сто(?:ит|ял)[а-я]* на (?:столе|полке|тумбочке)|(?:вынул|достал|вытащ)[а-я]*|꺼내|꺼낸|실온|\b(?:abri|abrimos|abrio) (?:el |la |este |esta )?(?:frasco|pluma|vial|ampolleta)|\bdesde que (?:lo|la) abri|\bcon (?:el|la) abiert[oa]\b|\bopened (?:the|this|my|her|his) (?:pen|vial|bottle)\b|\b(?:pen|vial)\b[^.?!]{0,20}\bopen(?:ed)?\b|(?:펜|병) ?(?:을|를)? ?(?:뜯|땄|열)/;
/** Food that would be asked about. */
const COOLED_FOOD = /\b(?:groceries|chicken|fish|butter|cheese|leftovers?|soup|rice|pollo|pescado|queso|sopa|arroz)\b|반찬|생선|닭|밥|국|치즈|雞|魚|飯|湯|剩菜|\b(?:com|ca|ga|canh|rau)\b|(?<![а-я])(?:суп|рыб|куриц|сыр|каш)/;
const OUT_OF_FRIDGE = /\b(?:out(?:side)? of|not(?: in)?|never in|wasn't in|instead of) (?:the |my |our |a )?(?:fridge|refrigerator|ice ?box)|\bfuera del? (?:la |el )?(?:refri|nevera|heladera|frigo)|\bsin refrigerar|냉장고 ?(?:밖|바깥|에 ?안 ?넣|에 ?못 ?넣)|(?:[沒没]|忘了|忘記)[^,，。]{0,3}(?:放|冰)[^,，。]{0,3}冰箱|冰箱外|\bngoai tu lanh|\bkhong (?:de |bo |cho )(?:vao |trong )?tu lanh|вне холодильник|не в холодильник|мимо холодильник/;
const FOOD = /food|\bmeat|\bmilk|\beggs?|leftover|comida|\bcarne|leche|huevo|음식|고기|우유|달걀|계란|食物|肉|牛奶|雞蛋|thuc an|do an|\bthit\b|(?<![а-я])ед[аыу](?![а-я])|продукт|мяс|молок/;
/** "It went out at six and came back at one. Is the milk still good?" Nobody names it, and beside food in a refrigerator it can only be the power. */
const IT_WENT = /\b(?:it|everything|all of it|the (?:whole )?(?:house|block|street|building|neighborhood|town)) (?:just |all |suddenly )?(?:went|has been|had been|was|is|been) (?:out|off|dark|dead|down)\b(?=[^?!]*(?:\b(?:came|come|been|is|was|it's) (?:back|on again|still (?:out|off|dark|down))\b|\b(?:for|since|at|from|until|till|ago)\b))|(?<!\b(?:mi|su|tu|el|la|un|una) [a-z]+ )\bse (?:nos )?(?:fue|corto|apago|cayo)\b(?=[^?!]*\b(?:volvio|regreso|llego|vino|prendio|desde|hace)\b)|(?<![가-힣])(?:나갔|나가|끊[겼긴기]|꺼[졌진지])[^?!]{0,40}(?:들어왔|들어온|돌아왔|돌아온|복구|켜[졌진])|(?<![手開开])[停斷断跳][了掉的]?[^?!。？！]{0,24}(?:[來来](?:了|的|電|电|(?=[。.,，;；\s]|$))|恢[復复])|\b(?:cup|mat|ngat)\b[^?!]{0,50}\bco (?:lai|roi)\b|(?:отключил|вырубил|выключил|погас|пропал)[а-я]*[^?!]{0,60}(?:включил|дали|верну|появил|врубил)/;
/** How long a door stood open is not how long the power was out. */
const OPENED = /open|\babr[iío]|열[었어]|開[過过了]?|打開|\bmo\b|откры/g;
/** Another home than the reader's. */
const OTHERS = /neighbou?r|next door|\b(?:son|daughter|sister|brother|mom|mother|friend|cousin|aunt|uncle)'s (?:house|place|home|power|lights?|electricity|fridge|freezer)|vecin[oa]|casa de mi|이웃|옆집|앞집|(?:딸|아들|언니|누나|오빠|동생|친구)네|鄰居|邻居|隔壁|(?:兒子|女兒|朋友|妹妹|姐姐|弟弟|哥哥)家|hang xom|nha (?:con|em|chi|anh|ban) |сосед|(?<![а-я])у (?:дочери|сына|сестры|брата|подруги|друга)/g;
/** Where the words are that a number can belong to. @type {[string, RegExp][]} */
const HEADS = [
  ...["power-out", "fridge", "freezer", "insulin-warm", "weight", "sodium", "salt", "drinks", "generator", "no-urine", "no-stool", "vomiting", "visit", "blood-pressure", "blood-sugar", "pulse", "oxygen"].map((id) => /** @type {[string, RegExp]} */ ([id, new RegExp(TOPICS[id].source, "g")])),
  ["doing", COMING], ["others", OTHERS], ["opened", OPENED], ["drinks", SIPS], ["fever", new RegExp(BODY_HEAT.source, "g")], ["boil-time", BOIL], ["pills", STEMS],
  ["pills", medicineWords(String.raw` ?\d| (?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|스물|서른)[가-힣]* ?(?:시간|분|일|주|달|피트|미터|리터|킬로|파운드|도|컵|잔)|`)],
  ["toilet", new RegExp(`bathroom|restroom|toilet|\\bbano\\b|\\bsanitario|화장실|[廁厕]所|洗手間|洗手间|ve sinh|туалет|${["no-urine", "no-stool", "vomiting"].map((id) => TOPICS[id].source).join("|")}`, "g")],
  ...Object.entries(ELSE),
];
/** What people do several times a day, beside drinking. */
const OCCASIONS = ["toilet", "doing", "pills", "visit", "weight", "blood-pressure", "blood-sugar", "pulse"];
/** How often, not how many bottles. */
const OVER_AGAIN = /(?:times?|veces|vez|[번次]|lan|раза?)$/;
/** So much every time: then it matters how often anything was done. */
const HABIT = /\bevery\b|\beach\b(?! ?(?:[,.;!?]|$))|\bper\b|\bcada\b|\bsiempre\b|마다|매번|때면|每|\bmoi (?:lan|khi|bua|ngay)|кажд|всегда|(?<![а-я])по \d/;
/** The words that make a number a measure of the sheet, where they are not just the name of the topic. @type {Record<string, string[]>} */
const OWN = { "boil-time": ["boil-time", "drinks"], "power-out": ["power-out", "fridge", "freezer"], "insulin-warm": ["insulin-warm", "fridge"], "insulin-temp": ["insulin-warm"], sodium: ["sodium", "salt", "goods"], "generator-distance": ["generator"], acetaminophen: ["pills"] };
const EVENTS = ["power-out", "fridge", "freezer", "insulin-warm", "weight", "sodium", "drinks", "generator", "no-urine", "no-stool", "vomiting", "visit", "blood-pressure", "blood-sugar", "pulse", "fever", "boil-time", "pills", "doing"];
/** What takes a number of this sort away from the sheet. @type {Record<string, string[]>} */
const TAKES = {
  span: [...EVENTS, "opened"], clock: [...EVENTS, "hour", "another"], heat: ["fever", "doing", "outdoors"], far: ["size", "doing", "others"], label: ["pills", "nutrient", "blood-pressure"], body: ["goods", "another"], drink: ["fluid", "goods", "pills"], often: ["fluid", "goods", ...OCCASIONS],
  bare: ["person", "others", "pills", "visit", "blood-pressure", "blood-sugar", "pulse", "oxygen", "fever", "doing", "hour", "goods", "another", "nutrient", "fluid", "size", "heat", "outdoors"],
};
/** @param {string | null} unit */
const sortOf = (unit) => (unit === null ? "bare" : unit === "g" || unit === "mg" ? "label" : unit === "kg" || unit === "lb" ? "body" : unit === "F" || unit === "C" || unit === "deg" ? "heat" : measures(unit) === "length" ? "far" : "drink");

/** Is a number about something else than what is asked? Its clause must name another matter, and not name this one. An amount goes by the nearest word: "my 10 mg pill with soup that had 900 mg of sodium".
 * @param {{ whose?: string[], unit?: string | null, n?: number, lo?: number, hi?: number, on?: unknown, hours?: unknown, value?: number, text?: string, food?: boolean, aside?: Shade["aside"] }} item @param {string} what */
export function foreign(item, what) {
  if (item.aside || (item.food && what === "sodium")) return true;
  if (!item.whose) return false;
  const own = OWN[what] ?? [what], sort = item.n !== undefined || item.hours ? "span" : item.lo !== undefined ? (/** @type {number} */ (item.hi) - item.lo > 120 && !item.on ? "span" : "clock") : item.unit === "count" && OVER_AGAIN.test(item.text ?? "") ? "often" : sortOf(item.unit ?? null), not = TAKES[sort].filter((id) => (id !== "hour" || sort !== "bare" || /** @type {number} */ (item.value) <= 24) && (id !== "heat" || (what !== "insulin-temp" && what !== "fever")) && (id !== "opened" || what === "power-out") && (id !== "pills" || sort !== "drink" || (convert(/** @type {number} */ (item.value), item.unit ?? "mL", "mL") ?? /** @type {number} */ (item.value)) <= 30) && (id !== "doing" || what !== "insulin-temp") && ((id !== "person" && id !== "others") || sort !== "bare" || what !== "weight"));
  const heads = item.whose.filter((id) => own.includes(id) || not.includes(id));
  return heads.length > 0 && (["label", "body", "drink"].includes(sort) ? !own.includes(heads[0]) || (sort === "body" && heads.includes("another")) : !heads.some((id) => own.includes(id)));
}

/** A number with no word for degrees, and the room it is said of. Folded text. */
const IN_HERE = [/(?:\bit(?:'?s| is| was| got| gets)|\besta(?:mos)?|\bhace)(?: (?:about|around|only|like|up|down|como|unos|a|to|at))* $/, /^(?: right now| now)? (?:in here|(?:inside|indoors)\b|at (?:my|our) (?:house|place)|in (?:the|my|our|this) (?:house|room|kitchen|apartment|bedroom|living room|place)|aqui (?:adentro|dentro|en la casa)|adentro\b|en (?:la|mi) (?:casa|cocina|sala|recamara)|en (?:el|mi) (?:cuarto|departamento|apartamento))/, /\b(?:casa|cuarto|cocina|sala|recamara|aqui|adentro|departamento|apartamento) esta (?:como )?a (?:unos |como )?$/];
/** What Chinese counts things in. */
const PIECE = /^ ?(?:[大小中半整滿满])?(?:杯|瓶|碗|罐|包|份|[個个箇]|[顆颗]|盒|[條条]|片|[塊块]|[盤盘]|[鍋锅]|袋|[壺壶]|桶|次|回|[頓顿]|餐|[種种]|[樣样]|粒|根|枝|支|串|[組组]|打|人|位|口|匙|湯匙|茶匙|水[壺壶瓶杯]|保[溫温]|馬克|寶特|鋁箔|紙[杯盒]|玻璃|碟|[籠笼]|尾|[隻只]|[張张]|件|倍|趟|[輪轮]|排|管|[針针]|[劑剂]|滴|勺|瓢|盅|盆|缸|[盞盏]|球|[團团]|把|斤|[兩两]|$|[，。、,.;；！？!? )）])/;
/** Orange juice and chicken broth are something to drink, and no fruit and no meat: what stands behind the noun, and what stands before it. Folded text. */
const MADE_OF = [/^-free\b|^[條条]|^ (?:huc|kho|coke|cola)\b|^(?:珍奶|西打|[氣气]泡)|^(?:ov[a-z]*|[а-я]*)? ?(?:(?!and |or |with |then |plus |sin |con |y |va |voi )[a-z]+ |[一-龥]{1,2}(?=[湯汤茶羹粥]))?(?:juice|smoothie|soda|punch|shake|drink|tea\b|oil\b|broth|stock\b|soup|milk\b|water\b|cider|lemonade|stew|주스|쥬스|즙|기름|오일|국물|국(?!수|밥)|탕(?!수)|수프|스프|차(?![가-힣])|물(?![가-힣])|우유|에이드|라떼|汁|茶|油|湯|汤|高湯|漿|浆|奶(?!油|酥)|粥|水(?!果|餃|饺)|羹|露|ma\b|сок|бульон|отвар|компот|суп|кисел|морс|коктейл|смузи|нектар|напит)/,
  /(?:\b(?:jugo|zumo|caldo|sopa|agua|licuado|batido|consome|atole|te|nectar|leche|refresco|malteada|bebida|cafe|raspado|crema|smoothie|juice|soup|broth)s? (?:[a-z]+ |100 ?% )?(?:de|con|of|with) (?:la |el |los |las )?|\bsopa |\b(?:nuoc|canh|sup|chao|sinh to|sua|tra|pho|bun|mi|hu tieu|che|ruou|lau) (?:[a-z]+ ){0,2}|\b(?:sin|cero|zero|no|low|less|half|khong|it|phan|duoi) |% |(?<![а-я])(?:сок|бульон|отвар|компот|суп|кисел|морс|коктейл|смузи|напит|вод|ча[йяюе])[а-я]* (?:из |с |со |на )?|[無无半微少全低減减分代零])$/];

/** Where a sentence or a clause ends. "When" and "since" do not end one: they tie an hour to what happened then. */
const CUTS = /[.?!。？！;；]|[,，、:：]| - |(?<!cua) so | (?:and|but|because|then|y|pero|porque|asi que|luego|va|nhung|nen|и|а|но|потом|поэтому|зато) |(?<=[가-힣](?:는데|은데|인데|한데|던데|지만|니까|면서|으며|다가|더니|더니만)) |(?<=(?<!냉장|창|보|최|광|사|참)[가-힣]고) |(?<=[해어아가와려워져돼겨켜]서|(?:정전|불|전기)[이가]? ?나서) /g;
/** @param {string} f @returns {{ at: number, end: number, full: boolean }[]} full: a sentence ends */
function cutsOf(f) {
  /** @type {{ at: number, end: number, full: boolean }[]} */ const cuts = [];
  for (const { 0: mark, index: at } of f.matchAll(CUTS)) {
    const end = at + mark.length;
    // 1.5, a.m., Dr. Lee; "Всего — 2 л" is one clause.
    if ((/[.,:]/.test(mark) && /\d/.test(f[at - 1] ?? "") && /\d/.test(f[end] ?? "")) || (mark === "." && (/^ ?m\b/.test(f.slice(end, end + 3)) || /(?:^|[^a-zа-я])(?:dr|mrs?|sra?|st|no|vs|т|тыс)$/.test(f.slice(Math.max(0, at - 6), at)))) || (mark === " - " && /[а-я]/.test(f))) continue;
    cuts.push({ at, end, full: /[.?!。？！;；]/.test(mark) });
  }
  return cuts;
}

/** Two readings of one's own and the weight of somebody else. @template {Amount} T @param {T[]} body @returns {T[]} */
const ours = (body) => { const own = body.filter((a) => !a.whose?.includes("person")); return body.length > 2 && own.length === 2 ? own : body; };
/** Two readings of body weight, which came first, and how many days lie between. @param {string} f @param {(Amount & { at: number, counted?: boolean })[]} amounts @param {string[]} topics @param {(Time & { at: number, end: number })[]} dates every day that is named
 * @param {(item: { at: number, text: string }) => (Time & { at: number }) | null} dayOf @returns {Pair | null} */
function pairOf(f, amounts, topics, dates, dayOf) {
  let body = folded(amounts).filter((a) => !a.counted && !foreign(a, "weight") && ((a.unit === "kg" && a.value >= 25) || (a.unit === "lb" && a.value >= 55) || (a.unit === null && a.value >= 25 && a.value < 700)));
  const onward = (/** @type {typeof body} */ [a, b]) => /^ ?(?:to|a|den|len|toi|до|到|變成|变成|에서|->|→) ?$/.test(f.slice(a.at + a.text.length, b.at));
  // "150 yesterday, 154 today. My husband is 190."
  body = ours(body);
  // Said twice is one reading, and a body weight is no limit.
  body = body.filter((a, i) => body.length < 3 || body.findIndex((b) => b.value === a.value) === i);
  if (body.length > 2) body = body.filter((a) => a.quoted !== true);
  // "150 on Monday, 152 on Thursday, 155.4 today": from the first to the last, when it never went down.
  if (body.length > 2 && body.every((a, i) => dayOf(a) && (!i || (a.value > body[i - 1].value && dayOf(a) !== dayOf(body[i - 1]))))) body = [body[0], body[body.length - 1]];
  const units = new Set(body.map((a) => a.unit).filter(Boolean));
  if (body.length !== 2 || units.size > 1) return null;
  const [a, b] = body, unit = [...units][0] ?? null;
  const places = (/** @type {RegExp} */ re) => [...f.matchAll(re)].map((m) => ({ at: m.index, end: m.index + m[0].length }));
  const then = places(THEN), now = places(NOW);
  // "Yesterday 70, today 71.6" names no weight, but two close numbers of this size and nothing else measured are one.
  const plain = (then.length + now.length > 0 || [a, b].every((one) => dayOf(one)?.weekday != null)) && Math.abs(a.value - b.value) < a.value * 0.15 && !topics.some((t) => READINGS.includes(t));
  if (!units.size && !topics.includes("weight") && !plain) return null;
  if (onward(body)) return { was: a.value, is: b.value, unit, sure: true };
  let [x, y] = [dayOf(a), dayOf(b)];
  // "Monday it was 142 today it is 148.5": each day stands in front of its number.
  const between2 = dates.filter((t) => t.at >= a.at + a.text.length && t.end <= b.at), front = dates.filter((t) => t.end <= a.at);
  if (front.length && between2.length && !dates.some((t) => t.at >= b.at + b.text.length)) [x, y] = [front[front.length - 1], between2[between2.length - 1]];
  // "150 yesterday 154 today": one day each, in the order they stand.
  if (x && x === y && dates.length === 2) [x, y] = dates;
  // 68.4 in the morning and 69.9 at night of one day.
  const hourOf = (/** @type {Amount & { at: number }} */ one) => { const from = Math.max(0, ...[",", "，", ".", "。", ";"].map((c) => f.lastIndexOf(c, one.at - 1) + 1).filter((c) => !/\d/.test(f[c] ?? "") || c === 0)); for (let at = from; at < one.at; at++) { const part = partAt(f, at); if (part) return part.lo; } return NaN; }, parts = [hourOf(a), hourOf(b)];
  if (now.length && !then.length && (!x || !y || x === y) && parts[0] !== parts[1] && parts.every((p) => p >= 0)) return { was: parts[0] < parts[1] ? a.value : b.value, is: parts[0] < parts[1] ? b.value : a.value, unit, sure: true, days: 1 };
  let swap = false, sure = then.length > 0 && now.length > 0, days = NaN;
  // Monday, then Sunday or today: in that order. "On Sunday 77.5, and last week 74.5" goes the other way.
  if (front.length && between2.length && x && y && x !== y && x.weekday !== null && (y.weekday !== null || y.day === 0) && !dates.some((t) => t.at >= b.at + b.text.length)) return { was: a.value, is: b.value, unit, sure: true, ...(y.weekday !== null && { days: (y.weekday - x.weekday + 7) % 7 || 7 }) };
  const plainly = (/** @type {Time | null} */ t) => !!t && t.weekday === null && !t.on && (t.day !== null || !t.half);
  if (x && y && x !== y && plainly(x) && plainly(y)) {
    const apart = (x.day ?? 0) - (y.day ?? 0), later = apart || x.lo - y.lo;
    swap = later > 0; sure ||= later !== 0; days = Math.max(1, Math.abs(apart));
  } else {
    if (then.length && now.length) swap = now[0].at < then[0].at;
    else if (then.length || now.length) {
      const middle = then.findLast((t) => t.at > a.at && t.at < b.at), cue = middle ?? then[0] ?? now[now.length - 1], after = a.at + a.text.length;
      // "171, and a week ago 165": past a comma it belongs to the second.
      const nearFirst = cue.at < a.at || (cue.at < b.at && !/[,，.;、]| - | (?:and|but|y|pero|а|и|ma|va) |고 |데 /.test(f.slice(after, cue.at)) && cue.at - after < b.at - cue.end);
      swap = then.length ? !nearFirst : nearFirst;
    }
    const [from, to] = swap ? [y, x] : [x, y];
    if (from?.on && to?.on && from !== to) days = (stretch(from, to, { days: null, now: false, exact: false })[0]?.[1] ?? NaN) / 24;
    else if (x && y && x.weekday !== null && y.weekday !== null && x !== y) days = ((swap ? x.weekday - y.weekday : y.weekday - x.weekday) + 7) % 7 || 7;
  }
  return { was: swap ? b.value : a.value, is: swap ? a.value : b.value, unit, sure, ...(days && { days }) };
}

/** A number that found its unit is no longer loose. @param {{ at: number }[]} loose @param {number} at */
function settled(loose, at) { const i = loose.findIndex((l) => l.at === at); if (i >= 0) loose.splice(i, 1); }
/** "Tell me if", 괜찮은지 봐 주세요: a question, though nobody put a question mark. */
const WONDERS = /\b(?:tell (?:me|us)|let (?:me|us) know|check|see|know|wonder(?:ing)?|ask(?:ing)?|find out|(?:make|not|n't) sure|figure out|say) (?:if|whether)\b|\b(?:dime|digame|diganme|avis\w+|saber|ver|checar|revis\w+) si\b|[은는한인된될]지 ?(?:좀 ?)?(?:알려|봐|확인|궁금|말해|알고)|(?:告訴我|看看|確認|想知道|幫我看)[^?!。？！]{0,60}(?:是否|有沒有|會不會|是不是|可不可以|行不行)|\b(?:cho (?:toi|em|con|minh|chau) (?:biet|hoi)|xem (?:thu|giup|dum|gium))\b|(?<![а-я])(?:(?:под)?скажи(?:те)?|проверь(?:те)?|узнать|хочу знать|посмотри(?:те)?)(?![а-я])[^.?!]{0,70}(?<![а-я])ли(?![а-я])/;
const TOLD = /\bsa(?:y|id|ys)\b|\btells?\b|\btold\b|recommend|decia|\bdice|\bdijo|recomend|aconsej|라고|래요|대요|說|讲|講|\bbao\b|\bnoi\b|\bdan\b|khuyen|говор|сказал|велел|совет/, RATE = /^ ?(?:[은을는]|(?:of )?(?:water|agua|воды|nuoc|水) ?)?(?:an? day|per day|daily|every day|al dia|por dia|diari|в день|mot ngay|moi ngay|마시라|씩)/, RATED = /(?:하루에?|一天|每天|每日|(?:moi|mot)? ?ngay|в день) ?(?:要|得|應該|喝|要喝|uong|phai uong|пить)? ?$/;
/** "Or do we stop at 28?" */
const STOP_AT = /(?:\bstop at|\buntil|\btill|\bup to|\bparar en|\bhasta(?: los)?|\bden|(?<![а-я])до|[到至]) ?$/;
const ONLY = /(?:\bonly|\bjust|\bsolo|\bnomas|\bapenas|no mas|只|才|淨係|\bchi\b|\bmoi\b|всего|только|лишь)[^\d,.，]{0,30}$/, ONLY_AFTER = /^ ?(?:정도 ?|쯤 ?)?(?:만|밖에)/;
/** Is a bare number named as the limit: "less than two thousand". @param {string} f @param {number} at @param {number} end */
const quotes = (f, at, end) => { const front = wordsBefore(f, at, 28).replace(/^.*(?:[.;?!] |[。？；])/, ""); return LIMIT.test(front.slice(-18)) || LIMIT_AFTER.test(f.slice(end, end + 22)) || belowIt(front) || IS_IT.test(front); };
/** Is it only what they may have: "I can have 2 liters a day". A question about it stays a question, unless somebody is quoted. @param {string} f @param {number} at @param {number} end @param {boolean} asked @param {boolean} took @param {boolean} by whether a doctor and a day are enough to tell */
const allowed = (f, at, end, asked, took, by) => {
  const before = wordsBefore(f, at, 160).replace(/^.*(?:[.;?!] |[。？；！])/, ""), front = before.slice(-70), back = f.slice(end, end + 40), said = before.replace(WONDERS, " ").slice(-70);
  const asks = asked || WONDERS.test(before) || WONDERS.test(f.slice(at, end + 90).split(/[.;?!] |[。？；！]/)[0]);
  return (by && allowedBy(f, at, end)) || ((ALLOWED[0].test(front) || (!took && ALLOWED[1].test(back))) && (!asks || TOLD.test(said) || GRANTED.test(said) || GRANTED.test(back)));
};

/** Gives a bare number the unit of the one it stands beside, when only that can be meant: "900 mg at breakfast, 700 at lunch", "18 hours, maybe 19". Changes the lists.
 * @param {string} f @param {string} raw @param {(Amount & { at: number, counted?: boolean })[]} amounts @param {(Span & { at: number, end: number })[]} spans @param {{ value: number, text: string, at: number }[]} loose */
function lend(f, raw, amounts, spans, loose) {
  const settle = (/** @type {number} */ at) => settled(loose, at);
  // "She thinks two and a half pounds, the scale says three and a quarter": the unit was said, and the scale is right.
  for (const bare of amounts.filter((a) => a.unit === null && !a.counted && !a.aside)) {
    const before = amounts.findLast((a) => a.at < bare.at && a.unit && !a.aside && a.value < bare.value * 8 && bare.value < a.value * 8), gap = before ? f.slice(before.at + before.text.length, bare.at) : "";
    if (!before || gap.length > 60 || !DEVICE.test(gap) || /[.?!。？！]/.test(gap) || (before.unit === "F" && before.value === 86 && bare.value <= 50)) continue;
    bare.unit = before.unit; delete bare.guess; delete bare.whose; settle(bare.at);
    if (BELIEVED.test(wordsBefore(f, before.at, 40)) || HEARSAY.test(wordsBefore(f, before.at, 40))) before.aside = "heard";
  }
  // Past forty bare numbers it is no question, and the rest stay loose. "A liter of water and two coffees of 200 ml": the two are not liters.
  for (const bare of amounts.some((a) => a.unit) || spans.length ? amounts.filter((a) => a.unit === null && !a.counted && !(a.value <= 24 && isThing(f.slice(a.at + a.text.length, a.at + a.text.length + 24))) && (!["sodium", "drinks", "weight", "insulin-temp"].every((what) => foreign(a, what)) || (!a.whose?.some((id) => READINGS.includes(id)) && amounts.some((b) => sortOf(b.unit) === "body" && b.value >= 25 && Math.abs(b.value - a.value) < b.value * 0.1)))).slice(0, 40) : []) {
    const end = bare.at + bare.text.length, all = [...amounts.filter((a) => a.unit), ...spans.filter((s) => !s.day)].sort((a, b) => a.at - b.at);
    const before = all.findLast((a) => a.at < bare.at), after = all.find((a) => a.at > bare.at), gap = before ? f.slice(before.at + before.text.length, bare.at) : "";
    // "200 units left, I take 15".
    if (before && !("n" in before) && before.unit === "units" && gap.length < 30 && !HEAT.test(gap) && !/\btemp|\bhit\b/.test(gap)) { bare.unit = "units"; settle(bare.at); continue; }
    if (before && INSTEAD.test(gap)) {
      const was = "n" in before ? before.n : before.value, low = Math.min(before.low ?? was, bare.value), high = Math.max(was, bare.value);
      if (high <= low * 4) { if ("n" in before) before.n = high; else before.value = high; before.low = low; amounts.splice(amounts.indexOf(bare), 1); settle(bare.at); continue; }
    }
    // "1.5 liters in 2 hours, and another 1": one more liter.
    const poured = before && "n" in before ? amounts.findLast((a) => a.unit && !a.aside && a.at < before.at && before.at - a.at < 60 && measures(a.unit) === "volume") : null;
    if (poured && !/[.?!。？！]/.test(f.slice(poured.at + poured.text.length, bare.at)) && bare.value <= poured.value * 4 && /(?:another|\bplus|otr[oa]s?|\bmas|еще|\bthem|再|又|더) $/.test(gap)) { bare.unit = poured.unit; delete bare.guess; settle(bare.at); continue; }
    // "Under 2 liters, but I had 2.5": the limit lends its unit.
    if (before && "n" in before && gap.length < 40 && /(?:another|\bplus|otr[oa]s|\bmas|еще|\bthem|再|又|더) $/.test(gap) && bare.value <= 60 && !/^ ?(?:(?:more |mas |nua )?(?:of (?:those|them|the same)|such\b|like (?:that|it)|iguales|as[ií]\b)|так(?:их|ие|ой)|[個个次回輪組段번회]|차례|(?:more )?(?:times|outages|periods|spells|packs|rounds)\b|раза?(?![а-я])|(?:lan|dot|chu ky)\b)/.test(f.slice(end, end + 18))) { amounts.splice(amounts.indexOf(bare), 1); spans.push({ n: bare.value, unit: before.unit, text: bare.text, at: bare.at, end: 0 }); settle(bare.at); continue; }
    const limit = all.findLast((a) => a.at < bare.at && bare.at - a.at < 80 && !("n" in a && ["second", "minute"].includes(a.unit)) && quotes(f, a.at, a.at + a.text.length));
    if (limit && !("value" in limit && limit.unit === "F" && limit.value === 86 && bare.value <= 50) && !(before && before !== limit && before.at > limit.at && !("n" in before) && !("n" in limit) && ["drink", "label"].includes(sortOf(before.unit)) && measures(before.unit ?? "") !== measures(limit.unit ?? ""))) {
      const was = "n" in limit ? limit.n : limit.value;
      if (bare.value !== was && bare.value <= was * 4 && bare.value >= was / 8) {
        settle(bare.at);
        if ("n" in limit) { amounts.splice(amounts.indexOf(bare), 1); spans.push({ n: bare.value, unit: limit.unit, text: bare.text, at: bare.at, end: 0 }); } else { bare.unit = limit.unit; delete bare.guess; }
        continue;
      }
    }
    // The same number once more, asked about: "1.5 liters, is 1.5 too much?" Another one, or two and a bit, is not that.
    const twin = [...amounts.filter((a) => a.unit), ...spans].some((a) => a.at < bare.at && ("n" in a ? a.n : a.value) === bare.value);
    // "7am 400, 10am 500, 4pm 400" is a list, and there the same number counts again.
    const asked = /[.!?。！？;；]/.exec(f.slice(end))?.[0], echo = /[?？]/.test(asked ?? "") || YES.test(gap) || AGAIN.test(gap);
    if (twin && !MORE.test(` ${wordsBefore(f, bare.at, 12)}`) && (echo || !/^ ?(?:$|[.,!。，！])/.test(f.slice(end, end + 12))) && /^ ?(?:$|[.,?!。，？！]|is\b|ok|too\b|good|bad|esta\b|es\b|이면|면 |이 |是|會|có|co\b|la\b|это|нормально|можно|много)/.test(f.slice(end, end + 12))) { amounts.splice(amounts.indexOf(bare), 1); settle(bare.at); continue; }
    const meal = MORE.test(` ${wordsBefore(f, bare.at, 10)}`) || [f, raw].some((s) => MEAL.test(wordsBefore(s, bare.at, 14)) || MEAL.test(s.slice(end, end + 20)));
    for (const near of [before, after]) {
      if (!near || "n" in near || !near.unit) continue;
      const between = near === before ? gap : f.slice(end, near.at), ratio = bare.value / near.value;
      if (between.length > 60 || (/[.?!。？！;]/.test(between) && !(near === before && [TOTAL, SO, MORE, MEAL].some((re) => re.test(` ${between.slice(-24)}`))))) continue;
      if ((["mg", "mL"].includes(near.unit) && bare.value >= 50 && ratio < 6 && ratio > 1 / 12) || (["kg", "lb"].includes(near.unit) && near.value >= 25 && ratio > 0.85 && ratio < 1.18) || ((meal || (near === before && [gap.slice(-20), f.slice(end, end + 14)].some((s) => TOTAL.test(s)))) && ["cups", "count", "L", "oz", "feet", "m", "lb", "kg"].includes(near.unit) && ratio <= 4 && ratio >= 1 / 8) || (["F", "C"].includes(near.unit) && ratio > 0.7 && ratio < 1.4)) { bare.unit = near.unit; delete bare.guess; settle(bare.at); break; }
    }
  }
}
/** "Coffee and broth included", 국물까지 넣은, "canh với sữa cũng cộng vô hết rồi": such a drink is in the number that was told. Folded text of the sentence. */
const COUNTED_IN = /(?<!not |n't |never |isn'?t |wasn'?t |aren'?t )\b(?:included|counted(?: in)?|(?:are|is|went) in there(?: too)?|measured every|every (?:cup|sip|drop))\b|\bincluding\b|(?<!no )(?<!sin )\b(?:incluid[oa]s?|incluyendo|contad[oa]s?|contando|todo paso por)\b|(?:까지|도|하고|이랑|랑) ?(?:다 ?|전부 ?|모두 ?)?(?:넣|더하|더해|더한|합|포함|쟀|잰|셌|센|계산)|(?<![不沒未])(?:都|全部?|也)(?:有)?(?:算|計|量|加)(?!不)|(?<![不沒未])算進去|(?<!chua )(?<!khong )\b(?:cong|tinh|dem|dong) (?:luon|vo|vao|het|ca|chung)\b|(?<!не )(?<![а-я])(?:посчитал|учел|учла|учтен|включ|включая|вместе со? (?=(?:[а-я]+(?:ым|им|ой|ей|ом) )?(?:ча(?:й|я|ю|ем|е)(?![а-я])|коф|суп|борщ|бульон|сок|молок|компот|напит|кефир|вод|ед[ао]й|льд|всем)))[а-я]*/;
/** @param {string} f @param {number} from @param {number} to */
const countedIn = (f, from, to) => COUNTED_IN.test(f.slice(from, to));
/** Drinks that were named and not measured, up to three. "2 cups of tea" and 커피 두 잔 are measured. @param {string} f @param {(Amount & { at: number })[]} amounts @param {(at: number) => boolean} counts it is in no total */
function sipsOf(f, amounts, counts) {
  f = dry(f);
  let sips = 0;
  for (const m of f.matchAll(SIPS)) {
    const end = m.index + m[0].length;
    const measured = amounts.some((a) => {
      if (!a.unit) return false;
      const stop = a.at + a.text.length, gap = stop <= m.index ? f.slice(stop, m.index).replace(/^ ?짜리 ?/, "") : a.at >= end ? f.slice(end, a.at) : "";
      return gap.length <= (stop <= m.index ? (/[가-힣]/.test(gap) ? 2 : 16) : 8) && !/[,.;，。、+]| (?:and|y|va|plus|mas|и|плюс) |[와과] |하고|랑 |和|再|加/.test(gap);
    });
    if (!measured && counts(m.index)) sips++;
  }
  for (const m of f.matchAll(SOME)) if (counts(m.index)) sips += 3;
  return Math.min(sips, 3);
}
/** What two units of one quantity may follow each other: 2 L 200 mL. */
const SMALLER = /** @type {Record<string, string[]>} */ ({ feet: ["inches"], m: ["cm"], L: ["mL"], kg: ["g"], lb: ["oz"], g: ["mg"], gallons: ["cups", "oz", "L", "mL"] });
/** One number in two units is one amount, in the larger unit. Keeps everything else. @template {Amount} T @param {T[]} amounts @returns {(T & { parts?: T[] })[]} */
export function folded(amounts) {
  /** @type {(T & { parts?: T[] })[]} */ const out = [];
  for (const a of amounts) {
    const last = out[out.length - 1], more = a.joined && last?.unit && a.unit ? convert(a.value, a.unit === "oz" && last.unit === "lb" ? "lb" : a.unit, last.unit) : null;
    if (more === null) out.push(a); else out[out.length - 1] = { ...last, value: round(last.value + (a.unit === "oz" && last.unit === "lb" ? more / 16 : more)), parts: [...(last.parts ?? [last]), a] };
  }
  return out;
}
/** @param {string} f @param {Amount & { at: number }} a @param {Amount & { at: number }} b */
const between = (f, a, b) => (a.at < b.at ? f.slice(a.at + a.text.length, b.at) : f.slice(b.at + b.text.length, a.at));

/** @param {string} f @param {string} raw @returns {{ id: string, at: number, end: number }[]} */
function headsOf(f, raw) {
  const texts = raw === f ? [f] : [f, raw];
  return [...HEADS.flatMap(([id, re]) => texts.flatMap((s) => [...s.matchAll(re)].map((m) => ({ id, at: m.index, end: m.index + m[0].length })))),
    ...medicinesAt(f).map(({ at, end, names }) => ({ id: names.includes("insulin") ? "insulin-warm" : "pills", at, end }))];
}

/** @param {string} f @param {{ at: number, text: string }} s "3 days ago", "hace 3 días" */
const isAgo = (f, s) => AGO.test(f.slice(s.at + s.text.length, s.at + s.text.length + 8)) || /\bhace $/.test(f.slice(Math.max(0, s.at - 5), s.at));
const AGO = /^ ?(?:ago|전(?!기|화)|前|truoc|назад)/;
/** What a person says before putting a number right. */
const FIXES = /(?:^|[ ,.;-])(?:no|nope|sorry|i mean|actually|perdon|digo|mejor dicho|en realidad|아니|아니다|아차|不對|不是|其實|其实|啊不|a(?=,)|a khong|nham|khong phai|ой|нет|вернее|точнее)[ ,.]*(?:it'?s |it was |才|只)?$/;
/** Words of hesitation between a number and its bound: "2,100, well, maybe a bit more". */
const HEDGE = /^,? ?(?:(?:of )?(?:sodium|salt|water|de sodio|de sal|de agua|натрия|соли|воды|natri|nuoc)(?![a-zа-я]),? ?)?(?:(?:well|maybe|perhaps|probably|if not|or|or maybe|quiza|quizas|tal vez|a lo mejor|pues|o|ну|может|может быть|наверное|если не|или|а то и|chac|co le|co khi|hoac|아마|어쩌면|아니|可能|也許|或許|或者|搞不好),? ?)*/;

/** Beginnings and ends of what lasts: "went out at 5", "came back at 9". */
const BEGAN = /(?<=[點点時时分半鐘钟]就?才?)[停斷断跳][了掉的]|\bkicked off\b|apagon (?:nos )?(?:arranco|agarro|empezo)|(?:luz|corriente|power)(?: (?:se )?(?:nos |me )?(?:tiro|bajo|vino abajo)| fallo)|\b(?:het|sap|dut|chet|tit|teo) dien\b|\bdien (?:\S+ ){0,3}(?:chet|teo|sap|dut|im|di tong)\b|(?:power|electricity|lights?|current|breaker|it) (?:\S+ )?(?:tripped|dropped|cut out|shut (?:down|off)|went black|was (?:dead|cut|down))|\btripped\b|went black|shut down|a oscuras|quedamos sin|단전|차단|내려[가갔간져졌]|[斷断跳][掉了電电]|обесточ|отруб|\bngat\b|(?:power|lights?|electricity|current|\bit|everything) went\b|\bfailed\b|\b(?:no|without) (?:power|electricity|lights?)\b|\bcat dien\b|\bdien (?:bi )?cat\b|\bbi cat\b|\bknocked (?:\S+ ){0,2}out|\btook out\b|\bwent (?:out|off|dead|down|dark)|\bgo(?:es|ne|ing)? (?:out|off)|\b(?:out|off) (?:at|since|from)|\bdied|\bquit\b|stopped|\blost\b|\bcut\b|\bbegan|started|\btook\b|came out|opened|\bleft\b|se (?:me |nos |les? )?(?:fue|corto|apago|cayo|quito)|\bcorto|\bapago|\bempez|\bsaqu|\bsac[aeo]|\babri|나[갔가간]|끊|꺼[졌져지내낸냈]|정전|시작|열었|[停斷断跳沒没]了?[電电]|[電电][^，。；,.;]{0,2}[停斷断跳沒没]|壞|開始|开始|拿出|打開|\b(?:cup|mat|tat)\b|bat dau|lay ra|unplug|desconect|뽑|拔|rut (?:phich|day)|выдерн|пропа|отключ|погас|вырубил|выключ|исчез|достал|вынул|вытащ|открыл/g;
const ENDED = /\breset\b|\blit (?:back )?(?:up )?again\b|\blit back up\b|\bup (?:and running )?again\b|\b(?:showed|came) up again\b|\b(?:and|it) fixed\b|\bentro (?=a las?\b)|\bsubio (?=a las?\b)|\btermino (?=a las?\b)|\b(?:prendio|encendio)\b|\bse (?:levanto (?=a las?\b)|compuso)|\bno (?:vino|volvio|llego) (?:hasta|sino)\b|올라[왔갔]|\bvo lai\b|\b(?:was|were|got) (?:fixed|repaired)\b|\bgot (?:it|(?:the )?power|(?:the )?lights?|electricity) back\b|(?:(?:power|electricity|lights?|it|everything) (?:was |were )?|and (?:was |were )?)(?:turned|switched|kicked|popped|clicked) (?:back )?on\b|started working|(?:luz|corriente|energia|electricidad)[^.,;]{0,24}\bllego\b|llego (?:de nuevo|otra vez|la (?:luz|corriente|energia|electricidad))|hasta que llego|restablec|retorno\b|agarro (?:luz|corriente)|재개|통전|끝[났나]|정상화|修好|[恢供][復复]?[供電电]|才[來来]|(?<=[點時分半鐘\d]就?才?又?)(?:回|就)?來了|подня|заработал|пош(?:ел|ла|ло) снова|снова пош|починил|c[ao]me (?:ba?ck?\b|on\b)|返[嚟來]?電|\bplugged (?:it )?(?:back|in)|\bconect|꽂|插[回上]|cam lai|back (?:on|at|up|in|around|by)|return|restor|\bended|\bover (?:at|by)|on again|volvi|regres|\bvino\b|돌아[왔오]|들어[왔오]|켜[졌지]|복구|[來来回]了?[電电]|[電电][^，。；,.;]{0,5}[來来回]|恢復|恢复|復[電电]|co (?:dien )?lai|co dien|\bbat lai\b|\bdien ve\b|\bve luc\b|sang lai|den sang|дали|верну|включ|появил|(?:лампоч|свет)[а-я]* (?:снова |опять )?(?:загорел|зажг)|(?:lights?|bulbs?|lamps?) (?:lit|flick(?:er)?ed on)|(?:luz|luces|focos?|bombillas?) se (?:prendi|encendi)|燈[又都]?亮/g;
/** "It wasn't back on at 4": nothing ended. */
const NOT_ENDED = /(?:n't|\bnot|\bno|\bnever|\bstill|\bnunca|\bjamas|\btampoco|전혀|안|못|아직|[沒没]有?|未|[還还]|\bchua|\bkhong|(?<![а-я])не)(?: \S+)? ?$/;
const BEGAN_HERE = new RegExp(`${BEGAN.source}|${ENDED.source}`), ENDED_HERE = new RegExp(ENDED.source);
/** It went out, in so many words: no flicker, no storm. */
const WENT = /\b(?:power|lights?|electricity|current|everything|ac|air conditioner|fridge|refrigerator|freezer)(?: [a-z]+){0,2} (?:went|cut|shut|died|quit|failed|stopped)\b|\bwent (?:out|off|dark|dead)\b|\b(?:shut|cut) (?:off|out)\b|\btook (?:out|down) the (?:line|power|lights)|\blost (?:the )?power|\bse (?:me |nos |les? )?(?:fue|corto|apago|quito)\b|\bapagando\b|\bquedamos sin luz|정전|(?:전기|불|전등)[가이은]? ?(?:\S+ )?(?:나갔|나가|끊|꺼)|완전히 (?:나갔|꺼)|[停跳斷断]了?[電电]|[電电][^，。,.;]{0,2}[停斷断跳]|\b(?:mat|cup) (?:dien|nguon)\b|(?:пропал|отключ|выключ|погас|вырубил|исчез)[а-я]*/;
/** It is on again, said of what has been. Not "when it comes back". */
const IS_BACK = /\b(?:came|got|was|is|were|are|it'?s|been) (?:ba?ck|restored)\b|\bcame on\b|\b(?:power|lights?|electricity) (?:returned|restored)|\bvolvi|\bregreso\b|\bya (?:hay|tenemos|tengo) luz|\bvino la luz|돌아왔|들어왔|복구(?:됐|되었)|다시 켜졌|(?:又|再|才|就)[來来]?[了]?[電电]了?|[來来]?[電电]?恢[復复]了?|[來来][電电]了|復[電电]了|co (?:dien )?lai|co dien roi|(?<![а-я])(?:дали|включили|вернули|появил(?:ся|ось|ась)|починили)|(?:ламп[а-я]*|свет|люстр[а-я]*) (?:снова |опять )?(?:загорел|зажг|вспыхн)[а-я]*/;
/** The same said by a small word right in front: "since about 5", "to 9". */
const FROM = /(?:\bsince|\bfrom|\bdesde|\bde las?|\btu|(?<![а-я])со?|[從从自])(?: [^\s,.;?!]+){0,2} ?$/, UNTIL = /(?:\bto|\buntil|\btill?|\bhasta|\bden|\btoi|(?<![а-я])до|[到至])(?: [^\s,.;?!]+)? ?$/;
/** "I noticed at 8 that it was off": by then it had already begun. */
const FOUND = /\bfound\b|notic|realiz|\bsaw\b|\bwoke\b|remember|encontr|\bvi\b|\bnote\b|me di cuenta|acorde|발견|알았|봤|보니|發現|发现|看到|想起|phat hien|\bthay\b|nho ra|обнаруж|нашл|замети|увидел|вспомн/g;
const ALREADY = /already (?:out|off|down|dark|dead|gone)|\bya (?:no|estaba|habia|se habia)|이미|벌써|已[經经]|早就|уже (?:не|был|отключ|выключ)/;
/** What is done every day at seven did not begin at seven. */
const EVERY = /(?:\bevery|\beach|\bcada|tod[oa]s l[oa]s|매일|날마다|每[天日晚早]|mỗi|\bhang\b|кажд[а-я]+|ежедневно)[^,.;?!。，]*$/;
/** One clock straight after the other: "7 to 11", 7點到11點. */
const LINK = /^ ?(?:to|-|~|until|till|through|a|a las?|hasta(?: las?)?|부터|에서|[到至]|den|toi|do|до|по)(?: (?:about|around|roughly|maybe|like|almost|nearly|just (?:before|after|past)|eso de(?: las?)?|como(?: a)?(?: las?)?|casi(?: las?)?|mas o menos(?: las?)?|khoang|gan|chung|tam|hon|примерно|где-то|около|почти|한|대략|약|거의)|大概|大[約约]|差不多|快)? ?$/;
/** "Sau 6 tiếng mất điện", "через 6 часов без света": so long without power, and not in so many hours. */
const SO_LONG_OUT = /^ (?:(?:bi )?(?:mat|cup|khong co|het) dien|(?:de|o|bo) (?:ben )?ngoai|without|with no|of no|sin (?:luz|electricidad|corriente|refri)|без (?:света|электр|холодильник)|отключ)/;
const NEXT_DAY = /next (?:day|morning|afternoon|evening|night)|following|day after|siguiente|al otro dia|다음 ?날|이튿날|隔[天日]|第二天|翌日|(?:hom|ngay) sau|следующ|наутро/, LATER = /^ ?(?:later|after|despues|뒤|후|[後后]|sau|спустя)/, WITHIN = /(?:\bin|dentro de|через|(?<!lan |hom |ngay |tuan )\bsau) $/;

/** "A bit past eleven", 11시 넘어서, 十一點多: within that hour. "After eleven" may be any time later. Before the clock, and right behind it. */
const PAST_HOUR = [/(?:\b(?:past|shortly after|a (?:little|bit|few minutes) after|just after)|\bpasad[oa]s? (?:de )?las?|\bpoco despues de las?|\bhon|вскоре после) ?$/, /^ ?(?:y (?:pico|algo|tantos)|pasad[oa]s|and change|-?ish|(?:이 ?|을 ?)?(?:조금 ?|좀 ?|살짝 ?)?(?:넘[어었겨긴]|지나)|[鐘钟]?(?:多|過(?!了?[一二三四五六七八九十\d])|出頭)|hon\b|с (?:чем-то|лишним|небольшим|копейками|хвостиком))/];
const AFTER_HOUR = [/(?:\b(?:after|later than)|\bdespues de las?|(?<!lan )\bsau|(?<![а-я])(?:после|позже|позднее)) ?$/, /^ ?(?:이후|[鐘钟]?(?:以後|之後|後)|tro di)/], BEFORE_HOUR = [/(?:\b(?:before|earlier than)|\bantes de las?|\btruoc) ?$/, /^ ?(?:이? ?전(?:에|부터)|[鐘钟]?(?:以前|之前|前))/];
/** The hours from one time to the other, in every way the words allow. @param {Time & { part?: string }} a @param {Time & { part?: string }} b
 * @param {{ days: number | null, now: boolean, exact: boolean, near?: boolean }} known days: how many midnights lie between, when they said so. now: b is this moment. exact: they write 24 hours. near: nothing speaks for a night or a day in between @returns {[number, number][]} */
function stretch(a, b, { days, now, exact, near = false }) {
  if ((a.on?.[0] ?? 0) < 0 || (b.on?.[0] ?? 0) < 0) return [];
  if (a.on && b.on && !(a.on[0] && b.on[0])) return a.on[0] || b.on[0] ? [] : [b.on[1] >= a.on[1] ? [(b.on[1] - a.on[1]) * 24, (b.on[1] - a.on[1]) * 24] : [(b.on[1] - a.on[1] + 28) * 24, (b.on[1] - a.on[1] + 31) * 24]];
  if (a.on && b.on) {
    // Whether a 29 February lies between is not known here.
    const from = a.on, to = b.on, count = [2027, 2028].map((year) => { const [start, end] = [from, to].map(([month, day]) => Date.UTC(year, month - 1, day)); return ((end >= start ? end : Date.UTC(year + 1, to[0] - 1, to[1])) - start) / 36e5; });
    return [[Math.min(...count), Math.max(...count)]];
  }
  if (a.on || b.on) return [];
  // "Out on Friday at 2 and back today at 4": how many days lie between is not said. And a day is named for the end alone when it began on another one: "out at 2, and back today at 4".
  const named = (/** @type {Time} */ t) => t.weekday !== null || t.day !== null, ways = named(a) && named(b) && (a.weekday === null) !== (b.weekday === null), late = !named(a) && !!(/** @type {any} */ (b).fresh) && a.hi === a.lo && b.lo > a.lo && !a.half;
  if (days === null && !now && (ways || late)) { const top = (/** @type {Time} */ t) => (t.half ? t.lo + 720 : t.hi); return [[(ways ? 24 : 0) + Math.max(ways ? -24 : 0, (b.lo - top(a)) / 60), 168 + (top(b) - a.lo) / 60]]; }
  if (now && days === null && a.weekday !== null && b.weekday === null && b.day === null) return [];
  const apart = days ?? (a.day !== null && (now || b.day !== null) ? (b.day ?? 0) - a.day : a.weekday !== null && b.weekday !== null ? (b.weekday - a.weekday + 7) % 7 || (b.lo > a.lo || (now && b.hi - b.lo > 1400) ? 0 : 7) : null);
  if (a.hi - a.lo > 0 || b.hi - b.lo > 0) return apart ? [[Math.max(0, apart * 24 + (b.lo - a.hi) / 60), apart * 24 + (b.hi - a.lo) / 60]] : [];
  const open = (/** @type {Time} */ t) => t.half && !(exact && t.text.includes(":")), hours = (/** @type {Time} */ t) => (open(t) ? [t.lo, t.lo + 720] : [t.half && t.lo < 60 ? t.lo + 720 : t.lo]);
  const lengths = (/** @type {number[]} */ from, /** @type {number[]} */ to) => [...new Set(from.flatMap((x) => to.map((y) => (apart === null ? (y - x + 1440) % 1440 || 1440 : apart * 1440 + y - x))))].filter((m) => m > 0);
  if (open(a) !== open(b)) {
    // A part of the day said once can hold for both: "from 7 to half past 11 at night".
    const [said, bare] = open(a) ? [b, a] : [a, b], same = said.part ? to24(Math.floor(bare.lo / 60) || 12, said.part) * 60 + (bare.lo % 60) : null;
    const shared = same === null ? [] : (said === a ? lengths([a.lo], [same]) : lengths([same], [b.lo])).filter((m) => m <= 720);
    if (shared.length) return shared.map((m) => [m / 60, m / 60]);
  }
  const all = lengths(hours(a), hours(b)).sort((x, y) => x - y);
  // "Since 4, and it is 6 now" is said of the same half of the day, and so is "out at 2:10, back at 3:30".
  return ((now || near) && !apart ? all.slice(0, 1) : all).map((m) => [m / 60, m / 60]);
}
/** Words that may stand for half a day more than two times of the clock seem to say: "out at 8 and back at 9, we slept through it". Folded text. */
const LONG_WAY = /\bover ?night\b|\b(?:all|whole|entire) (?:day|night|morning|afternoon|evening)\b|\bsle(?:ep\w*|pt)\b|\basleep\b|\bwoke\b|\bdawn\b|\bsun(?:rise|set)\b|\b(?:next|following) (?:day|morning|afternoon|evening|night)\b|\bday after\b|\b(?:so|very|too|a) long(?: time)?\b|\bforever\b|\bhours and hours\b|\btod[ao] (?:la|el) (?:noche|dia|manana|tarde)\b|\bdorm[ií]\w*|\bdesperte|\bamanec\w*|\bmadrugada\b|\b(?:dia|manana) siguiente\b|\botro dia\b|\bmuchas horas\b|\bmucho (?:tiempo|rato)\b|밤새|밤 ?내내|종일|자고|잤|(?<![가-힣])잠(?!깐|시|바|옷)|새벽|다음 ?날|이튿날|오래|한참|[整][天夜晚]|一整|睡|隔[天日]|第二天|凌晨|天亮|[好很]久|半天|\b(?:ca|suot|qua) (?:dem|ngay)\b|\bngu\b|\b(?:hom|ngay) sau\b|\bsang hom sau\b|\blau (?:lam|qua|lac)\b|(?<![а-я])(?:всю ночь|весь день|целый день|(?:про)?спал[аи]?|проснул|на следующ|наутро|рассвет|долго|сутки|суток)/;
/** Another outage, over and done with. Folded text. */
const BYGONE = /\blast (?:week|month|time|year|summer|winter|fall|spring|storm|hurricane|typhoon)\b|\bthe other (?:day|time|week)\b|\b(?:a|two|three|a few|\d) (?:weeks|months|years) ago\b|\bback in (?:january|february|march|april|may|june|july|august|september|october|november|december|\d{4})\b|(?:semana|mes|vez|ano|verano|invierno) pasad[oa]|\bla otra vez\b|\bhace (?:un|una|dos|tres|unos|\d) (?:semanas?|mes(?:es)?|anos?)\b|지난 ?(?:주|달|번|해|여름|겨울|봄|가을|태풍)|저번|작년|재작년|몇 ?(?:주|달|년) ?전|上[個]?(?:週|周|星期|禮拜|月|次|回)|去年|前年|\b(?:tuan|thang|lan|nam|hoi|bao) (?:truoc|roi|ngoai)\b|\bnam ngoai\b|прошл[а-я]+ (?:недел|месяц|раз|год|лет|зим|шторм)[а-я]*|(?:неделю|месяц|год) назад/;
/** Where a sentence speaks of it, and gives no time of the clock. Only beside another sentence that does. @param {string} f @param {{ at: number, end: number }[]} clocks @returns {[number, number][]} */
const bygone = (f, clocks) => (clocks.length ? [...f.matchAll(/(?:[^.?!。？！;\n]|\.(?=\d))+/g)].map((m) => /** @type {[number, number]} */ ([m.index, m.index + m[0].length])).filter(([a, b]) => BYGONE.test(f.slice(a, b)) && !clocks.some((c) => c.at >= a && c.at < b)) : []);
/** It is on again, or from one time to another, with no room for anything else. Folded text. */
const PLAIN_END = new RegExp(`${IS_BACK.source}|${String.raw`\b(?:back|on again|turned on|restored) (?:on )?(?:at|by|around|about)\b|\b(?:until|till|til)\b|\bfrom\b[^.?!]{0,24}\bto\b|\bbetween\b|\bhasta\b|\bde las?\b[^.?!]{0,24}\ba las?\b|\bentre las?\b|까지|\d ?시[^.?!]{0,8}에서|(?<=[點点時时半分]就?才?)又?[來来]了|[從从][^,，。]{0,12}[到至]|[到至][^,，。]{0,6}[點点時时]|\btu\b[^.?!]{0,24}\b(?:den|toi)\b|\bden (?:luc |khoang )?\d|(?<![а-я])со? [^.?!]{0,24}(?<![а-я])до(?![а-я])|(?<![а-я])до \d`}`);
/** Whether the shorter way round the clock is meant. @param {string} f @param {(Span & { at: number })[]} spans @param {[number, number][]} gone */
const shortWay = (f, spans, gone) => PLAIN_END.test(f) && !LONG_WAY.test(gone.reduce((t, [a, b]) => t.slice(0, a) + " ".repeat(b - a) + t.slice(b), f)) && !spans.some((s) => !s.day && !s.aside && ["hour", "day"].includes(s.unit) && !gone.some(([a, b]) => s.at >= a && s.at < b));

const ONCE_MORE = /\bagain\b|otra vez|de nuevo|다시|또|[又再]|\blai (?:mat|cup)|снова|опять/, A_WHILE = /\bfor (?:a|an|about|some|\d+|five|ten|fifteen|twenty)\b|\bbriefly\b|\bpor (?:un rato|unos|\d+|cinco|diez|quince)|잠깐|잠시|一下|一會|片刻|\bmot (?:luc|chut|lat)\b|(?<![а-я])на (?:[а-я]+ )?(?:\d+ )?(?:минут|час|секунд|мгновен)|ненадолго/;
/** "It flickered at 1, went out at 2, I called at 3:30, and it did not come back until 6:10": only two of these say how long. @param {string} f @param {(Time & { at: number, from?: number, end: number, vague: boolean, part?: string, ended?: boolean })[]} points @param {Time[]} present @param {{ at: number, end: number }[]} cuts @param {boolean} exact @param {boolean} near @returns {Period[] | null} */
function wentAndCame(f, points, present, cuts, exact, near) {
  const all = points.filter((t) => !t.vague && !t.on), clause = (/** @type {typeof points[number]} */ t) => { const first = t.from ?? t.at; return f.slice(cuts.findLast((c) => c.end <= first)?.end ?? 0, cuts.find((c) => c.at >= t.end)?.at ?? f.length); };
  const came = new RegExp(`${IS_BACK.source}|${ENDED.source}`, "g"), // Of several times in one clause, the one that stands nearest to the word.
    nearest = (/** @type {(s: string) => number[]} */ places) => all.filter((t) => { const s = clause(t), from = f.indexOf(s, cuts.findLast((c) => c.end <= (t.from ?? t.at))?.end ?? 0), own = all.filter((o) => o.at >= from && o.at < from + s.length); return places(s).some((at) => own.every((o) => o === t || Math.abs(o.at - from - at) > Math.abs(t.at - from - at))); }),
    out = nearest((s) => (s.match(FOUND) ? [] : [...s.matchAll(new RegExp(WENT.source, "g"))].map((m) => m.index))), back = nearest((s) => { return [...s.matchAll(came)].filter((m) => !NOT_ENDED.test(wordsBefore(s, m.index, 14)) || /^[^.,;]{0,24}(?:\buntil\b|\btill\b|\bhasta\b)/.test(s.slice(m.index + m[0].length))).map((m) => m.index); });
  const [a, b] = [out[0], back[0]];
  // It went out once more, or was back for a while only.
  if (b && (ONCE_MORE.test(f.slice(b.end)) || (a && NEXT_DAY.test(f.slice(a.end, b.at))) || all.some((t) => t.at > b.at && (ONCE_MORE.test(clause(t)) || UNTIL.test(f.slice(Math.max(0, (t.from ?? t.at) - 30), t.from ?? t.at)))) || A_WHILE.test(clause(b)))) return null;
  if (all.length < 3 || out.length !== 1 || back.length !== 1 || a === b || a.at > b.at || present.length) return null;
  const hours = stretch(a, b, { days: null, now: false, exact, near });
  if (!hours.length) return null;
  for (const t of all) if (t !== a && t !== b) t.beside = true;
  a.period = b.period = b.ended = true;
  return [{ from: a.text, to: b.text, hours: hours.map(([lo, hi]) => /** @type {[number, number]} */ ([lo, a.already ? Infinity : hi + (b.late ?? 0)])), whose: [...new Set([a, b].flatMap((t) => t.whose ?? []))] }];
}

/** It is on again since a part of the day that has no hour: "came back at lunch", 점심에 들어왔어요. @param {string} f folded */
export const backSometime = (f) => f.split(/[.?!,;。？！，；]| (?:and|but|then|y|pero|и|а|но|va|nhung|roi) |(?<=[가-힣](?:는데|지만|고|서)) /).some((words) => PART_NAMED.test(words) && [...words.matchAll(new RegExp(`${IS_BACK.source}|${ENDED.source}`, "g"))].some((m) => !NOT_ENDED.test(wordsBefore(words, m.index, 14)) && !NOT_THE_POWER[0].test(wordsBefore(words, m.index, 26)) && !NOT_THE_POWER[1].test(words.slice(m.index + m[0].length, m.index + m[0].length + 30))));
const PART_NAMED = /breakfast|\blunch|\bdinner|\bsupper|\bnoon|morning|afternoon|evening|bed ?time|desayuno|almuerzo|\bcena\b|\bcomida\b|mediodia|\b(?:la|esta) (?:manana|tarde|noche)\b|아침|점심|저녁|오전|오후|한낮|(?<![가-힣])낮|새벽|早[上餐飯]|中午|午[餐飯後]|下午|傍晚|晚[上餐飯]|\b(?:sang|trua|chieu|buoi toi)\b|утр|обед|днем|вечер|ужин/;
/** It was somebody who came back, or a lamp that was switched on. Before the word and behind it. */
const NOT_THE_POWER = [/(?:\b(?:i|we|he|she|(?:my|our|the) (?:son|daughter|husband|wife|mom|mum|mother|dad|father|kids?|brother|sister|neighbou?r|friend|nurse|aide|family))(?: \w+)?|\b(?:yo|(?:mi|su|el|la) (?:hij|espos|marid|mujer|mam|pap|madre|padre|herman|vecin|amig|abuel|suegr|ti)\w*)(?: \w+)?|(?:남편|아내|아들|딸|엄마|아빠|어머니|아버지|며느리|사위|(?<![가-힣])애들?|(?<![가-힣])(?:제|내)(?=가)|(?<![가-힣])(?:저|나)(?=는))(?:이|가|은|는)?(?:(?!불|전기|전등|빛)[^.,?!]){0,14}|(?<![а-я])(?:муж|жена|сын|дочь|дочка|мама|папа|брат|сестра|сосед[а-я]*|я|мы|он|она)(?: [а-я]+)?) ?$/, /^\S{0,8}(?: \S+){0,2} ?(?:generator|flash|lantern|candle|torch|batter|radio|stove|linterna|\bvela|generador|planta|фонар|генерат|свеч|ламп(?!оч)|радио|плит|den pin|\bnen\b|may (?:phat|no))/, /(?:손전등|발전기|랜턴|촛불|배터리|라디오|텔레비전|가스)(?:을|를)? ?$/];
/** Somebody came home, and not the power. Or a machine of their own made some. */
const HOME_AGAIN = /\b(?:i|we|he|she|they|you|son|daughter|husband|wife|mom|dad|kids?|friend|neighbor)(?: \S+)? (?:came|got|went|was|were|is)\b|\b(?:home|house|work)\b|\bgen(?:erator|ny|ny's)?\b|flash|batter|lantern|candle|\bplanta\b|generador|linterna|\bvela|a (?:la )?casa|\bhij[oa]\b|espos[oa]|marido|mama|papa|발전기|손전등|배터리|집에|남편|아내|아들|딸|엄마|아빠|回家|到家|發電機|手電|電池|先生|太太|兒子|女兒|媽|爸|may (?:phat|no)|den pin|ve nha|\b(?:chong|vo|me|bo|con)\b|генератор|фонар|батаре|домой|муж|жен|сын|доч|мам|пап/;
/** "Including the freezer", 냉동실도: it as well. Before the word and behind it. */
const AS_WELL = [/(?<![,;] )(?:\b(?:including|and|also|both|plus|with|even|incluyendo|incluido|tambien|y|hasta|con|ca|va|lan|cung)(?: (?:the|my|its|our|el|la|mi|su|cai|ngan))?|[連连和跟及]|[還还]有|包括|(?<![а-я])(?:и|включая|вместе с|даже)) ?$/, /^[가-힣]{0,2}(?:도|까지|랑|하고)(?![가-힣]*(?:에|의) )|^ ?(?:too\b|also\b|as well|tambien|nua\b|cung\b|тоже|также)|^[^,，。]{0,4}[也都]/];
/** Whatever is in there. */
const ALL_FOOD = /\bfood\b|\beverything\b|\bgroceries\b|comida|alimentos|\btodo\b|음식|식품|먹을 ?거|전부|食物|東西|東西|食品|thuc an|do an|(?<![а-я])ед[аыу](?![а-я])|продукт/;
/** The refrigerator is only named as the box whose power was gone, or whose freezer it is, and what they ask about lies in the freezer. @param {string} f */
function justTheBox(f) {
  if (!TOPICS.freezer.test(f) || /\b(?:milk|eggs?|leftovers?|yogurt|cheese|mayo[a-z]*|leche|huevos?|sobras|yogur|queso|sua|trung)\b|냉장(?!고)|우유|계란|달걀|반찬|牛奶|雞蛋|剩菜|優格|冷藏|молок|яйц|творог|сметан|сыр/.test(f)) return false;
  if ([...f.matchAll(new RegExp(TOPICS.freezer.source, "g"))].some((m) => AS_WELL[0].test(wordsBefore(f, m.index, 24)) || AS_WELL[1].test(f.slice(m.index + m[0].length, m.index + m[0].length + 18))) || f.split(/[.?!,;。？！，；]| (?:and|but|y|pero|и|а|но|va|nhung) /).some((words) => ALL_FOOD.test(words) && !TOPICS.freezer.test(words))) return false;
  const names = [...f.matchAll(new RegExp(TOPICS.fridge.source, "g"))];
  return names.length > 0 && names.every((m) => {
    const back = f.slice(m.index + m[0].length, m.index + m[0].length + 16), front = wordsBefore(f, m.index, 26);
    return /^\S* (?:freezer|congelador)\b|^門|^고? ?(?:의|안|속|내)? ?(?:냉동|전기|전원|정전|꺼[졌져진])|^的?(?:冷凍|冷冻)|^(?:已經|已经|都|就)?(?:停電|停电|沒電|没电|斷電|断电|跳電|跳电)|^ (?:bi )?(?:cup|mat|cat|ngat) dien|^\S* (?:lost power|had no power|(?:has |was )?without power)|^\S* (?:без света|без электр|обесточ)|^\S* (?:sin (?:luz|corriente))/.test(back)
      || /(?:freezer|congelador)(?: (?:part|section|compartment|side))? (?:of|in|under|above|over|beside|by|next to|on top of|del?|en|arriba del?|abajo del?)(?: (?:the|my|our|la|el|mi|su|dad's|mom's))? $|(?:ngan (?:da|dong|cap dong))(?: (?:cua|trong|cai))? $|(?:морозил|морозк)\S*(?: в| у)? $/.test(front);
  });
}
/** Before a date and behind it: it was in the month before this one. */
const LAST_MONTH = [/(?:last month,?(?: on| around| about)?(?: the)?|mes pasado,?(?: como)?(?: el)?(?: dia)?|(?:지난|저번) ?달(?:에|의)?,?|上[個个]?月的?,?|thang (?:truoc|roi),?(?: (?:vao|hom))?(?: ngay)?(?: mung)?|прошл[а-я]+ месяц[а-я]*,?) ?$/, /^ ?(?:st|nd|rd|th|일|[號号日]|-?го|числа)?,? ?(?:(?:of|in|del?|de el|en el|во?|cua) )?(?:the )?(?:last month|mes pasado|прошл[а-я]+ месяц|thang truoc|thang roi)/];
/** Two typed times are a length by themselves. Marks both of them. @param {string} f @param {string} raw @param {(Time & { at: number, from?: number, end: number, vague: boolean, part?: string, ended?: boolean })[]} times @param {Time[]} present
 * @param {(Span & { at: number })[]} spans @param {{ at: number, end: number, full: boolean }[]} cuts @param {(item: { at: number, end: number }, words: { at: number, end: number }[]) => number} reach @returns {Period[]} */
function periodsOf(f, raw, times, present, spans, cuts, reach) {
  const places = (/** @type {RegExp} */ re) => [...f.matchAll(re)].map((m) => ({ at: m.index, end: m.index + m[0].length })), began = places(BEGAN), ended = places(ENDED).filter((m) => !NOT_ENDED.test(wordsBefore(f, m.at, 14)) && !(/^(?:c[ao]me|back|return|volvi|regres|vino|돌아|들어|верну)/.test(f.slice(m.at, m.end)) && NOT_THE_POWER[0].test(wordsBefore(f, m.at, 26))) && !NOT_THE_POWER[1].test(f.slice(m.end, m.end + 30)) && !NOT_THE_POWER[2].test(wordsBefore(f, m.at, 12)));
  const points = times.filter((t) => !t.whose || !["power-out", "insulin-warm"].every((what) => foreign(t, what))).sort((a, b) => a.at - b.at);
  const exact = /[а-я]/.test(f) || /(?<!\d)0\d:\d\d/.test(f) || points.some((t) => t.lo >= 780 && !t.part && !t.vague);
  const near = shortWay(f, spans, bygone(f, points.filter((t) => !t.vague && !t.on))), story = wentAndCame(f, points, present, cuts, exact, near);
  if (story) return story;
  const linked = (/** @type {typeof points[number]} */ t) => { const last = points[points.indexOf(t) - 1], gap = last ? f.slice(last.end, t.from ?? t.at) : ""; return !!last && (LINK.test(gap) || (/^ ?(?:and|y|e|и) (?:las? )?$/.test(gap) && /(?:\b(?:between|entre)|(?<![а-я])между)(?: \S+)? ?$/.test(f.slice(0, last.from ?? last.at)))); };
  /** The times something began at, and those that only stand beside the power or the insulin. */
  const starts = new Set(), beside = new Set(), [p, q] = points, went = began[0], came = ended[0], head = (/** @type {typeof points[number]} */ t) => t.from ?? t.at;
  const inOrder = points.length === 2 && !linked(q) && !UNTIL.test(wordsBefore(f, head(p), 30)) && !FROM.test(wordsBefore(f, head(q), 30)) && !present.length && !!went && !!came && went.at < came.at && !began.some((m) => m.at > came.at && m.at < head(q)) && !HOME_AGAIN.test(f.slice(went.at >= p.end ? went.end : p.end, came.end + 6)) && ((went.end <= head(p) && !/[.?!。]/.test(f.slice(went.end, head(p))) && came.at >= p.end && came.end <= head(q)) || (went.at >= p.end && went.end <= head(q) && came.at >= q.end && came.at - q.end < 14));
  if (inOrder) { starts.add(p); q.ended = true; } else for (const [i, t] of points.entries()) {
    const first = t.from ?? t.at, before = wordsBefore(f, first, 30), after = f.slice(t.end, t.end + 4), start = FROM.test(before) || /^ ?부터/.test(after) ? 0 : reach({ at: /** @type {any} */ (t).put ?? t.at, end: t.end }, began), stop = (UNTIL.test(before) && !/tôi(?: [^\s,.;?!]+)? ?$/.test(wordsBefore(raw, first, 30))) || /^ ?까지/.test(after) ? 0 : reach({ at: /** @type {any} */ (t).put ?? t.at, end: t.end }, ended);
    // "From 2 to 4, and it is back": it began at the first of the two, however near the words of the end are.
    const opens = !linked(t) && !!points[i + 1] && linked(points[i + 1]);
    if (!opens && (present.includes(t) || linked(t) || stop < start || (stop === start && stop < Infinity && starts.size))) t.ended = true; else if (start < Infinity) starts.add(t); else if (t.whose?.some((id) => OWN["power-out"].includes(id) || id === "insulin-warm")) beside.add(t);
  }
  // "It wasn't back on at 8" says that it went on.
  const still = places(ENDED).filter((m) => NOT_ENDED.test(wordsBefore(f, m.at, 14)));
  for (const t of points) if (still.some((m) => m.end <= t.at && t.at - m.end < 6)) { delete t.ended; starts.delete(t); }
  /** @type {Period[]} */ const periods = [];
  for (const b of points.filter((t) => t.ended)) {
    const free = points.filter((t) => !t.ended && !t.period), own = linked(b) ? [points[points.indexOf(b) - 1]].filter((t) => free.includes(t)) : [starts, beside].map((set) => free.filter((t) => set.has(t))).find((set) => set.length) ?? [], before = own.filter((t) => t.at < b.at), from = before.length ? before : own.slice(0, 1);
    if (!from.length) continue;
    const at = cuts.findLast((c) => c.end <= b.at)?.end ?? 0, to = cuts.find((c) => c.at >= b.end)?.at ?? f.length, later = spans.find((s) => s.unit === "day" && !s.day && s.at >= at && s.at < to && LATER.test(f.slice(s.at + s.text.length)));
    const hours = from.map((a) => stretch(a, b, { days: later ? later.n : NEXT_DAY.test(f.slice(at, to)) ? 1 : null, now: present.includes(b), exact, near }));
    if (hours.every((h) => h.length)) { periods.push({ from: from[0].text, to: b.text, hours: hours.flatMap((h, i) => h.map(([lo, hi]) => /** @type {[number, number]} */ ([lo, from[i].already ? Infinity : hi + (b.late ?? 0)]))), whose: [...new Set([...from, b].flatMap((t) => t.whose ?? []))] }); for (const t of [...from, b]) t.period = true; }
  }
  for (const t of starts) if (!t.period && !points.some((p) => p.period && p.at > t.at)) t.began = true;
  // "Out at 9, and back after lunch": no longer than until now, and nobody says how long.
  const back = [...f.matchAll(new RegExp(IS_BACK.source, "g"))].some((m) => !/(?:n't|\bnot|\bno|\bnever|\bnunca|\bjamas|\btampoco|전혀|\bif|\bwhen|\buntil|\btill|\bonce|\bhasta que|\bcuando|\bsi|안|못|아직|[沒没]有?|[未還还等到]|\bchua|\bkhong|\bkhi(?: nao)?|\bneu|(?<![а-я])(?:не|пока|когда|если))(?: \S+){0,2} ?$/.test(wordsBefore(f, m.index, 22)));
  if (back) for (const t of starts) if (/** @type {any} */ (t).began) t.over = true;
  return periods;
}

/** "Went over by 300 ml": so much on top of the limit, and nobody says how much in all. */
const EXCESS = /(?:\b(?:over|past|exceed(?:ed|s)?|beyond)(?: (?:it|(?:the|my) (?:limit|max[a-z]*|line)))? by(?: (?:about|around|like|at least))?|\b(?:me|nos|se) (?:pase|paso|pasamos|(?:he|ha|hemos) pasado)(?: (?:por|con|en))?(?: (?:unos|como|casi))?|\b(?:pase|pasamos|pasado|paso|exced[a-z]*|super[a-z]*)(?: (?:d?el limite|la raya))? (?:por|con|en)(?: (?:unos|como))?|(?:превы|перебра|перебор|переб[ео]р|переш|перепи|перее)[а-я]*[^\d.,;]{0,16} на(?: (?:примерно|около))?|(?<![а-я])лишн(?:ие|их|ий|юю|яя)(?: (?:примерно|где-то))?|超過了|超了|超出了?|(?:鈉|鹽|水分?|飲水|喝水|液體)(?:的?攝取)?量?(?:已經|已|就|都|也|又)?超過|(?<!\b(?:khong|dung|chua|chang)(?: [a-z]+){0,2} )(?:(?<!\bkho )\bqua(?: gioi han)?|\bvuot(?: qua)?(?: gioi han)?)) ?$/;
const EXCESS_VI = /(?<!\p{L})(?:lố|(?<!còn )thừa)(?: (?:khoảng|gần|tầm|chừng|mất|hết))? ?$/u, EXCESS_AFTER = /^ ?(?:over|past|above|beyond)(?= ?(?:$|[.,;!?]|(?:on|with|for|in) (?:my |the |his |her )?(?:sodium|salt|water|fluid|liquid)|(?:today|now|already|again|so far)\b))|^ ?(?:over|past|above|beyond) (?:it\b|(?:my|the|his|her|our|today'?s) (?:[a-z]+ )?(?:limit|max|line|sodium|salt|water|fluids?|allow|goal|target|number))|^ ?(?:초과|오버)|^ ?(?:을|를|이|가|은|는)? ?넘[었겼어게][^.?!]{0,12}(?:제한|한도|기준)|^ (?:de mas\b|por encima)|^ (?:больше|сверх) (?:нормы|лимита|положенного)|^ (?:vuot|qua) (?:muc|gioi han)/;
/** So much more, and of what nobody says when it is the first one that is told: "can I have another 300 ml", 300ml 더 마셔도 돼요. Before the number and behind it. */
const ON_WHAT = [/(?:\b(?:another|(?:an? )?(?:extra|additional))|\botr[oa]s?|\badicionales|(?<![а-я])еще|\bthem|(?<!比[^,，。]{0,10}|[養养][樂乐]|差不)[又再多還][喝吃加]了?|(?<![가-힣])또)(?: (?:about|like|around|unos|unas|como|примерно|около|khoang|chung|약|한))? ?(?:大概|大約|約)?$/, /^ ?(?:(?:of )?(?:water|sodium|salt|fluids?|liquid|de (?:agua|sodio|sal)|воды|натрия|nuoc|natri|물|나트륨)(?![a-zа-я가-힣])(?:을|를)? ?)?(?:more\b(?! (?:than|or less|(?:[a-z]+ ){1,2}than))|extra\b|mas\b(?! (?:de(?! (?:agua|sodio|sal)\b)|que|o menos))|(?:를|을)? ?더(?! ?이상|[가-힣])|(?:hon )?nua\b|еще(?![а-я]))/];
/** Between an amount and the same one in another unit. */
const SAME_AS = /^(?: ?(?:of|de) [a-z]+| ?(?:물|나트륨|的?[水鈉]| nuoc| natri| воды| жидкости| натрия))?[\s,，、(（/=~-]*(?:(?:or|so|about|roughly|around|that'?s|that is|which is|i\.?e\.?|o|o sea|es decir|unos|son|como|약|즉|대략|也就是|就是|等於|大[約约]|約|约|即|tuc|tuc la|la|khoang|hay|или|то есть|это|около) ?)*$/;
/** Ate, drank, gained: what follows is their own. */
const TOOK = /\bdrank|swallow|consum|\bintake\b|\bsipp|\bgulp|\btragu|ingeri|드[셨시]|들이[켰키]|섭취|[吞攝]|потреб|осилил|принял|\bhad\b|\bate\b|gain|\btom[eo]\b|\bbeb[ií]|\bcomi|\bsubi|마[셨시]|먹|늘|쪘|[喝吃胖重]|\buong\b|\ban\b|\btang\b|выпи|съе|набра/;
const DONE = /^ ?(?:\S{1,3} )?(?:먹었|마셨|드셨|выпил|съел)/;
const ASKS = /(?:[嗎吗呢吧]|나요|까요|가요|죠|\bkhong|\bchua|\bha) ?$/;
const HOW_MUCH = /\bwhat\b|how (?:much|many)|\bcuant|얼마|몇 |多少|[幾几]|bao nhieu|сколько/;
/** Somewhere else, or with another meal: the same amount there is one more. */
const PLACE = /^ ?(?:(?:at|on|with|a la|con|дома)(?![\p{L}])|(?:на|в|за|у|к) (?!день|сутки|сегодня|недел|общ|сумм|итог|\d)|for (?!an?\b|the day|today|\d)|para (?:la|el) (?!dia|semana)|en (?!total|un|el dia|\d)|trong (?!ngay|mot|\d)|in (?!total|all|an?\b|one|the day|\d)|에서|在(?!一))/u;
/** Right in front of the number: another so much. */
const ONE_MORE = /(?:\banother|\botr[oa]s?|(?<![а-я])еще|\bthem|[再又]|또)(?: (?:about|like|around|almost|nearly|unos|unas|como|casi|примерно|около|почти|где-то|khoang|gan|chung|약|한))? ?$/;
/** What was drunk or eaten: water, tea, juice, and so on. */
const FLUIDS = [/water|\bagua\b|물|水|\bnuoc(?: loc| suoi)?\b(?! (?:ngot|cam|ep|dua|mia|canh))|вод[ыауе]/, /\btea\b|\bte\b|차(?![가-힣])|茶|\btra\b|(?<![а-я])ча[йяюе]/, /coffee|\bcafe\b|커피|咖啡|ca phe|кофе/, /juice|jugo|주스|쥬스|果汁|nuoc (?:cam|ep|dua|mia)|(?<![а-я])сок|морс/, /milk|leche|우유|두유|牛奶|豆漿|\bsua\b|молок|кефир/, /soup|broth|sopa|caldo|국물|국(?![가-힣])|수프|찌개|湯|\bcanh\b|(?<![а-я])суп|бульон/, /soda|cola|refresco|콜라|사이다|탄산|汽水|可樂|nuoc ngot|газиров|минерал/];
/** "Water 1 liter barley tea 500 ml juice 700 ml": each has a drink of its own, so they add up. @param {string} f @param {Amount & { at: number }} a @param {Amount & { at: number }} b */
function otherItem(f, a, b) {
  // Even matching labels belong to separate servings when they name different foods.
  if (a.unit === "mg" && b.unit === "mg" && a.value === b.value) {
    const left = /^ in ([a-z]+), (?:and )?$/.exec(f.slice(a.at + a.text.length, b.at));
    const right = /^ in ([a-z]+)\b/.exec(f.slice(b.at + b.text.length));
    return !!left && !!right && left[1] !== right[1];
  }
  if (sortOf(a.unit) !== "drink" || sortOf(b.unit) !== "drink") return false;
  const behind = (/** @type {Amount & { at: number }} */ one) => { const s = f.slice(one.at + one.text.length, one.at + one.text.length + 6); return FLUIDS.findIndex((re) => new RegExp(`^ ?的?(?:${re.source})`).test(s)); }, [p, q] = [behind(a), behind(b)];
  if (p >= 0 && q >= 0) return p !== q;
  const front = /[가-힣一-龥]/.test(f), of = (/** @type {Amount & { at: number }} */ one) => { const s = front ? wordsBefore(f, one.at, 9) : f.slice(one.at + one.text.length, one.at + one.text.length + 16); return FLUIDS.findIndex((re) => re.test(front ? s.replace(/^.*\d/, "") : s.replace(/[,.;\d].*$/, ""))); }, [x, y] = [of(a), of(b)];
  return x >= 0 && y >= 0 && x !== y;
}
/** A word before this is said of what stands before it. */
const APART = /[,.;!?。，；]| (?:y|and|then|и|а|va|roi|luego|потом) |고 /;
/** Another time than the one before. */
const SINCE_THEN = /followed by|\b(?:just|right) now\b|\blater\b|\bearlier\b|방금|지금(?!까지| ?보니)|조금 전|아까|剛剛|刚刚|剛才|刚才|方才|後來|后来|\bahorita\b|mas tarde|enseguida|al rato|hace (?:un )?rat[oi]|temprano|\bluc nay\b|\bhoi nay\b|(?:tieng|gio) truoc|\bsau do\b|позже|позднее|только что|(?<![а-я])сейчас|дневное время|потом/;
/** "900 of that", "그중 900": a part of what was named, and no more of it. */
const OUT_OF_IT = /\b(?:of|from|out of) (?:it|that|those|them|this|which)\b|\bde (?:es[oa]s?|ell[oa]s|l[oa]s cuales)\b|그 ?중|거기서|이 ?중|其中|裡面|里面|當中|\btrong (?:do|so do|day)\b|из (?:них|этого|которых)/;
/** Nothing between the total and the number but who took it: no other drink that it could be a part of. */
const RIGHT_BEHIND = /^[\s.,;:!。，；、！]*(?:(?:in |en )?total(?:ly)?|in all|altogether|all together|combined|tong cong|всего|в сумме|요|입니다|이에요|예요|이고|인데|였어요|마셨[가-힣]*|먹었[가-힣]*|喝的?|[了的])?[\s.,;:!。，；、！]*(?:(?:and|i|we|he|she|they|drank|had|ate|about|around|of|that|it|those|them|en|y|tome|bebi|comi|de|es[oa]s?|ell[oa]s|unos|그 ?중(?:에서?|에)?|이 ?중(?:에서?)?|제가|저는|약|其中(?:的|有)?|我|喝了|吃了|大概|[约約]|va|toi|da|uong|an|trong|do|so|khoang|и|я|мы|выпил[аи]?|съел[аи]?|из|них|этого|которых|около)(?![a-zа-я])[\s,，]*)*$/;
/** Sizes that nobody has measured. */
const LOOSE_SIZE = new Set(["cups", "count"]);
/** The question is whether that much is too much. Folded text of the sentence. */
const ABOUT_IT = /limit|\bover\b|too (?:much|high)|\bok(?:ay)?\b|\bfine\b|allowed|still good|\bbien\b|se pasa|me paso|pasad|demasiado|넘|괜찮|초과|한도|超過|超標|太多|可以|\bqua\b|vuot|gioi han|duoc khong|много|превы|нормальн|лимит|предел|больше|перебор/;
/** About so much. */
const ROUGHLY = /\babout\b|roughly|around|approx|or so|more or less|mas o menos|aproximad|alrededor|\bcomo\b|\bunos\b|대략|약 |한 |쯤|정도|얼추|大概|大約|約|差不多|左右|\bkhoang\b|\btam\b|\bchung\b|примерно|около|где-то|\bin all\b|\btotal\b|altogether|en total|다 ?(?:해|합)|總共|一共|\btong\b|всего|итого/;
/** What comes next is what it was made of. Not when it comes on top. */
const WHAT_IS_IN_IT = /—|–| - |:|\(|\bthat'?s\b|\bthat is\b|\bi\.? ?e\b|namely|mostly|including|counting|\bwith the\b|\bo sea\b|es decir|contando|incluyendo|\bentre\b|이?랑|하고|그러니까|包括|就是|包含|\bgom\b|tinh ca|\bla\b|то есть|включая|вместе с|(?<![а-я])это(?![а-я])/, NOT_IN_IT = /\bnot\b|n't\b|without|besides|\bsin\b|안 |빼|말고|외에|不|沒|除|khong|chua|ngoai|(?<![а-я])(?:не|без|кроме)(?![а-я])|\bthen\b|later|\bafter\b|\balso\b|\bplus\b|another|more|\bluego\b|despues|ademas|그리고 ?나서|그 ?(?:다음|뒤)|또|더 |然後|之後|又|還|再|加|\bsau\b|\broi\b|\bthem\b|потом|еще|плюс|после/;
/** "One more glass", 한 잔 더, 再一杯. And somebody wants it. */
const ONE_MORE_GLASS = /another|one more|\botr[oa]\b|\bmas\b|더|再|多|\bthem\b|\bnua\b|еще/, WANTED = /\bwants?\b|would like|'d like|asks?\b|asking|begging|craving|thirsty|\bquier[eo]\b|quisiera|\bpid[eio]|antoja|달라|싶|원하|목말|想|要|\bmuon\b|\bdoi\b|\bxin\b|хочет|хочу|хочется|просит/;
/** How the amounts go together: which adds, which is a total, which says the one before again, and which is only the limit. Changes the list.
 * @param {string} f @param {string} raw @param {(Amount & { at: number, counted?: boolean })[]} amounts @param {(at: number, end: number, full?: boolean) => [number, number]} around @param {(item: { at: number, text: string }) => { day: number | null } | null} dayOf @param {(at: number, end: number) => boolean} isAsked */
function tally(f, raw, amounts, around, dayOf, isAsked) {
  const placed = [...amounts].sort((a, b) => a.at - b.at), kin = (/** @type {Amount} */ a) => /** @type {Record<string, string>} */ ({ label: "sodium", body: "weight", drink: "drinks" })[sortOf(a.unit)] ?? sortOf(a.unit);
  /** "The paper says 2,000", and not "the paper is right, I had 2,000". @param {string} front @param {string} back */
  const names = (front, back) => { const near = front.slice(-32), m = LIMIT.exec(near), part = m ? near.slice(near.slice(0, m.index).search(/[^,，、.;]*$/)) : ""; return !!m && !TOOK.test(near.slice(m.index + m[0].length)) && !DONE.test(back) && ![part, back].some((s) => LABEL.test(s)) && !DEVICE.test(part); };
  /** @type {Map<string, { item: typeof placed[number], day: number }>} */ const before = new Map();
  for (const [i, item] of placed.entries()) {
    const what = kin(item);
    // What is about something else neither adds to anything nor stands in between.
    if (foreign(item, what)) continue;
    const known = before.get(what) ?? (item.joined ? { item: placed[i - 1], day: 0 } : undefined), last = known?.item, prev = placed[i - 1], next = placed[i + 1], end = item.at + item.text.length;
    if (last && last.at === item.at) { Object.assign(item, { total: last.total, added: "clear", quoted: last.quoted }); continue; }
    const [start, stop] = around(item.at, end, true), from = last ? last.at + last.text.length : 0, across = from < start;
    const front = f.slice(Math.max(prev ? prev.at + prev.text.length : 0, start), item.at), back = f.slice(end, Math.min(next ? next.at : f.length, stop, end + 24));
    const gap = across ? `${f.slice(from, around(from, from, true)[1])}; ${f.slice(start, item.at)}` : f.slice(from, item.at), close = front.slice(-26), near = gap.slice(-14);
    /** A word between two amounts is said of the nearer one. @param {RegExp} words */
    const said = (words) => {
      const m = [...close.matchAll(new RegExp(words.source, "g"))].pop(), after = m ? front.length - close.length + m.index : 0, hit = words.exec(back);
      // "1.5 liters, in total" - and not "1.5 liters, what is my total?"
      const own = hit ? hit.index + hit[0].length : 0, n = hit && !HOW_MUCH.test(back.slice(0, own + (/[,.;!?。，；]/.exec(back.slice(own))?.index ?? back.length))) && (!/[,.;!?。，；]/.test(back.slice(0, hit.index)) || /^[\s,，、]*(?:(?:in|en|por|all|как|в) )?$/.test(back.slice(0, hit.index))) ? hit : null;
      return (!!m && !(prev && /(?:\bthat(?: was|'?s| is)|\beso (?:es|fue|era)|그게|그것이|那是|這是|\b(?:do|day) la|(?<![а-я])это)(?: \S+){0,2} ?$/.test(front.slice(0, after)) && APART.test(front.slice(after + m[0].length))) && !(prev && (after < front.length - after - m[0].length || !APART.test(front.slice(0, after))) && APART.test(front.slice(after + m[0].length)))) || (!!n && !(next && next.at - end - n.index - n[0].length < n.index && !APART.test(f.slice(end + n.index + n[0].length, next.at))));
    };
    if ((said(TOTAL) && !/^ ?짜리/.test(back) && (!SEVERAL_OF.test(front) || summed(back))) || (TOGETHER.test(front) && !DONE.test(back))) { item.total = "all"; if (WHOLE_DAY.test(front)) item.all = true; } else if (said(DAYLONG)) item.total = "day";
    if (SO.test(front.slice(-30)) && !/\bso (?:i|we|he|she) (?:had|ate|drank) $/.test(front)) item.so = true;
    const against = AGAINST.test(front.slice(-14)) || AGAINST_AFTER.test(back), took = TOOK.test(f.slice(...around(item.at, end))), asked = isAsked(item.at, end);
    // A limit is quoted when the words say so, or when a question compares with it. "More than 2 liters" may also be what they drank.
    if (names(front, back) || (!LABEL.test(close + back) && LIMIT_AFTER.test(back) && !(/^ ?까지/.test(back) && /에다|하고|이?랑|그리고/.test(gap))) || (against && (asked ? !took : last && IS_IT.test(front)))) item.quoted = true; else if (against || (LIMIT.test(front) && !LABEL.test(front) && !LABEL.test(back))) item.quoted = "maybe";
    const listed = (!!(last?.pack || item.pack) && !SO.test(front.slice(-14)) && !AGAIN.test(near)) || /下班|上班|\bafter\b|\bbefore\b|despues|\bsau\b|di lam|после|(?:전|후|뒤)에|이어서|다음|나중|(?<![가-힣])뒤 |以後|之後/.test(gap) || (/\b(?:sang|trua|chieu)\b/.test(f.slice(Math.max(0, last ? last.at - 40 : 0), item.at)) && /\btoi\b/.test(gap)) || MEAL.test(gap) || CLOCKED.test(gap) || MEAL.test(raw.slice(Math.max(from, start), item.at)) || (across && MEAL.test(back));
    if (allowed(f, item.at, end, asked, took, ["L", "mL", "cups", "oz", "quarts", "pints", "gallons", "mg", "g"].includes(item.unit ?? ""))) item.allowed = item.advice = true;
    if (!item.quoted && next && LABEL.test(front) && PARTLY.test(f.slice(end, next.at))) item.quoted = "maybe";
    // "My limit is 2 liters, that is about 67 ounces": still the limit.
    if (prev?.quoted === true && prev.unit && item.unit && AGAIN.test(near) && Math.abs((convert(item.value, item.unit, prev.unit) ?? 0) / prev.value - 1) < 0.03) item.quoted = true;
    if (item.bound === "less" || item.bound === "most") item.quoted = last && !(last.unit && item.unit && (convert(last.value, last.unit, item.unit) ?? Infinity) <= item.value && AGAINST.test(front.slice(-24))) && (listed || MORE.test(` ${gap} `)) ? "maybe" : true;
    if (item.pack || item.each) delete item.quoted;
    const day = dayOf(item)?.day ?? known?.day ?? 0;
    if (item.unit && item.quoted !== true) before.set(what, { item, day });
    // Yesterday's is not added to today's.
    if (!last || !item.unit || !last.unit || (known && known.day !== day)) continue;
    if (ONTOP.test(` ${gap.slice(-34)} `) || /^ ?(?:more|mas\b|더|nua|them|еще)/.test(back)) item.top = true;
    // "1.8 liters, that's water, tea and a glass of juice": the glass is in it.
    if (item.unit && LOOSE_SIZE.has(item.unit) && last.unit && !LOOSE_SIZE.has(last.unit) && !last.each && !last.pack && !/[.;?!。；？！]/.test(f.slice(from, item.at)) && WHAT_IS_IN_IT.test(raw.slice(from, item.at)) && !NOT_IN_IT.test(f.slice(from, item.at)) && (convert(item.value, item.unit, last.unit) ?? Infinity) < last.value) { item.aside = "share"; item.clear = true; delete item.top; }
    else if (item.value === last.value && item.unit === last.unit && item.text === last.text && ONE_MORE_GLASS.test(`${wordsBefore(f, item.at, 14)}${item.text}${back}`) && /[?？]/.test(f[stop] ?? "") && WANTED.test(f.slice(...around(last.at, last.at + last.text.length, true)))) { item.again = true; delete item.top; }
    // A gain can be given again in the other scale's units. This is never a new serving.
    else if (what === "weight" && item.unit !== last.unit && /^(?:[ ,]*(?:equivalent to|in (?:pounds|kilos|kilograms)|which equals|the same as|equivale a|en libras|tương đương|в фунтах|эквивалентно) | ?(?:환산하면|換算成|相當於) ?)$/.test(gap)
      && Math.abs((convert(item.value, item.unit, last.unit) ?? Infinity) / last.value - 1) < 0.03) item.again = true;
    else if (/; *(?:(?:and )?then\b|luego\b|потом|rồi|그리고|然後|還有)/.test(f.slice(from, item.at)) && !item.total) item.added = "clear";
    else if (item.joined || item.same || /^(?:еще|another|otr[oa]s?) /.test(item.text) || otherItem(f, last, item)) item.added = "clear";
    // "A liter at noon and a liter at six" are two.
    else if (what !== "weight" && Math.abs((convert(item.value, item.unit, last.unit) ?? Infinity) / last.value - 1) < 0.02 && twoTimes(f, last, item)) item.added = "clear";
    // "1.5 liters, yes, 1.5 liters", "I had 1.5 liters. Is 1.5 liters too much?"
    else if (item.value === last.value && item.unit === last.unit && !item.pack && !/\d/.test(raw.slice(item.at, end)) && STAMMER.test(gap)) item.again = true;
    else if (item.value === last.value && item.unit === last.unit && !MORE.test(` ${near}`) && !PLACE.test(back) && !/^ ?(?:more\b(?! than)|mas\b(?! de)|더|再|nua\b|them\b|еще)/.test(back) && ((asked && !took) || (gap.length < 30 && YES.test(gap)) || (across && !took && (!listed || THEN_SO.test(f.slice(end, end + 14))) && /[?？]/.test(f[stop] ?? "")))) item.again = true;
    // "It came to 1,550 mg. He wants his snack. Is 1,550 mg over already?" And the other glass she wants is the one that they ask for next.
    else if (what !== "weight" && item.value === last.value && item.unit === last.unit && /[?？]/.test(f[stop] ?? "") && !MEAL.test(f.slice(start, stop)) && !/another|more|\botr[oa]|\bmas\b(?! de)|더|再|多喝|\bthem\b|\bnua\b|еще/.test(`${f.slice(start, item.at)}${back.slice(0, 8)}`) && ABOUT_IT.test(f.slice(start, stop))) { item.again = true; delete item.open; }
    // "Three glasses and a tea, roughly 1.2 liters": the liters are what that came to.
    else if (!across && last.unit && LOOSE_SIZE.has(last.unit) && !/\d ?(?:ml|cc|l\b|oz)/.test(last.text) && item.unit && !LOOSE_SIZE.has(item.unit) && ROUGHLY.test(gap) && !MORE.test(` ${gap.slice(gap.search(ROUGHLY))} `)) { item.total = "all"; delete item.top; }
    // "1.1 liters (1,100 ml)"
    else if (item.unit !== last.unit && gap.length < 24 && SAME_AS.test(gap) && !/^ ?(?:of|de) (?!it\b|that\b|water|sodium|fluid|liquid|agua|sodio)/.test(back) && Math.abs((convert(last.value, last.unit, item.unit) ?? Infinity) / item.value - 1) < 0.05) item.again = true;
    else if (!listed && !OF.test(back) && ((gap.length < 30 && AGAIN.test(near) && !/another|otr[oa]|еще|\+/.test(gap)) || doubted(gap))) item.again = true;
    // "1.8 liters, 2 maybe": one or two, nobody can tell.
    else if (item.bound && DOUBTS.test(gap)) continue;
    else if (across ? listed || MORE.test(` ${f.slice(start, item.at)} `) || ON_WHAT[1].test(back) : listed || (gap.length < 45 && (MORE.test(` ${gap} `) || /^에 /.test(gap))) || (gap.length < 120 && ONE_MORE.test(gap)) || (/^ ?(?:하나 |한 \S{1,3} )?(?:more|mas\b|더|nua|them|again|еще|больше)/.test(back) && gap.length < 90)) item.added = "clear";
    else if (gap.length < 60 && item.quoted !== true && !SO_FAR.test(gap.replace(TODAY_TOO, " ")) && SINCE_THEN.test(`${gap}#${back}`) && ([f.slice(...around(item.at, end)), f.slice(...around(last.at, last.at + last.text.length))].some((s) => TOOK.test(s)) || ((convert(item.value, item.unit, last.unit) ?? Infinity) < last.value && TOOK.test(f.slice(0, end))))) item.added = "clear";
    else if (!across && gap.length < 60 && item.quoted !== true && /[,，、;+]/.test(gap) && !SAYS.test(gap)) item.added = "comma";
    // "Is 1,550 mg over the limit?" That is no 1,550 and more.
    if (item.again && item.open && /[?？]/.test(f[stop] ?? "")) delete item.open;
  }
  // "Breakfast was 980 mg in total, and lunch was 1,400 mg in total": each of them is the total of its own meal.
  const totals = placed.filter((a) => a.total === "all" && a.unit && a.quoted !== true), size = (/** @type {Amount} */ a, /** @type {Amount} */ as) => convert(a.value, a.unit ?? "", as.unit ?? "") ?? 0;
  for (const item of totals) {
    const what = kin(item), before = placed.filter((a) => a.at < item.at && kin(a) === what && a.unit && a.quoted !== true && !a.again), sum = before.reduce((all, a) => all + size(a, item), 0);
    // "3 glasses at breakfast, 2 at lunch": the 2 are glasses as well.
    const bare = placed.filter((a) => a.at < item.at && a.unit === null && !a.quoted && !a.again && before.length && a.at > before[0].at).reduce((all, a) => all + size({ ...a, unit: /** @type {Amount} */ (before.findLast((b) => b.at < a.at)).unit }, item), 0);
    const near = f.slice(...around(item.at, item.at + item.text.length)), meal = MEAL.test(near) || MEAL.test(raw.slice(...around(item.at, item.at + item.text.length))), others = totals.some((a) => a !== item && kin(a) === what), told = f.slice(before.at(-1)?.at ?? 0, item.at);
    // "Breakfast 500 in total, lunch 600 in total, dinner 1,100 in total": that the third is as much as the first two is chance.
    const chance = meal && others && !UP_TO.test(near) && !SO_FAR.test(near.replace(TODAY_TOO, " "));
    if (!before.length || (!chance && [sum, sum + bare].some((s) => Math.abs(s - item.value) <= item.value * 0.03))) continue;
    if (!meal && !others && !(MEAL.test(told) && !UP_TO.test(told) && !SO_FAR.test(told.replace(TODAY_TOO, " ")))) continue;
    // One total for each meal is certain. One total beside one meal may be of the whole day.
    delete item.total; delete item.so;
    if (others && !(UP_TO.test(near) || SO_FAR.test(near.replace(TODAY_TOO, " ")))) item.added = "clear"; else delete item.added;
  }
  // A total that is just what was named before it is full: what they drank besides, told in a sentence of its own, is not in it.
  for (const item of totals) if (item.total === "all" && !item.all) {
    const what = kin(item), mine = placed.filter((a) => kin(a) === what && a.unit && a.quoted !== true && !a.again && !a.aside && !foreign(a, what)), parts = mine.filter((a) => a.at < item.at), end = item.at + item.text.length;
    for (const a of mine) if (a.at > end && !a.total && size(a, item) <= item.value && OUT_OF_IT.test(f.slice(...around(a.at, a.at + a.text.length))) && RIGHT_BEHIND.test(f.slice(end, a.at))) { a.aside = "share"; a.clear = true; delete a.added; }
    if (parts.length < 2 || parts.some((a) => a.total) || Math.abs(parts.reduce((all, a) => all + size(a, item), 0) - item.value) > item.value * 0.03) continue;
    for (const a of mine) if (a.at > end && !a.aside && !a.added && !a.total && !a.quoted && (dayOf(a)?.day ?? 0) === (dayOf(item)?.day ?? 0) && /[.;?!。？！；]/.test(f.slice(end, a.at)) && ![item, ...parts].some((p) => Math.abs(size(a, item) - size(p, item)) <= size(p, item) * 0.03)) {
      const [from, to] = around(a.at, a.at + a.text.length), own = f.slice(from, to);
      if (TOOK.test(own) && !OF.test(f.slice(a.at + a.text.length, to).replace(/^ ?(?:of|de) (?!it\b|that\b|those\b|which\b|es[oa]\b)/, ""))) a.added = "clear";
    }
  }
}

// ---- numbers that do not count, and numbers that count more than once --------------------------------------------

/** @typedef {Amount & { at: number, counted?: boolean }} Placed */
/** @typedef {Span & { at: number, end: number }} Lasting */
/** @typedef {{ value: number, low?: number, text: string, at: number }} Few  a small number in words with no unit we know: what a size may be counted by */

/** What sort of thing two numbers must share before one can stand for the other. @param {Placed | Lasting} item */
const kindOf = (item) => ("n" in item ? "time" : item.unit === null ? null : item.unit === "count" ? "volume" : item.unit === "g" || item.unit === "mg" ? "salt" : measures(item.unit));
/** @param {Placed | Lasting} item */
const sizeOf = (item) => ("n" in item ? item.n : item.value);

/** "Not 22 but 21". Before the first, between the two, and what Korean puts behind the first. */
const NOT = /(?:\bnot(?: the)?|\bno(?: son| fueron| eran)?|(?<![а-я])не|(?<!是)不是|khong phai(?: la)?) ?$/, BUT = /^[^\d.?!。？！]{0,12}(?:\bbut\b|\bsino\b|(?<![а-я])а(?![а-я])|而是|是|\bma\b|,|，)[^\d.?!。？！]{0,24}$/, NOT_KO = /^(?:이|가)? ?아니(?:라|고|었)/;
/** The same with a verb between: "it did not last three hours, it lasted four". Only verbs that measure: "света не было три часа" is a power cut of three hours. */
const NOT_DID = /(?:\b(?:didn't|did not) (?:last|take|drink|gain|eat|have|put on|go up)|\b(?:wasn't|was not|weren't|isn't|is not)|\bno (?:duro|fue|fueron|era|eran|son|es|tome|bebi|subi|subio|comi)|(?<![а-я])не (?:длил|продлил|выпил|пил|прибавил|набрал|съел)[а-я]*|不是|[沒没]有?[停喝吃重胖][了過过]?|\bkhong (?:phai )?(?:mat|uong|tang|len))(?: (?:about|for|unos|unas))? ?$/;
/** "3.5, not 2" and what Korean puts behind the second: that one never was. "3 liters no 2 liters" may also put the first one right. */
const DENIED_KO = /^(?:이|가|은|는)? ?아니(?:라|고|었|에|예|야|요|지|죠|거든|ㅂ)|^(?:이|가|은|는)? ?아닙|^(?:이|가|은|는)? ?아닌/, BARE_NO = /(?<!\b(?:y|and|pero|but) )\bno ?$/;
/** Said out loud when somebody puts a number right, and some words may follow before the right one comes. */
const TAKEN_BACK = /(?:^|[,.;!—–-] ?|\b(?:oh|um|uh|ah),? )(?:wait|hang on|hold up)(?=[,.!—–-]| (?:let me (?:count|think|see)|actually|i mean|that'?s not)\b)|\blet me (?:count|think)\b|\bno,? wait\b|\bno,? (?:i'?m )?sorry\b|\bsorry,? (?:no|i'?m|i was|that'?s|it'?s)\b|\bw?h?oops\b|\bmy bad\b|\bread(?:ing)? (?:it|that) (?:wrong|upside|backwards?)|\bwait,? no\b|\bhold on\b|\b(?:scratch|strike) that\b|\bcorrection\b|\bi mean\b|\bi meant\b|\bmake that\b|\bmy mistake\b|\bmisread|\bmiscount|\bi was wrong\b|\bwrong (?:line|number|day|column)|\blet me (?:check|recount|count again)|\bno,? (?:espera(?:te|me)?|esperen|perdon|miento)\b|\bespera(?:te|me)?(?:,? no\b|(?=[,.!]))|\bdejame (?:ver|contar|pensar)\b|\bme equivoque|\bcorrijo\b|\bmejor dicho\b|\bdigo\b|\b(?:ay|uy),? no\b|\bperdon(?:a|e)?,|\bme confundi|잘못|정정|아니다|아니[,. ]|아차|헷갈|(?<![가-힣])(?:아|어|앗|엇|아니)[,. ]{0,2}잠깐만?|(?<=[,.!] ?)잠깐만?(?:요)?(?=[,.! ])|(?<![가-힣])가만(?=[, ] ?(?:있|보자|세|다시))|다시 ?(?:세|계산해|생각해) ?보|不對|[看記算說講搞寫数數]錯|更正|啊不|不是[,，、]|[啊喔欸咦]等一下|等一下(?=[,，。!！]|[讓让]?我(?:再)?(?:算|想|看)|不對)|等等(?=[,，。!！])|[讓让]我(?:再)?(?:算|想|看)|\ba khong\b|\ba,? quen\b|\b(?:ua|a|u),? lon\b|\blon (?:so|roi,)|\bnham\b|\bnoi lon\b|\bxin loi\b|\bkhoan\b|(?:xem|coi|dem|tinh) lai|(?:нет|ой|стоп|так),? (?:погоди|стоп|постой|подожди)|(?<![а-я])(?:погоди|постой|подожди)(?:те)?(?=[,.!])|(?:сейчас|дайте) (?:по|пере)считаю|то есть нет|ошиб|перепут|оговор|обсчита|вернее|точнее|(?<![а-я])ой(?![а-я])/;
/** So much is allowed: right behind a number, with no comma between. */
const IS_FINE = /^ (?:is|was|would be|are|still) (?:still |totally |perfectly )?(?:ok|okay|fine|safe|allowed|good|the (?:limit|max\w*|rule))\b|^ (?:esta|es|son|todavia esta) (?:bien|segur[oa]|el (?:limite|maximo)|lo maximo|permitid[oa])\b|^(?:까지|이면|라면|면|는|은)? ?(?:괜찮|돼[요도]?|되[죠지나는]|안전|제한|한도|기준)|^(?:以[內内])?(?:還|都|就)?(?:可以|沒關係|沒問題|是上限|安全)|^ (?:thi )?(?:van )?(?:duoc|khong sao|an toan|la gioi han)\b|^ (?:это )?(?:можно|нормально|предел|безопасно|допустимо)/;
/** The same count said twice in one breath: "세 번이다 세 번", "three times, three times". */
const SAID_TWICE = /^(?:이다|이야|이에요|예요|이요|요|네|임)?[\s,.!—–-]*$/;
/** Two times of the day, or two helpings, lie between. */
const APART_IN_TIME = /morning|noon|lunch|breakfast|dinner|supper|afternoon|evening|night|manana|tarde|noche|desayuno|almuerzo|comida|cena|아침|점심|저녁|오전|오후|밤|마시|마셨|먹|早|午|晚|夜|[喝吃]|\b(?:sang|trua|chieu|toi|dem|uong|an)\b|утр|обед|вечер|ноч|выпи|съе|drank|\bhad\b|\bate\b|\btom[eo]\b|\bbeb/;
/** It was that in truth. */
const REALLY = /\bonly\b|\bactually\b|\breally\b|\bjust\b|in fact|turned out|\bsolo\b|en realidad|result[oó]|실제|사실|알고|결국|其實|结果|結果|原來|[只才]|thuc ra|hoa ra|that ra|\bchi\b|самом деле|оказал|всего|только/;
/** Believed first, and then it was something else. */
const BELIEVED = /\bthought\b|\bfigured\b|\bassumed\b|\bcrei\b|\bpense\b|\bpensaba\b|\bparecia|以為|本來[說以想]|先說|\btuong\b|\bnghi (?:la|rang)\b|думал|казал(?:ось|ась|ись|ся)/, BELIEVED_KO = /^[^\d.?!]{0,8}(?:줄 ?알|인가 ?했|라고 ?생각)/;
/** "I thought the soup with 1,200 mg was fine, but the noodles were 1,100": what was wrong is "fine", and the number stands. */
const SO_FINE = /^[^.;?!。]{0,50}?(?:\b(?:was|is|were|are|seemed|looked|sounded|would be) (?:[a-z]+ )?(?:fine|ok|okay|good|bad|safe|low|enough|alright|all right|a lot|too|not|the|high|plenty|nothing|healthy)\b|\b(?:era|estaba|es|fue|parecia|estaria)n? (?:[a-z]+ )?(?:bien|buen[oa]|poc[oa]|baj[oa]|much[oa]|demasiado|suficiente|segur[oa]|san[oa]|normal)\b|괜찮|적은|많은|안전|건강|낮은|좋은|별거|충분|還好|還可以|沒事|沒關係|沒問題|不多|很少|[夠多少][了的]|安全|健康|算少|不高|很低|\bla (?:on|du|it|nhieu|khong sao|binh thuong|an toan|duoc|tot)\b|нормальн|в норме|(?<![а-я])мало|немного|достаточно|(?<![а-я])много|безопасн|полезн|хорошо)/;
/** "At first it said 3, but it was 2." Not when a verb says that the first was drunk as well. */
const AT_FIRST = /(?:\bat first\b|\bban dau\b|сначала)(?![^\d]*(?:drank|\bhad\b|\bate\b|gain|\buong\b|\ban\b|\btang\b|выпи|пил|съе|набра))[^\d]*$/;
const BUT_THEN = /\bbut\b|\bactually\b|turned out|\breally\b|\bpero\b|result[oó]|en realidad|는데|지만|알고|결국|실제|但|結果|其實|後來|原來|\bnhung\b|\bma\b|hoa ra|that ra|(?<![а-я])(?:но|а)(?![а-я])|оказал/;

/** "22 hours, not a full day yet": how far it has not come. "3 hours, not 5" takes the 5 away. */
const NOT_YET = /\byet\b|\bstill\b|\beven\b|\bquite\b|todavia|\baun\b|siquiera|아직|[還还]|\bchua\b|еще|пока|\bfull\b|\bwhole\b|\bentire|complet|enter[oa]|\btron\b|цел|полн|整|꼬박|[滿满]/;
/** More than another one: 比早上多喝了1公升, "1 liter more than that". */
const THAN = [/比[^，。,\d]{1,10}[多少][^，。,\d]{0,3}$/, /^ (?:longer|more|less|shorter) than (?!\d|an? |the (?:limit|sheet))/];
/** And that is the amount before it. */
const THAT = [/比(?:早上|早餐|上午|中午|午餐|下午|晚上|晚餐|昨[天晚]|[剛刚]才|之前|先前|上次|第一|他|她|[鄰邻]居|隔壁|那)/, /^ [a-z]+ than (?:that|this|it\b|the (?:first|last|other|neighbo)|(?:(?:in|at|for) )?(?:the |this )?(?:morning|noon|midday|lunch|breakfast|dinner|afternoon|evening|before|earlier)|yesterday|last night|he\b|she\b|they\b|him\b|her\b|my\b|our\b)/];

const hoursOf = (/** @type {Lasting} */ s) => convert(s.n, `${s.unit}s`, "hours") ?? 0;

/** One of the two, and nobody can tell which: the first now reaches from the smaller to the larger. @param {Placed | Lasting} a @param {Placed | Lasting} b */
function either(a, b) {
  const size = sizeOf(b), same = "n" in a || "n" in b || a.unit === b.unit || b.unit === null ? size : a.unit === null ? null : convert(size, b.unit, a.unit);
  if (same === null || ("n" in a && "n" in b && a.unit !== b.unit)) { a.doubt = true; return; }
  const own = sizeOf(a);
  a.low = Math.min(a.low ?? own, same);
  if (same > own) { a.whole ??= own; if ("n" in a) a.n = same; else a.value = same; }
}

/** What somebody takes back is gone, and the number that comes instead of it has its unit. Changes the lists. @param {string} f @param {Placed[]} amounts @param {Lasting[]} spans @param {{ at: number }[]} loose @param {(Time & { at: number, end: number, vague: boolean })[]} times */
function takeBack(f, amounts, spans, loose, times) {
  // "At 5, no wait, at 6". And 5 after "4 meters, no, wait" is no hour.
  const clocks = times.filter((t) => !t.vague && !t.on).sort((a, b) => a.at - b.at);
  for (const [i, b] of clocks.entries()) {
    const a = clocks[i - 1], other = [...amounts, ...spans.filter((s) => !s.day)].filter((o) => o.at < b.at && (!a || o.at > a.at)).sort((x, y) => y.at - x.at)[0], from = other ?? a;
    if (!from) continue;
    const gap = f.slice(from.at + from.text.length, b.at);
    if (gap.length > 60 || !(TAKEN_BACK.test(gap) || FIXES.test(gap))) continue;
    if (!other) { times.splice(times.indexOf(a), 1); /** @type {any} */ (b).put = a.at; const part = /** @type {any} */ (a).part; if (b.half && part) { b.lo = b.hi = to24(Math.floor(b.lo / 60) || 12, part) * 60 + (b.lo % 60); b.half = false; } }
    else if (b.half && !/[^\p{L}\d]/u.test(b.text) && !/시|[點点]/.test(b.text)) { times.splice(times.indexOf(b), 1); amounts.push({ value: b.lo / 60 || 12, unit: null, text: b.text, at: b.at }); }
  }
  const items = [...amounts.filter((a) => !a.counted), ...spans.filter((s) => !s.day)].sort((a, b) => a.at - b.at), right = new Set();
  for (const [i, b] of items.entries()) { const a = items[i - 1]; if (a && "unit" in a && a.unit === "count" && "unit" in b && b.unit === "count" && sizeOf(a) === sizeOf(b) && a.text === b.text && SAID_TWICE.test(f.slice(a.at + a.text.length, b.at))) { b.aside = "back"; b.clear = true; } }
  /** What went, what came for it, and the words between. sure: "not 2 but 3". @type {{ gone: Placed | Lasting, kept: Placed | Lasting, gap: string, sure?: boolean }[]} */ const swaps = [];
  for (const [i, b] of items.entries()) {
    const kind = kindOf(b), j = items.slice(0, i).findLastIndex((a) => !a.aside && !a.joined && (kindOf(a) === kind || ((kind === null || kindOf(a) === null) && sizeOf(b) <= sizeOf(a) * 6 && sizeOf(b) >= sizeOf(a) / 6)));
    if (j < 0 || b.joined) continue;
    const a = items[j], end = a.at + a.text.length, gap = f.slice(end, b.at), front = wordsBefore(f, a.at, 40);
    if (gap.length > 110) continue;
    // "3.5 liters, not 2 liters" - and not "3.5 liters, not 2 but 3".
    const stop = b.at + b.text.length, next = items.slice(i + 1).find((c) => kindOf(c) === kind || kindOf(c) === null || kind === null), behind = f.slice(stop, next ? next.at : stop + 14);
    // "23 hours, not a full day yet" is another matter: how far it has not come.
    if ((NOT.test(gap) ? !(next && BUT.test(behind)) : DENIED_KO.test(behind) && !(next && NOT_KO.test(behind))) && !("n" in a && "n" in b && hoursOf(b) > hoursOf(a) && NOT_YET.test(f.slice(Math.max(0, b.at - 24), stop + 16)))) {
      // "Is it not 3?" asks, and an answer may be yes.
      if (BARE_NO.test(gap) || /^(?! ?(?:yet|still|todavia|aun)\b)[^.!。！]{0,16}[?？]/.test(f.slice(stop))) either(a, b);
      b.aside = "back";
      swaps.push({ gone: b, kept: a, gap, sure: !BARE_NO.test(gap) });
      continue;
    }
    const cue = TAKEN_BACK.exec(gap), swapped = (NOT.test(front) && BUT.test(gap)) || NOT_KO.test(gap) || (NOT_DID.test(front) && gap.length < 40 && BUT.test(gap));
    // "No wait, is the limit 2?" takes nothing back.
    // "Not 22 but 21, I mixed them up, and that is less than 24."
    if (right.has(a) && !(cue && /no|нет|아니|不|khong/.test(cue[0]))) continue;
    if (!swapped && belowIt(wordsBefore(f, b.at, 28)) && quotes(f, b.at, b.at + b.text.length)) continue;
    if (!swapped && IS_FINE.test(f.slice(b.at + b.text.length))) continue;
    if (!(swapped || (cue && !LIMIT.test(gap.slice(cue.index + cue[0].length))) || FIXES.test(wordsBefore(f, b.at, 28)) || ((BELIEVED.test(front) || BELIEVED_KO.test(gap) || (AT_FIRST.test(front) && !SINCE_THEN.test(gap) && !TOOK.test(gap))) && BUT_THEN.test(gap) && !ONTOP.test(gap)))) continue;
    if (!swapped && !cue && BELIEVED.test(front) && SO_FINE.test(gap)) continue;
    if (!swapped && !cue && BELIEVED_KO.test(gap) && SO_FINE.test(gap)) continue;
    // "22 hours, not 22 but 21": the unit was said the first time.
    const like = kindOf(a) === null ? items.slice(0, j).findLast((o) => kindOf(o) !== null && sizeOf(o) === sizeOf(a)) ?? a : a;
    if (kind === null && kindOf(like) !== null) {
      settled(loose, b.at);
      if ("n" in like) { amounts.splice(amounts.indexOf(/** @type {Placed} */ (b)), 1); const span = { n: sizeOf(b), unit: like.unit, text: b.text, at: b.at, end: b.at + b.text.length }; spans.push(span); items[i] = span; } else /** @type {Placed} */ (b).unit = like.unit;
    }
    right.add(items[i]);
    // "22 hours, not 22 but 21": both of the first are gone. Of "1 liter at lunch and 1 liter at dinner, I mean 1.5 at dinner" only one is.
    for (const old of items.slice(0, i)) if (old === a || (sizeOf(old) === sizeOf(a) && (kindOf(old) === null || kindOf(a) === null) && !APART_IN_TIME.test(f.slice(old.at + old.text.length, a.at)))) { old.aside = "back"; swaps.push({ gone: old, kept: items[i], gap, sure: swapped && old === a }); }
    // 3 hours 40 minutes go together.
    for (let k = j + 1; k < i && items[k].joined; k++) items[k].aside = "back";
  }
  // "3 hours, half an hour longer than the neighbor": what lies between two is neither. "1 liter at noon, and half a liter more than that at night": one and a half at night.
  for (const [i, a] of items.entries()) {
    const lead = wordsBefore(f, a.at, 18), tail = f.slice(a.at + a.text.length);
    if (kindOf(a) === "mass" || a.aside || !(THAN[0].test(lead) || THAN[1].test(tail))) continue;
    const than = items.slice(0, i).findLast((b) => !b.aside && !b.joined && kindOf(b) === kindOf(a)), gap = than ? f.slice(than.at + than.text.length, a.at).replace(THAN[0], "") : "";
    if (!than || /^[\s,，、:：(-]*(?:(?:that is|which is|that'?s|so|也就是|就是) )?$/.test(gap)) { a.aside = "share"; a.clear = true; continue; }
    // "A liter less than the big jug": nobody says how much that is.
    if (!(THAT[0].test(lead) || THAT[1].test(tail))) { a.doubt = true; continue; }
    const less = /少[^，。,\d]{0,3}$/.test(lead) || /^ (?:less|shorter)/.test(tail), other = "n" in than ? convert(than.n, `${than.unit}s`, `${/** @type {Lasting} */ (a).unit}s`) : than.unit === a.unit ? than.value : than.unit && a.unit ? convert(than.value, than.unit, a.unit) : null;
    a.whole = sizeOf(a);
    if (other === null) a.doubt = true; else if ("n" in a) a.n = round(Math.max(0, less ? other - a.n : other + a.n)); else a.value = round(Math.max(0, less ? other - a.value : other + a.value));
  }
  // Beyond doubt only when the text has no third number of that sort and puts nothing on top.
  // A verb that ends the first clause says nothing against it: 마셨어요. 아니, 잘못 봤네요. And a pulse, a pill or a bag from the market is no other amount.
  const matter = (/** @type {Placed | Lasting} */ o) => !["count", "pills", null].includes("n" in o ? "n" : o.unit) || !NO_AMOUNT.test(f.slice(Math.max(...[".", ",", "?", "!", ";", "。", "，", "？", "！"].map((c) => f.lastIndexOf(c, o.at) + 1)), o.at + (/[.,?!;。，？！](?!\d)|$/.exec(f.slice(o.at))?.index ?? 0)));
  for (const { gone, kept, gap: all, sure } of swaps) for (const gap of [all.slice(Math.max(0, all.search(TAKEN_BACK)))]) gone.clear = sure || (sizeOf(gone) === sizeOf(kept) && !ATE.test(gap)) || !NEXT.test(gap) && (!ATE.test(gap) || REALLY.test(gap)) && !items.some((o) => o !== gone && o !== kept && !o.joined && matter(o) && !quotes(f, o.at, o.at + o.text.length) && !swaps.some((s) => s.gone === o && s.kept === kept) && (kindOf(o) === kindOf(kept) || kindOf(o) === null || kindOf(kept) === null));
  for (const l of loose) if (items.some((a) => a.at === l.at && a.aside)) /** @type {any} */ (l).aside = "back";
}

/** What else is counted on an ordinary day, and nobody drinks it. */
const NO_AMOUNT = /pulse|heart|pressure|\bbp\b|\bpills?\b|tablet|\bmeds?\b|market|grocer|bathroom|toilet|\bpulso|\bpresion|pastill|mercado|mandado|\bbano\b|맥박|혈압|(?<![가-힣])약|장바구니|화장실|脈搏|血壓|藥|菜市場|超市|廁所|\bmach\b|huyet ap|\bthuoc\b|\bdi cho\b|tui do|ve sinh|пульс|давлен|таблет|лекарств|продукт|магазин|туалет/;
/** Marks what was not reached, and takes out how far it still is. Changes the list. @param {string} f @param {(Placed | Lasting)[]} items */
function shortOf(f, items) {
  const front = (/** @type {Placed | Lasting} */ a, /** @type {number} */ n) => f.slice(Math.max(0, a.at - n), a.at), back = (/** @type {Placed | Lasting} */ a) => f.slice(a.at + a.text.length, a.at + a.text.length + 30);
  for (const b of items) {
    if (!SHORT_OF.test(front(b, 44)) && !SHORT_OF_AFTER.test(back(b))) continue;
    b.bound = "less";
    for (const a of items) if (a !== b && !a.aside && kindOf(a) === kindOf(b) && Math.abs(a.at - b.at) < 44 && (SHORT_BY.test(front(a, 16)) || SHORT_BY_AFTER.test(back(a)))) { a.aside = "share"; a.clear = true; }
  }
}

/** "All but 200 mL of a 2 L jug": what was left was not drunk. Takes it out, and the whole may be that much less. Changes the list. @param {string} f @param {string} raw @param {Placed[]} amounts */
function leftOver(f, raw, amounts) {
  const cuts = cutsOf(f);
  for (const a of amounts) {
    const end = a.at + a.text.length;
    // "200 ml were left before the limit, and I just had 500": what they may still have, and no part of what they had.
    const next = amounts.filter((b) => b.unit && !b.aside && b.at > a.at && kindOf(b) === kindOf(a)).sort((x, y) => x.at - y.at)[0];
    if (a.unit && !a.aside && next && (LEFT.test(wordsBefore(f, a.at, 24)) || STILL_LEFT[0].test(wordsBefore(f, a.at, 24)) || /(?<!\p{L})còn(?: \p{L}+)? ?$/u.test(wordsBefore(raw, a.at, 14)) || LEFT_AFTER.test(f.slice(end, end + 18)) || STILL_LEFT[1].test(f.slice(end, end + 18))) && !BUT_FOR.test(wordsBefore(f, a.at, 24)) && (ATE.test(f.slice(end, next.at + next.text.length + 14)) || /\b(?:tomar|beber|comer|drink|eat)\b/.test(f.slice(end, next.at)))) next.doubt = true;
    if (!LEFT.test(wordsBefore(f, a.at, 24)) && DRANK.test(f.slice(cuts.findLast((c) => c.end <= a.at)?.end ?? 0, a.at))) continue;
    if (!a.unit || a.aside || !(LEFT.test(wordsBefore(f, a.at, 24)) || LEFT_AFTER.test(f.slice(end, end + 18))) || (!BUT_FOR.test(wordsBefore(f, a.at, 24)) && !/^[^\d,.;?!]{0,14}남기고/.test(f.slice(end, end + 18)) && (DRUNK_UP.test(f.slice(end, end + 40)) || /\b(?:the|los|las|el|la) $/.test(f.slice(Math.max(0, a.at - 5), a.at))))) continue;
    const size = (/** @type {Placed} */ b) => (b === a || !b.unit || b.aside ? null : convert(/** @type {number} */ (convert(a.value, /** @type {string} */ (a.unit), "mL")), "mL", b.unit));
    const whole = amounts.filter((b) => { const less = size(b); return less !== null && less < b.value; }).sort((x, y) => Math.abs(x.at - a.at) - Math.abs(y.at - a.at))[0];
    if (!whole) continue;
    a.aside = "share";
    a.clear = !GONE_TOO.test(f.slice(end, end + 60));
    const [start, stop] = [cuts.findLast((c) => c.end <= whole.at)?.end ?? 0, cuts.find((c) => c.at >= whole.at + whole.text.length)?.at ?? f.length], own = f.slice(start, stop);
    if (BUT_FOR.test(wordsBefore(f, a.at, 24)) || /^[^\d,.;?!]{0,14}남기고/.test(f.slice(end, end + 18)) || (FILLED.test(own) && !ATE.test(own))) whole.low = round((whole.low ?? whole.value) - /** @type {number} */ (size(whole)));
  }
}

/** "A minute less five seconds", 1분에서 5초 모자라게, 差五秒一分鐘: one length. "A week, five times over": five weeks. Changes the lists. @param {string} f @param {Lasting[]} spans @param {Placed[]} amounts */
function together(f, spans, amounts) {
  for (const b of [...spans]) {
    const near = spans.filter((a) => a !== b && !a.day && !b.day && ORDER.indexOf(a.unit) === ORDER.indexOf(b.unit) + 1), end = b.at + b.text.length;
    const a = near.find((one) => { const stop = one.at + one.text.length; return stop <= b.at ? /^,? ?(?:minus|less|menos|kem|без|少|差|에서) ?$/.test(f.slice(stop, b.at)) && (!/에서/.test(f.slice(stop, b.at)) || /^ ?(?:이|가)? ?(?:모자|부족|덜|빠)/.test(f.slice(end))) : one.at > end && one.at - end < 24 && !/(?:^|[^а-яa-z])(?:от|со?|from|between|de|desde|tu|[從从自]) ?$/.test(wordsBefore(f, b.at, 9)) && (/^ ?(?:short of|shy of|under|less than|para|antes de|до) ?$/.test(f.slice(end, one.at)) || (/(?:差|還差|kem|faltaron|faltaban|не хватило) ?$/.test(wordsBefore(f, b.at, 14)) && /^[^\d.?!。]{0,8}$/.test(f.slice(end, one.at)))); });
    if (!a) continue;
    const size = /** @type {number} */ (convert(a.n, `${a.unit}s`, `${b.unit}s`)) - b.n;
    if (size > 0) { Object.assign(b, { n: round(size), whole: b.n }); delete b.joined; a.aside = "back"; a.clear = true; }
  }
  for (const s of spans) {
    const times = amounts.find((c) => c.unit === "count" && OVER_AGAIN.test(c.text) && c.value > 1 && c.value < 30 && c.at >= s.at + s.text.length && /^(?:이|가)?,? ?$/.test(f.slice(s.at + s.text.length, c.at)));
    if (times && !s.day) { s.whole = s.n; s.n = round(s.n * times.value); amounts.splice(amounts.indexOf(times), 1); }
  }
}

/** It got warmer by so much, and to so much. */
const RISE = /\brose\b|\brisen\b|\bwent up\b|\bgone up\b|\bclimbed\b|\badded\b|\banother\b|\bsubio\b|\bha subido\b|\baumento\b|올랐|올라|더 |[升昇]|高了|又高|\btang\b|\blen them\b|\bthem\b|прибав|подня|потеплел|выросла|еще/, FALL = /\bdropped\b|\bfell\b|\bwent down\b|\bcooled\b|\bbajo\b|떨어|내려|내렸|降|低了|\bgiam\b|\bxuong\b|упал|опусти|снизи|понизи/, REACHED = /(?:\bto|\bhit|\bat|\ba(?: los)?|\bhasta|\bden|\btoi|(?<![а-я])до|[到至]) ?(?:about |almost |casi |почти )?$/;
/** Degrees that were added are not a reading. Changes the list. @param {string} f @param {Placed[]} amounts @param {{ at: number }[]} loose */
function warmer(f, amounts, loose) {
  const heat = amounts.filter((a) => !a.aside && !a.counted && (a.unit === "F" || a.unit === "C" || (a.unit === null && a.value > 10 && a.value < 130))).sort((a, b) => a.at - b.at);
  for (const [i, by] of heat.entries()) {
    const from = heat.slice(0, i).findLast((a) => !a.aside), end = by.at + by.text.length;
    if (!from || by.unit === null || by.value > 20 || by.value > from.value / 2) continue;
    const gap = f.slice(from.at + from.text.length, by.at), after = f.slice(end, end + 12), up = RISE.test(gap.slice(-30)) || RISE.test(after), down = FALL.test(gap.slice(-30)) || FALL.test(after);
    if ((!up && !down) || REACHED.test(gap) || /^ ?까지/.test(after)) continue;
    by.aside = "back"; by.clear = true;
    if (!down) { from.whole = from.value; from.value = round(from.value + by.value); if (from.unit === null || from.guess) { from.unit = by.guess && from.unit ? from.unit : by.unit; if (!by.guess) delete from.guess; settled(loose, from.at); } }
  }
}

/** Of one of them: a word in front of the size, a word behind it, and a thing that holds that much. */
const EACH = /(?:各(?![種种位式自])|\beach\b(?! (?:day|morning|night))|\bevery (?!day|morning|night|(?:bit|drop|crumb|bite|sip|last|single|mouthful|spoonful|thing)\b|(?:\S+ )?h(?:ou)?rs?\b|meal (?:is |was )?(?:in|on|included|counted|accounted)\b)\S+|\bper (?!day|hour)\S+|\bin (?:an?|one|a single) (?!day)\S+(?: \S+){0,2}|\bcada\b(?! (?:dia|gota|bocado|migaja|cosa|(?:\S+ )?horas?)\b)|\bpor (?:cada|taza|vaso|porcion|racion|rebanada|lata|sobre|paquete|bolsa|pieza|plato|botella|unidad)|mỗi(?! ngày| (?:\p{L}+ )?(?:giờ|tiếng))|(?<!\p{L})nào(?: \p{L}+){0,4} cũng|каждо?[йм]|кажд(?:ый|ая|ое|ую)(?! (?:день|капл|крошк|короб|час))|(?<![а-я])по (?:примерно |около )?$|(?<![а-я])в (?:одн[ао][йм] [а-я]+|пачке|порции|банке|тарелке|упаковке|штуке|куске|чашке|стакане|ложке|пакетике|миске|бутылке)|하나에?|개당|[가-힣]당|(?<![가-힣])(?:한|1) ?[가-힣]{1,2}(?:에|당|마다)|(?:잔|컵|병|캔|봉지?|그릇|팩|끼니?|접시|조각|개|포)마다|(?<![가-힣])매 ?(?:잔|컵|병|캔|봉지?|그릇|팩|끼|번|회)(?![가-힣])|每(?![天日]|一?[滴口粒]|隔?\S{0,3}(?:小時|小时|鐘頭|钟头))|(?<![\d一二三四五六七八九十])[一1] ?[包碗片顆塊個杯瓶罐條份根粒盒匙支盤][^一，。,.]{0,10})[^\d,，.;。]{0,34}$/u,
  EACH_IS = /(?:^|[^\p{L}])(?:an?|one|una?|một) (?:[\p{L}'-]+ ){1,4}(?:is|has|contains?|holds|runs|packs|tiene|trae|contiene|son|có|chứa|là) (?:about |around |like |unos |como |khoảng )?$/u;
const EACH_AFTER = /^ ?(?:(?:of |de )?(?:sodium|salt|water|sodio|sal|agua|natri|nước|nuoc|натрия|соли|воды|的?鈉|나트륨) ?)?(?:each\b(?! h(?:ou)?rs?\b)|at a (?:time|go|sitting)\b|a (?:go|time)\b|за раз(?![а-я])|(?:with |at |after )?(?:every|each) (?!day|night|week|(?:\S+ )?h(?:ou)?rs?\b|(?:bit|drop|crumb|bite|sip|last|single|mouthful|spoonful|thing)\b)[a-z]+|(?:con )?cada (?!dia|semana|gota|bocado|migaja|(?:\S+ )?horas?\b)[a-z]+|매번|每次|mỗi lần|кажд\S+ раз|apiece|per (?!day|hour)|(?:in |for |from )?(?:an?|one|every|each) (?!day|night|week|piece of paper)(?:can|slice|piece|cup|packet|pack|serving|portion|bowl|bottle|bag|box|glass|scoop|spoon\S*|tablespoon|teaspoon|stick|bar|plate|jar|pop|shot|unit|mug|carton)|in (?:one|each|every|a single) (?!day|night|week)[a-z]+|por (?:cada )?(?:taza|vaso|lata|sobre|paquete|bolsa|pieza|plato|botella|porcion|racion|rebanada|unidad|caja|tortilla|galleta|cucharad|barra|rollo|jarra|tarro|envase|tazon|una?\b)[a-z]*|cada un|(?:la|el|en una|en cada|en un) (?:rebanada|porcion|taza|lata|sobre|paquete|bolsa|pieza|vaso|botella|plato|cucharada|tortilla)|씩|(?:на|за|в) (?:кусок|штук|порци|одн|кажд)\S*|(?:trong |cho )?(?:một|mỗi|mot|moi) (?!ngay|ngày|(?:\S+ )?(?:giờ|tiếng|gio|tieng)(?!\p{L}))\S+|[一每][包碗片顆塊個杯瓶罐條份根粒盒匙支盤])/u;
/** 喝了一瓶1.5公升的水: one bottle, and that is its size. In 喝了兩瓶，一瓶1.5公升 it is the size of each. */
const HAD_ONE = /[喝吃飲饮](?:(?:了|完|掉|光|過|过|咗)[^，,。.;；?？!！]*)?[一1] ?[瓶杯罐碗壺壶包盒桶][^\d一二兩三，。,.]{0,2}$/;
/** @type {[RegExp, RegExp, RegExp]} */
const VESSEL = [/(?:\b(?:glass|cup|mug|bottle|tumbler|vaso|taza|botella|termo|jarrito) (?:is |holds |of |de |es de )?(?:about |unos )?|(?:ly|cốc|chai|bình|tách|ca)(?: \p{L}+){0,2} (?:loại |cỡ |là )?|(?:кружк|стакан|чашк|бутыл|термос|банк)[а-я]*(?: у меня)?(?: \p{L}+)?(?: на| по)? |(?:물병|생수병|텀블러|보온병|물통|페트병|유리병|머그컵|머그잔|머그|물컵|종이컵|컵|잔|주전자)(?:이|가|은|는|도|에는|엔|에)? (?:하나(?:가|는|에|에는)? )?(?:용량(?:이|은)? )?(?:약 |대략 |거의 )?)$/u, /^(?:짜리| ?(?:컵|잔|병|캔|텀블러|물병|보온병|머그|팩)|的?(?:保溫杯|杯|瓶|水壺|罐|馬克杯|水瓶|寶特瓶)|[ -]?(?:\w+ )?(?:glass|cup|mug|bottle|tumbler|can|thermos|carton|jug|pitcher|canteen|flask|jar)(?:e?s)?\b)/, /(?:杯子|馬克杯|保溫杯|瓶子|水瓶|水壺|碗)(?:是|有|裝|装|容量|大概|大[約约]|[約约])*$/];
/** So long each time. */
const EACH_LONG = /(?:每(?![天日晚早])|各(?![種种位式自])|\beach\b(?! (?:day|night|morning))|\bevery (?!day|night|morning|(?:bit|drop|crumb|bite|sip|last|single|mouthful|spoonful|thing)\b)\S+|\bcada (?!dia|noche|manana|gota|bocado|migaja)\S+|кажд(?:ый|ая|ое|ую|ой)(?! (?:день|ночь|утро))|mỗi (?!ngày|đêm|sáng|tối)\S+|매번|마다)[^\d,.;，。]{0,14}$/;
/** "All my glasses were 250 ml": glasses, and nobody says how many. Before the number, folded. */
const SEVERAL_OF = /\b(?:glasses|cups|mugs|bottles|cans|cartons|bowls|packets|bags|servings|portions|slices|helpings|pouches)\b[^\d.,;?!]{0,40}\b(?:were|are|hold|held|have|had|contain(?:ed)?)(?: (?:all|only|about|just|each|around|like|exactly|roughly))* $|\b(?:vasos|tazas|botellas|latas|platos|sobres|porciones|paquetes|bolsas|rebanadas)\b[^\d.,;?!]{0,40}\b(?:eran|son|fueron|tienen|tenian|traen|traian|contienen)(?: (?:todos|todas|como|de|solo|unos|unas|mas o menos))* $|(?:컵|잔|병|캔|그릇|봉지|팩)(?:은|는|들은|들이|이|가)? ?(?:전부|다|모두|죄다|하나같이|매번|늘) ?(?:다 )?$|(?:杯|瓶|碗|罐|包)子?[^\d，。,.一二三四五六七八九十兩]{0,8}(?:都|全部|通通)(?:是|有|裝)?(?:大概|大約)? ?$|\b(?:may|cac|nhung) (?:ly|coc|chai|lon|goi|hop|chen|to|bua)\b[^\d.,;?!]{0,30}\b(?:deu|la|co|cung)(?: (?:la|co|khoang|chung))* $|(?:стаканы|кружки|чашки|бутылки|банки|пакеты|порции)(?![а-я])[^\d.,;?!]{0,40}(?:были|содержат|вмещают|все)(?: (?:все|по|на|примерно|около))* $/;
/** So much every hour, or every few. */
/** The total stands right behind the number, and no other number does: "900 ml total". Folded text. @param {string} back */
const summed = (back) => SUM_BEHIND.test(back.replace(/[,，.;。?!](?!\d).*$/s, ""));
const SUM_BEHIND = /^ ?(?:(?:of |de )?(?:sodium|salt|water|sodio|sal|agua|natri|nuoc|натрия|соли|воды|的?[鈉鹽水]|나트륨|소금|물) ?)?(?:(?:in |en |в )?(?:total|totales|altogether|all together|all told|combined)|in all|총합|합계|(?:다|전부|모두) ?합쳐서?|합쳐서?|[總总]共|合[計计]|[加合]起[來来]|tong cong|ca thay|tat ca|всего|итого|в сумме|в общей сложности|все вместе)(?: (?:today|so far|hoy|hom nay|сегодня|오늘))? ?$/;
/** So much every hour, or every few. */
const HOURLY = /^[^\d.,;?!。，]{0,18}(?:\b(?:every|each|per)\b(?: \S+)? hours?\b|\ban hour\b(?! (?:ago|before|later|after|earlier|or|and)\b)|\bhourly\b|\bon the hour\b|\bcada (?:\S+ )?horas?\b|\bpor hora\b|시간 ?(?:마다|당|간격)|매 ?시(?:간|(?![가-힣]))|정각(?:마다|에)|每(?:隔)?\S{0,3}(?:小時|小时|鐘頭)|隔\S{1,3}(?:小時|小时|鐘頭)|整[點点]|(?:mỗi|moi|cách|cứ|cach|cu) (?:mỗi |moi )?(?:\S+ )?(?:giờ|tiếng|gio|tieng)|(?:кажд\S+|раз в) (?:\S+ )?час|в час(?![а-я])|ежечасно)/, HOURLY_BEFORE = /(?:\b(?:every|each) (?:\S+ )?h(?:ou)?rs?|\bhourly|\bon the hour|\bcada (?:\S+ )?horas?|\bpor hora|시간 ?(?:마다|당|간격)|매 ?시(?:간|(?![가-힣]))|정각마다|每(?:隔)?\S{0,3}(?:小時|小时|鐘頭)|隔\S{1,3}(?:小時|小时|鐘頭)|整[點点]就|(?:mỗi|moi|cách|cứ|cach|cu) (?:mỗi |moi )?(?:\S+ )?(?:giờ|tiếng|gio|tieng)|кажд\S+ (?:\S+ )?час[а-я]*|раз в час|ежечасно)[^\d.;?!。]{0,24}$/;
/** So much every day. */
const DAILY = /(?:\bevery day|\beach day|\bdaily|\bcada dia|\btodos los dias|매일|每天|每日|天天|каждый день|ежедневно|\bmoi ngay)[^\d,.;，。]{0,16}$/, DAILY_AFTER = /^ ?(?:(?:a|per|each|every) day\b|(?:al|por|cada) dia\b|diari[oa]s?\b|씩|每天|в день|каждый день|ежедневно|(?:mot|moi) ngay\b)/;
/** Words after a number that is counted by something said before: "two at lunch", "четыре за день". */
const BARE_AFTER = /^(?:$|[^\p{L}\d]*$| ?[.,;:?!)，。；！？、]| (?:at|for|in|and|or|then|between|during|before|after|with|by|on|today|tonight|yesterday|this|so|total|more|of (?:those|these|them)|en|a|al|por|para|y|hoy|ayer|durante|antes|mas|de es[oa]s|nada|утром|днем|вечером|дома|в|на|за|и|сегодня|вчера|еще|а|но|плюс|так|thoi|roi|nua|vao|luc|hom|trong|va|cho|sang|trua|chieu|toi)(?![\p{L}])|[了喝吃，。])/u;
const FILLED_AGAIN = /\bre-?fill|\btopp(?:ed|ing) (?:it |the \w+ )?(?:up|off)|\bfill(?:ed)? (?:it |the \w+ |my \w+ )?(?:up )?(?:again|back)|\b(?:more|extra) (?:times|refills)|\brellen|\bvolvi a llen|\bllen[a-z]*[^.?!]{0,14} mas\b|(?:더|다시|또)[^.?!]{0,8}(?:채[우워웠]|따[르라랐]|담[아았])|리필|(?:번|병|잔|컵) ?더 ?(?:채|따|담|마)|[又再][^,，。]{0,4}[裝倒加添續]|續[了杯]|多[裝倒]了|\b(?:rot|do|lam|cham|nap)(?: day)? (?:them|lai)\b|\bthem (?:mot|hai|ba|bon|\d) lan|(?:снова|еще|опять|заново)[^.?!]{0,18}(?:нал|наполн)|(?:наполн|нал)[а-я]*[^.?!]{0,14}(?:снова|еще|заново)|долив|долил/;
const REFILLED = /fill|rellen|llen[eoé]|채[웠우워]|[裝倒][了滿]?|rot |đổ đầy|do day|нал[иь]|наполн/;

/** "Four: two at work and two at home." */
const LIST_OF = /[:：(（]| - |of (?:those|them|which)|de l[oa]s cuales|그 ?중|其中|из них|trong do/;
/** The noun a count is of, as far as it can be told: what stands in it, or the word behind the number. @param {string} f @param {Placed} count @returns {string[]} */
function nounsOf(f, count) {
  const end = count.at + count.text.length;
  if (count.unit) return wordsOf(count.text);
  // Korean puts the thing first: 비닐봉지 세 개.
  const before = /([가-힣]{2,}) $/.exec(wordsBefore(f, count.at, 12))?.[1];
  if (before && /^ ?개/.test(f.slice(end)) && !/(?:에|서|고|도|데|더|또|총|오늘|어제|합쳐|모두|전부|다)$/.test(before)) return [before.replace(/[을를은는이가]$/, "")];
  return [/^ ?(?:(?:more|whole|big|small|full|large|little|mas|больш\S+|маленьк\S+|полн\S+) )?(\p{L}+)/u.exec(f.slice(end, end + 30))?.[1] ?? ""];
}
/** @param {string | undefined} text words, and single characters where no blanks stand between them */
const wordsOf = (text) => (text?.match(/[一-龥]|[^\P{L}一-龥]+/gu) ?? []).filter((w) => !/^[一二兩两三四五六七八九十幾几半個个的]$/.test(w)).map(fold);
/** Is it a word for the same thing: slices and slice, 두 봉지나 and 한 봉지에, порции and порциями? @param {string} a @param {string} b */
function alike(a, b) {
  if (/[가-힣一-龥]/.test(a + b)) return !!a && !!b && (/[一-龥]/.test(a) ? a[0] === b[0] : a.slice(0, 2) === b.slice(0, 2) || (a.length < 3 && b.startsWith(a[0])) || (a.length === 1 && b.includes(a)) || (b.length < 3 && a.startsWith(b[0]))) || /^(?:하나|개당|個)/.test(b);
  [a, b] = [a, b].map((w) => (/^[a-z]{3,}s$/.test(w) ? w.replace(/(?:(?<=ch|sh|x|ss)es|s)$/, "") : w));
  const stem = Math.max(3, Math.min(5, a.length - 2, b.length - 2));
  return a.length > 1 && b.length > 1 && (a === b || (Math.min(a.length, b.length) > 3 && a.slice(0, stem) === b.slice(0, stem)));
}

/** Opened, and nobody says how much of it is gone. */
const BEGUN = /(?:\bstart(?:ed|ing)?|\bopen(?:ed)?|\bbegan|\bempe[cz][a-z]*|\babri[a-z]*|시작한|땄고|열고|[開开][了始]|\bmo|\bbat dau|(?<![а-я])нача[а-я]*|(?<![а-я])откры[а-я]*)(?: on| with| con| de| una?)? ?$/;
/** Pieces that went to somebody who is not of the house: before the number, and behind it. Folded text of its clause. Family may be the one who is ill, and what a friend gave was eaten. */
const GUEST = "(?:friends?|neighbou?rs?|co-?workers?|colleagues?|roommates?|guests?|dogs?|cats?|amig[oa]s?|vecin[oa]s?|companer[oa]s?|visitas?|perr[oa]|gat[oa]|ban(?: be| hoc| cung \\S+)?|hang xom|dong nghiep|khach|друг[ау]?|друзьям|подруг[еа]|сосед(?:у|ке|ям|ка)?|коллег[еа]м?|гост(?:ю|ям|ье)|собаке|кошке)";
const GIFT = [
  new RegExp(`\\b(?:gave|handed|fed|sent) (?:away $|(?:my|the|a|our) ${GUEST} $)|\\ble (?:di|deje|regale|lleve) (?:a \\S+ ${GUEST} )?$|\\bcho (?:mot |hai |con |nguoi )?${GUEST}(?: (?:toi|minh|an|uong))? ?$|(?<![а-я])(?:отдал|подарил|отнес)[аи]? ${GUEST} $`),
  new RegExp(`^[^.,;?!。，、\\d]{0,14} (?:to|a|para) (?:a|my|the|our|some|another|mi|un|una|la|el|otr[oa])? ?${GUEST}(?![a-z])|^ (?:cai|goi|chai|ly|coc|lon|mieng)? ?cho ${GUEST}(?![a-z])|^ (?:\\S+ )?(?:отдал|подарил|отнес)[аи]? ${GUEST}(?![а-я])`),
];
const GUEST_KO = /(?:친구|이웃|옆집|동료|손님|강아지|고양이|후배|선배|룸메)[가-힣]{0,4}(?:한테|에게|께)(?:는|도)? ?$/, GIVEN_KO = /^[^.,;?!\d]{0,8}(?:줬|주었|주고|드렸|나눠 ?[주줬]|보냈)/;
const GUEST_ZH = /[送給给分留](?:了|給|给|過)?(?:我(?:的)?)?(?:朋友|同事|鄰居|邻居|室友|同學|同学|客人|別人|别人|狗|貓|猫)(?:們|们|了)?$/, GIVEN_ZH = /^[個个包碗杯瓶罐塊份]?[送給给分](?:了|給|给)?(?:我(?:的)?)?(?:朋友|同事|鄰居|邻居|室友|同學|同学|客人|別人|别人|狗|貓|猫)/;
/** Eaten beside the meals. */
const NO_MEAL = /snack|merienda|botana|간식|야식|宵夜|點心|零食|\ban (?:vat|khuya)\b|перекус/;
/** "6 glasses, times 250 ml": worked out aloud. Folded text between the count and the size. */
const TIMES_IT = /(?:^|[ ,(])(?:times|multiplied by|x|×|\*|(?:lo |los |las )?(?:multiplique |multiplicad[oa]s? |multiplicando )?por|nhan(?: voi| cho| len)?|(?:我)?乘(?:以|上)?|(?:я )?(?:умнож[а-я]+|помнож[а-я]+)(?: на)?|на|곱하기)(?: (?:about|around|roughly|unos|como|khoang|примерно|около))? ?$/;
/** "3 bottles of 750 ml" is that amount three times over, and so is "each can has 900 mg, I had two at noon and one at night". A size of one with nobody saying how many stays open. Changes the lists.
 * @param {string} f @param {string} raw @param {Placed[]} amounts @param {Few[]} few @param {{ at: number }[]} loose */
function packs(f, raw, amounts, few, loose) {
  const cuts = cutsOf(f), g = [...raw.matchAll(/(?<!\p{L})mới(?!\p{L})/gu)].reduce((s, m) => `${s.slice(0, m.index)}vua${s.slice(m.index + 3)}`, f);
  const SIZES = ["mg", "mL", "oz", "L"], COUNTS = ["count", "cups", "pills", null], after = (/** @type {{ at: number, text: string }} */ a, n = 34) => f.slice(a.at + a.text.length, a.at + a.text.length + n);
  const small = (/** @type {Amount} */ a) => Number.isInteger(a.value * 4) && a.value > 0 && a.value <= 30;
  const given = (/** @type {{ at: number, text: string }} */ a) => {
    const front = f.slice(Math.max(cuts.findLast((c) => c.end <= a.at)?.end ?? 0, a.at - 50), a.at), back = f.slice(a.at + a.text.length, a.at + a.text.length + 40);
    return GIFT[0].test(front) || GIFT[1].test(back) || (GUEST_KO.test(front) && GIVEN_KO.test(back)) || GUEST_ZH.test(front) || GIVEN_ZH.test(back);
  };
  /** @type {Placed[]} */ const counts = [...amounts.filter((a) => !a.aside && !given(a) && COUNTS.includes(a.unit) && small(a) && !a.joined && !a.advice && !["drinks", "sodium"].every((what) => foreign({ ...a, unit: a.unit ?? "cups", ...(a.unit === null && { whose: a.whose?.filter((id) => id !== "doing") }) }, what))), ...few.filter((n) => !given(n) && !amounts.some((a) => a.at <= n.at && a.at + a.text.length > n.at)).map((n) => ({ ...n, unit: null, counted: true }))].sort((a, b) => a.at - b.at);
  // "One every two hours": how many that makes nobody says.
  const rates = counts.filter((n) => [g, raw].some((s) => HOURLY.test(s.slice(n.at + n.text.length, n.at + n.text.length + 34)) || HOURLY_BEFORE.test(wordsBefore(s, n.at, 40))));
  for (const n of rates) { counts.splice(counts.indexOf(n), 1); const at = amounts.indexOf(n); if (at >= 0) amounts.splice(at, 1); settled(few, n.at); settled(loose, n.at); }
  // "Two meals, one 450 and the other 700 mg": as many as are told are told one by one.
  for (const n of counts.slice()) if (n.value >= 2 && Number.isInteger(n.value) && /^ ?(?:餐|頓|끼|meals?\b|comidas?\b|\bbua\b|прием)/.test(f.slice(n.at + n.text.length, n.at + n.text.length + 10)) || (n.value >= 2 && /[餐頓끼]$|(?:meals?|comidas?|bua)$/.test(n.text))) {
    // But "2 meals of 1,200 mg, and 500 ml of water and 500 ml of tea" are twice 1,200, and so are "2 meals of 1,200 mg and a snack".
    const all = amounts.filter((a) => !a.aside && a.quoted !== true && ["mg", "mL", "L"].includes(a.unit ?? "")).sort((a, b) => a.at - b.at), salty = all.filter((a) => a.unit === "mg"), row = salty.length ? salty : all;
    if (row.length === n.value && row.slice(1).every((a, i) => { const gap = f.slice(row[i].at + row[i].text.length, a.at); return gap.length < 40 && !NO_MEAL.test(gap); })) { counts.splice(counts.indexOf(n), 1); const at = amounts.indexOf(n); if (at >= 0) amounts.splice(at, 1); settled(few, n.at); settled(loose, n.at); } }
  // "Four and a half spoons": the half behind the noun.
  for (const n of counts) if (n.unit === null && Number.isInteger(n.value) && /^ ?\p{L}+(?: ruoi| y medi[oa]| с половиной|반|半)(?!\p{L})/u.test(after(n, 20))) n.value += 0.5;
  const sizes = amounts.filter((a) => SIZES.includes(a.unit ?? "") && !a.aside && !a.joined);
  if (rates.length) for (const a of sizes) if (!a.total && a.quoted !== true && (convert(a.value, a.unit ?? "", "L") ?? 0) <= 1 && !TOTAL.test(wordsBefore(f, a.at, 26))) a.each = true;
  /** @type {Map<Placed, { mine: Placed[], nouns: string[], each: boolean }>} */ const sets = new Map(), taken = new Set();
  const isEach = (/** @type {Placed} */ a) => { const from = Math.max(0, a.at - 70), end = a.at + a.text.length; return !HAD_ONE.test(f.slice(from, a.at)) && !AGAINST.test(wordsBefore(f, a.at, 8)) && [raw, g].some((s) => (EACH.test(s.slice(from, a.at)) && !/ (?:and|y|и|va|và) (?:an?|one|una?|một|mot|одн\S+|ещ[её]) $/.test(s.slice(from, a.at))) || EACH_AFTER.test(s.slice(end, end + 34))) || (EACH_IS.test(raw.slice(from, a.at)) && !AGAINST.test(wordsBefore(f, a.at, 8))) || ((convert(a.value, a.unit ?? "", "L") ?? 0) <= 1 && SEVERAL_OF.test(f.slice(from, a.at)) && !summed(after(a, 44))); };
  const direct = (/** @type {Placed} */ size) => counts.find((count) => {
    if (taken.has(count) || (size.unit === "L" && count.unit !== "count" && count.unit !== "cups" && count.value !== 1 && !/^[ -]?(?:bottle|jug|carton|pitcher|botell|jarra|бутыл|банк|банок|пакет|канистр|термос|кувшин)|^ ?(?:짜리|들이|的|裝)/.test(after(size)))) return false;
    // "10 cups of water with 200 mg of sodium": so much in each, or in all of them.
    const gap = between(f, size, count), first = count.at < size.at, tied = isEach(size) || /^ ?(?:kind|ones|size)/.test(after(size));
    if (first && count.value > 1 && gap.length < 44 && !/[\d.;。?!]/.test(gap) && TIMES_IT.test(gap) && !(/(?:^|[ ,])на ?$/.test(gap) && !/множ/.test(gap))) return true;
    if (first && count.unit === "cups" && count.value > 1 && (convert(size.value, size.unit ?? "", "L") ?? 0) >= 0.7 && SO.test(gap)) return false;
    if (TOTAL.test(gap) || (ONTOP.test(gap) && !/^ (?:more|mas|еще) $/.test(gap)) || / (?:and|y|и|va|plus|mas|con) |[가-힣](?:고|는데|지만) |랑|和|加|[.;。]/.test(gap) || /[?!？！+]/.test(gap)) return false;
    if (tied && count.value === 1 && gap.length < 30) return false;
    if (OVER_AGAIN.test(count.text) && !first) return /^[을를]?,? ?(?:of (?:sodium|water) |de (?:sodio|agua) |натрия |воды |natri |[a-z]{2,8} |[喝吃裝][了過]?)?$/.test(gap);
    if (count.unit === null) return first ? /^ (?:(?:more|extra|other|big|small|little) |(?:\S{3,12} )?(?:of|de) )?$/.test(gap) || (!!count.counted && gap.length < 4) : /^(?:짜리|的| ?(?:생수|물|cans?|bottles?|kind) ?)? ?$/.test(gap) || (/^(?:짜리)? ?[가-힣]{1,8} ?$/.test(gap) && /^ ?(?:개|봉|그릇|팩|컵|캔|병|잔|장|조각|인분|통|접시|공기|줄|판)/.test(after(count)));
    if (first && count.value === 1 && gap.length < 40 && AGAIN.test(gap)) return true;
    return (!/\d/.test(gap) && !/[,，、]/.test(gap) && gap.length <= 18 && (first || !/^에 |[이가은는에도] /.test(gap))) || (first && /^[^\d.+]{0,60}$/.test(gap) && tied);
  });
  for (const size of sizes) {
    if (SEVERAL_OF.test(wordsBefore(f, size.at, 70)) && summed(after(size, 44))) continue;
    const front = wordsBefore(raw, size.at, 70), each = isEach(size);
    // "3 glasses at breakfast, 2 at lunch, altogether 40 oz".
    const near = direct(size);
    if (!each && !near && [front, wordsBefore(f, size.at, 70)].some((s) => TOTAL.test(s.slice(-26)) || TOGETHER.test(s))) continue;
    const holds = !each && (VESSEL[0].test(front) || VESSEL[1].test(after(size)) || VESSEL[2].test(front));
    if (near) taken.add(near);
    const named = !near && !each && !holds && counts.some((c) => {
      if (c.value <= 1 || taken.has(c) || (c.unit !== "count" && c.unit !== "cups")) return false;
      // Its own word is no second one.
      const own = c.at + c.text.length + (c.unit ? 0 : 1 + nounsOf(f, c)[0].length), rest = f.slice(0, c.at) + ".".repeat(own - c.at) + f.slice(own), near = `${wordsBefore(rest, size.at, 26).replace(/^.*[.;。]/, "")} ${rest.slice(size.at + size.text.length, size.at + size.text.length + 18)}`;
      return nounsOf(f, c).some((n) => n.length > 1 && /[a-zа-я]|[가-힣]{2}/.test(n) && wordsOf(near).some((w) => alike(n, w)));
    });
    if (!near && !each && !holds && !named) continue;
    // "The packet is 1,560 mg, and I ate two packets."
    const nouns = [...(holds && /컵|잔|머그/.test(front.slice(-14) + after(size, 8)) ? ["컵", "잔"] : []), ...(each && /[每一1] ?[個个](?![人月小鐘星禮])[^\d,，.。;；]{0,12}$/.test(front) ? ["個"] : []), ...(each ? wordsOf(`${/[^.;。]{0,40}$/.exec(front)?.[0]} ${/^[^.,;。，]{0,34}/.exec(after(size))?.[0]}`) : []), ...(named ? wordsOf(`${front.slice(-26)} ${after(size, 18)}`) : []), ...(holds ? wordsOf(`${VESSEL[0].exec(front)?.[0] ?? ""} ${VESSEL[1].exec(after(size))?.[0] ?? ""} ${VESSEL[2].exec(front)?.[0] ?? ""}`) : []), ...(near ? [...nounsOf(f, near), ...wordsOf(/^[ -]?[^\s.,;。，]+/.exec(after(size))?.[0])] : [])];
    sets.set(size, { mine: near ? [near] : [], nouns, each });
  }
  const sentence = (/** @type {Placed} */ a) => /** @type {[number, number]} */ ([Math.max(0, ...[". ", "? ", "。", "；", "; "].map((c) => f.lastIndexOf(c, a.at) + 1)), a.at + a.text.length + Math.max(0, after(a, 60).search(/[.?!。？！;；]|$/))]);
  // What is counted somewhere else in the message: of the same noun, or of none and then of the size before it.
  for (const count of counts.filter((c) => !taken.has(c) && !(c.value === 1 && BEGUN.test(wordsBefore(f, c.at, 16))))) {
    const nouns = nounsOf(f, count), again = OVER_AGAIN.test(count.text) || /^twice|^дважды|^трижды/.test(count.text);
    // The one in "one slice has 600 mg" is no count.
    if (sizes.some((s) => sets.get(s)?.each && count.value === 1 && !between(f, s, count).match(/[.;。,，]/) && between(f, s, count).length < (count.at < s.at ? 24 : 7) && !MEAL.test(between(f, s, count)) && !ATE.test(after(count, 10)) && !MORE.test(` ${f.slice(Math.max(sentence(count)[0], count.at - 10), count.at)} `))) continue;
    // "라면 하나, 1,790mg. 김치 한 접시도": the plate is of something else.
    const own = /([가-힣]{2,}) $/.exec(wordsBefore(f, count.at, 12))?.[1], isFood = (/** @type {string} */ t) => [FOODS, DRINKS].some((re) => t.search(re) >= 0), other = (/** @type {Placed} */ s) => !!own && s.at < count.at && isFood(`${own} `) && isFood(wordsBefore(f, s.at, 60)) && !wordsBefore(f, s.at, 60).includes(own);
    const held = [...sets.keys()].filter((s) => !other(s) && (again ? !!sets.get(s)?.each || REFILLED.test(f) || TOOK.test(f) : sets.get(s)?.nouns.some((n) => nouns.some((noun) => alike(noun, n) && (!/^(?:하나|개당|個)/.test(n) || (noun.startsWith(n) && (n !== "個" || /^個(?:$|[在了,和跟還也就都又再而，。])/.test(noun) || !!sets.get(s)?.nouns.some((o) => o !== n && noun[1] === o[0]))) || (n !== "個" && !/^(?:명|년|사람|마리|층|호|살|세|번|분|인)/.test(noun) && TOOK.test(f.slice(...sentence(count))))))) ));
    const bare = !held.length && !again && (count.unit === null || count.unit === "count") && (BARE_AFTER.test(after(count)) || (/^[를을]? ?(?:더(?![가-힣])|마[셨시]|먹[었고]|비[웠우]|땄)/.test(after(count)) && /(?:[가-힣](?:고|서|는데)|또|다시|나중에|있다가|[,.]) ?$/.test(f.slice(Math.max(0, count.at - 6), count.at))) || (/^ ?개/.test(after(count)) && nouns[0].startsWith("개"))) && (count.value !== 1 || (/[,，、] ?$/.test(f.slice(Math.max(0, count.at - 2), count.at)) && counts.some((c) => c.at < count.at && count.at - c.at < 60)) || MORE.test(` ${wordsBefore(f, count.at, 12)} ${count.text} `) || /^(?:another|otr[oa])/.test(count.text) || MEAL.test(wordsBefore(f, count.at, 18)) || MEAL.test(after(count, 14)));
    const size = held.findLast((s) => s.at < count.at) ?? held[0] ?? (bare ? [...sets.keys()].findLast((s) => s.at < count.at) ?? (sets.size === 1 ? [...sets.keys()][0] : undefined) : undefined);
    if (!size) continue;
    sets.get(size)?.mine.push(count);
    // One bottle has 800 mL and 200 mg in it. And of a small one and a big one nobody says which.
    for (const other of held) if (other !== size && !quotes(f, other.at, other.at + other.text.length) && !AGAINST.test(wordsBefore(f, other.at, 8))) { if (measures(other.unit ?? "") !== measures(size.unit ?? "")) sets.get(other)?.mine.push(count); else if (Math.abs((convert(other.value, other.unit ?? "", size.unit ?? "") ?? size.value) / size.value - 1) > 0.05) size.each = true; }
  }
  for (const [size, { mine, each }] of sets) {
    mine.sort((a, b) => a.at - b.at);
    // "Three big glasses and a tea, roughly 1.2 liters": no glass holds that much, so it is what they came to.
    const lastOne = mine.findLast((c) => c.at < size.at), upTo = lastOne ? f.slice(lastOne.at + lastOne.text.length, size.at) : "";
    if (!each && lastOne && mine.reduce((all, c) => all + c.value, 0) > 1 && (convert(size.value, size.unit ?? "", "L") ?? 0) >= 0.6 && /[,，、(]/.test(upTo) && ROUGHLY.test(upTo.slice(upTo.search(/[,，、(]/)))) continue;
    // "The small bottle is 300 ml and the big one 900 ml. I drank 3 bottles."
    if (!ATE.test(f.slice(...sentence(size))) && sizes.some((o) => o !== size && mine.some((c) => c.value > 1 && c.at > o.at) && !sets.get(o)?.mine.some((c) => c.value !== 1) && measures(o.unit ?? "") === measures(size.unit ?? "") && (convert(o.value, o.unit ?? "", size.unit ?? "") ?? 0) > size.value * 1.05 && o.at >= sentence(size)[0] && o.at < sentence(size)[1])) size.each = true;
    const sum = (/** @type {Placed[]} */ list) => list.reduce((all, c) => all + c.value, 0);
    /** The same count again, in another sentence. @param {Placed} a @param {Placed} b */
    const echo = (a, b) => a.value === b.value && /[.;?!。？！]/.test(f.slice(a.at, b.at)) && !MORE.test(` ${f.slice(a.at + a.text.length, b.at)} ${b.text} `) && !MEAL.test(f.slice(a.at, b.at + b.text.length + 14));
    /** "Are two bottles too much?" @param {Placed} c */
    const asksOnly = (c) => { const said = f.slice(...sentence(c)); return /[?？]/.test(f.slice(sentence(c)[1], sentence(c)[1] + 1)) && !ATE.test(said); };
    // "Four of them: two in the morning, two at night", and the same count said twice.
    const near = (/** @type {Placed} */ c) => f.slice(Math.max(0, c.at - 16), c.at + c.text.length + 12), whole = mine.length > 2 ? mine[mine.length - 1] : null;
    const asList = !!whole && mine[0].value === sum(mine.slice(1)), firstIsAll = asList && !MEAL.test(near(mine[0])) && (TOTAL.test(near(mine[0])) || (LIST_OF.test(f.slice(mine[0].at + mine[0].text.length, mine[1].at)) && !/[)）]/.test(f.slice(mine[0].at, mine[1].at))));
    const used = firstIsAll ? mine.slice(0, 1) : whole?.value === sum(mine.slice(0, -1)) && whole && (TOTAL.test(near(whole)) || SO.test(near(whole))) ? mine.slice(-1) : mine.filter((c, i) => i === 0 || !echo(mine[i - 1], c) || !asksOnly(c));
    // "One 500 ml bottle, three times": the bottle is the one that was drunk three times, unless it was filled again.
    if (used.length === 2 && used[0].value === 1 && used[0].at < size.at && OVER_AGAIN.test(used[1].text) && !MORE.test(` ${between(f, size, used[1])}`) && !FILLED_AGAIN.test(f)) used.shift();
    // The same count in another sentence, or a first one as large as all the others: it may be one more helping, and it may be said twice.
    const fewest = firstIsAll || used.length < 2 ? used : asList ? used.slice(0, 1) : used.filter((c, i) => i === 0 || !echo(used[i - 1], c));
    for (const count of mine) {
      // Cups are a drink as well.
      if (count.unit === "cups" && size.unit === "mg") { count.counts = true; continue; }
      const at = amounts.indexOf(count); if (at >= 0) amounts.splice(at, 1); settled(loose, count.at); settled(few, count.at);
    }
    if (!used.length) { if (each || (REFILLED.test(f) && TOOK.test(f))) size.each = true; continue; }
    // "A 20 oz bottle at breakfast and another at lunch": the first is one as well. With no "another" it may be.
    const lone = !each && !mine.some((c) => c.at < size.at) && !OVER_AGAIN.test(used[0].text), article = /(?:^|[^\p{L}])(?:an?|una?|một|eine?) (?:\p{L}+ (?:de |of )?)?$/iu.test(wordsBefore(raw, size.at, 24)), drunk = ATE.test(f.slice(sentence(size)[0], Math.max(size.at, Math.min(cuts.find((c) => c.at >= size.at + size.text.length)?.end ?? f.length, used[0].at > size.at ? used[0].at : f.length)))), more = MORE.test(` ${f.slice(Math.max(0, used[0].at - 6), used[0].at)} ${used[0].value < 1 ? "" : `${used[0].text} ${after(used[0], 8).replace(/[.?!。？！].*$/, "")}`} `);
    // 두유 190ml 하나 더: the one right behind it is that carton, and there is no other.
    const beside = used[0].at > size.at && /^(?:짜리|들이)?[을를]? ?(?:(?![가-힣]*(?:고|서|는데|지만) )[가-힣]{1,6} )?$/.test(between(f, size, used[0]));
    const first = lone && !beside && more && (article || drunk) ? 1 : 0, perhaps = lone && !first && (article || drunk) && MEAL.test(f.slice(Math.max(0, used[0].at - 14), used[0].at + used[0].text.length + 14)) ? 1 : 0;
    /** Filled again so many times, and nobody counts the first time. */
    const topped = !each && !first && !perhaps && !(beside && !OVER_AGAIN.test(used[0].text)) && !mine.some((c) => c !== used[0] && c.value === 1 && c.at < used[0].at) && FILLED_AGAIN.test(f.slice(Math.max(sentence(used[0])[0], used[0].at - 34), used[0].at + used[0].text.length + 18)) ? 1 : 0;
    const most = sum(used) + first + perhaps + topped, least = fewest.reduce((all, c) => all + (c.low ?? c.value), first + (topped && FINISHED.test(f) ? 1 : 0));
    if (most !== 1) size.pack = size.at + 1;
    // "6 glasses, times 250 ml, is 1.5 liters": the next number is what it comes to.
    if (most > 1 && used[0].at < size.at && TIMES_IT.test(between(f, used[0], size))) for (const a of amounts.filter((a) => a.at > size.at && !a.aside && between(f, size, a).length < 40).slice(0, 1)) if (Math.abs((convert(a.value, a.unit ?? "", size.unit ?? "") ?? 0) / (size.value * most) - 1) < 0.04) a.again = true;
    if (most < 1) { size.whole = size.value; size.value = round(size.value * most); continue; }
    // Two and a half servings are two and a half times as much; between three and four, the fourth is open.
    const one = { ...size };
    for (let n = 1; n < most; n++) amounts.push({ ...one, value: round(one.value * Math.min(1, most - n)), ...(n >= least && { low: 0 }), copy: true });
  }
}

const BESIDE = /다 먹|全吃|吃完|\ball of it\b|\btoda\b|\bhet\b|съел [^\d]{0,6}(?:все|весь|целик)|\balso\b|\bplus\b|\btoo\b|\bwith\b|\btambien\b|\bademas\b|그리고|이랑|[가-힣]랑 |하고 |[還还]有|另外|\bcung\b|также|тоже|еще/;
/** All of it, and then how much that was: right before the number. */
const ALL_OF_IT = /(?:다 먹(?:었[가-힣]*|은|어)|全[吃喝][了完掉]*|[吃喝]完了?|\ball of it|\btoda|\btodo|\bhet(?: ca)?|съел[аи]? [^\d]{0,6}(?:все|весь|целиком))[ ,，、:：(–—-]*(?:the |all |ca |los |las |было )?$/;
const PER_FRONT = /(?:\bper|\bin|\bevery|\beach|\bpor(?: cada)?|\bcada|\ben|\btrong|\bmoi|\bcho|(?<![а-я])(?:на|в)(?: каждые)?|\/|每) ?$/, PER_BACK = /^ ?(?:당|마다|에|기준)/, PER_HAS = /\bhas\b|contain|\btienen?\b|\btraen?\b|contien|含|содерж/;
/** "Per ounce", with no number. Folded text. */
const PER_OUNCE = /(?<=\d ?(?:mg|мг|мг натрия|밀리그램|毫克)[^\d.;]{0,24})(?:\bper|\ban|\bpor|\bla|\bcada|\bmoi|(?<![а-я])на|\/|每) ?(?:ounce|oz|onza|унци[юя]|盎司|온스)(?![a-zа-я])/;
/** Words that make it a rate, whatever the size is. "In 300 g" may be all of it. */
const RATE_FRONT = /(?:\bper|\bevery|\beach|\bpor(?: cada)?|\bcada|\bmoi|(?<![а-я])на(?: каждые)?|\/|每) ?$/, RATE_BACK = /^ ?(?:당|마다|기준)/;
const NEXT_FOOD = /(?:(?<![a-zа-я])(?:with|and|plus|con|y|va|voi|cung|и|с|плюс)|하고|이랑|(?<=[가-힣])[랑과와]|그리고|[和跟加與]|還有) ?$/;
/** One helping of it, as a label tells. */
const HELPING = /\bservings?\b|\bportions?\b|\bporcion(?:es)?\b|\braciones?\b|\bracion\b|\d ?회(?!의)|인분|제공량|每份|一份|khau phan|порци/;
/** Sodium itself: in milligrams, or a few grams that are called so. Nobody eats 20 grams of it. @param {Placed} a */
const isSalt = (a) => a.unit === "mg" || (a.unit === "g" && a.value <= 20 && !!a.whose?.some((id) => id === "sodium" || id === "salt"));
/** "520 mg in 100 g", and they ate 150 g of it; "300 mg per 100 ml", and they drank 800 of it. And what the food weighs is no sodium: "the soup is 400 g and has 890 mg". Changes the list. @param {string} f @param {Placed[]} amounts */
function shares(f, amounts) {
  /** "520 mg in 100 g", 100그램당 520, 每100克含520毫克. "I ate 100 g with 2,400 mg" is no rate. @param {Placed} per @param {Placed} size */
  const rate = (per, size) => { const front = wordsBefore(f, per.at, 14), end = per.at + per.text.length; return PER_FRONT.test(front) || PER_BACK.test(f.slice(end, end + 6)) || (!DRANK.test(front) && !/\bate\b|\bhad\b|\bcomi|\ban\b|съе/.test(front) && PER_HAS.test(between(f, size, per))); };
  /** How far a size is from an amount of sodium: past a comma, or past the word for eating it, is farther. @param {Placed} a @param {Placed} s */
  const apart = (a, s) => { const gap = between(f, s, a); return gap.length + (/[,，、:：]| (?:and|y|e|va|и|а) /.test(gap) ? 20 : 0) + (ATE.test(gap) ? 20 : 0); };
  /** The sodium that stands beside a size, the nearest one. @param {Placed} a */
  const beside = (a) => amounts.filter((s) => s !== a && isSalt(s) && between(f, s, a).length < 26 && !/[.;。]/.test(between(f, s, a))).sort((x, y) => apart(a, x) - apart(a, y))[0];
  /** In grams, or in milliliters. An ounce beside grams is weighed. @param {Placed} a @param {boolean} wet */
  const much = (a, wet) => (wet ? convert(a.value, a.unit ?? "", "mL") : a.unit === "oz" ? a.value * 28.35 : a.unit === "g" || a.unit === "kg" || a.unit === "lb" ? convert(a.value, a.unit, "g") : null);
  const ounce = PER_OUNCE.exec(f), label = amounts.filter((a) => !a.aside && !isSalt(a) && ((a.unit === "g" && a.value >= 5) || (a.unit === "mL" && a.value >= 50 && a.value <= 500) || (a.unit === "oz" && a.value <= 12)));
  if (ounce) label.push(/** @type {Placed} */ ({ value: 1, unit: "oz", text: ounce[0], at: ounce.index, each: true }));
  // A label tells it for 100 most of the time.
  for (const per of label.sort((a, b) => Number(b.value === 100) - Number(a.value === 100) || a.at - b.at)) {
    if (per.aside) continue;
    const size = beside(per), virtual = !amounts.includes(per), wet = per.unit === "mL" || (per.unit === "oz" && !virtual && !amounts.some((a) => a.unit === "g") && /broth|soup|juice|drink|milk|fluid|\bfl\b|caldo|sopa|jugo/.test(f));
    if (!size || size.pack === size.at + 1 || (!virtual && !rate(per, size))) continue;
    const end = per.at + per.text.length, front = wordsBefore(f, per.at, 14), plainly = virtual || (per.unit === "g" && per.value === 100) || RATE_FRONT.test(front) || RATE_BACK.test(f.slice(end, end + 6));
    const eaten = amounts.filter((a) => a !== per && !a.aside && !isSalt(a) && (much(a, wet) ?? 0) > 0 && (beside(a) ?? size) === size && !(a.value === per.value && a.unit === per.unit && rate(a, size)));
    // "900 mg in 300 g of noodles": that is all of it.
    if (!plainly && eaten.length !== 1) continue;
    // "200 g of chicken, and 100 g of ham with 1,200 mg": the ham is one more thing on the plate.
    if (NEXT_FOOD.test(front) && eaten.some((a) => a.at < per.at)) continue;
    per.aside = "share"; per.clear = true; delete per.each;
    // "2,500 mg in 100 g of jerky, and I also had 10 g of almonds": that is another food.
    if (eaten.length === 1 && ((eaten[0].at > per.at && BESIDE.test(between(f, per, eaten[0])) && !(ALL_OF_IT.test(between(f, per, eaten[0])) && !/另外|[還还]有|\balso\b|\bplus\b/.test(between(f, per, eaten[0])) && (much(eaten[0], wet) ?? 0) >= (much(per, wet) ?? 0))) || /^ ?도(?![가-힣])/.test(f.slice(eaten[0].at + eaten[0].text.length)))) continue;
    if (eaten.length === 1 && /(?:more than|over|mas de|hon|больше|более|тяжелее|超過|大於) ?$|^ ?(?:이|가|보다)? ?(?:넘|초과|이상)/.test(`${wordsBefore(f, eaten[0].at, 14)}`) || eaten.length === 1 && /^ ?(?:g|그램)?(?:이|가|보다)? ?(?:넘|초과|이상)/.test(f.slice(eaten[0].at + eaten[0].text.length))) { eaten[0].aside = "share"; eaten[0].clear = true; size.each = true; continue; }
    if (eaten.length === 1) {
      size.whole ??= size.value; size.value = round((size.value * /** @type {number} */ (much(eaten[0], wet))) / /** @type {number} */ (much(per, wet))); size.pack = size.at + 1; delete size.each;
      // What was drunk of it still counts as a drink.
      if (!wet) { eaten[0].aside = "share"; eaten[0].clear = true; }
    } else if (!DRANK.test(front) && !(size.pack && HELPING.test(f))) size.each = true;
  }
  /** "10 g of almonds", 아몬드 10g, 10克花生. @param {Placed} a */
  const named = (a) => { const back = f.slice(a.at + a.text.length, a.at + a.text.length + 24), front = wordsBefore(f, a.at, 12); return /^ ?(?:of|de) (?!(?:sodium|salt|sodio|sal|natri|muoi)\b)[a-z]{3,}/.test(back) || (/^ ?(?=[가-힣一-龥а-я])(?!소금|나트륨|염분|鹽|鈉|сол|натри)/.test(back) && back.search(FOODS) >= 0 && back.search(FOODS) < 2) || [...`${front} `.matchAll(FOODS)].some((m) => !/^(?:소금|나트륨|염분|salt|sal|sodium|sodio|鹽|鈉|сол|натри|muoi|natri)/.test(m[0]) && /^[을를은는이가도]? *$/.test(front.slice(m.index + m[0].length))); };
  const foods = amounts.filter((a) => a.unit === "g" && !a.aside && (a.value > 20 || (a.value >= 5 && named(a)))), salts = amounts.filter((a) => isSalt(a) && !a.aside);
  for (const a of foods) if (salts.length || !a.whose?.some((id) => id === "sodium" || id === "salt")) a.food = true;
  // "The bag is 200 g, a serving is 25 g with 400 mg": nobody says how much of it that makes.
  if (salts.length && foods.length > salts.length && HELPING.test(f) && !TOTAL.test(f)) for (const a of salts) a.each = true;
}

/** An amount that was told by another one: the same again, twice that, half of that. Folded text. @type {[number, RegExp][]} */
const AS_MUCH = [
  [1.5, /\bone and a half times (?:that|as much|the amount|what)\b|\bhalf again as much\b|\b(?:una )?vez y media\b|(?:한|1) ?배 ?반|1\.5 ?배|一倍半|1\.5倍|\bgap (?:ruoi|(?:mot|1) (?:ruoi|phay nam))\b|в полтора раза больше/g],
  [3, /\b(?:three times|triple|thrice) (?:that|as much|the amount|what)\b|\bel triple\b|(?:그 ?)?세 ?배|三倍|\bgap ba\b|втрое больше|в три раза больше/g],
  [2, /\b(?:twice|double) (?:that|as much|the amount|what)\b|\bel doble\b|(?:그 ?)?(?:두|2) ?배|곱절|갑절|[兩二2]倍(?!半)|多一倍|[雙加]倍|\bgap (?:doi|hai)\b|вдвое больше|в два раза больше|двойн[а-я]+ (?:порци|количеств|объем)[а-я]*/g],
  [0.5, /\bhalf (?:of )?(?:that|as much|the amount|what)\b(?! again)|\b(?:la )?mitad de (?:eso|esa cantidad|lo (?:mismo|anterior|del|que))\b|(?:그(?:거|것)?의?|점심의?|아침의?|저녁의?) ?(?:절반|반)(?=만|을|만큼|정도|쯤| |[.,]|$)|(?:那個?|早上|早餐|中午|午餐|晚上|晚餐|剛才|前面)的?一半|一半的?量|\bnua (?:chung|so|luong) (?:do|ay|nay)\b|вдвое меньше|в два раза меньше|половин[ауы] (?:от )?(?:этого|того)(?![а-я])/g],
  [0.75, /\bthree quarters of (?:it|that|(?:the |my |his |her )?(?:breakfast|lunch|dinner|supper|first one|morning)(?:'s)?)\b|\btres cuart(?:os|as partes) de(?: |l )(?:es[aeo]|(?:l )?(?:el )?(?:desayuno|almuerzo)|la (?:cena|comida|manana))\b|(?:그(?:거|것)?|아침|점심|저녁|오전|앞)의? ?(?:4분의 ?3|사분의 ?삼|3\/4)|(?:那個?|早餐|午餐|晚餐|早上|中午|剛才)的?(?:四分之三|3\/4)|\b3\/4 ?(?:bua |hoi |luc |cua )*(?:sang|trua|toi|do|ay)\b|три четверти (?:от )?(?:этого|того|завтрака|обеда|ужина|утренн[а-я]+)(?![а-я])/g],
  [0.25, /\b(?:a|one) quarter of (?:it|that|(?:the |my |his |her )?(?:breakfast|lunch|dinner|supper|first one|morning)(?:'s)?)\b|\bun cuarto de(?: |l )(?:es[aeo]|(?:l )?(?:el )?(?:desayuno|almuerzo)|la (?:cena|comida|manana))\b|(?:그(?:거|것)?|아침|점심|저녁|오전|앞)의? ?(?:4분의 ?1|사분의 ?일|1\/4)|(?:那個?|早餐|午餐|晚餐|早上|中午|剛才)的?(?:四分之一|1\/4)|\b1\/4 ?(?:bua |hoi |luc |cua )*(?:sang|trua|toi|do|ay)\b|(?<!три )четверть (?:от )?(?:этого|того|завтрака|обеда|ужина|утренн[а-я]+)(?![а-я])/g],
  [0.334, /\ba third of that\b|\bun tercio de eso\b|그(?:거|것)?의? ?(?:3분의 ?1|삼분의 ?일)|那個?的?三分之一|\bmot phan ba (?:chung|so|luong)? ?(?:do|ay)\b|треть (?:от )?(?:этого|того)(?![а-я])/g],
  [1, new RegExp([/\b(?:the |an? )?(?:very |exact )?(?:same|equal|identical|similar) (?:exact )?(?:amount|quantity|volume|number|portion|helping|serving|again)s?\b|\bsame again\b|\b(?:just |exactly |about )?as much (?:again|(?:plain |cold |iced |hot )?(?:water|tea|juice|milk|coffee|soda|soup|broth))\b|\bthe same (?:for|at|with|in the|later|tonight|after)\b|\bthat much (?:again|more)\b|\bditto\b|\b(?:as much|the same) as (?:i had )?(?:(?:at|for|in the) )?(?:lunch|breakfast|noon|dinner|supper|this morning|before|the first|earlier)\b/,
    /\botro tanto\b|\b(?:igual|lo mismo|tanto|tant[oa]s?) (?:que|como) (?:(?:en|a|al|por|de|del) )?(?:el |la )?(?:almuerzo|desayuno|mediodia|manana|comida|cena|antes)\b|\b(?:la |una )?(?:misma|igual|identica) cantidad\b|(?<!\b(?:es|da|era|seria|sera) )\blo mismo\b(?! (?:que|si|da|de siempre)\b)|\b(?:otr[oa]|una?)(?: [a-z]+)? igual(?:ita|ito)?\b(?! (?:que|de)\b)|\bigual (?:de (?:agua|jugo|te|leche|cafe|caldo)|en la (?:noche|tarde|cena)|por la (?:noche|tarde))\b/,
    /(?:점심|아침|저녁|낮|오전|오후|아까|처음)(?: ?때)?(?:만큼|(?:이?랑|하고|[와과]) ?(?:똑)?같(?:은|이))|(?:똑)?같은 ?(?:양|만큼|용량|분량)|동일한 ?(?:양|용량)|똑같이|그만큼(?=[^.?!]{0,8}(?:또|더|마|먹|있|했|나))/,
    /[跟和與同](?:早上|早餐|中午|午餐|下午|晚上|晚餐|剛才|剛剛|第一[杯瓶碗次])(?:那[杯瓶碗份盒包])?的?(?:一樣|相同|差不多)多?|(?:同樣|一樣|相同|同等)(?:多|的?份?量|的?分量|的[一這]?[杯瓶碗份盒包個罐條片塊盤鍋])|等量|也(?:是|都)?(?:同樣|一樣|相同)/,
    /\b(?:bang|nhu|giong) (?:(?:hoi|luc|bua|buoi) (?:sang|trua|chieu|toi|nay|dau)|sang|trua|chieu)\b(?! nay)|\by (?:het|chang|nhu (?:vay|the|cu))\b|\bbang (?:chung|ngan|tung) (?:ay|do|nay|kia)\b|\bcung (?:mot )?luong\b|\bluong (?:tuong tu|nhu (?:vay|the))\b|\bcung (?:y )?(?:nhu )?(?:vay|the)\b(?! (?:co|thi|la|duoc|hay))|\b(?:chung|tung|ngan) (?:ay|do) nua\b|\bnhu (?:vay|the) nua\b/,
    /столько же|сколько и (?:в |на |за )?(?:обед|завтрак|утром|ужин|днем)[а-я]*|так(?:ое|ой|ую|ого|им|ая) же (?:количеств|объем|порци)[а-я]*|(?<![а-я])то же самое|(?:тот|того) же объем[а]?|аналогичн[а-я]+ (?:количеств|объем|порци)[а-я]*/].map((re) => re.source).join("|"), "g")],
];
/** A bit more than the paper allows, and nobody says how much in all: "one day longer than it says". Folded text. */
export const PAST_IT = /(?<!\b(?:no|not|never) |n't )(?:longer|more|later|higher|hotter|closer) than (?:the |what the |my |that |its |your )?(?:\d+[- ][a-z]+[- ])?(?:limit|sheet|paper|page|max[a-z]*|(?<!sw)allowed|line)|(?<!\b(?:less|lower|shorter|fewer|smaller|cooler|colder|farther|further|under|(?:no|not|never) more|n't more)(?: [a-z]+){0,3} )than (?:it|the (?:sheet|paper|line)) (?:says|allows)|\bmas (?:de lo )?que (?:dice|permite|el limite|la hoja|marca)|\bmas alla del limite|(?:한도|제한|기준|기한|적힌|종이)[^.,?!\d]{0,16}보다[^.?!]{0,14}(?:더(?! ?(?:적|낮|짧|덜|작))|넘|오래|길)|比[^。，,.]{0,8}(?:單子|規定|上限|限|紙)[^。，,.]{0,10}(?:(?<![少低短小][得了很]*)多|久|長)|(?<!\b(?:it|thap|ngan|nho|khong|chua) )\bhon (?:muc|gioi han|quy dinh|thoi han|trong giay|to giay|so ngay (?:ghi|cho phep))|(?<!не )(?:дольше|больше|выше),? (?:чем (?:указан|написан|предел|положен|разреш|на лист|в лист|в памятк)|[^.,?!]{0,18}(?:предел|лимит|норм[ыа]|срока))/;
/** Up to the mark already, and nobody says how much that is: 已經達到單子寫的上限. What comes behind it goes over. */
export const AT_LIMIT = /\b(?:reached|hit|got to|made it to|used up|maxed out|(?:right |exactly |already )at|(?:right |all the way )up to) (?:exactly |just |my |the |its |that |full |whole |very )*(?:[a-z]+ )?(?:limit|max[a-z]*|cap|allowance)\b|\b(?:llegue|alcanc[a-z]+|cumpl[a-z]+|llego|llegado|complete)\b[^.?!,\d]{0,18}(?:limite|maximo|tope)|(?:한도|제한|기준|최대치?|상한|기한)(?:까지|를|에|을|만큼|치)? ?(?:이미|벌써|딱|꽉|다|정확히)? ?(?:채[웠우]|도달|찼|됐는데|마셨|먹었|썼|지났)|(?:達到|到了?|滿了?|用完|用掉|喝到|吃到)[^，。,.\d?？]{0,10}(?:上限|極限|限度|期限|標準)|\b(?:dung|den|cham|dat|het)\b[^.?!,\d]{0,14}(?:gioi han|toi da|thoi han)|(?:достиг|дош[ел]|исчерпа|выбра|ровно)[а-я]*[^.?!,\d]{0,16}(?:предел|лимит|максимум|норм|срок)/;
/** As much as on another day, as the paper allows or as somebody else had: that says how much it is, and adds nothing. */
const AS_ELSE = /yesterday|usual|always|normal|every ?day|last (?:time|week|night|month|year)|limit|(?<!sw)allow|\bmax|recommend|doctor|nurse|\bayer\b|siempre|costumbre|todos los dias|la otra vez|limite|permit|medico|enfermer|어제|그제|평소|항상|늘 |매일|보통|저번|지난|한도|제한|의사|간호사|昨|前天|平常|平時|每天|上次|上[週周]|規定|醫|護士|hom qua|hom kia|hang ngay|moi ngay|binh thuong|moi khi|lan truoc|gioi han|cho phep|bac si|y ta|вчера|обычн|всегда|кажд|прошл|норм|лимит|предел|врач|доктор|медсестр/;
/** "700 at noon and 700 at night, the same": when an equal number stands before that one, both have been told, and the words add nothing. @param {string} f @param {number} stop where the number ends @param {number} at @param {number} end of the words */
const toldTwice = (f, stop, at, end) => { const gap = f.slice(stop, at), rest = f.slice(end); return (/^,? ?$/.test(gap) && /^ ?(?:[.!?。！？]|$)/.test(rest)) || (/^ ?$/.test(gap) && /^ ?(?:[,，;；多]|마[셨시]|먹|드[셨시]|섭취)/.test(rest)); };
const A_MEAL = /breakfast|lunch|dinner|supper|desayuno|almuerzo|cena|comida|아침|점심|저녁|早餐|午餐|晚餐|早上|中午|\b(?:sang|trua|toi)\b|завтрак|обед|ужин/;
/** Puts such an amount among the others, each as large as the last one of food, drink or time before it. Changes the lists.
 * @param {string} f @param {Placed[]} amounts @param {Lasting[]} spans @param {(at: number, end: number, full?: boolean) => [number, number]} around @returns {{ item: Placed | Lasting, like: Placed | Lasting }[]} */
function asMuch(f, amounts, spans, around) {
  const NEXT_DAY_TOO = /\btomorrow\b|(?<!\b(?:la|esta|por la|de la|en la) )\bmanana\b|내일|明天|\b(?:ngay )?mai\b|(?<![а-я])завтра(?!к)/;
  /** @type {{ item: Placed | Lasting, like: Placed | Lasting }[]} */ const made = [];
  // In the order they stand: "twice that at noon, and three times the noon at night".
  for (const { times, m } of AS_MUCH.flatMap(([times, re], rank) => [...f.matchAll(re)].map((m) => ({ times, m, rank }))).sort((a, b) => a.m.index - b.m.index || a.rank - b.rank)) {
    const at = m.index, end = at + m[0].length, [from, to] = around(at, end), on = (/** @type {{ at: number, text: string }} */ a) => a.at < end && a.at + a.text.length > at;
    if (NEXT_DAY_TOO.test(f.slice(from, to)) && !/\b(?:today|hoy|hom nay)\b|오늘|今天|сегодня/.test(f.slice(from, to))) continue;
    if (made.some(({ item }) => on(item)) || AS_ELSE.test(f.slice(from, /^,? ?(?:as|que|como|сколько|как|чем|nhu) /.test(f.slice(to)) ? around(to + 2, to + 3)[1] : to))) continue;
    const food = amounts.filter((a) => !on(a) && !a.aside && ["drink", "label"].includes(sortOf(a.unit))), time = spans.filter((s) => !s.day && !s.aside && !on(s));
    // "A quarter of breakfast", after breakfast and lunch: which of the numbers that was nobody has to guess, so it is left to the second count.
    if (A_MEAL.test(m[0]) && food.filter((a) => a.at + a.text.length <= at).length > 1) continue;
    const like = /** @type {Placed | Lasting | undefined} */ (food.findLast((a) => a.at + a.text.length <= at) ?? (food.length ? undefined : time.findLast((s) => s.at + s.text.length <= at)));
    // "The same size, 500 ml", "two more of the same": that clause has a number of its own.
    if (!like || amounts.some((a) => a !== like && !on(a) && a.at >= from && a.at < to) || ("n" in like && time.some((s) => s !== like && s.at >= from && s.at < to))) continue;
    if (times === 1 && "value" in like && toldTwice(f, like.at + like.text.length, at, end) && food.some((a) => a.at < like.at && a.value === like.value && a.unit === like.unit)) continue;
    for (const a of amounts.filter(on)) amounts.splice(amounts.indexOf(a), 1);
    const shade = { text: m[0], at, same: true, ...(like.whose && { whose: like.whose }), ...(like.low !== undefined && { low: round(like.low * times) }) };
    if ("n" in like) { const item = { n: round(like.n * times), unit: like.unit, end, ...shade }; spans.push(item); spans.sort((a, b) => a.at - b.at); made.push({ item, like }); }
    else { const item = { value: round(like.value * times), unit: like.unit, ...shade }; amounts.push(item); amounts.sort((a, b) => a.at - b.at); made.push({ item, like }); }
  }
  return made;
}

/** So far at each step. */
const A_STEP = /(?:steps?|paces?|strides?) (?:of|are|is|at)\b|\b(?:each|per|every|one|a|my) (?:step|pace|stride)\b|\beach\b|보폭|걸음(?:에|당|이|마다)|씩|步幅|[一每]步|\bpasos? de(?! (?:l[ao]s?|mi|su|nuestr[ao])\b)|\bcada paso\b|\bcada uno\b|\b(?:moi|mot) buoc\b|\bbuoc (?:dai|khoang)\b|шаг[а-я]* по|шаг[а-я]* (?:метр|\d)|длин[а-я]* шага|кажд/;
/** How big a thing is, not how far a step goes. */
const WIDE = /\bwide|\btall|\bhigh|\blong\b|across|\bancho|\balto|\blargo|(?<!보)폭|너비|높이|길이|[寬宽高長长]|\brong\b|\bcao\b|\bdai\b|ширин|высот|длин/;
/** "Twelve steps of 70 cm": that far. Changes the list. @param {string} f @param {Placed[]} amounts */
function strides(f, amounts) {
  const paces = amounts.find((a) => a.unit === "feet" && a.text.search(PACE_WORD) > 0), size = paces && amounts.find((a) => a !== paces && a.unit && measures(a.unit) === "length" && (convert(a.value, a.unit, "cm") ?? 0) < 130 && between(f, a, paces).length < 24 && !/[.;?!。？！]/.test(between(f, a, paces)) && !WIDE.test(f.slice(Math.max(0, a.at - 8), a.at + a.text.length + 14)) && A_STEP.test(f.slice(Math.max(0, Math.min(a.at, paces.at) - 14), Math.max(a.at + a.text.length, paces.at + paces.text.length) + 12)));
  if (paces && size) { Object.assign(paces, { value: round((/** @type {number} */ (convert(size.value, size.unit ?? "cm", "feet")) * paces.value) / PACE), whole: paces.value }); delete paces.low; size.aside = "share"; size.clear = true; }
}

/** Who a clause is about. Somebody whose numbers are never on this sheet, one of the family, who may be the one it was printed for, and the person who types. */
const VOICES = /** @type {[string, RegExp][]} */ ([
  ["other", lexicon(`neighbor* neighbour* people_next_door guy_next_door lady_next_door upstairs_guy upstairs_lady upstairs_people coworker* co-worker* colleague* roommate* landlord* tenant* brother-in-law* sister-in-law* brother_in_law* sister_in_law* grandson* granddaughter* grandkid* grandchild* some_guy a_guy a_lady my_boss vecin* de_al_lado cuñad* nieto* nieta* compañer* inquilin*
    이웃 옆집 앞집 윗집 아랫집 위층_사 위층은 위층_분 아래층_사 아래층은 손자 손녀 손주 동료 처남 시누이 매형 형부 鄰居 隔壁 樓上的 樓上那 樓上鄰 樓上說 樓上住 樓下的 樓下鄰 樓下那 同事 孫子 孫女 姐夫 妹夫 房東
    hàng_xóm đồng_nghiệp cháu_nội cháu_ngoại cháu_nó anh_rể em_rể chị_dâu em_dâu сосед* коллег* внук* внуч* зять* шурин* невестк* золовк* девер*`)],
  ["kin", lexicon(`husband* wife* my_son* our_son* his_son* her_son* the_son son's daughter* mom* mum* mother* dad* father* sister* brother* friend* uncle* aunt* cousin* grandma* grandpa* grandmother* grandfather* my_kid my_kids niece* nephew* marido espos* hijo* hija* mama mamá papá mi_papa tu_papa su_papa my_papa madre padre herman* amig* abuel* tío tía suegr* sobrin* primo prima
    남편 아내 아들 딸 엄마 아빠 어머니 아버지 친구 언니 오빠 누나 동생 이모 고모 삼촌 사촌 할머니 할아버지 장모 장인 조카 우리_애 큰애 작은애 막내 丈夫 先生 太太 老公 老婆 兒子 女兒 媽 爸 朋友 姐 妹 哥 弟 阿姨 叔叔 舅舅 奶奶 爺爺 外婆 阿公 阿嬤 婆婆 公公
    chồng vợ ông_xã bà_xã con_trai con_gái thằng_con bà_ngoại bà_nội ông_ngoại ông_nội dì chú cậu anh_trai em_trai em_gái chị_gái chị_tôi anh_tôi mẹ bố má bạn_tôi муж* жен[аеуы]* мам* пап[аеуы]* сын* доч* сестр* брат* подруг* друг друга тет* дяд* бабушк* дедушк* свекр* тещ* двоюродн*`)],
  ["me", lexicon(`i i'm i've i'd i'll we we're we've mine ours our_house our_place our_home our_power our_lights our_fridge our_side our_own my_house my_place my_own my_power my_fridge my_home here
    yo mío mía nosotros nosotras tomé bebí comí subí bajé pesé peso llevo llevamos tengo tenemos sumé junté eché medí puse herví dejé saqué gané aumenté calculé conté anduve me_tomé me_bebí me_comí me_pesé mi_casa la_mía en_mi nuestra* nuestro*
    저는 저도 제가 저희 우리_집 우리집 우리는 우리가 우린 나는 나도 내가 我 咱 tôi tui mình chúng_tôi nhà_tôi nhà_mình của_tôi я мы мне мной меня нас нам мой моя мое наш наша наше`)],
  ["they", lexicon(`he he's she she's his her hers him their theirs él ella 그분 그_집 그쪽 자기 他 她 人家 bà_ấy ông_ấy cô_ấy chị_ấy anh_ấy bà_uống у_нее у_него у_них`)],
]);
/** "I ate at my aunt's house": that is where, not who. Before the person, and right behind. */
const AT_THEIRS = /(?:\ben (?:la |el )?(?:casa|cocina|fiesta|cumpleanos|boda|depa|departamento|apartamento) de(?: mis?| la| el| los| las| nuestr[ao]s?)? ?$|\b(?:o|den|qua|sang|ghe) nha(?: cua)?(?: [a-z]+)? ?$|(?<![а-я])(?:в гостях|дома|дома были|на дне рождения|на даче) у(?: мо[а-я]+| наш[а-я]+| сво[а-я]+)? ?$|(?<![а-я])к(?: мо[а-я]+| наш[а-я]+)? ?$)/;
const AT_THEIRS_AFTER = /^(?:'s?)? (?:house|place|home|apartment|kitchen|party|birthday|wedding|barbecue|bbq|cookout)\b|^(?:이?네|의)? ?(?:집|댁|네)(?:에서|에 ?가서|에 ?들러)|^네(?:에서|에 ?가서)|^(?:的)?家(?:裡|里)?(?![人事])/;
/** Put in front of the one who types: "my daughter set out three bottles for me". */
const GIVEN = /\b(?:gave|brought|left|poured|set out|handed|made|served|bought)\b(?! (?:him|her|them)sel)|\bme (?:dejo|trajo|dio|sirvio|preparo|puso|hizo)\b|줬|주셨|주더|챙겨|갖다|따라|놔|사다|[給倒端拿放煮]|(?<!\p{L})(?:(?:đưa|rót|mang|mua|nấu|lấy|để)(?: cho)?|cho) (?:tôi|mình|em|con)(?!\p{L})|(?<!\p{L})остав|принес|налил|дал[аи]? (?:мне|нам)|пригото|купил/u;
/** What one of the family always does is not what was done. */
const ALWAYS = /\balways\b|\busually\b|\bevery (?:day|time)\b|\ba day\b|\bsiempre\b|\bal dia\b|(?<!오)늘 |항상|언제나|매일|하루에|總是|一向|平常|[媽爸姐妹哥弟婆公生]都|每[天次]|luc nao|moi (?:ngay|lan)|всегда|каждый день|в день/;
/** What others say about ours is no number of their own: "my neighbor swears it was two hours". */
const HEARSAY = /\b(?:swears?|swore|says?|said|thinks?|told|insists?|claims?|counted|dice|dijo|jura|cree|conto|bao|noi|keu)\b|[說说]|говор|сказал|считает|кляне/;
const HEARSAY_AFTER = /^[^.?!]{0,16}(?:다는데|다던데|다고 ?(?:하|해|했|그)|라는데|라던데|래요|대요|단다)/;
/** @param {string} f @param {string} raw @returns {{ who: string, at: number, end: number, their?: boolean, place?: boolean }[]} in the order they stand; "they" is whoever was named before. place: at their house */
function voicesIn(f, raw) {
  const found = [...VOICES, /** @type {[string, RegExp]} */ (["other", OTHERS])].flatMap(([who, re]) => (raw === f ? [f] : [f, raw]).flatMap((s) => [...s.matchAll(re)].map((m) => ({ who, at: m.index, end: m.index + m[0].length }))));
  const people = found.filter((v) => v.who === "other" || (v.who === "kin" && !found.some((o) => o.who === "other" && o.at < v.end && o.end >= v.at - 1)));
  // "Моя соседка", 我姐姐, "em trai tôi": theirs, not mine.
  const own = found.filter((v) => v.who === "me" && !/ó$/.test(raw.slice(v.at, v.end)) && !found.filter((p) => p.who === "kin" || p.who === "other").some((p) => (v.at < p.end && v.end > p.at) || (p.at >= v.end && p.at - v.end < 2 && !/[는가도]$/.test(f.slice(v.at, v.end))) || (v.at >= p.end && v.at - p.end < 2 && /^(?:tôi|tui|mình)/.test(raw.slice(v.at, v.end)))));
  // "I had it at my neighbor's", 저는 동료랑: the one who speaks did it.
  const beside = people.filter((p) => own.some((v) => v.end <= p.at && p.at - v.end < 30 && !/[,.;!?。，；]/.test(f.slice(v.end, p.at))) && (/^(?:이?네|네 ?집|집)?(?:에서|이?랑|하고|[와과] |한테|에게)/.test(f.slice(p.end, p.end + 6)) || /(?:\bwith|\bat|\bcon|\bvoi|\bo nha|(?<![а-я])(?:с|у)|[跟和在])(?: my| mi| the| la| el)? ?$/.test(wordsBefore(f, p.at, 10))));
  for (const p of beside) people.splice(people.indexOf(p), 1);
  for (const p of people) if (AT_THEIRS.test(wordsBefore(f, p.at, 34)) || AT_THEIRS_AFTER.test(f.slice(p.end, p.end + 14)) || /'s (?:house|place|home)$|^casa de|네$|家$|^nha |^у /.test(f.slice(p.at, p.end))) /** @type {any} */ (p).place = true;
  const known = [...people, ...own], they = found.filter((v) => v.who === "they" && !known.some((o) => o.at < v.end && o.end > v.at)).flatMap((v) => { const last = people.filter((p) => p.at < v.at).sort((a, b) => b.at - a.at)[0]; return last ? [{ ...v, who: last.who, their: true }] : []; });
  return [...known, ...they].sort((a, b) => a.at - b.at);
}

/** When a number was, where a day is counted by itself. "Yesterday's soup" is eaten today. @type {[number, RegExp][]} */
const WHEN = [
  [1, /tomorrow|forecast|(?:para|desde|pronostic\S*[^.]{0,14}) manana|\bmanana (?:va|dicen|habra|sube|llega)|내일|모레|예보|明天|後天|預報|ngay mai|du bao|завтра(?!к)|обещают|прогноз/g],
  [0, /\btoday(?!'s date)|\bnow\b|this (?:morning|afternoon|evening)|tonight|so far|\bhoy\b|\bahora\b|esta (?:manana|tarde|noche)|오늘|지금|今天|今日|今[早晚朝]|現在|而家|hom nay|(?:sang|trua|chieu|toi) nay|bay gio|сегодня|сейчас|теперь/g],
  [-1, /(?<!from )(?<!over )yesterday(?!'s)|(?<!from )last night(?!'s)|(?<!de )\bayer\b|\banoche\b|어제(?! ?(?:남|만든|산 |먹다|끓))|어젯밤|간밤|昨[天日晚夜](?!剩|煮|買|的)|[尋噚琴][日晚]|(?:hom|sang|trua|chieu|toi|dem) qua(?! (?:con|nau|mua))|(?<!со )вчера(?!ш)/g],
  [-9, /last (?:week|month|time|year)|usually|normally|on a normal day|most days|the other day|day before yesterday|(?:semana|mes|vez|ano) pasad[oa]|normalmente|por lo general|la otra vez|anteayer|antier|지난 ?(?:주|달|번|해)|저번|평소|보통은|엊그제|그저께|그제|上[個]?(?:週|周|星期|禮拜|月|次)|平常|平時|前天|(?<![午上晚天飯餐點点時时覺睡])以前|(?:tuan|thang|lan|hom|nam) truoc|hom kia|binh thuong|moi khi(?! nay)|прошл[а-я]+ (?:недел|месяц|раз|год)|обычно|позавчера|раньше/g],
];
/** Where another number for the same thing stands: the manual says 15 feet. */
export const BOOK = /\b(?:manual|brochure|booklet|instructions?|guide|pamphlet|website|internet|online|youtube|box says|label says)\b|folleto|instructivo|instrucciones|\bguia\b|en linea|설명서|안내서|매뉴얼|안내문|인터넷|유튜브|說明書|手冊|網上|網路|網站|sach huong dan|huong dan su dung|to roi|tren mang|инструкц|брошюр|руководств|в интернете|на сайте/;
/** So many days of pills. Before the number and right behind it. */
const SUPPLY = [/(?:還|只)?剩(?:下)?(?:大概|大約)? ?$|\bquedan?(?: como| unos)? $|(?<![а-я])оста(?:лось|ется|валось)(?: где-то| примерно| еще)? $|\bcon (?:lai |khoang )?$(?<=\b(?:han|dung|xai)\b.{0,24})|(?:suministro|provision|surtido|receta|abasto) (?:de|para) $|\b(?:du dung|du cho|thuoc cho|lieu cho)(?: khoang)? $|(?:запас|рецепт|хватит|хватает|рассчитан\S*) на $/, /^ ?(?:supply|worth of|left|to go|remaining)\b|^ ?(?:이|은|는|정도|쯤)? ?(?:더 ?)?남(?:았|은|아)|^(?:可以)?(?:用|沒過期)?(?:左右)?(?:就)?(?:到期|過期)|^ ?(?:치|분량|분)(?![가-힣])|^ ?(?:份|的份量|的?藥量)/];
/** How long somebody says that it will take: it may be so by now, or not yet. */
const WILL_TAKE = [/(?:\b(?:will|gonna|going to|could|might|may|should|'ll) (?:take|last|be)(?: \S+){0,3}|\b(?:tardan?|tardaran?|tardaria|va a tardar|van a tardar|va a durar)(?: \S+){0,3}|(?:還要|還得|大概要|可能要|預計)\S{0,3}|\b(?:chac|se) (?:con )?(?:phai )?mat(?: \S+){0,2}|(?:займет|потребуется|обещают|чинить будут)(?: \S+){0,3}) ?$/, /^ ?(?:은|는|정도|쯤|이나)? ?(?:더 )?걸(?:린|릴)/];
/** It stands beside that thing, and the number is not the thing's. Before its name and behind. */
const BY_IT = [/(?:\b(?:by|near|next to|behind|beside|past)(?: the| my| our| a)?|\b(?:junto a|cerca de|al lado de|detras de|atras de)(?:l| la| mi| el)?|(?<![а-я])(?:у|возле|около|за|рядом со?|позади)|\b(?:canh|gan|sau|ke|ben)) ?$/, /^ ?(?:옆|뒤|근처|旁|後|邊)/];
/** The day they came home. */
const FROM_HOSPITAL = /hospital|discharg|퇴원|出院|xuat vien|ra vien|выпис|больниц/;
/** It lay out of the refrigerator, whatever else went on. */
const WHEN_OUT = /\bwhen (?:the |our |my )?(?:power|lights?|electricity)|\bcuando (?:se (?:fue|corto)|hubo)|정전(?:됐|되었|이 났)을? ?때|停電(?:的時候|時|那[天時])|\bkhi (?:mat|cup) dien|(?<![а-я])когда (?:отключ|выключ|пропал|погас|вырубил)/;
/** Thrown away at the time: another one than the one they ask about. */
const TOSSED = /threw|thrown|tossed|\btire\b|(?<!\b(?:un|el|del|este|ese|cada|de|medio|otro|mi|al|primer|segundo|\d+) )\bbote\b|버렸|[丟扔]了|\bvut\b|bo di|выбросил|выкинул/;
/** Bought, or standing there, and not said to be drunk. */
const BOUGHT = /\bbought\b|\bbuy\b|\bcosts?\b|\bcompr[eoa]|\bcuesta|\bcosto\b|샀|사 ?왔|사 ?온|買|\bmua\b|\bgia\b|купил|стоит|стоил/, FINISHED = /all of it|the whole (?:thing|bottle|jug|box|bag)|finished|emptied|(?:drank|ate|had) (?:it|them) all|entera|\btod[oa]\b|\bacab|다 (?:마|먹|비)|전부 (?:마|먹)|싹 |[喝吃]完|全[部喝吃]|\b(?:uong|an) (?:het|ca)\b|вс[юеё] (?:вы|съе)|выпил[аи]? всю|до дна/;

const CARRIED = /\bbrought\b|\bcarried\b|\bcarrying\b|\btrajo\b|\btraje\b|\bcargue\b|들고|가져|принес|привез|нес(?:ла|ли)?(?![а-я])|\bmang\b|\bxach\b|[提帶搬拿]/;
/** A day, a time of the day, and the little words around them. Folded text. */
const ONLY_WHEN = /\b(?:on|at|in|the|this|last|and|then|by|for|around|just|now|today|yesterday|tonight|morning|noon|midday|afternoon|evening|night|bedtime|breakfast|lunch|dinner|supper|(?:mon|tues?|wed|wednes|thurs?|fri|sat|satur|sun)(?:day)?s?|el|la|los|las|por|de|en|y|luego|hoy|ayer|anoche|manana|mediodia|tarde|noche|desayuno|almuerzo|cena|lunes|martes|miercoles|jueves|viernes|sabado|domingo|hom|nay|qua|sang|trua|chieu|toi|thu|hai|ba|tu|nam|sau|bay|chu nhat|va|roi|luc)\b|[월화수목금토일]요일|오늘|어제|그제|아침|점심|저녁|밤|오전|오후|그리고|(?:이에요|예요|이었어요|였어요|이고|였고|이었고|입니다|에는|에|엔|은|는)|(?:星期|禮拜|週|周)[一二三四五六日天]|今天|昨天|前天|早上|中午|下午|晚上|然後|是|(?<![а-я])(?:и|в|во|на|сегодня|вчера|утром|днем|вечером|ночью|понедельник|вторник|сред[ау]|четверг|пятниц[ау]|суббот[ау]|воскресенье|потом|была?|было)(?![а-я])|[\s.,;:!?、，。；：！？-]/g;
/** The one who is named there is not the one that the sheet is for. */
const NO_PATIENT = /\b(?:he|she)(?:'?s| is) not the (?:heart )?(?:patient|one)\b|\bno es (?:el|la) (?:paciente|enferm[oa])\b|환자가? ?아니|不是病人|(?<![а-я])не пациент|\bkhong phai (?:la )?(?:benh nhan|nguoi benh)\b/g;
const A_RELATIVE = /\b(?:husband|wife|mom|mother|dad|father|sister|brother|son|daughter|roommate|esposo|esposa|marido|mama|papa|herman[oa]|hij[oa]|chong|vo|ba|ma|bo|me|con|anh|chi)\b|남편|아내|엄마|아빠|아버지|어머니|아들|딸|동생|先生|太太|老公|老婆|爸|媽|兒子|女兒|(?<![а-я])(?:муж|жена|мама|папа|брат|сестра|сын|дочь)(?![а-я])/g;
/** Marks what is somebody else's, of another day, or only bought. Such a number counts when there is no other one of its sort. @param {string} f @param {string} raw @param {(Placed | Lasting)[]} all @param {(at: number, end: number, full?: boolean) => [number, number]} around @param {string[]} topics */
function others(f, raw, all, around, topics) {
  const items = all.filter((a) => !a.aside && !a.day && !a.joined), everybody = voicesIn(f, raw), endAt = (/** @type {Placed | Lasting} */ a) => a.at + a.text.length;
  const limit = (/** @type {Placed | Lasting} */ a) => { const [from] = around(a.at, endAt(a)); return LIMIT.test(f.slice(Math.max(from, a.at - 34), a.at)) || quotes(f, a.at, endAt(a)); };
  /** The last word of a sort before a number in its sentence, its own clause first, or the first one behind it in its clause. @template {{ at: number, end: number }} T @param {T[]} cues @param {Placed | Lasting} a @param {boolean} [far] */
  const cueOf = (cues, a, far = true) => {
    const [from, to] = around(a.at, endAt(a)), [start] = around(a.at, endAt(a), true), front = cues.filter((c) => c.end <= a.at && c.at >= start), last = front[front.length - 1];
    // From another clause only when no number and no "but" stands between: "my grandson is 9, lunch had 900 mg".
    // Nor when a new clause has a subject of its own: "the cake of my grandson, the scale said 171".
    const goesOn = last && (/** @type {any} */ (last).who === "me" || HEARSAY.test(f.slice(last.end, a.at)) || / (?:and|y|и|va) $/.test(f.slice(Math.max(0, from - 5), from)));
    return front.findLast((c) => c.at >= from) ?? cues.find((c) => c.at >= endAt(a) && c.end <= to) ?? (far && last && goesOn && (!/\d/.test(f.slice(last.end, a.at)) || / (?:and|y|и|va) $/.test(f.slice(Math.max(0, from - 5), from))) && !BUT_THEN.test(f.slice(last.end, a.at)) && !all.some((o) => o.at >= last.end && o.at < a.at) ? last : undefined);
  };
  for (const m of f.matchAll(NO_PATIENT)) { const from = Math.max(m.index - 130, ...[...f.slice(0, m.index).matchAll(/[.?!。？！]/g)].map((x) => x.index)), who = [...f.slice(Math.max(0, from), m.index).matchAll(A_RELATIVE)].at(-1); if (who) for (const a of items) if (!a.aside && a.at > Math.max(0, from) + who.index && a.at < m.index) { a.aside = "theirs"; a.clear = true; } }
  const kinds = new Set(items.map(kindOf));
  const mark = (/** @type {Placed | Lasting} */ a, /** @type {NonNullable<Shade["aside"]>} */ role) => { a.aside = role; for (const b of all) if (b.joined && b.at > a.at && !items.some((c) => c.at > a.at && c.at < b.at)) b.aside = role; };
  for (const kind of kinds) {
    // What was eaten at somebody's house was eaten. A power cut there is theirs.
    const voices = ["volume", "salt"].includes(kind ?? "") ? everybody.filter((v) => !v.place) : everybody;
    const same = items.filter((a) => kindOf(a) === kind && !(a.unit === null)), told = same.map((a) => ({ a, cue: cueOf(voices, a), limit: limit(a) }));
    // "Mom was 128 lb on Monday, 130 on Tuesday, 134 today": a number with nothing but its day beside it goes on with the one before it.
    for (const [i, t] of told.entries()) {
      const before = told[i - 1], [from, to] = around(t.a.at, endAt(t.a));
      if (!t.cue && before?.cue && around(before.a.at, endAt(before.a), true)[0] === around(t.a.at, endAt(t.a), true)[0] && !(f.slice(from, t.a.at) + f.slice(endAt(t.a), to)).replace(ONLY_WHEN, "")) t.cue = before.cue;
    }
    // The insulin takes its days along, wherever it lay.
    const along = kind === "time" && topics.includes("insulin-warm") && same.some((a) => NEXT.test(f.slice(Math.max(0, a.at - 14), endAt(a) + 8)));
    for (const { a, cue } of told.filter((t) => !along && !t.limit && t.cue && t.cue.who !== "me" && !FINISHED.test(f.slice(endAt(t.a), around(t.a.at, endAt(t.a), true)[1])) && (kind === "length" || ![f, raw].some((s) => GIVEN.test(s.slice(...around(t.a.at, endAt(t.a), true))))))) {
      const rest = told.filter((t) => t.a !== a && !t.limit && (!t.cue || t.cue.who === "me"));
      if (kind === "mass" && told.length === 2 && rest.length === 1 && !rest[0].cue && !a.unit?.endsWith("count") && "value" in a && "value" in rest[0].a && a.unit === rest[0].a.unit && a.value > 40 && Math.abs(a.value / rest[0].a.value - 1) < 0.08 && new RegExp(THEN.source).test(f) && new RegExp(NOW.source).test(f)) continue;
      const says = cue && cue.at < a.at && (HEARSAY.test(f.slice(cue.end, a.at)) || HEARSAY_AFTER.test(f.slice(endAt(a), around(a.at, endAt(a), true)[1]))) && !voices.some((v) => v.their && v.at > cue.end && v.at < a.at);
      if (cue?.who !== "kin" || ALWAYS.test(f.slice(...around(a.at, endAt(a)))) ? rest.length : rest.some((t) => t.cue?.who === "me")) { mark(a, says ? "heard" : "theirs"); if (cue?.who === "kin" && !says && !ALWAYS.test(f.slice(...around(a.at, endAt(a))))) { a.kin = true; for (const t of rest) if (t.cue?.who === "me") t.a.mine = true; } }
    }
    if (kind === "time" ? !topics.includes("power-out") && !topics.includes("insulin-warm") : !["volume", "salt", "heat"].includes(kind ?? "")) continue;
    const when = WHEN.flatMap(([day, re]) => [...f.matchAll(re)].map((m) => ({ day, at: m.index, end: m.index + m[0].length }))).sort((a, b) => a.at - b.at);
    let day = 0, said = -1;
    const dated = told.filter((t) => !t.limit && !t.a.aside).map((t) => {
      const cue = cueOf(when, t.a, false), [from] = around(t.a.at, endAt(t.a)), [start] = around(t.a.at, endAt(t.a), true), far = cue ? undefined : when.findLast((c) => c.at >= start && c.end <= from && [0, -1].includes(c.day) && !/\d/.test(f.slice(start, from)));
      // "Yesterday I thought it was 1,900, but no, it was 1,850": the 1,850 is of yesterday.
      const since = cue ?? far ?? when.findLast((c) => c.at >= start && c.end <= t.a.at && all.some((o) => o.aside === "back" && o.at >= c.end && o.at < around(c.at, c.end)[1]));
      if (since) { day = since.day; said = start; }
      return { a: t.a, day, far: !!far || (!cue && day !== 0 && start !== said) };
    }), known = dated.filter((d) => d.day < 1), last = Math.max(...known.map((d) => d.day));
    for (const { a, day: on, far } of dated) {
      if (!known.length || on === last) continue;
      // "Yesterday was bad, 2,900": most likely yesterday's, so it is tried both ways.
      if (far && kind !== "time") { a.unlikely = true; continue; }
      // The insulin takes its days along, but not the days of one that was thrown away. The power of yesterday and of today may be one trouble.
      if (kind === "time" && last === 0 && on === -1) a.apart = true;
      if (kind === "time") { if (on === 1 || (on === -9 && (topics.includes("insulin-warm") ? TOSSED.test(f.slice(...around(a.at, endAt(a)))) : true))) mark(a, "past"); } else mark(a, on < 1 && (on === -1 || kind === "heat") ? "then" : "past");
    }
    if (kind === "volume" && !FINISHED.test(f)) for (const { a, limit: isLimit } of told) if (!isLimit && !a.aside && !("n" in a && a) && !(/** @type {Placed} */ (a).pack) && told.some((t) => t.a !== a && !t.a.aside && !t.limit) && BOUGHT.test(f.slice(...around(a.at, endAt(a)))) && !TOOK.test(f.slice(...around(a.at, endAt(a))))) mark(a, "bought");
  }
}

// ---- the ear -----------------------------------------------------------------------------------------------------

/** @type {Map<string, Heard>} */
const RECENT = new Map();
/** Somebody took it out of the refrigerator. Folded text. */
const TAKEN_OUT = /out of the (?:fridge|refrigerator)|\bsac(?:o|aron|amos|ado|ada|ue)\b|fuera del? (?:refri|la nevera|nevera)|꺼냈|꺼내|拿出|取出|\blay\b[^.?!]{0,24}\bra\b|вынул|вынут|достал/;
/** Something in the refrigerator that spoils. Folded text. */
export const EATABLE = /\bfood\b|\bmeat|\bmilk|\beggs?\b|chicken|leftover|groceries|\bfish\b|comida|\bcarne|leche|huevo|pollo|pescado|sobras|음식|고기|우유|계란|달걀|생선|반찬|食物|肉|牛奶|蛋|魚|剩菜|\bthuc an\b|\bdo an\b|\bthit\b|\bsua\b|\btrung\b|(?<![а-я])(?:ед[аыу]|мяс|молок|яйц|рыб|куриц|продукт)/;
/** One question is heard many times over: for each limit, for the model's claims and for code's own. Nobody changes what comes back. @param {string} text @returns {Heard} */
export function hear(text) {
  const known = RECENT.get(text);
  if (known) return known;
  if (RECENT.size > 40) RECENT.clear();
  const heard = listenTo(text);
  RECENT.set(text, heard);
  return heard;
}

/** @param {string} text @returns {Heard} */
function listenTo(text) {
  const raw = tidy(text), f = fold(raw);
  /** @type {(Amount & { at: number, counted?: boolean })[]} */ const amounts = [];
  /** @type {(Time & { at: number, from?: number, end: number, vague: boolean, part?: string, night?: boolean, ended?: boolean })[]} */ const times = [];
  /** @type {(Span & { at: number, end: number })[]} */ const spans = [];
  /** @type {Set<number>} */ const numbers = new Set();
  const span = (/** @type {number} */ n, /** @type {string} */ unit, /** @type {string} */ said, at = 0) => {
    const last = spans[spans.length - 1], joined = !!last && last.end > 0 && ORDER.indexOf(unit) < ORDER.indexOf(last.unit) && /^ ?(?:and|y|и|과|하고|零|又|va|le|con)? ?$/.test(f.slice(last.end, at));
    spans.push({ n, unit, text: said.trim(), at, end: at && said ? at + said.length : at === 0 && f.startsWith(said) ? said.length : 0, ...(joined && { joined }) });
    numbers.add(n);
  };
  const letter = /[a-zа-я]/;
  /** @type {{ value: number, text: string, at: number, thing?: boolean, covered?: boolean, whose?: string[], aside?: Shade["aside"] }[]} */ const loose = [];
  /** @type {Few[]} */ const few = [];

  for (let i = 0; i < f.length; ) {
    if (letter.test(f[i]) && letter.test(f[i - 1] ?? "")) { i++; continue; }
    const count = dayCount(f, raw, i);
    if (count) { span(count.n, "day", f.slice(i, count.end), i); if (count.n > 1) spans[spans.length - 1].low = count.n - 1; i = count.end; continue; }
    SKIP.lastIndex = DAY_ONLY.lastIndex = i;
    const skip = DAY_ONLY.test(f) ? null : SKIP.exec(f);
    if (skip && !/^\d+-\d+$/.test(skip[0].replace(/^\d{3}-\d{4}$/, ""))) { i += skip[0].length; continue; }

    const weekday = WEEKDAY.findIndex((re) => { re.lastIndex = i; return re.test(f); });
    if (weekday >= 0) { const end = WEEKDAY[weekday].lastIndex; times.push({ text: f.slice(i, end), day: null, weekday, lo: 0, hi: 1439, half: false, at: i, end, vague: true }); i = end; continue; }
    const named = DAY_WORDS.find(([re]) => { re.lastIndex = i; return re.test(f); });
    if (named) {
      const [re, day, days] = named, first = re.lastIndex, said = f.slice(i, first), night = day === -1 && NIGHT.test(said);
      const gap = /^ ?(?:in the |at |por la |en la |的)?/.exec(f.slice(first));
      // Tới is "up to", tối is the evening.
      const from = first + (gap?.[0].length ?? 0), upTo = /^toi/.test(f.slice(from, from + 3)) && TONES.test(raw) && raw.slice(from, from + 3) !== "tối";
      const part = (upTo || /^вчерашн/.test(said) ? null : partAt(f, from)) ?? (/ (?:nay|qua)$/.test(said) ? partAt(f, i) : null);
      const end = Math.max(first, part?.end ?? 0), dusk = night || (day === -1 && part?.kind === "night");
      const [lo, hi] = dusk ? [18, 30] : day === -7 ? [0, 168] : day === -60 ? [0, 1416] : part ? [part.lo, part.hi] : [0, 24];
      times.push({ text: f.slice(i, end), day, weekday: null, lo: lo * 60, hi: hi * 60 - (part || night || day === -7 || day === -60 ? 0 : 1), half: false, at: i, end, vague: true, part: dusk ? "night" : part?.kind, night: dusk });
      if (days) { if (days === 7) span(1, "week", said, i); else span(days, "day", said, i); spans[spans.length - 1].day = true; }
      i = end; continue;
    }
    const part = SINCE_PARTS.find(([re]) => { re.lastIndex = i; return re.test(f); });
    if (part) { const [re, lo, hi] = part, end = re.lastIndex; times.push({ text: f.slice(i, end), day: null, weekday: null, lo: lo * 60, hi: hi * 60, half: false, at: i, end, vague: false }); i = end; continue; }
    // "Уже шестой час": five hours are full, and the sixth is not.
    const hourth = /^(втор|трет|четверт|пят|шест|седьм|восьм)(?:ой|ый|ий|ые|ьи) (час|день|сутки)(?![а-я])(?! (?:ночи|дня|утра|вечера))/.exec(f.slice(i, i + 20));
    if (hourth && !letter.test(f[i - 1] ?? "")) { const n = "втор трет четверт пят шест седьм восьм".split(" ").indexOf(hourth[1]) + 2; span(n, hourth[2] === "час" ? "hour" : "day", hourth[0], i); spans[spans.length - 1].low = n - 1; i += hourth[0].length; continue; }
    // "My third liter": two are full, and the third is not.
    const nthOf = letter.test(f[i - 1] ?? "") || /\bun ?$/.test(f.slice(Math.max(0, i - 4), i)) ? null : NTH_OF.exec(f.slice(i, i + 24)), step = nthOf && NTHS.findIndex((words) => words.test(nthOf[1] ?? nthOf[2])) + 2, kind = nthOf && unitAt(f, nthOf[1] ? i + nthOf[0].length : i);
    if (nthOf && kind && step && step > 1 && ["volume", "count"].includes(kind.unit === "count" ? "count" : measures(kind.unit) ?? "")) { const end = nthOf[1] ? kind.end : i + nthOf[0].length; amounts.push({ value: step, low: step - 1, unit: kind.unit, text: f.slice(i, end), at: i, total: "all" }); numbers.add(step); i = end; continue; }
    // 14일에 is the 14th, 14일 is two weeks.
    const dom = /^(\d{1,2}) ?일(?=에 ?[가-힣]|날|부터|이에요|이고|인데|입니다)/.exec(f.slice(i, i + 8));
    if (dom && (+dom[1] > 1 || /달 ?$/.test(f.slice(Math.max(0, i - 3), i))) && +dom[1] < 32 && !/[\d월.] ?$/.test(f.slice(Math.max(0, i - 2), i)) && (/^(?:에|부터|날)/.test(f.slice(i + dom[0].length)) || /(?:오늘[은이]?|(?:지난|저번|이번) ?달) ?$/.test(f.slice(Math.max(0, i - 6), i)))) { times.push({ text: dom[0], day: null, weekday: null, lo: 0, hi: 1439, half: false, on: [0, +dom[1]], at: i, end: i + dom[0].length, vague: false }); numbers.add(+dom[1]); i += dom[0].length; continue; }
    KO_DAY.lastIndex = i;
    const ko = KO_DAY.exec(f);
    if (ko) {
      HALF.lastIndex = KO_DAY.lastIndex;
      const half = HALF.exec(f), n = /** @type {number} */ (KO_DAYS.get(ko[2])) + (half ? 0.5 : 0) + (ko[1] === "열" ? 10 : ko[1] ? 20 : 0), end = half ? HALF.lastIndex : KO_DAY.lastIndex;
      if (n === 1 && OFTEN_AFTER.test(f.slice(end, end + 12))) { i = end; continue; }
      if (n === 7) span(1, "week", ko[0], i); else span(n, "day", f.slice(i, end), i);
      if (/^(?:하루이틀|이사흘|사나흘|네댓새|대엿새)$/.test(ko[2])) spans[spans.length - 1].low = n - 1;
      i = end; continue;
    }
    // "The big one, twice" is a count that nobody wrote as a number.
    const times2 = /^(?:twice|дважды|трижды)(?! (?:a|per|в) )(?![a-zа-я])/.exec(f.slice(i, i + 12));
    if (times2) { amounts.push({ value: times2[0] === "трижды" ? 3 : 2, unit: "count", text: times2[0], at: i }); i += times2[0].length; continue; }
    const tub = letter.test(f[i - 1] ?? " ") ? null : /^(пол|полу|полутора|одно|двух|трех|четырех|пяти)?(литров|миллилитров)(?:ая|ую|ой|ый|ое|ого|ом|ые|ых|ыми)(?![а-я])/.exec(f.slice(i, i + 26));
    if (tub && !/[\d-]$/.test(f.slice(Math.max(0, i - 1), i))) { const value = { пол: 0.5, полу: 0.5, полутора: 1.5, двух: 2, трех: 3, четырех: 4, пяти: 5 }[tub[1]] ?? 1; amounts.push({ value, unit: "L", text: tub[0], at: i }); numbers.add(value); i += tub[0].length; continue; }
    const twelve = /^(?:noon|midday|mediodia|정오|полдень|полудня|midnight|medianoche|자정|午夜|nua dem|полноч[ьи]|полуночи)(?![a-zа-я])/.exec(f.slice(i));
    if (twelve) { const lo = /^(?:noon|midday|mediod|정|полд|полудн)/.test(twelve[0]) ? 720 : 0; numbers.add(12); times.push({ text: twelve[0], day: null, weekday: null, lo, hi: lo, half: false, part: lo ? "noon" : "night", at: i, end: i + twelve[0].length, vague: false }); i += twelve[0].length; continue; }

    const dayWord = letter.test(f[i - 1] ?? " ") ? null : /^(?:(двадцать|тридцать) )?[а-я]+(?:ого|его|ое|ье)(?![а-я])/.exec(f.slice(i, i + 26)), monthDay = dayWord && !/^ (?:янв|фев|мар|апр|ма[йя]|июн|июл|авг|сен|окт|ноя|дек)/.test(f.slice(i + dayWord[0].length)) && (/^ числа/.test(f.slice(i + dayWord[0].length)) || /сегодня(?: уже|,| -)* $/.test(wordsBefore(f, i, 18))) ? nth(f, i) : null;
    if (dayWord && monthDay) { numbers.add(monthDay.value); times.push({ text: dayWord[0], day: null, weekday: null, lo: 0, hi: 1439, half: false, on: [0, monthDay.value], at: i, end: i + dayWord[0].length, vague: false }); i += dayWord[0].length; continue; }
    DAY_ONLY.lastIndex = i;
    const only = DAY_ONLY.exec(f), nthDay = parseInt(only?.[0] ?? "");
    if (only && nthDay > 0 && nthDay < 32) { numbers.add(nthDay); times.push({ text: only[0], day: null, weekday: null, lo: 0, hi: 1439, half: false, on: [0, nthDay], at: i, end: i + only[0].length, vague: false }); i += only[0].length; continue; }
    const date = dateAt(f, raw, i);
    if (date) { numbers.add(date.on[0]).add(date.on[1]); times.push({ text: f.slice(i, date.end), day: null, weekday: null, lo: 0, hi: 1439, half: false, on: date.on, at: i, end: date.end, vague: false }); i = date.end; continue; }

    const told = spokenClock(f, i);
    if (told) { times.push({ ...told.time, at: i, end: told.end, vague: false }); i = told.end; continue; }

    const bp = /^(\d{2,3}) ?(?:\/|over|sobre|에|на|tren) ?(\d{2,3})(?!\d|\.\d| ?(?:일|시간|분|도|주|개월|days?|hours?|min|dias|horas|ngay|tieng|дн|час|天|小時|分|度|°|degrees?\b|deg\b|grados?\b|do\b|град|[fc]\b|m?l\b|m?g\b|oz\b|kg\b|lbs?\b|cc\b|мл|мг|кг|[лг](?![а-я])|밀리|미리|리터|그램|킬로|키로|파운드|毫|公|磅))/.exec(f.slice(i));
    if (bp && !/[\d.]/.test(f[i - 1] ?? "") && +bp[1] >= 70 && +bp[1] <= 260 && +bp[2] >= 30 && +bp[2] < +bp[1]) {
      amounts.push({ value: +bp[1], unit: "mmHg", text: bp[0], at: i }); numbers.add(+bp[1]).add(+bp[2]); i += bp[0].length; continue;
    }

    const num = numberAt(f, raw, i);
    if (num) {
      const beside = times[times.length - 1], clock = clockAt(f, raw, i, num, !!beside && !beside.vague && !beside.on && LINK.test(f.slice(beside.end, i)));
      if (clock) { numbers.add(num.value); if (clock.time.lo % 60) numbers.add(clock.time.lo % 60); times.push({ ...clock.time, at: times.some((t) => t.end > clock.start) ? i : clock.start, end: clock.end, vague: false }); i = clock.end; continue; }
      let { value, end } = num, low = num.low ?? NaN, vague = /** @type {Shade["bound"] | null} */ (null);
      if (num.low) numbers.add(num.low);
      const scale = /(?:화씨|[華华]氏|fah?ren[a-z]*|фаренгейт[а-я]*) ?\+?$/.test(wordsBefore(f, i, 12)) ? "F" : /(?:섭씨|[攝摄]氏|celsius|цельси[а-я]*) ?\+?$/.test(wordsBefore(f, i, 12)) ? "C" : null;
      HALF.lastIndex = end;
      const early = value >= 1 && HALF.exec(f);
      if (early && (/[a-zа-я]$/.test(early[0]) || unitAt(f, HALF.lastIndex + (f[HALF.lastIndex] === " " ? 1 : 0)))) { value += piece(early[0]); end = HALF.lastIndex; }
      const followed = (/** @type {number} */ at) => unitAt(f, at + (/[ -]/.test(f[at] ?? "") ? 1 : 0));
      // "3-4 lb", "three or four hours", "ba bốn tiếng": one amount with two ends.
      const lately = wordsBefore(f, i, 9), both = /(?:between|entre|между|giua|從|从|在) ?$/.test(lately);
      const link = /^еще /.test(f.slice(i, i + 4)) ? null : (both ? /^(?: (?:and|y|и|va) | ?[和跟到] ?)/.exec(f.slice(end, end + 6)) : null) ?? /^(?: ?(?:[-~至]|(?:or|o|u|или|hay|hoac|а то и)(?![a-zа-я])) ?| (?:to|a|den|toi|до) | ?到 ?|, (?:то )?(?:ли )?| )/.exec(f.slice(end, end + 9)), next = link && numberAt(f, raw, end + link[0].length), top = next && next.value > value ? followed(next.end) : null;
      const weaker = link && /^,? $/.test(link[0]), moves = link && /to|a|den|toi|до|到/.test(link[0]);
      if (next && top && (!weaker || (next.value === value + 1 && value < 100 && (link[0] === ", " || !/\d/.test(f[i] + f[end + link[0].length])))) && !(moves && ["kg", "lb"].includes(top.unit) && value >= 25)) { numbers.add(value); low = Number.isNaN(low) ? value : low; value = next.value; end = next.end; }
      const stop = end;
      // 三十幾個小時, "thirty-some hours", "ba mươi mấy tiếng": a ten and something.
      const mid = /^(?:[- ]?(?:some|something|odd|plus)(?![a-z])|\+| y (?:pico|tantos|algo)(?: de)?| с (?:лишним|небольшим|чем-то|хвостиком)|[個个]?[幾几多餘余]| ?몇| may(?![a-z])|여(?= ?[시일분킬]))/.exec(f.slice(end, end + 16));
      if (mid && followed(end + mid[0].length)) {
        end += mid[0].length;
        if (/some|幾|几|몇|may|tantos/.test(mid[0]) && value >= 10 && value % 10 === 0) { low = value + 1; value += 9; } else vague = value < 10 ? "bit" : "more";
      }
      FILL.lastIndex = end;
      if (/ (?:an?|una?) $/.test(FILL.exec(f)?.[0] ?? "") && value >= 1) FILL.lastIndex = end;
      // 兩個半小時, 個半鐘: the half stands in front of the unit.
      const split = /^ ?[個个]半(?=[小鐘钟月星禮])/.exec(f.slice(end, end + 5));
      if (split) { value += 0.5; end += split[0].length; }
      const halved = f[end - 1] === "半" ? /^(?:[鐘钟](?![頭头])|月)/.exec(f.slice(end, end + 2)) : null;
      const unit = (halved ? { unit: halved[0] === "月" ? "months" : "hours", end: end + 1 } : null) ?? unitAt(f, end + (/[ -]/.test(f[end] ?? "") ? 1 : 0)) ?? unitAt(f, FILL.lastIndex || end), /** 148 hôm nay is a weight today, not 148 days. */ today = !!unit && value > 10 && f.slice(unit.end - 3, unit.end + 4) === "hom nay";
      // 2h 30m: these are minutes. 3회 is three times.
      if (unit?.unit === "m" && spans.length && spans[spans.length - 1].unit === "hour" && spans[spans.length - 1].end >= i - 1) unit.unit = "minutes";
      if (unit?.unit === "bpm" && value < 30 && f[unit.end - 1] === "회") unit.unit = "count";
      // "Out of the fridge for a year" is a length, "5 years" is mostly an age.
      if (unit?.unit === "years" && value <= 10 && (/(?:\bfor|\bover|\bpor|\bdurante|\bhace|\blleva|\bhon|\bca|(?<![а-я])(?:уже|около|больше)) (?:about |almost |like |over |casi |mas de |como )?$/.test(wordsBefore(f, i, 20)) || /^ ?(?:동안|째|이나|넘|多|了|\broi\b|без|не в)/.test(f.slice(unit.end, unit.end + 6)))) { value *= 12; unit.unit = "months"; }
      const jin = unit?.unit === "jin";
      if (unit && jin) { low = value * 0.5; value *= 0.6; unit.unit = "kg"; }
      // 두 되 반, 四兩, "6 lạng": in a unit of the sheet from here on.
      PACES.lastIndex = stop;
      if (value > 1 && value < 60 && TOPICS.generator.test(f) && PACES.test(f)) { const text = f.slice(i, PACES.lastIndex); numbers.add(value); amounts.push({ value: round(value * PACE), low: round(value * SHORT_PACE), unit: "feet", text, at: i }); i += text.length; continue; }
      const old = OLD.find(([re]) => { re.lastIndex = stop; return re.test(f); });
      if (old && (value !== 1 || !/ ?[자치말](?![가-힣])/.test(f.slice(stop, stop + 3)))) {
        end = old[0].lastIndex; HALF.lastIndex = end;
        const more = Number.isInteger(value) ? HALF.exec(f) : null, last = amounts[amounts.length - 1], text = f.slice(i, more ? HALF.lastIndex : end), joined = !!last?.unit && !!SMALLER[last.unit]?.includes(old[2]) && last.at + last.text.length === i - 1;
        numbers.add(value); if (more) { value += piece(more[0]); numbers.add(value); }
        amounts.push({ value: round(value * old[1]), unit: old[2], text, at: i, ...(low ? { low: round(low * old[1]) } : {}), ...(joined && { joined }) });
        i += text.length; continue;
      }
      if (unit && !today) {
        end = unit.end;
        if (Number.isInteger(value)) {
          HALF.lastIndex = end;
          const more = HALF.exec(f), next = more && unitAt(f, HALF.lastIndex + 1);
          // "2 cups and a half gallon": the half is of something else.
          if (more && !(next && next.unit !== unit.unit && /^[ -]/.test(f.slice(HALF.lastIndex)))) { value += piece(more[0]); end = HALF.lastIndex; } else if (unit.unit === "feet") {
            // Five foot four.
            // The 이 in 10피트 이동 is no two inches, and the polite "ạ" behind 25 feet no first one.
            const next = f[end] === " " && !/^ an?(?![a-z])/.test(f.slice(end, end + 4)) ? numberAt(f, raw, end + 1) : null;
            if (next && next.value > 0 && next.value < 12 && !(next.shy && /[가-힣]/.test(f[next.end] ?? "")) && !unitAt(f, next.end) && !unitAt(f, next.end + 1)) { value = round(value + next.value / 12); end = next.end; }
          } else if (["kg", "lb", "L", "m"].includes(unit.unit)) {
            // 1 ký 8, một lít tám, 兩公升二 and 四磅七 are tenths; 이 리터 이백 and dos litros doscientos are thousandths.
            // "1 litro y 600": the rest of it in thousandths, and no second thing.
            const joint = unit.unit === "L" ? /^ (?:y|and|и|va|con) (?=\d{3}(?![\d.]))/.exec(f.slice(end, end + 9)) : null;
            const next = (/^ an?(?![a-z])/.test(f.slice(end, end + 4)) ? null : numberAt(f, raw, joint ? end + joint[0].length : f[end] === " " ? end + 1 : end)) ?? (/^ tư(?!\p{L})/u.test(raw.slice(end, end + 4)) ? { value: 4, end: end + 3 } : null), free = next && !unitAt(f, next.end) && !unitAt(f, next.end + 1) && !KO_DAYS.has(f.slice(next.end + 1, next.end + 3));
            if (next && free && Number.isInteger(next.value) && ((next.value > 0 && next.value < 10 && (/[一-龥]/.test(f[end]) || (/^ /.test(f.slice(end)) && /(?:k[iy]|kg|lit|l|met|m|pound|can)$/.test(f.slice(i, end)) && (TONES.test(raw) || /k[iy]|lit$/.test(f.slice(i, end)))))) || (next.value >= 100 && next.value < 1000 && !["m", "lb"].includes(unit.unit)))) {
              value += next.value < 10 ? next.value / 10 : next.value / 1000; end = next.end;
            }
          }
        }
        const said = f.slice(i, end), dated = unit.unit === "days" && /월 ?$|月 ?$/.test(f.slice(Math.max(0, i - 3), i));
        const lowest = { ...(Number.isNaN(low) ? {} : { low }), ...(vague && { bound: vague }) };
        // Twelve đô are dollars, twelve độ are degrees. "Once an hour" is no length.
        if (unit.unit === "deg" && /đô/.test(raw.slice(i, end))) { numbers.add(value); i = end; continue; }
        if (SINGLE[unit.unit] && value === 1 && [f, raw].some((s) => OFTEN.test(wordsBefore(s, i, 16)))) { numbers.add(value); i = end; continue; }
        if (SINGLE[unit.unit]) { if (!dated) { span(value, SINGLE[unit.unit], said, i); Object.assign(spans[spans.length - 1], lowest, (num.doubt || /^(?:(?:a|an|one|una?|1|mot|одна) (?:night|noche|dem|ноч)|[一1][個个]?[晚夜])/.test(said)) && { doubt: true }); } } else {
          const bare = unit.unit === "deg" && !scale && !(value >= 27 && value <= 60 && HOT.test(f) && !TOPICS.fridge.test(f)), last = amounts[amounts.length - 1];
          // 5 feet 6 inches, 2 L 200 mL: one amount.
          const joined = !!last && !!last.unit && !!SMALLER[last.unit]?.includes(unit.unit) && value < (convert(1, last.unit, unit.unit) ?? 16) && /^ ?(?:and|y|con|и|과|하고|이랑|va)?(?: (?:еще|another|otr[oa]s|unos|unas))? ?$/.test(f.slice(last.at + last.text.length, i));
          const beats = unit.unit === "bpm" && value < 30;
          if (unit.unit !== "years" && unit.unit !== "km" && !beats) amounts.push({ value, unit: unit.unit === "deg" ? scale ?? (value > 60 ? "F" : "C") : unit.unit, text: said, at: i, ...lowest, ...(jin && { jin }), ...(bare && { guess: true }), ...(joined && { joined }), ...(num.doubt && { doubt: true }) });
          numbers.add(value);
        }
        i = end; continue;
      }
      // "Ba tiếng bốn mươi", "час сорок": minutes.
      const hour = spans[spans.length - 1];
      if (hour?.unit === "hour" && hour.end === i - 1 && f[i - 1] === " " && Number.isInteger(hour.n) && Number.isInteger(value) && value >= 5 && value < 60 && !COUNTED.test(f.slice(stop, stop + 12)) && !isThing(f.slice(stop, stop + 24))) { span(value, "minute", f.slice(i, stop), i); i = stop; continue; }
      const lead = wordsBefore(f, i, 30), tail = f.slice(stop, stop + 24);
      // "It's 72 in here", "la casa está a 72": so warm is the room.
      if (/\d/.test(f[i]) && value >= 15 && value <= 125 && ((IN_HERE[0].test(lead) && IN_HERE[1].test(tail)) || IN_HERE[2].test(lead))) { amounts.push({ value, unit: value > 45 ? "F" : "C", text: f.slice(i, stop), at: i, guess: true }); numbers.add(value); i = stop; continue; }
      // 이십일 is twenty days, with nothing behind it.
      if (/[십백천\d] ?일$/.test(f.slice(i, stop)) && /^(?:$|[^가-힣]|동안|째|이나|은|을|도|밖에|쯤|정도|만|간|이에|이 )/.test(tail)) { span(value - 1, "day", f.slice(i, stop), i); i = stop; continue; }
      // 삼십 며칠, thirty-some days.
      const some = value % 10 === 0 && /^ ?며칠/.exec(tail);
      if (some) { span(value + 9, "day", f.slice(i, stop) + some[0], i); spans[spans.length - 1].low = value + 1; i = stop + some[0].length; continue; }
      const sipped = /^(?: may)? cai(?: (?:nho|do|nay|kia|nua|lon)\b|[^a-z ]|$)/.test(tail) || /^ ?(?:개|[個个]|штук|of (?:them|those|these)\b|de es[oa]s)/.test(tail) && (/(?:drank|drunk|tome|bebi|喝了?|uong|выпи[а-я]*|пил[аи]?|\bate|\bcomi|\ban|съел[а]?) (?:еще |them )?$|[喝吃]了?$/.test(lead) || /^ ?\S{1,3} ?(?:더 )?(?:마[셨시]|먹[었고은]|喝|吃)/.test(tail));
      const counted = COUNTED.test(tail) && !sipped, whole = Number.isInteger(value), other = NAMES.test(lead) || NAMES_VI.test(wordsBefore(raw, i, 14)) || NAMED.test(tail) || PRICE.test(lead) || (whole && MANY.test(lead)) || (whole && value <= 120 && AGED.test(lead) && !/^ ?(?:up|over|more|under|above|below|down|mas|больше)/.test(tail) && ((value < 98 && !PRONOUN.test(lead)) || !READINGS.some((id) => TOPICS[id].test(sentenceAt(f, i))) && (!hasPeer(sentenceAt(f, i), value) || TOPICS["insulin-warm"].test(sentenceAt(f, i)))));
      if (other) { numbers.add(value); i = stop; continue; }
      // "The bag says 1,900, I ate two": two of what was named before.
      if (sipped && num.shy && value > 1 && /(?:^|[,.;] ?|(?:는데|은데|[가-힣]고|[가-힣]서|니까|그[거걸]) ?)$/.test(lead)) { amounts.push({ value, unit: "count", text: f.slice(i, stop), at: i }); numbers.add(value); i = stop; continue; }
      if (num.strong && !counted && value) loose.push({ value, text: f.slice(i, stop), at: i, ...(value <= 24 && isThing(tail) && { thing: true }) });
      if (!num.shy || num.strong) { numbers.add(value); if (/\d/.test(f[i]) || value > 1) amounts.push({ value, unit: scale, text: f.slice(i, stop), at: i, ...(/^ ?(?:from|away|de (?:la|una) |떨어|от |$|[.,?!。，？])/.test(tail) && { guess: true }), ...(counted && { counted }) }); }
      if (!num.shy && !num.strong && value === 1) few.push({ value, text: f.slice(i, stop), at: i });
      if (num.strong || !num.shy) { i = stop; continue; }
      if (value <= 30 && !/^(?:an?|un|una|half|medi[oa]|еще)$/.test(f.slice(i, stop)) && !(few.length && few[few.length - 1].at + few[few.length - 1].text.length > i)) {
        const glued = /^[일이삼사오육칠팔구십백천만영공]+$/.test(f.slice(i, stop)) && !COUNTED.test(tail);
        // 三杯 are three cups, and 三花奶茶, 四海豆漿, 六味湯 are names: Chinese counts nothing without a word for the piece.
        if (!glued && !/[가-힣]/.test(f[i - 1] ?? "") && !(/[一-龥]/.test(f[i]) && !PIECE.test(tail))) few.push({ value, text: f.slice(i, stop), at: i, ...(Number.isNaN(low) ? {} : { low }) });
        // Two of something we have no word for: 두 사발, "hai bi đông", 兩鍋.
        if (value > 1 && !glued && !COUNTED.test(tail) && MEASURE.test(tail) && !/^(?:네|ba (?:me|toi|em|chau|cua)|nam (?:nay|ngoai|sau))/.test(f.slice(i, stop + 8))) loose.push({ value, text: f.slice(i, stop), at: i, thing: true });
      }
    }

    // "litro y medio", "day and a half", "за неделю": one, not written.
    const bare = unitAt(f, i);
    // "литр восемьсот", "kilo doscientos": thousandths of one.
    const grams = bare && ["L", "kg"].includes(bare.unit) && bare.end - i > 2 && f[bare.end] === " " ? numberAt(f, raw, bare.end + 1) : null;
    if (bare && grams && grams.value >= 100 && grams.value < 1000 && !unitAt(f, grams.end) && !unitAt(f, grams.end + 1)) {
      amounts.push({ value: 1 + grams.value / 1000, unit: bare.unit, text: f.slice(i, grams.end), at: i }); numbers.add(1 + grams.value / 1000);
      i = grams.end; continue;
    }
    // Russian says "часа два" for about two hours.
    // "метрах в десяти" is a distance, "часа в два" is a time.
    const gap = bare ? (/^ (?:[вн]а? )?/.exec(f.slice(bare.end, bare.end + 4))?.[0] ?? "") : "";
    const about = bare && /[а-я]/.test(f[i]) && gap && (gap === " " || !SINGLE[bare.unit]) ? numberAt(f, raw, bare.end + gap.length) : null;
    // "Час двадцать": an hour and twenty minutes.
    if (bare && about && /^час /.test(f.slice(i, i + 4)) && about.value >= 5 && about.value < 60 && !unitAt(f, about.end + 1)) {
      span(1, "hour", f.slice(i, i + 3), i); span(about.value, "minute", f.slice(i + 4, about.end), i + 4); i = about.end; continue;
    }
    if (bare && about && !/^(?:день|час|неделя|минута|год|месяц)$/.test(f.slice(i, bare.end)) && !/^ с (?:полов|четв)/.test(f.slice(about.end, about.end + 7)) && about.value > 1 && !unitAt(f, about.end + 1) && !(["count", "cups", "pills"].includes(bare.unit) && about.value > 24)) {
      const said = f.slice(i, about.end);
      const scale = bare.unit === "deg" ? /^ (?:по )?(?:(фаренгейт)|цельси)[а-я]*/.exec(f.slice(about.end, about.end + 18)) : null, hot = scale ? (scale[1] ? "F" : "C") : about.value > 60 ? "F" : "C";
      if (SINGLE[bare.unit]) span(about.value, SINGLE[bare.unit], said, i); else { amounts.push({ value: about.value, unit: bare.unit === "deg" ? hot : bare.unit, text: said, at: i, ...(bare.unit === "deg" && !scale && { guess: true }) }); numbers.add(about.value); }
      i = about.end + (scale?.[0].length ?? 0); continue;
    }
    if (bare) {
      HALF.lastIndex = bare.end;
      const half = HALF.exec(f), counts = half || /^(?:сут|(?:минуту|неделю|литр|стакан|чашк[ау]|кружк[ау]|бутылк[ау]|килограмм|фунт)(?![а-я])|(?:час|день|месяц) назад)/.test(f.slice(i)) || /(?:^| )(?:за|через|уже|целый|целую|лишний|по|больше|более|меньше|менее|около|почти|всего|лишь|только|en la|en el|trong|in the) $/.test(wordsBefore(f, i, 9));
      // "En la noche" is a time of day, not a length.
      if (counts && bare.end - i > 1 && !/^(?:yards?|nights?|noches?|hom|dem|ноч.*|[晚夜].*|[個个][晚夜].*)$/.test(f.slice(i, bare.end))) {
        const n = half ? 1 + piece(half[0]) : 1, end = half ? HALF.lastIndex : bare.end, said = f.slice(i, end);
        if (SINGLE[bare.unit]) span(n, SINGLE[bare.unit], said, i); else { amounts.push({ value: n, unit: bare.unit, text: said, at: i }); numbers.add(n); }
        i = end; continue;
      }
    }
    i++;
  }

  const both = `${raw}\n${f}`, topics = Object.keys(TOPICS).filter((id) => TOPICS[id].test(both) && !(id === "fridge" && justTheBox(f)));
  if (!topics.includes("power-out") && OUT_OF_FRIDGE.test(f) && !topics.includes("freezer")) for (const id of ["fridge", "food"]) if (topics.includes(id) && !(id === "food" && FOOD.test(f))) topics.splice(topics.indexOf(id), 1);
  if (topics.includes("food") && !topics.some((id) => ["power-out", "insulin-warm", "generator"].includes(id)) && IT_WENT.test(f) && f.search(COMING) < 0) topics.push("power-out");
  // "I'm up 50 ounces" is weight. "I'm up to 50 ounces" is water.
  if (!topics.includes("drinks") && !topics.includes("water") && (topics.includes("weight") || UP.test(f)) && !/\bup to\b/.test(f)) for (const a of amounts) if (a.unit === "oz" && !a.joined) { a.value = round(a.value / 16); a.unit = "lb"; }

  // ---- what each number belongs to
  const cuts = cutsOf(f), heads = headsOf(f, raw).filter((h) => (h.id !== "goods" && h.id !== "fluid") || !(MADE_OF[0].test(f.slice(h.end, h.end + 22)) || MADE_OF[1].test(wordsBefore(f, h.at, 28))));
  /** The clause, or the whole sentence, that a place is in. @param {number} at @param {number} end @param {boolean} [full] @returns {[number, number]} */
  const around = (at, end, full = false) => {
    let from = 0, to = f.length;
    for (const c of cuts) { if (full && !c.full) continue; if (c.end <= at) from = c.end; else if (c.at >= end) { to = c.at; break; } }
    return [from, to];
  };
  /** How far it is from a time or a number to the nearest of some words in its sentence. Another clause is further away. @param {{ at: number, end: number }} item @param {{ at: number, end: number }[]} words */
  const reach = (item, words) => Math.min(...words.filter((w) => w.end <= item.at || w.at >= item.end).map((w) => {
    const [from, to] = w.end <= item.at ? [w.end, item.at] : [item.end, w.at], between = cuts.filter((c) => c.at >= from && c.end <= to);
    return between.some((c) => c.full) ? Infinity : Math.max(0, to - from) + 20 * between.length;
  }), Infinity);
  /** Is it in the part of its sentence that asks? @param {number} at @param {number} end */
  const isAsked = (at, end) => { const [from, to] = around(at, end), stop = around(at, end, true)[1]; return (/[?？]/.test(f[stop] ?? "") && stop - to < 14) || ASKS.test(f.slice(end, to)) || IS_IT.test(f.slice(from, at)); };
  const endOf = (/** @type {{ at: number, text: string, end?: number }} */ item) => item.end || item.at + item.text.length;
  const people = times.length ? voicesIn(f, raw).filter((v) => v.who === "kin" || v.who === "other") : [];
  for (const item of [...amounts, ...times, ...spans, ...loose]) {
    const end = endOf(item), [from, to] = around(item.at, end), away = (/** @type {{ at: number, end: number }} */ h) => Math.max(0, item.at - h.end, h.at - end);
    let near = heads.filter((h) => h.at < to && h.end > from);
    // "8 feet wide", "a 15-foot cord": the size of a thing. The weather is not the room, when both are told.
    const wide = near.find((h) => h.id === "size" && h.at >= end && h.at - end < 2);
    if (wide && "value" in item) near = [wide];
    if (near.some((h) => h.id === "outdoors") && amounts.filter((a) => a.unit === "F" || a.unit === "C" || (a.unit === null && a.value > 10 && a.value < 130)).length < 2) near = near.filter((h) => h.id !== "outdoors");
    if ("unit" in item && measures(item.unit ?? "") === "length" && amounts.filter((a) => measures(a.unit ?? "") === "length").length < 2) near = near.filter((h) => h.id !== "others");
    // "My son gets out at half past eight".
    if ("lo" in item && !near.some((h) => OWN["power-out"].includes(h.id) || h.id === "insulin-warm") && !BEGAN_HERE.test(f.slice(from, to)) && people.some((v) => v.at >= from && v.end <= item.at)) near = [...near, { id: "doing", at: item.at, end: item.at }];
    // "I took the insulin out 26 days ago, when the power went": days of the insulin, not of the power.
    if ("n" in item && ["day", "week", "month"].includes(item.unit) && TOPICS["insulin-warm"].test(both) && near.every((h) => ["power-out", "fridge", "freezer", "insulin-warm", "person"].includes(h.id)) && ((near.some((h) => h.id === "insulin-warm") && WHEN_OUT.test(f.slice(from, to)) && !new RegExp(`(?:${WHEN_OUT.source})(?: \\S+){0,3} (?:for|por|durante|на) $`).test(f.slice(from, item.at)) && !(isAgo(f, item) && new RegExp(`(?:${WHEN_OUT.source})\\S*(?: \\S+){0,4} $`).test(f.slice(from, item.at)))) || (!near.some((h) => h.id === "person") && item.n * { day: 1, week: 7, month: 30 }[/** @type {"day" | "week" | "month"} */ (item.unit)] > 7 && (LAY.test(f.slice(from, to)) || (LAY.test(f.slice(...around(item.at, end, true))) && !TOPICS["power-out"].test(f.slice(from, to))))))) near = [...near.filter((h) => !["power-out", "fridge", "freezer", "insulin-warm"].includes(h.id)), { id: "insulin-warm", at: item.at, end: item.at }];
    if ("unit" in item && measures(item.unit ?? "") === "length") near = near.filter((h) => h.id !== "size" || !(BY_IT[0].test(wordsBefore(f, h.at, 16)) || BY_IT[1].test(f.slice(h.end, h.end + 4))));
    if (("lo" in item || "n" in item) && FROM_HOSPITAL.test(f.slice(from, to))) near = near.filter((h) => h.id !== "doing" && h.id !== "visit");
    // The insulin goes along on a trip.
    if ("n" in item && ["day", "week", "month"].includes(item.unit) && TOPICS["insulin-warm"].test(both) && (TRIP.test(f.slice(from, to)) || LAY.test(f.slice(from, to)))) near = near.filter((h) => h.id !== "doing");
    // "900 mg with my 40 mg pill": the pill has its own number.
    if ("value" in item) near = near.filter((h) => (h.id !== "pills" && !(h.id in ELSE)) || !amounts.some((a) => a.at !== item.at && a.at >= from && a.at < to && (h.at >= endOf(a) || h.end <= a.at) && Math.max(a.at - h.end, h.at - endOf(a)) < away(h)));
    // "Bathroom 6 times" is no 6 drinks. It may be when that is where, or when, they drink.
    const drunkAt = (/** @type {{ at: number, end: number }} */ h) => { const [start, stop] = around(h.at, h.end); return amounts.some((a) => a.at >= start && a.at < stop && measures(a.unit ?? "") === "volume"); };
    if ("unit" in item && item.unit === "count" && (HABIT.test(f.slice(...around(item.at, end, true))) || REFILLED.test(f.slice(from, to)) || heads.some((h) => OCCASIONS.includes(h.id) && drunkAt(h)))) near = near.filter((h) => !OCCASIONS.includes(h.id));
    // "I take metoprolol, 50 mg": a clause with nothing but the number belongs to the one before.
    if (!near.length && "value" in item && !/\p{L}/u.test((f.slice(from, item.at) + f.slice(end, to)).replace(/each|apiece|cada un[oa]|씩|moi vien|кажд\S+/g, ""))) near = heads.filter((h) => h.end <= item.at && item.at - h.end < 14).sort((a, b) => away(a) - away(b)).slice(0, 1);
    const said = "n" in item && item.day ? near.filter((h) => h.id !== "doing" || h.at >= item.at + item.text.length || h.at < item.at) : near;
    if (said.length) item.whose = [...new Set(said.sort((a, b) => away(a) - away(b)).map((h) => h.id))];
  }

  // "My dad was 162 pounds Monday": the day belongs to the weight beside it.
  // "We lost power 2 days ago but the insulin has been out for 30": the insulin has days of its own, and the 2 stay with the power.
  if (!EATABLE.test(f) && topics.includes("insulin-warm")) for (const s of spans) if (!spans.some((o) => !o.day && o.unit !== "hour" && o.unit !== "minute" && o.whose?.[0] === "insulin-warm" && !o.whose.includes("power-out") && hoursOf(o) !== hoursOf(s)) && s.unit !== "hour" && s.unit !== "minute" && s.whose?.includes("power-out") && !(s.unit === "day" && s.n < 2) && TAKEN_OUT.test(f)) s.whose = ["insulin-warm", ...s.whose.filter((id) => !["power-out", "fridge", "insulin-warm"].includes(id))];
  for (const t of times) if (t.whose && !t.whose.includes("weight")) { const [from, to] = around(t.at, t.end); if (amounts.some((a) => a.at >= from && a.at < to && ((a.unit === "kg" && a.value >= 25) || (a.unit === "lb" && a.value >= 55)))) t.whose = ["weight", ...t.whose]; }
  takeBack(f, amounts, spans, loose, times);

  // ---- times: which day, which one is now, and from when to when
  // "The 7th of last month", 지난달 7일.
  for (const t of times) if (t.on && t.on[0] === 0 && (LAST_MONTH[0].test(wordsBefore(f, t.at, 30)) || LAST_MONTH[1].test(f.slice(t.end, t.end + 34)))) t.on = [-1, t.on[1]];
  const clocks = times.filter((t) => !t.vague), used = new Set();
  for (const clock of clocks) {
    // "2 pm yesterday" is one time: the clock takes the day beside it, or the day its clause begins with.
    const day = times.find((t) => t.vague && !used.has(t) && (t.end <= clock.at ? /^[^\d.,;?!。，？！]{0,45}$/.test(f.slice(t.end, clock.at)) && !/\bit'?s\b|\bit is\b|\bnow\b|\bson las?\b|\bes la\b|\bahora\b|지금|現在|сейчас|bay gio/.test(f.slice(t.end, clock.at)) : t.at >= clock.end && /^\.?[^\d.?!]{0,5}$/.test(f.slice(clock.end, t.at)) && !(/[^\s]/.test(f.slice(clock.end, t.at)) && clocks.some((c) => c.at >= t.end && c.at - t.end < 14 && !/[.,;，。；]/.test(f.slice(t.end, c.at))))));
    if (!day || day.day === -7) continue;
    used.add(day);
    if (day.at < clock.at && !(clock.on && day.day === 0)) clock.from = day.at;
    const said = day.part ?? (day.weekday === null ? undefined : partAt(f, day.end + (/^,? ?(?:in the |at |por la |en la |de la |a la |的)?/.exec(f.slice(day.end))?.[0].length ?? 0))?.kind);
    if (clock.half && said) { clock.lo = clock.hi = to24(Math.floor(clock.lo / 60) || 12, said) * 60 + (clock.lo % 60); clock.half = false; }
    // "Back today at four": a day is named in front, and not only a part of it.
    if (day.at < clock.at && (day.weekday !== null || /^(?:today|hoy|오늘|今[天日]|hom nay|сегодня|yesterday|ayer|어제|昨|hom qua|вчера)/.test(day.text))) /** @type {any} */ (clock).fresh = true;
    clock.part ??= said;
    clock.weekday = day.weekday;
    clock.day = day.day === null ? null : day.day + (day.night && clock.lo < 360 && !clock.half && !times.some((t) => t !== day && t.day === 0 && t.at < clock.at && /^(?:today|hoy|오늘|今[天日]|(?:dem )?hom nay|сегодня)/.test(t.text)) ? 1 : 0);
  }
  // "Tuesday at noon ... at 2:00 PM ... Wednesday at 3:00 PM": a clock with no day is of the day that was named last, or of the next one when it is earlier than the hour before.
  if (new Set(times.filter((t) => t.weekday !== null || (t.day !== null && t.day > -7)).map((t) => t.weekday ?? `d${t.day}`)).size > 1) {
    /** @type {typeof times[number] | null} */ let last = null;
    for (const t of [...times].sort((a, b) => a.at - b.at)) {
      if (t.weekday !== null || (t.day !== null && t.day > -7)) last = t; else if (last && !t.vague && !t.on && t.lo === t.hi && (!t.half || t.lo + 720 > last.lo)) {
        const next = last.lo === last.hi && !last.half && !t.half && t.lo < last.lo ? 1 : 0;
        if (last.weekday !== null) { t.weekday = (last.weekday + next) % 7; if (!next) /** @type {any} */ (t).lent = last; } else t.day = /** @type {number} */ (last.day) + next;
        last = t;
      }
    }
  }
  // "It is 7 now" says what time it is, not when something began.
  const dated = (/** @type {Time} */ t) => t.weekday !== null || !!t.on;
  const lead = (/** @type {typeof times[number]} */ t) => f.slice(Math.max(0, (t.from ?? t.at) - 40), t.from ?? t.at);
  const present = times.filter((t) => !used.has(t) && (!t.vague || dated(t)) && [t.at, t.from ?? t.at].map((at) => wordsBefore(f, at, 40)).some((before) => (dated(t) && /(?:today|hoy|오늘[은이]?|今天|hom nay|сегодня)(?:'s|,)? (?:уже )?(?:(?:which|que) )?(?:(?:it'?s|is|es|la) )?(?:the |el )?$|(?:今天是?|오늘[은이]? ?|и?сегодня )$/.test(before)) || (dated(t) && t.vague && ((/(?:^|[.!?;,] )(?:it'?s|it is|(?:ya )?es)(?: already)? $/.test(before) && /^(?: (?:now|today|already|ya))?(?:[.,;!?]|$| (?:and|y)\b)/.test(f.slice(t.end))) || (/(?:^|[.!?;,] )$/.test(before) && /^(?:이에요|예요|입니다|이고|인데|이야)(?:[ .,!]|$)/.test(f.slice(t.end))))) || (!t.on && /(?:now|(?:watch|phone|clock) (?:says|shows)|reloj (?:marca|dice)|ahora|ya|gio|지금은?|現在是?|现在是?|這會兒|這時候|此刻|眼下|顯示|而家|依家|ahorita|bay gio|сейчас|уже)[ ,]*(?:(?:it'?s|is|son las|es la|las|la|deben? ser|уже|about|around|almost|nearly|like|casi|como|почти|где-то|gan|khoang|da|moi|거의|벌써|한|막|이제) |快要?|大概|差不多|大[約约]|已[經经]|都|才|了)*$/.test(before)) || /^ ?(?:right )?(?:now|ahora|인데 지금|인 지금|сейчас)(?![a-zа-я])/.test(f.slice(t.end))));
  for (const t of times) { const { lent } = /** @type {any} */ (t); if (lent && present.includes(lent)) { t.weekday = null; t.day = 0; } }
  // "Out since 4, it's 6 now" often drops the "now", and may come the other way round.
  for (const t of clocks) if (clocks.length > 1 && !present.length && !used.has(t) && (t.from !== undefined || !dated(t)) && /(?:^|[^a-z])(?:it'?s|it is|(?:ya |y )?son las?|(?:ya |y )?es la) (?:(?:about|almost|nearly|like|already|only|casi|como|apenas) )*$/.test(lead(t))) present.push(t);
  for (const t of clocks) if ([f, raw].some((s) => EVERY.test(wordsBefore(s, t.at, 24))) || /^ ?마다/.test(f.slice(t.end))) used.add(t);
  // "Off when I got home at 8", "I found it out this morning": at least since then.
  for (const t of times) { const [from, to] = around(t.at, t.end), part = f.slice(from, to); const nearest = (/** @type {RegExp} */ re) => reach(t, [...f.matchAll(re)].map((m) => ({ at: m.index, end: m.index + m[0].length })).filter((w) => w.at >= from && w.end <= to)); if (!FROM.test(lead(t)) && (nearest(FOUND) < nearest(BEGAN) || (!t.vague && (ALREADY.test(part) || (t.whose?.some((id) => id === "doing" || id === "hour") && (part.search(BEGAN) < 0 || /đã/.test(raw.slice(from, to)))))))) t.already = true; }
  for (const t of clocks) {
    const front = f.slice(Math.max(0, (t.from ?? t.at) - 24), t.from ?? t.at), back = f.slice(t.end, t.end + 12), says = (/** @type {RegExp[]} */ [before, behind]) => before.test(front) || behind.test(back);
    const tail = [PAST_HOUR, AFTER_HOUR].map(([, behind]) => behind.exec(back)?.[0].length ?? 0).find(Boolean);
    if (tail) t.end += tail + (/^[가-힣]*,? ?/.exec(f.slice(t.end + tail))?.[0].length ?? 0);
    if (says(PAST_HOUR)) t.late = 1; else if (says(AFTER_HOUR)) t.late = Infinity; else if (says(BEFORE_HOUR)) t.already = true;
  }
  const periods = periodsOf(f, raw, times.filter((t) => !used.has(t) && (!t.vague || t.weekday !== null)), present, spans, cuts, reach);
  for (const t of present) used.add(t);

  /** @param {(typeof times)[number]} t @returns {Time} */
  const plain = ({ text: said, at, day, weekday, lo, hi, half, on, whose, period, ended, already, began, late, over, beside }) => ({ text: said, at, day, weekday, lo, hi, half, ...(on && { on }), ...(whose && { whose }), ...(ended && { ended }), ...(period && { period }), ...(already && { already }), ...(began && { began }), ...(late && { late }), ...(over && { over }), ...(beside && { beside }) });

  // ---- amounts: their units, their bounds, and how they go together
  // "151 on Monday, 157 today, in pounds", "up 3.2, pounds I mean": the unit stands alone.
  const own2 = f.replace(/(?:\bnot|\bno|(?<![а-я])не|\bkhong phai|不是)(?: in| en| в)? ?(?:lbs?|pounds?|libras?|kgs?|kilos?|фунт[а-я]*|кило[а-я]*|磅|公斤|pao|k[iy])(?![a-z])|(?:파운드|킬로|키로)(?:가|는)? 아니/g, " ");
  // "70, today 72, in kg, and I don't know what that is in pounds": where both are named nobody can tell from here.
  const [pounds, kilos] = [/\blbs?\b|\bpounds?\b|\blibras?\b|파운드|磅|фунт/, /\bkgs?\b|\bkilos?\b|킬로|키로|公斤|\bk[iy]\b|килограмм|(?<![а-я])кг/].map((re) => re.test(own2)), alone = pounds === kilos || amounts.some((a) => a.unit === "kg" || a.unit === "lb") ? null : pounds ? "lb" : "kg";
  const bodies = ours(amounts.filter((a) => a.unit === null && !a.counted && a.value >= 35 && a.value < 700));
  const lone = amounts.filter((a) => a.unit === null && !a.counted), own = bodies.length === 2 && Math.abs(bodies[0].value - bodies[1].value) < bodies[0].value * 0.15 ? bodies : lone.length === 1 && lone[0].value < 35 && (TOPICS.weight.test(f) || UP.test(f)) ? lone : [];
  // "181.6 today, 179.6 yesterday, 2.0 lb in a day".
  const change = bodies.length === 2 ? amounts.find((a) => (a.unit === "kg" || a.unit === "lb") && Math.abs(Math.abs(bodies[0].value - bodies[1].value) - a.value) < 0.06)?.unit : null;
  if (change) for (const a of bodies) { a.unit = change; delete a.guess; settled(loose, a.at); }
  if (alone) for (const a of own) { a.unit = alone; delete a.guess; settled(loose, a.at); }
  // Nobody eats 1,200 grams of sodium, and a blood test says 140. "Sodium: cereal 220, soup 890" is a list.
  const salty = topics.includes("sodium") ? amounts.filter((a) => a.unit === null && !a.counted && a.value >= 50 && a.value < 20000 && !foreign(a, "sodium")) : [];
  if (salty.some((a) => a.value >= 300 && (salty.length > 1 || a.whose?.includes("sodium"))) || /(?<![\d.] ?)(?:\bmgs?\b|milligram|miligramo|밀리그|毫克|(?<![а-я])мг)/.test(f)) for (const a of salty) { a.unit = "mg"; delete a.guess; settled(loose, a.at); }
  // "5 bottles of 500": milliliters.
  for (const a of amounts) if (a.unit === null && !a.counted && a.value >= 100 && a.value <= 2000 && !topics.includes("sodium") && amounts.some((c) => c.unit === "count" && between(f, a, c).length < 24 && (topics.includes("drinks") || /bottle|botell|\bchai\b|бутыл|생수|물병|[瓶樽]/.test(c.text)))) { a.unit = "mL"; delete a.guess; settled(loose, a.at); }
  together(f, spans, amounts);
  warmer(f, amounts, loose);
  for (const a of amounts) { const end = a.at + a.text.length; if (TOLD.test(f.slice(Math.max(0, a.at - 40), Math.min(f.length, end + 14))) && (RATE.test(f.slice(end, end + 24)) || RATED.test(wordsBefore(f, a.at, 14)))) a.advice = true; }
  packs(f, raw, amounts, few, loose);
  // "500 ml every three hours": nobody says for how long.
  for (const a of amounts) if (["drink", "label"].includes(sortOf(a.unit)) && [f, raw].some((s) => HOURLY.test(s.slice(a.at + a.text.length, a.at + a.text.length + 34)) || HOURLY_BEFORE.test(wordsBefore(s, a.at, 40)))) a.each = true;
  for (const a of amounts) if (a.unit && /各(?![種种位式自])[^，。,.;；]{0,16}$/.test(wordsBefore(f, a.at, 20))) a.each = true; // 早上、中午各喝一罐
  shares(f, amounts);
  strides(f, amounts);
  lend(f, raw, amounts, spans, loose);
  const copies = asMuch(f, amounts, spans, around);
  for (const { item } of copies) { numbers.add(sizeOf(item)); for (const l of loose) if (l.at < item.at + item.text.length && l.at + l.text.length > item.at) l.covered = true; }
  others(f, raw, [...amounts.filter((a) => !a.counted), ...spans], around, topics);
  // "Out from 2:10 to 3:30. Last month it was out a whole day": that was another one.
  if (periods.length) for (const [a, b] of bygone(f, times.filter((t) => !t.vague && !t.on))) for (const s of spans) if (!s.day && !s.aside && s.at >= a && s.at < b) { s.aside = "past"; s.clear = true; }
  const lengths = amounts.filter((a) => sortOf(a.unit) === "far" && !a.aside);
  for (const a of lengths) if (BOOK.test(f.slice(...around(a.at, a.at + a.text.length))) && lengths.some((o) => o !== a && !o.aside && !o.whose?.includes("size"))) a.aside = "heard";
  for (const s of spans) {
    const [front, back] = [wordsBefore(f, s.at, 30), f.slice(endOf(s), endOf(s) + 12)];
    if (!s.day && (SUPPLY[0].test(front) || SUPPLY[1].test(back))) { s.aside = "share"; s.clear = true; } else if (!s.day && (WILL_TAKE[0].test(front) || WILL_TAKE[1].test(back)) && !IS_BACK.test(f.slice(endOf(s), around(s.at, endOf(s), true)[1]))) s.doubt = true;
  }
  for (const a of amounts) {
    const end = a.at + a.text.length, part = ["drink", "label"].includes(sortOf(a.unit)) && !a.pack ? [f, raw].map((s) => PART.exec(wordsBefore(s, a.at, 40))?.[1] ?? PART_AFTER.exec(s.slice(end, end + 40))?.[0]).find(Boolean) : null;
    if (part) { a.whole = a.value; a.value = round(a.value / (/third|terci|трет/.test(part) ? 3 : 2)); numbers.add(a.value); }
  }
  shortOf(f, [...amounts.filter((a) => !a.counted), ...spans.filter((s) => !s.day)]);
  leftOver(f, raw, amounts);
  // "A pound and a half a day", and "two episodes of two hours each".
  for (const a of amounts) if (sortOf(a.unit) === "body" && (DAILY.test(wordsBefore(f, a.at, 34)) || DAILY_AFTER.test(f.slice(a.at + a.text.length, a.at + a.text.length + 16)))) a.rate = true;
  for (const s of spans) if (!s.day && !s.of && ([f, raw].some((t) => EACH_LONG.test(wordsBefore(t, s.at, 24))) || /^ ?(?:each\b|apiece|씩|cada un)/.test(f.slice(endOf(s), endOf(s) + 10)))) {
    const often = [...few, ...amounts.filter((a) => a.unit === null || a.unit === "count")].filter((n) => n.value > 1 && n.value <= 24).map((n) => n.value);
    s.times = often.length ? Math.max(...often) : 12; // nobody says how often
  }
  for (const item of [...amounts, ...spans]) {
    const end = item.at + item.text.length, before = wordsBefore(f, item.at, 28), after = f.slice(end, end + 32), later = after.replace(HEDGE, " ");
    const bound = item.text && BOUNDS.find(([, front, back]) => front.test(before) || back.test(after) || back.test(later));
    if ("n" in item && ["second", "minute"].includes(item.unit) && UNBOILED.test(before)) item.bound = "less";
    if ("value" in item && !item.again && ["drink", "label"].includes(sortOf(item.unit)) && (EXCESS.test(before) || EXCESS_AFTER.test(after) || EXCESS_VI.test(wordsBefore(raw, item.at, 28)))) item.open = true;
    // "Maybe a bit more" is maybe no more.
    if (bound && !item.bound && !("value" in item && item.value >= 25 && /^ ?(?:to|a|den|len|toi|до|到|->|에서) ?\d/.test(after))) { item.bound = bound[0]; if (later !== ` ${after}` && !bound[1].test(before) && !bound[2].test(after)) item.low ??= "n" in item ? item.n : item.value; }
  }
  // "About 700 mg, and the same at dinner": about as much.
  for (const { item, like } of copies) if (like.bound && !item.bound) { item.bound = like.bound; if (like.low !== undefined) item.low ??= round(like.low * (sizeOf(item) / sizeOf(like))); }
  // Every day that is named, also as "3 days ago", and the one an amount is of: the nearest in its sentence.
  /** @type {(Time & { at: number, end: number })[]} */ const named = [...times.filter((t) => !t.vague || !used.has(t)),
    ...spans.filter((s) => s.unit === "day" && !s.day && isAgo(f, s)).map((s) => ({ text: s.text, day: -s.n, weekday: null, lo: 0, hi: 1439, half: false, at: s.at, end: endOf(s) }))].sort((a, b) => a.at - b.at);
  const dates = named.map((t, i, all) => (t.day === null && t.weekday === null && !t.on && all[i - 1]?.day && !(/** @type {number} */ (all[i - 1].day) < -1 && cuts.some((c) => c.full && c.at >= all[i - 1].end && c.end <= t.at)) ? { ...t, day: all[i - 1].day } : t));
  const dayOf = (/** @type {{ at: number, text: string }} */ item) => {
    const far = dates.map((t) => reach({ at: item.at, end: item.at + item.text.length }, [t])), least = Math.min(...far, Infinity);
    return least < Infinity ? dates[far.indexOf(least)] : null;
  };
  tally(f, raw, amounts, around, dayOf, isAsked);
  for (const sort of ["drink", "label"]) {
    const own = amounts.filter((a) => sortOf(a.unit) === sort && !a.aside && !a.counted).sort((a, b) => a.at - b.at)[0], end = own ? own.at + own.text.length : 0;
    if (own && own.quoted !== true && !own.pack && !own.same && (ON_WHAT[0].test(wordsBefore(f, own.at, 28)) || ON_WHAT[1].test(f.slice(end, end + 32)) || /\b(?:more|extra|additional|another|mas|otr[oa]s?)\b|더|еще|лишн/.test(own.text)) && !/^ ?(?:more )?(?:left|to go|remaining|until|before)\b/.test(f.slice(end, end + 18))) own.open = true;
  }
  for (const a of amounts) if (a.unit === "count" && a.value < 1 && ONTOP.test(` ${wordsBefore(f, a.at, 12)}`)) a.top = true; // and half a can more
  spans.sort((a, b) => a.at - b.at);
  /** @type {typeof spans[number] | null} */ let past = null;
  /** @type {typeof spans} */ const told = [];
  for (const s of spans.filter((one) => !one.day && !one.aside && !["power-out", "insulin-warm"].every((what) => foreign(one, what)))) {
    const end = endOf(s), [from, to] = around(s.at, end), gap = past ? f.slice(endOf(past), s.at) : "";
    if (isAgo(f, s)) { s.ago = true; if (f.slice(from, to).search(ENDED) >= 0) s.ended = true; }
    if (past && !s.joined && s.at > past.at) {
      const asks = /[?？]/.test(f[around(s.at, end, true)[1]] ?? "");
      // The same length once more, in this unit or in another: "two weeks, fourteen days", "three hours ago, well, three hours now".
      const twin = s.same ? undefined : told.findLast((o) => Math.abs(hoursOf(o) / hoursOf(s) - 1) < 0.03), own = f.slice(from, to), other = NEXT.test(gap) || BEGAN_HERE.test(own) || DAYTIME.test(own);
      if (s.same) s.added = "clear";
      else if (twin && ((!!twin.ago !== !!s.ago && gap.length < 16 && !NEXT.test(gap)) || ((STAMMER.test(gap) && !/\d/.test(raw.slice(s.at, end)))) || (!NEXT.test(gap) && THEN_SO.test(f.slice(end, end + 14))) || (!other && !(asks && gap.length < 40 && / (?:and|y|va|и|plus) $|(?:하고|그리고) ?$/.test(` ${gap}`)) && (asks || !!twin.ago !== !!s.ago || twin.unit !== s.unit)) || (twin === past && twin.unit !== s.unit && SAME_AS.test(gap)))) s.again = true;
      // "Less than 4 hours, 3 hours": the second says it better.
      else if ((past.bound === "less" || past.bound === "most") && s.bound !== "less" && s.bound !== "most" && /^[\s,，、:：-]*$/.test(gap) && hoursOf(s) < hoursOf(past)) s.again = true;
      else if (doubted(gap)) { s.again = true; if (/(?<!\p{L})(?:or|o|или|hay|hoac)(?!\p{L})|아니면|또는|或|還是/u.test(gap)) s.or = true; }
      // "3 hours, not 5 yet" says one length twice.
      else if (s.bound === "less" || s.bound === "most") { if (NOT.test(gap) && NOT_YET.test(f.slice(s.at - 12, end + 16))) s.again = true; else delete s.again; }
      // Three days at the neighbor's and two hours at mine are no sum. Insulin takes its days along.
      else if ((topics.includes("insulin-warm") || ![past, s].some((one) => one.whose?.includes("others"))) && gap.length < 90 && (NEXT.test(gap) || NEXT.test(s.text) || (DAYTIME.test(f.slice(...around(past.at, endOf(past)))) && [f.slice(around(s.at, end)[0], s.at), f.slice(end, end + 18)].some((near) => DAYTIME.test(near)) && !SO.test(gap.slice(-14))) || (topics.includes("insulin-warm") && SPELL.test(f.slice(endOf(past), endOf(past) + 16)) && SPELL.test(f.slice(end, end + 16))) || /^ ?(?:more|mas|[이가은는을를도]? ?더|nua|еще)/.test(f.slice(end, end + 6)) || (/ (?:and|y|va|и|а) |그리고|하고|[가-힣]고 /.test(` ${gap} `) && s.whose?.some((id) => OWN["power-out"].includes(id) || id === "insulin-warm")))) s.added = "clear";
    }
    const before = past && past !== s && past.at > (s.at - 90) ? null : times.filter((t) => t.period && t.end <= s.at).sort((a, b) => b.end - a.end)[0], since = before ? f.slice(before.end, s.at) : "";
    // "Out from 8 to 11:30, so for three and a half hours" is one length told twice.
    const on = /(?:\bagain|another|\bmore|\botr[oa]s?|\bthem|ещё|еще|또|又|再|더)[^.,;?!。，]{0,12}$/.test(wordsBefore(f, s.at, 24)) || /^ ?(?:more\b|longer\b|mas\b(?! (?:de|que)\b)|[이가은는을를도]? ?더|nua\b|еще)/.test(f.slice(end, end + 8)), same = !on && !/more|\bmas\b|더|\bthem\b|\bnua\b|еще|[再又]/.test(s.text) && !/(?:then|after that|luego|despues|\broi|sau do|потом|затем|然後|後來|接著|그 ?(?:뒤|다음)에?|나중에) ?(?:for |por |for about )?$/.test(since) && periods.some((p) => p.hours.some(([least, most]) => Math.abs(least - hoursOf(s)) < 0.13 && most - least < 0.1));
    if (before && since.length < 90 && !same && (NEXT.test(since) || LATER_ON.test(since))) s.more = true; else if (same) s.so = true;
    if (/(?:\bso\b|\bthat'?s\b|\bmakes\b|\bo sea\b|\bson\b|tinh ra|vi chi|\bla\b|вышл\S+|это|итого|算|共|就是|이?니까|총|합쳐|=|- )[^.,;?!。，\d]{0,14}$/.test(wordsBefore(f, s.at, 28))) s.so = true;
    if (on) s.more = true;
    past = s;
    if (!s.joined) told.push(s);
  }
  // "Ten days there, ten days at the shelter, nine more at home": a list with one more at its end is a sum.
  for (const [i, s] of told.entries()) if (i && !s.added && !s.again && !s.ago && !s.or && !s.bound && told.slice(i + 1).some((o) => o.more && o.added === "clear")) s.added = "clear";
  for (const s of spans) if (ONLY.test(wordsBefore(f, s.at, 40)) || ONLY_AFTER.test(f.slice(s.at + s.text.length, s.at + s.text.length + 6))) s.only = true;
  for (const s of spans) {
    const end = s.at + s.text.length, [from, to] = around(s.at, end);
    // "3 lb in a day" is quoted as a whole.
    if (LAY.test(f.slice(from, to)) && !MAY.test(f.slice(from, to))) s.lay = true;
    const named = LIMIT.test(f.slice(from, s.at)) || amounts.some((a) => a.quoted === true && a.at >= from && a.at < to && !(s.lay && (a.unit === "F" || a.unit === "C")));
    // "Not a full day yet" is said of their own time.
    if ((s.bound === "less" || s.bound === "most") && !named && (!isAsked(s.at, end) || NOT_OVER.test(f.slice(Math.max(0, s.at - 16), end + 10)))) s.quoted = "maybe"; else if (named || quotes(f, s.at, end) || (spans.some((o) => o !== s && !o.day && !o.aside && !o.joined && (o.n !== s.n || o.unit !== s.unit)) && (NEEDED.test(f.slice(Math.max(from, s.at - 26), s.at)) || NEEDED_AFTER.test(f.slice(end, end + 14)) || (isAsked(s.at, end) && FULL.test(f.slice(Math.max(from, s.at - 10), end + 10))))) && !spans.some((o) => o.joined && o.at > end && o.at - end < 6)) s.quoted = true;
    if (!s.day && !(s.unit === "day" && s.n === 1) && allowed(f, s.at, end, isAsked(s.at, end), false, false)) s.allowed = true;
    // "They come in 30 minutes" is no length of what goes on now; "it came back 3 hours later" is.
    // "Out for two hours after dinner" is how long. "Two weeks first, and the two weeks after": both are.
    const lasts = /\b(?:for|por|durante|trong|suot)(?: about| nearly| almost| unas| casi)? $|(?:на|в течение) $/.test(wordsBefore(f, s.at, 22)) || (/\b(?:sat|been|stayed|left|kept|lasted|lay|remained)(?: out| outside| there| warm)?(?: about| another| like)? $/.test(wordsBefore(f, s.at, 30)) && /^ ?after/.test(f.slice(end))) || spans.some((o) => o !== s && o.at < s.at && /^ ?(?:dau\b|처음|first|primer)/.test(f.slice(endOf(o), endOf(o) + 8)));
    if (!lasts && (LATER.test(f.slice(end)) || (WITHIN.test(wordsBefore(f, s.at, 12)) && !AGO.test(f.slice(end)) && !SO_LONG_OUT.test(f.slice(end)))) && f.slice(from, to).search(ENDED) < 0) s.later = true;
    if (TIE.test(wordsBefore(f, s.at, 24)) || TIE_AFTER.test(f.slice(end, end + 6))) s.tied = true;
  }
  /** How near a word is to a length of time; one in another clause is further than any in its own. @param {Span & { at: number }} s @param {RegExp} words */
  const far = (s, words) => Math.min(...[...f.matchAll(words)].map((m) => {
    const [from, to] = m.index < s.at ? [m.index + m[0].length, s.at] : [s.at + s.text.length, m.index];
    return Math.max(0, to - from) + (cuts.some((c) => c.at >= from && c.end <= to) ? 200 : 0);
  }), Infinity);
  for (const [i, s] of spans.entries()) {
    if (s.joined && spans[i - 1]?.of) s.of = spans[i - 1].of;
    else if (!s.joined && ["second", "minute", "hour"].includes(s.unit) && !s.day && !foreign(s, "boil-time") && far(s, BOIL) < Infinity && far(s, BOIL) <= far(s, LASTING) && far(s, BOIL) <= far(s, STANDS)) {
      const front = wordsBefore(f, s.at, 48), back = f.slice(s.at + s.text.length, s.at + s.text.length + 52);
      s.of = isAgo(f, s) || UNTIL_BOIL.some(([a, b]) => (!a || a.test(front)) && (!b || b.test(back))) ? "boiled" : "boil";
    }
  }

  // Water that never came to a boil boiled for no time, however long it stood on the stove.
  const cold = neverBoiled(f);
  if (cold) {
    for (const s of spans) if (["second", "minute", "hour"].includes(s.unit) && !s.day && (s.of || !foreign(s, "boil-time"))) { delete s.of; s.aside = "back"; s.clear = true; }
    spans.push({ n: 0, unit: "minute", of: "boil", untold: true, text: f.slice(cold.at, cold.end), at: cold.at, end: 0 }); numbers.add(0);
    if (!topics.includes("boil-time") && f.search(BOIL) < 0) topics.push("boil-time");
  }
  // A distance elsewhere cannot cancel an explicit placement in the house.
  const inside = f.search(OTHERS) >= 0 ? null : indoors(f, topics.includes("generator"), amounts.some((a) => a.unit && measures(a.unit) === "length"));
  if (inside) { amounts.push({ value: 0, unit: "feet", untold: true, text: f.slice(inside.at, inside.end), at: inside.at, whose: ["generator"] }); numbers.add(0); if (!topics.includes("generator")) topics.push("generator"); }

  // A total has everything in it that was named before. What is put on top of it has not.
  const sums = amounts.filter((a) => a.total && !a.aside && a.quoted !== true && (!foreign(a, "drinks") || !foreign(a, "sodium"))), sum = sums.length ? Math.max(...sums.map((a) => a.at)) : -1;
  const within = (/** @type {number} */ at) => sum >= 0 && (at <= sum || !MORE.test(` ${f.slice(Math.max(sum, at - 40), at)}`));
  // Four bags from the market are not eaten yet.
  const carried = (/** @type {{ at: number, text: string, each?: boolean }} */ n) => { const part = around(n.at, n.at + n.text.length); return !n.each && (CARRIED.test(f.slice(...part)) || BOUGHT.test(f.slice(...part))) && !TOOK.test(f.slice(...part)) && !FINISHED.test(f); };
  for (const n of [...amounts.filter((a) => a.unit === null || a.unit === "count" || a.each || (topics.includes("sodium") && a.unit === "cups")), ...loose]) if ((within(n.at) && !("unit" in n && n.unit === "count" && n.whose?.includes("drinks") && !n.whose.includes("sodium") && sums.every((a) => sortOf(a.unit) === "label"))) || carried(n)) n.covered = true;
  const of = (/** @type {string[]} */ ...units) => amounts.some((a) => a.unit && units.includes(a.unit));
  const add = (/** @type {string} */ id, /** @type {string[]} */ units) => { if (!topics.includes(id) && amounts.some((a) => a.unit && units.includes(a.unit))) topics.push(id); };
  add("weight", ["kg", "lb"]); add("drinks", ["L", "mL", "cups", "oz", "quarts", "pints", "gallons"]); add("blood-pressure", ["mmHg"]); add("blood-sugar", ["mg/dL", "mmol/L"]);
  if (heads.some((h) => h.id === "insulin-warm") && !topics.includes("insulin-warm")) topics.push("insulin-warm");
  if (topics.includes("insulin-warm") && (HEAT.test(f) || of("F", "C"))) topics.push("insulin-temp"); else add("fever", ["F", "C"]);
  // "I let the tap water go for two minutes", "dejé el agua al fuego".
  if (f.search(BOIL) < 0 && (topics.includes("water") || ON_FIRE.test(f)) && spans.some((s) => ["second", "minute"].includes(s.unit))) { topics.push("boil-time"); for (const s of spans) if (["second", "minute"].includes(s.unit) && !s.aside && !foreign(s, "boil-time")) s.of = "boil"; }
  if (f.search(BOIL) >= 0) topics.push("boil-time");
  // "Two and a half hours, and it came back." "Cúp 2 tiếng rưỡi thôi." Said of nothing else that lasts for hours.
  if (!topics.some((id) => MATTERS.includes(id)) && spans.some((s) => s.unit === "hour" || s.unit === "minute") && UNNAMED_CUT.test(f)) topics.push("power-out");
  // 昨晚11點停到今早4點: it stopped until four, and there is food to think of.
  if (!topics.some((id) => MATTERS.includes(id)) && times.some((t) => !t.vague) && /停到/.test(f) && (FOOD.test(f) || /[蛋菜奶冰]/.test(f))) topics.push("power-out");
  // "Nine days out of the fridge": no food is asked about after nine days.
  if (!topics.includes("insulin-warm") && !topics.includes("generator") && !FOOD.test(f) && spans.some((s) => !s.day && !s.aside && ((s.unit === "day" && s.n >= 2) || s.unit === "week" || s.unit === "month")) && (OUT_OF_FRIDGE.test(f) || OUT_FOR_DAYS.test(f))) { topics.push("insulin-warm"); for (const id of ["power-out", "fridge", "food"]) if (topics.includes(id) && !COOLED_FOOD.test(f)) topics.splice(topics.indexOf(id), 1); }
  // A pen that lay in a drawer for thirty days, in a room of 82 F, and nobody says what is in it.
  if (!topics.includes("insulin-warm") && !FOOD.test(f) && LEFT_FOR_DAYS.test(f) && of("F", "C") && spans.some((s) => !s.day && !s.aside && s.lay && ["day", "week", "month"].includes(s.unit))) topics.push("insulin-warm");
  // The degrees of the room are the insulin's too, and no fever.
  if (topics.includes("insulin-warm") && of("F", "C") && !topics.includes("insulin-temp")) { topics.push("insulin-temp"); if (topics.includes("fever")) topics.splice(topics.indexOf("fever"), 1); }
  if (!topics.includes("generator") && !topics.includes("flood") && of("feet", "m", "yards") && ((FROM_HOUSE.test(f) && !otherThing(f)) || awayFrom(f))) topics.push("generator");
  if (topics.includes("generator") && (FAR.test(f) || of("feet", "m", "yards", "inches", "cm"))) topics.push("generator-distance");
  const medicines = [...new Set(medicinesAt(f).flatMap(({ names }) => names))];
  if (medicines.length && !topics.includes("pills")) topics.push("pills");
  if (medicines.includes("acetaminophen") && !topics.includes("acetaminophen")) topics.push("acetaminophen");
  const up = UP.test(f), down = DOWN.test(f);
  return {
    amounts: amounts.filter((a) => !a.counted).map(({ counted, copy, ...amount }) => amount), periods,
    times: times.filter((t) => !used.has(t)).map(plain), now: present.map(plain), loose: loose.map((number) => ({ ...number, ...(!number.thing && !MORE.test(` ${wordsBefore(f, number.at, 12)}`) && [...amounts.filter((a) => a.unit && !a.aside), ...(HEAT.test(f.slice(...around(number.at, number.at + number.text.length))) ? [] : spans)].some((a) => a.at < number.at && ("n" in a ? a.n : a.value) === number.value) && { again: true }), ...((quotes(f, number.at, number.at + number.text.length) || STOP_AT.test(wordsBefore(f, number.at, 14)) || amounts.some((a) => a.at === number.at && a.quoted === true)) && { quoted: true }), ...(amounts.find((a) => a.at === number.at)?.aside && { aside: amounts.find((a) => a.at === number.at)?.aside }) })), sips: sipsOf(f, amounts, (at) => !within(at) && !countedIn(f, ...around(at, at + 1, true))), extra: few.some((n) => n.value === 1 && SAME_AGAIN.test(f.slice(Math.max(0, n.at - 8), n.at + n.text.length + 22))) ? 2 : HALF_MORE.test(f) ? 1.5 : EXTRA.test(f) ? 1.3 : 0,
    spans: spans.map(({ end, ...length }) => length), topics, numbers, slots: Object.keys(SLOTS).filter((id) => SLOTS[id].test(f)), medicines,
    dir: up === down ? null : up ? "up" : "down", pair: pairOf(f, amounts, topics, dates, dayOf),
  };
}
