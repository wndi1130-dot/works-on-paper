// The second count. hear.js reads a sentence the way people mean it, and it can be wrong about that.
// This file reads no sentence. It lists every number that was typed with the unit behind it, and looks at what the first count did with each.
// A number that the first count left out, or took fewer times than something was counted, needs a reason that stands right at it: it is the limit itself, the sum of the others or one of them said again,
// or a word beside it says why: taken back, somebody else's, of another day, left over, a part of it, another matter. Without one it is added.
// The same goes for a time of the day that the first count left out, for "the same amount again", for a weight that was compared with no other, and for every other limit that the message speaks of.
// "Not over" is said when both counts agree. When they do not, the answer stays open, and the paper is there to be read.
//
// How good it is, is measured by breaking the first count on purpose: tests/sheet/faults.test.mjs takes one number after the other away from it and counts how often the second one notices.

import { AT_LIMIT, BODY_HEAT, BOOK, ELSE, HALF, HEAT, KO_DAY, KO_DAYS, MANY, NAMES, OFTEN_AFTER, OLD, PAST_IT, PRICE, piece, plain, unitAt } from "./hear.js";
import { medicinesAt } from "./medicines.js";
import { numberAt, TONES } from "./numbers.js";
import { announced } from "./elsewhere.js";
import { foldOf, partOf, swaysIn } from "./sway.js";
import { convert, measures, wordsBefore } from "./units.js";

/** @typedef {import("./lines.js").Line} Line */
/** @typedef {{ value: number, low: number, unit: string | null, at: number, end: number, grew?: boolean }} Item  low: the smaller end of "1-2 liters"; grew: the first count made more of it than was typed */
/** @typedef {{ day: number | null, lo: number, hi: number, half: boolean, used: boolean, at: number, end: number }} Clock  minutes after midnight, at least and at most; half: morning or afternoon was not said; used: the first count measured from it or to it */
/** What the first count did. taken: what it counted, in the unit of the line, every copy by itself. worked: what it worked into another number. elsewhere: what it counted for another matter. other: a gain of a week beside the one of a day, which has a line of its own. heard: every number it saw at all, counted or not. pair: the two weights it compared. quoted: what it took for the limit said back. moments: what it read as a time of the day.
 * @typedef {{ at: number, end: number }} Spot
 * @typedef {{ taken: (Spot & { value: number, total?: boolean })[], worked?: Spot[], quoted?: Spot[], moments?: Spot[], elsewhere?: Spot[], other?: Spot[], heard?: Item[], periods?: number, clocks?: Clock[], given?: number, pair?: [number, number] | null, short?: boolean, over?: boolean }} First  short: the first count says that it is too little, and the question is whether it may be enough; over: it says that the line is reached, and the question is whether every number that it counted stands */

/** What stands beside a number, in English, Spanish, Korean, Chinese, Vietnamese and Russian. The text is folded: no accents, е for ё, and traditional characters. */
const LISTS = {
  /** Taken back, or never so. */
  BACK: [/\bnot?\b|n't\b|\bnever\b|instead|\bwait\b|\bi mean|\bmeant\b|actually|\bwrong|\bmis(?:read|count|took)|\bthought\b|\bfigured\b|\bassumed\b|scratch|correct/,
    /\bni\b|\bnunca\b|\bsino\b|\bcrei|\bpens[ea]|equivoc|perdon|\bdigo\b|en vez|en lugar|corrij|\bparec/, /아니|않|안 |못|말고|잘못|착각|줄 ?알|정정|아차|대신|헷갈|생각/, /不(?![只止])|沒|無|別|錯|以為|更正|而是|本來|其實|未/,
    /khong|\bchua\b|\bchu\b|\bnham\b|\btuong\b|xin loi|thay vi|thuc ra|\bnghi\b/, /(?<![а-я])не|(?<![а-я])ни(?![а-я])|ошиб|думал|(?<![а-я])(?:по)?казал(?:ось|ась|ись|ся)|вернее|точнее|вместо|перепут|оговор/],
  /** Of another day. */
  THEN: [/yesterday|last (?:night|week|month|time|year)|usual|normal|\bother day|tomorrow/, /\bayer\b|\banoche|pasad[oa]|normalmente|\bmanana (?:voy|sera|va)|antier|anteayer/, /어제|그제|지난|저번|평소|보통|내일/, /昨|前天|上[個]?[週月次]|平常|平時|明天|(?<![午上晚天飯餐點時覺睡])以前/, /hom qua|hom kia|(?:tuan|thang|lan|hom) truoc|ngay mai|binh thuong/, /вчера|прошл|обычно|завтра(?!к)/],
  /** Not taken in, or still to come. */
  LEFT: [/\bleft\b|remain|\bspare\b|short of|\bshy of|except|\ball but\b|minus|\bto go\b/, /\bqued|\bfalta|\bsobr|(?<!\bal |\blo |\bo )\bmenos\b|except|salvo/, /남(?!짓)|모자|부족|빼/, /剩|差(?!不多)|還可|還能|扣/, /\bcon lai|\bthieu|\btru\b|\bnua\b/, /(?<![а-я])остал|хват|кроме|минус/],
  /** A part of it. */
  HALF: [/\bhalf\b|\bthird|quarter|percent|%/, /\bmitad|\btercio|\bcuart/, /절반|반만|퍼센트|프로/, /半|分之/, /phan tram|\bnua (?:chai|ly|binh|coc|goi)/, /половин|трет[ьи]|четверт|процент/],
  /** What it came in. */
  PART: [/\bjug|pitcher|bottle|carton|thermos|cooler|\bbox|\bbag|\bpack|\bjar\b|label|bought|\bbuy/, /jarra|botella|termo\b|\bcaja|\bbolsa|paquete|etiqueta|compr/, /짜리|병|통|봉지|포장|라벨|샀|사 ?왔/,
    /瓶|壺|罐|包裝|標籤|標示|買/, /\bbinh\b|\bchai\b|\bgoi\b|\bmua\b/, /бутыл|банк|пачк|упаков|купил/],
  /** Inside another number. */
  INSIDE: [/\bof (?:that|this|it|which|them|those)\b|includ|counting/, /de (?:es[oa]s?|l[oa]s cuales)|inclu|contando/, /그 ?중|포함|(?:다|전부|모두) ?(?:넣|더한|친|센)/, /其中|包括|包含|含|算進/, /trong do|ke ca|\bgom\b|\btinh (?:ca|luon|het|chung)\b|\bcong ca\b/, /из них|включая|считая|в том числе|(?<![а-я])вошл|(?<![а-я])входит|учтен/],
  /** All of them. */
  ALL: [/total|altogether|\bin all\b|\bsum\b|\badds? up|\bso\b|that'?s|that is|makes?\b|equal|=|comes? to|came to/, /\bson\b|\bsum|\bjunt|o sea|es decir|\bhacen?\b|\bllevo\b/, /총|합|전부|모두|다 해|즉|그러니까|해서/, /共|總|合計|加起來|就是|等於|全部|算/, /\btong|\bcong\b|\btuc\b|\bla\b|tat ca|\bca\b|\btinh\b/, /всего|итого|сумм|вместе|то есть|(?<![а-я])это(?![а-я])|вышл|получ/],
  /** Taken in once more, so the same number twice is twice as much. */
  TOOK: [/\bdr[aiu]nk\b|\bhad\b|\bate\b|finish|another|(?<!\b(?:no|nothing|any) )\bmore\b|again|\bplus\b|\balso\b|\btoo\b(?! (?:much|many|long|far|close|hot|warm|salty|little))|\band #/, /\btom[eo]\b|\bbeb[io]|\bcomi\b|\btermin|\botr[oa]|(?<!\b(?:nada|ningun[oa]?) )\bmas\b|tambien|\by #/, /마[셨시]|먹|또|더|다시|# ?도(?![가-힣])|추가/, /[喝吃飲]|又|再|也|還有/, /\buong\b|\ban\b|\bthem\b|\bnua\b|\bcung\b/, /выпи|(?<![а-я])пил|съе|допи|еще|тоже|снова|(?<![а-я])и #/],
  /** After something else, and on top of it. */
  LATER: [/\bagain\b|another|(?<!\b(?:no|nothing|any) )\bmore\b|\bthen\b|\blater\b|\bplus\b/, /otra vez|\bluego\b|(?<!\bnada )\bmas\b|despues|de nuevo/, /또|다시|더|그 ?(?:뒤|다음|후)|나중/, /又|再|後來|然後|接著/, /\bthem\b|\blai\b|\broi\b|\bnua\b/, /еще|снова|опять|потом|затем/],
  /** The line itself is named. */
  NAMED: [/limit|\bmax|(?<!sw)allow|suppos|\brule|cut-?off|sheet|paper|\bsays?\b|\bsaid\b|\btold\b|doctor|nurse|\bup to\b|\bunder\b|\bover\b|\bbelow\b|\babove\b|\bpast\b|exceed|within|\bthan\b|at (?:least|most)|\bshould|a day\b|per day|until|till|\breach|\bto\b|\bfull\b|\bor\b|\bvs\b|versus|almost|nearly|\bhas\b|\blasts?\b|good for|\bkeeps?\b/,
    /limite|\btope\b|maxim|permit|\bdeb[eo]|\bhasta\b|(?:mas|menos) de|debajo|dentro de|\bhoja\b|\bpapel|\bdice|\bdijo|doctor|medico|al dia\b|por dia|\bpas(?:ar|e|o|a|ado|ando)\b|minimo|\bllegar?\b|\ba\b|\bcasi\b|\btiene\b|\bdura|\baguant/,
    /한도|제한|기준|최대|까지|이하|이상|미만|초과|넘|이내|종이|적혀|써 ?있|라고|의사|간호사|하루에?|보다|채우|되|이면|거의|버티|보관|쓸 수|써도|# ?에(?:는|서)/, /上限|限|最多|至少|超|以內|以下|以上|內|紙|單子|寫|標準|規定|說|醫|一天|每天|低於|少於|多於|小於|大於|不到|不足|未|滿|到|夠|快|差不多|可以|能放|能用/,
    /gioi han|toi da|\bmuc\b|\bqua\b|\bvuot|\bduoi\b|\btren\b|cho phep|\bgiay\b|\bghi\b|\bdan\b|bac si|\bngay\b|\bhon\b|\bit nhat|\bden\b|\btoi\b|\bdu\b|\bgan\b|\bduoc\b/, /предел|лимит|норм|максим|(?<![а-я])до(?![а-я])|больше|меньше|более|менее|превы|свыше|бумаг|листк|листе|памятк|написан|врач|доктор|велел|сказал|можно|в день|в сутки|укладыва|почти|хран|годен|держ/],
};
/** What excuses a number only when it stands right at it. "#" is where the number was, and what comes with it is its own clause. In the same six languages. */
const AT_IT = {
  /** Not this many: "not 2 but 3", 2가 아니라, 不是2, "ni 2", "не 2, а 3". */
  NOT: [/\b(?:not|never|isn't|wasn't|weren't|aren't|ain't)(?: (?:the|a|an|my|really|exactly|even|quite|at|for|like|full|those|these|another)){0,2} ?#|n't (?:been|reached|hit|gotten to|got to|gain(?:ed)?|put on)(?: (?:even|quite|for|the|a))* ?#/,
    /\b(?:no|ni|nunca)(?: (?:es|son|era|eran|fue|fueron|de|los|las|el|la|unos|unas|siquiera|tanto como|llega|llego|llegan|llegaron|pasa|paso|pasan|pasaron|a)){0,4} ?#/, /# ?(?:정도|쯤|씩)?(?:이|가|은|는|도|까지는|까진|까지|이나)? ?(?:아니|안 ?(?:됐|됩|돼|되|넘|갔|찼|걸)|못 ?(?:넘|미|채|되)|말고|않)/,
    /(?:不是|並非|而非|不到|沒到|未到|未滿|不滿|不足|還沒到|還沒滿|不超過|沒超過)[^，。,.\d#]{0,2}#|沒有?#|# ?(?:都|還)?(?:不到|沒到|不足|未滿|不滿)/, /\b(?:khong phai(?: la)?|dau phai(?: la)?|chua(?: (?:den|toi|du|day|duoc))?|khong (?:den|toi|qua|day)|chu khong)(?: (?:la|co|den|toi|tron|du|hon))? ?#/,
    /(?<![а-я])(?:не|ни)(?: (?:на|в|с|за|около|даже|совсем|целых|все|до|полных|больше|более)){0,2} ?#/],
  /** What they first thought it was. Only where another number follows. */
  BELIEF: [/\b(?:thought|figured|assumed|guessed|expected|misread|mistook|planned|meant)\b|\bi said\b|supposed to be|\bat first (?:[a-z]+ )?(?:said|says|showed|read|saw|looked|seemed|had)\b|\boriginally (?:said|read|showed)\b/, /\bal principio (?:[a-z]+ )?(?:dij|dec|pon|marc|lei|vi\b)|\bcrei|\bpens(?:e|aba|abamos)\b|\bsuponia|\bsupuse|\bdije\b|\bparecia/, /줄 ?알|생각했|착각|인가 ?했|처음[에엔은]*[^.,?!]{0,14}(?:나왔|떴|적혀|보였|라고 ?(?:나|뜨|떴|적|했))/, /以為|(?:一開始|起初|剛開始)[^,，。]{0,6}(?:說|顯示|寫|看)/, /\btuong\b|\bnghi la\b|\bdinh\b|\b(?:ban dau|luc dau)\b[^.,?!]{0,10}(?:ghi|hien|noi|doc)/, /думал|(?:сначала|поначалу)[^.,?!]{0,14}(?:показ|говор|написан|увидел|прочит)|(?<![а-я])(?:по)?казал(?:ось|ась|ись|ся)|считал[аи]?,? что|предполаг/],
  /** Not taken in. */
  UNTOUCHED: [/(?:n't|\bnot|\bnever|\bwithout|\binstead of|\brefused)(?: [a-z']+){0,3} (?:drink|drank|eat|ate|eaten|eating|drinking|finish|finished|touch|touched|open|opened|have|had|take|taken|count|counted)\b|\bskipp?(?:ed|ing)\b|\b(?:spill(?:ed)?|spilt|threw|poured|dumped|tossed|gave)\b/,
    /\bno (?:me |la |lo |los |las |le |se )*(?:tome|bebi|comi|termine|acabe|toque|abri|cuento|conte|probe)\b|\bsin (?:tomar|beber|comer|tocar|abrir)|\b(?:tire|derram[a-z]+|regale|(?<!\b(?:un|el|del|este|ese|cada|de|medio|otro|mi|al|primer|segundo|\d+) )bote)\b/, /(?<![가-힣])안 ?(?:마|먹|건드|뜯|땄)|(?<![가-힣])못 ?(?:마|먹)|(?:마시|먹|건드리|뜯)지 ?(?:는 ?)?(?:않|못)|(?<![셔어해겨쳐아여워] ?)(?:내다 ?|갖다 ?)?버[렸리]|쏟|엎/,
    /[沒未不]有?[去再把]?(?:喝|吃|碰|動|開|算)|倒掉|丟|打翻|灑/, /\b(?:khong|chua|chang)(?: (?:he|dam|co|ai))? (?:uong|an|dung|mo|dong)\b|\bdo (?:di|bo|mat)\b|\bbo di\b|\brot (?:xuong|ra)\b/, /(?<![а-я])не (?:стал[аи]? |буду |успел[аи]? )?(?:пил|пью|пить|выпи|допи|ел|ем|есть|съе|доел|трога|откры)|вылил|выброс|пролил|отдал/],
  /** Left over, or still missing. */
  SPARE: [/#(?: [a-z']+){0,4} (?:left|remain[a-z]*|to go|to spare|short|shy|untouched)\b|\b(?:left|leaves|remaining|remains|short by|shy by|spare|except(?: for)?|all but|minus|less|short of|shy of)(?!,)(?: [a-z']+){0,2} ?#/, /\b(?:qued[a-z]*|falt[a-z]*|sobr(?:o|aron|aban|an|a)|(?<!\b(?:al|lo|o) )menos(?! de)|excepto|salvo)(?: [a-z]+){0,2} ?#|#(?: [a-z]+){0,3} (?:de sobra|menos)\b/,
    /#[^.,?!]{0,8}(?:남(?!짓)|모자|부족|빼|덜|적게)|(?:남은|남긴|빼고?|나머지)[^.,?!\d]{0,6}#/, /(?:剩|差(?!不多)|還可以?|還能|扣掉?|少|除了)[^，。,.\d]{0,4}#|#[^，。,.\d]{0,4}(?:剩|沒喝|不夠)/, /\b(?:con(?! them)(?: lai)?|thieu|tru(?: di| ra)?)(?: [a-z]+)? ?#|#(?: [a-z]+){0,3} (?:nua (?:la|moi)|con lai|thieu)\b/,
    /(?:(?<![а-я])оста(?:л|ва)|не хват|недоста)[а-я]*(?: [а-я]+){0,2} ?#|(?<![а-я])(?:кроме|минус|без|за исключением)(?: [а-я]+)? ?#|#(?: [а-я]+){0,3} (?:оста(?:л|ва)|не хват)[а-я]*/],
  /** The same for a length of time, where "left" and "без" say other things too. */
  TO_GO: [/#(?: [a-z']+){0,2} (?:left|remaining|to go|short|shy)\b|\b(?:short of|shy of)(?: [a-z']+){0,2} ?#/, /\b(?:quedan|faltan|falta|faltaban)(?: [a-z]+)? ?#/, /#[^.,?!]{0,4}(?:남(?!짓)|모자|부족)/, /(?:還?剩|還?差(?!不多))[^,，。\d]{0,2}#/, /\b(?:con|thieu)(?: [a-z]+)? ?#(?: [a-z]+){0,2} nua\b/, /(?:(?<![а-я])оста(?:лось|ется)|не хват[а-я]*)(?: [а-я]+)? ?#/],
  /** A part of a larger number beside it. */
  WITHIN: [/(?<!not |without |n't )\b(?:includ[a-z]*|counting|of (?:that|which|it|those|them))\b[^.?!\d]{0,30}#|#(?: [a-z]+){0,3} of (?:that|this|it|which|them|those)\b/, /(?<!sin |no )\b(?:inclu[a-z]*|contando)\b[^.?!\d]{0,30}#|\bde (?:es[oa]s?|ell[oa]s|l[oa]s cuales)\b[^.?!\d]{0,16}#|#(?: [a-z]+){0,3} (?:de (?:es[oa]s?|ell[oa]s|l[oa]s cuales)|incluid[oa]s?)\b/,
    /그 ?중(?:에서?|의)?[^.?!\d]{0,12}#|#[^.,?!\d]{0,10}포함/, /(?:其中|包括|包含(?!鈉))[^，。,.?!\d]{0,10}#|#[^，。,.?!\d]{0,8}(?:在內|算在內)/, /\b(?:trong do|ke ca|bao gom|gom ca|tinh ca)\b[^.?!\d]{0,24}#|#(?: [a-z]+){0,4} trong (?:so )?do\b/, /(?<!не )(?:из них|из которых|включая|считая|в том числе|вместе с)[^.?!\d]{0,24}#|#(?: [а-я]+){0,3} из (?:них|этого|которых)/],
  /** Only carried home so far. */
  BOUGHT: [/\b(?:bought|buy|buying|purchased|ordered|stocked)\b/, /\bcompr/, /샀|사 ?(?:왔|놨|뒀|놓)/, /買/, /\bmua\b/, /купил|покупа|закупил/],
  /** The line itself is named. */
  CUE: [/limit|\bmax|(?<!sw)allow|suppos|\brules?\b|cut-?off|sheet|paper|\bpage\b|\bsays?\b|\bsaid\b|\btold\b|doctor|nurse|\bup to\b|\bunder\b|\bbelow\b|within|\bthan(?: [a-z]+){0,2} ?#|\bover\b|\babove\b|\bpast\b|exceed|at (?:least|most)|\bshould|(?<!in )\ba day\b|per day|until|\btill\b|\breach|\bmark\b|threshold|ceiling|good for|\blasts?\b|\bkeeps?\b|\binsulin (?:has|gets?|can|is (?:ok|okay|fine|good))\b|(?:short|shy) of/,
    /limite|\btope\b|maxim|permit|\bdeb[eo]|\bhasta\b|insulina (?:tiene|puede|sirve|vale)\b|(?:mas|menos) de|debajo|dentro de|\bhoja\b|\bpapel|\bdice|\bdijo|doctor|medico|al dia\b|por dia|\bpas(?:ar|e|o|a|ado|ando)\b|minimo|\bllegar?\b|\bdura|\baguant|\bmarca\b/, /한도|제한|기준|최대|까지|이하|이상|미만|초과|넘|이내|종이|적혀|써 ?있|라고|의사|간호사|하루에|보다|채우|이면|버티|보관|쓸 수|써도|# ?에(?:는|서)/,
    /上限|限|最多|至少|超|以內|以下|以上|內|紙|單子|寫|標準|規定|說|醫|每天|低於|少於|多於|小於|大於|不到|不足|未滿|才[到滿]|能放|能用|可以[放用保]/, /gioi han|toi da|\bmuc\b|\bduoc #|(?<!(?:hom|toi|dem|sang|trua|chieu) )\bqua\b|\bvuot|\bduoi\b|\btren\b|cho phep|\bgiay\b|\bghi\b|\bdan\b|bac si|\bhon\b|\bit nhat|\bmoi ngay\b|\bmot ngay\b/, /предел|лимит|норм|максим|больше|меньше|более|менее|превы|свыше|бумаг|листк|листе|памятк|написан|врач|доктор|велел|сказал|укладыва|хран|годен|держ|можно(?: [а-я]+)? #/],
  /** Still to come. */
  TO_COME: [/(?:\bwill\b|'ll\b|going to|\bexpect[a-z]*|estimat[a-z]*|promis[a-z]*)[^.?!]*#|#(?: [a-z]+)? from now\b/, /\b(?:va|van|voy) a\b[^.?!]*#|(?:volver|regresar|llegar|tardar|durar)an?\b[^.?!]*#|\bdicen que\b[^.?!]*#|pronostic|\bestim/, /#[^.?!]{0,16}(?:예정|걸린|걸릴|될 ?거|온대|한대|예상)/, /(?:預計|預估|會)[^,，。]{0,8}#|#[^,，。]{0,6}(?:才會|才能|以?後(?:會|才))/, /\b(?:se|du kien|con phai)\b[^.?!]*#|#(?: [a-z]+){0,2} nua se\b/, /(?:обеща|будет|буду|планиру|ожида|предупред)[а-я]*[^.?!]*#/],
};
/** Without its accents Vietnamese has words that are other ones in Spanish, such as "la" and "con", so only one of the two is read. @template {Record<string, RegExp[]>} T @param {T} lists @param {number} skip @returns {Record<keyof T, RegExp>} */
const without = (lists, skip) => /** @type {any} */ (Object.fromEntries(Object.entries(lists).map(([name, six]) => [name, new RegExp(six.filter((_, i) => i !== skip).map((re) => re.source).join("|"))])));
const NO_VIETNAMESE = { ...without(LISTS, 4), ...without(AT_IT, 4) }, NO_SPANISH = { ...without(LISTS, 1), ...without(AT_IT, 1) }, VIETNAMESE = /\b(?:toi|uong|nuoc|khong|natri|hom nay|duoc|tieng|ngay|dien|lit)\b/;
/** Long past, for what is not counted by the day. */
const LONG_AGO = /last (?:month|year|time)|\busual|\bnormal|(?:mes|ano|vez) pasad|la otra vez|normalmente|지난 ?(?:달|해|번)|작년|저번|평소|보통|上個?月|去年|上次|平常|平時|(?:thang|lan) truoc|nam ngoai|binh thuong|прошл[а-я]+ (?:месяц|год|раз)|обычно/;
/** Of last week, wherever today stands. */
const LAST_WEEK = /last week|semana pasada|지난 ?주|上個?(?:週|星期|禮拜)|tuan truoc|прошл[а-я]+ недел/;
/** It is about today. */
const TODAY = /\btoday\b|\bnow\b|this (?:morning|afternoon|evening)|\btonight|so far|\bhoy\b|\bahor(?:a|ita)\b|esta (?:manana|tarde|noche)|오늘|지금|방금|아까|今|現在|剛[剛才]|hom nay|(?:sang|trua|chieu|t[ox]i) nay|bay gio|сегодня|сейчас|теперь|только что/;
/** It went down. */
const EATEN = /\bdr[aiu]nk\b|\bdrinking\b|\bate\b|\beat(?:en|ing)?\b|\bhad\b|finish|\bdown(?:ed|ing)\b|gulp|swallow|\btom[eo]\b|\bbeb[io]|\bcomi|\btermin|\bacab|마[셨시]|먹|비[웠우]|들이[켰켜]|[喝吃飲灌]|\buong\b|\ban\b|\bnap\b|выпи|(?<![а-я])пил|съе|(?<![а-я])ел[аи]?(?![а-я])|осуши|допи/;
/** What somebody says people should have. */
const TOLD = /(?:should|supposed to|(?:says?|said|told (?:me|us)) to|\bsays?|\bsaying) (?:drink|eat|have)\b|recommend|aconsej|recomiend|\bdeci(?:a|an) que\b|que tom[ea]|마시라|드시라|먹으라|叫我|要我|建議|應該喝|說[^,，。]{0,6}要喝|\b(?:bao|khuyen|dan) (?:\S+ )?uong|велел|совет|рекоменд/;

/** The one who writes speaks of oneself. */
const ME = /\b(?:i|i'm|i've|me|my|mine|we|our)\b|\b(?:yo|mi|mis|me|nos|nuestr[oa]s?)\b|저는|제가|저도|나는|내가|나도|우리|我|\b(?:toi|minh|em|c[ox]n)\b|(?<![а-я])(?:я|мне|меня|мой|моя|мы|нам|нас|наш[аеи]?)(?![а-я])/;
/** The one who writes did it, or it happened at home. "§" stands where another person was named, so "my §" is no word of one's own. */
const I_DID = /\b(?:i|i'm|i've|i'd|i'll|we|we've|we're|we'd|mine|ours|our(?! §)|my(?! §))\b|\b(?:yo|me|nos|nosotr[oa]s|tome|bebi|comi|llevo|subi|pese|tengo|puse|deje|tenemos|llevamos|mi(?! §)|nuestr[oa]s?(?! §))\b|저는|제가|저도|제 (?!§)|나는|내가|나도|우리(?! ?§)|我(?!們?的? ?§)|(?<!§ )\b(?:toi|minh|em)\b(?! §)|(?<![а-я])(?:я|мы|мне|нам|у меня|у нас|мо[йяеи](?! §)|наш[аеи]?(?! §))(?![а-я])/;
/** Off the stove by then. */
/** What people do by the minute, away from the stove. */
const ELSE_WHERE = /\bphone\b|\btv\b|television|\bshow\b|walk|\bnap|slept|sleep|\bdrive|\bdrove|\bbus\b|wait|shower|telefono|programa|camin|dormi|siesta|manej|esper|ducha|전화|텔레비전|티비|드라마|걸었|걷|산책|잤|낮잠|운전|기다|샤워|電話|電視|節目|走路|散步|睡|開車|等了|洗澡|dien thoai|ti vi|\btv\b|phim|di bo|\bngu\b|lai xe|\bcho xe|\btam\b|телефон|передач|телевиз|гуля|спал|ехал|ждал|душ/;
const SINCE_BOIL = /since it (?:began|started|came)|once it (?:began|started|boiled)|desde que (?:empezo|hirvio|rompio|comenzo)|끓기 시작|끓고 나서|開始[滾沸煮]|[滾沸]了?[之以]?後|\b(?:tu|ke tu) (?:luc|khi) (?:bat dau )?soi|с (?:начала|момента)|как закип/;
/** Something laid down again and again to measure with. */
const LAID = /end (?:over|to) end|\bstick\b|\brope\b|\btape\b|\bruler\b|yardstick|\blengths?\b|\bpalo\b|cuerda|\bcinta\b|\bregla\b|punta a punta|줄자|막대|자로|로프|끈|뼘|繩|棍|尺|竿|\bgay\b|\bday\b|\bthuoc\b|\bsao\b|палк|рулетк|верев|линейк|жерд/;
const COOLING = /\bcool|\bsit\b|\brest\b|counter|off the (?:heat|stove)|enfri|repos|식[히혀었]|놔|놓|두었|뒀|둔|放涼|放凉|冷卻|放[著了]|靜置|de nguoi|\bnguoi\b|\bde (?:do|yen|im|vay|trong)\b|остыв|остуд|стоял|\bst(?:ood|and|ay)|\bleft (?:it|them|the)\b|\blet (?:it|them|the)\b|\bdej[eo]\b/;
/** How far two of them are apart: "two kilos less than my husband". */
const APART_BY = /#[^.,?!]{0,3} ?(?:덜|적게)|# (?:less|fewer|lighter) than|# menos que|比[^,，。]{1,8}[少輕]了?#|# (?:it|nhe) hon|на # (?:меньше|легче)/;
/** What was left when others had theirs. */
const REST = /the rest|what was left|el resto|lo que quedaba|나머지|남은|剩下的?|\bcon lai\b|остальн|остат/;
/** And more than that. */
const NOT_ONLY = /not (?:only|just)|no solo|no solamente|뿐|不[只止僅]|\bkhong (?:chi|nhung)\b|не только/;
/** What makes "over" doubtful. That it was yesterday, or in a bottle, does not. */
const TAKEN_AWAY = new Set(["not so many", "put right", "thought so", "somebody else", "not taken in", "left over"]);
/** A month with no day beside it. */
const MONTH = /(?<!\d ?|\d(?:st|nd|rd|th) (?:of )?|\d de )\b(?:january|february|march|april|june|july|august|september|october|november|december|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b(?! ?\d)|(?<!\d )(?:январ|феврал|март|апрел|июн|июл|август|сентябр|октябр|ноябр|декабр)[а-я]*/;
/** The same one as before, by a word that names nobody. */
const HE = /[他她]|\b(?:he|she|his|her|him)\b|\bella\b|él(?![a-zñáéíóú])|그분|그이|\b(?:ong|ba|co|anh|chi|chu|bac) (?:ay|nha toi)\b|(?<![а-я])(?:он|она|его|ее|её|ему|ей)(?![а-я])/;
/** Read wrongly at first, whichever of the two is told first. */
const MISREAD = /misread|mistook|wrong|\bread at first\b|\bat first (?:i )?(?:read|saw)|thought|\blook(?:ed|s) like|lei mal|confund|\bcrei|거꾸로|잘못|인 ?줄|[看讀]成|[看讀]錯|[看讀]反|以為|(?:doc|nhin|xem) (?:lon|nham)|\btuong\b|показалось|перепут|принял[аи]? за/;
/** It would be another matter if it were so, and it is not. */
const IF_SO = /\bif it (?:were|was|had)\b|\bwould(?:n't)? have\b|\bif i'?d\b|si (?:fuera|hubiera)|[었였]으면|[었였]다면|如果|要是|\bneu\b|(?<![а-я])бы?(?![а-я])/;
/** Where one says about oneself, another one who is named is somebody else. */
const THEM = /(?<=\b(?:my|our|his|her|your|the|their) (?:[a-z]+ )?)sons?\b|\b(?:wife|husband|mom|mum|mother|dad|father|daughter|kids?|child|sister|brother|friend|uncle|aunt|cousin|grand[a-z]+|neighbo[a-z]+|roommate|cowork[a-z]+|baby|dog|cat)\b|\b(?:espos[oa]|marido|mujer|mama|(?<!\b(?:de|la|una|pure|sopa|y|con) )papa|(?<=\bde (?:mi|su|tu) )papa|madre|padre|hij[oa]s?|herman[oa]s?|amig[oa]|tio|tia|prim[oa]|abuel[oa]|vecin[oa]s?|nin[oa]s?|bebe|perro|gato)\b|남편|아내|엄마|아빠|어머니|아버지|아들|딸|친구|언니|오빠|누나|동생|이모|고모|삼촌|사촌|할머니|할아버지|이웃|옆집|아기|강아지|고양이|丈夫|先生|太太|老公|老婆|兒子|女兒|媽|爸|朋友|姐|妹|哥|弟|阿姨|叔|舅|奶奶|爺|婆|鄰居|隔壁|孩|寶寶|狗|貓|\b(?:c[ox]n cho|c[ox]n meo|chong|ong xa|ba xa|vo toi|c[ox]n trai|c[ox]n gai|m[ex] toi|mx|bo toi|ba toi|ong toi|hang xom|chau)\b|(?<![а-я])(?:муж|жен[аеуы]|мам|пап[аеуы]|сын|доч|сестр|брат|подруг|друг[аеу]?(?![а-я])|тет[яеи]|дяд|бабушк|дедушк|сосед|ребен|собак|кошк)/;
/** Who writes it down, measures it or pours it is not who had it. */
const WROTE = /\b(?:tell|show|help|remind) me\b|\blet me know\b|\bdime\b|\bbua toi\b|\bbuoi toi\b|我[們们]?家(?=的?(?:爸|媽|妈|阿|老|先生|太太|孩|兒|儿|女|公|婆|爺|爷|奶|外|岳|哥|姐|弟|妹))|\b(?:i|we)(?:'ve)? (?:just )?(?:tracked|counted|logged|wrote|measured|checked|added|noted|saw|calculated|figured|read|looked|poured|gave|made)\b|\b(?:our|my)(?= (?:log|notes?|records?|count|list)\b)|\b(?:me|nos) toca\b|\b(?:anote|conte|medi|sume|apunte|le di|les di|le puse)\b|(?:제가|내가|저희가|우리가) (?=(?:적|세|재|기록|계산|확인)[가-힣])|我(?=們?[抄記算量幫查寫看])|\b(?:toi|minh|em) (?=(?:ghi|tinh|do|dem|cong|rot|cho)\b)|(?<![а-я])(?:я|мы) (?=(?:записал|посчитал|померил|измерил|сложил|налил|дал)[аи]?(?![а-я]))/g;
/** Given to the one who is asked about, and gone to the last drop. */
const DRANK_ALL = /\b(?:he|she|they|dad|mom) (?:drank|finished|ate|had) (?:it |them )?(?:all|both|everything)\b|\bse l[oa]s? (?:tom|beb|com|termin)\w+ tod|(?:다|전부|모두) (?:드셨|마셨|먹었|비[웠우])|(?:全部?|都有?)[喝吃](?:完|掉|光)|\b(?:uong|an) het\b|(?:выпил|съел)[аи]? (?:все|оба|обе)(?![а-я])/;
/** All of it, and not all but something or all of the rest. @param {string} f */
export const drankAll = (f) => DRANK_ALL.test(f) && !REST.test(f) && !/\bexcept|\bbut\b|\bmenos\b|\bsalvo\b|excepto|빼고|제외|말고|[只僅]?剩|除了|只有|\b(?:chua|de) lai\b|\btru\b|кроме|остав/.test(f);
/** Of two things at once. */
const BOTH = /^(?:both|ambos|ambas|ca hai|об[ае]|둘 ?(?:다|모두)|양쪽 ?(?:다|모두)|두 ?끼)$/;
/** Beside the meals. */
const SNACK = /snack|merienda|botana|간식|야식|군것질|宵夜|點心|零食|an (?:vat|khuya)|перекус/;
/** "Two meals". @param {string} before @returns {number} -1 when nobody says how many */
const MEALS_COUNTED = (before) => { const m = /(?:(two|dos|\b2)|(three|tres|\b3)|(four|cuatro|\b4))(?: [a-z]+)? $/.exec(before); return m ? (m[1] ? 2 : m[2] ? 3 : 4) : -1; };
/** All that may stand between two numbers of a list. */
const JOINER = /^(?: ?(?:of |de )?(?:sodium|sodio|natri|натрия|나트륨|鈉|water|agua|nuoc|воды|水|물))?[ ,、;，；:]*(?:(?:and then|and|then|plus|y luego|luego|y|e|跟|和|與|及|還有|然後|再來|接著|그리고|그다음|다음|하고|이랑|랑|이고|과|와|va roi|va|roi|sau do|а потом|потом|затем|и|а)(?![a-zа-я]))?[ ,、;，；:]*(?:(?:the )?(?:other|second)(?: one)?|(?:el|la) (?:otr[oa]|segund[oa])|另外?一[餐頓]|[後下]一[餐頓]|後來那[餐頓]|[一那]餐|bua (?:kia|sau|con lai|thu hai)|друг(?:ой|ая|ое)|втор(?:ой|ая|ое))?(?: ?(?:was|is|fue|es|是|吃|有|la))?[ ,:]*$/;
/** Each of them is the same, or there is a third thing beside them. */
const ALIKE = /都|各|每|皆|均|\b(?:each|every|apiece|all|at|of|cada|tod[oa]s|de|moi|deu)\b|씩|모두|마다|(?<![가-힣])다(?![가-힣])|кажд|(?<![а-я])по(?![а-я])/, THIRD = /snack|\b(?:tea|coffee|soup|juice|milk|soda|dessert|merienda|cafe|sopa|jugo|leche|postre|canh|tra|sua|che)\b|간식|야식|커피|국물|우유|宵夜|點心|零食|茶|咖啡|湯|甜|an (?:vat|khuya)|перекус|чай|кофе|суп|сок|десерт/;
/** Where it was eaten, and not by whom. */
const AT_THEIRS = /\bat (?:my |our |the )?[a-z]+(?:'s| s) (?:house|place|home|party)|\ben (?:la |el )?(?:casa|cocina|fiesta|cumpleanos) de (?:mis? |la |el |los )?[a-z]+|[가-힣]{2,4}(?:이?네|의)? ?(?:집|댁)(?:에서|에 ?가서)|[가-힣]{2,4}네(?:에서|에 ?가서)|(?:在|去|到)[^，。,.\d]{1,5}家|\b(?:o|den|qua|sang) nha (?:cua )?[a-z]+|(?:в гостях|дома) у (?:мо[а-я]+ )?[а-я]+/g;
/** The lights are out for the whole family. */
const NEXT_DOOR = /across the (?:road|street|hall|way)|down the (?:road|street|hall)|de enfrente|comadre|compadre|건너편|맞은편|뒷집|(?:언니|누나|형|오빠|동생|딸|아들|친구|부모님)네|\bben (?:no|do|kia|ay)\b|對面|對門|\bnha (?:ben (?:canh|kia|duong)|doi dien)|напротив|через дорогу|de al lado|friend|cousin|neighbo[a-z]*|cowork[a-z]*|next door|amig[oa]|prim[oa]\b|vecin[oa]s?|친구|사촌|이웃|옆집|앞집|윗집|아랫집|동료|朋友|鄰居|隔壁|樓上|樓下|同事|hang xom|ban toi|подруг[а-я]*|друг[аеу]?(?![а-я])|двоюродн[а-я]*|сосед[а-я]*|коллег[а-я]*/;
/** Close to the number, and not there. */
const ALMOST = /\b(?:almost|nearly|close to|just under|not quite|a bit under)\b[^.?!\d]{0,10}#|\bcasi\b[^.?!\d]{0,10}#|거의 ?(?:다 ?)?#|(?:快要?|將近|接近|幾乎)[^,，。\d]{0,2}#|\b(?:gan|suyt)\b[^.?!\d]{0,10}#|почти[^.?!\d]{0,10}#/;
/** The day after. */
const TOMORROW = /tomorrow|\b(?:para|pa) manana|\bmanana (?:va|sera|voy|habra|sube|llega)|내일|모레|明天|後天|ngay mai|завтра(?!к)/;
/** What follows is one more, so the one before it was not wrong. */
const ADDS = /\bforgot|\bolvid|까먹|깜빡|잊|忘|\bquen\b|забыл|\balso\b|\banother\b|\bplus\b|\bmore\b|on top|\btoo\b|tambien|ademas|\botr[oa]|\bmas\b|[가-힣]도 |또|추가|더 |[還也又再]|\bcung\b|\bthem\b|\bnua\b|еще|тоже|также/;
/** About that time. */
const ROUGHLY = /(?:\b(?:about|around|going on|almost|nearly|just before|shortly before|roughly|like)|\b(?:como a|a eso de|casi a|cerca de|tipo) ?(?:las?)?|한|약|거의|대략|[快約]|大[約概]|差不多|\b(?:khoang|gan|tam|chung)(?: luc)?|около|почти|примерно|где-то(?: в)?|часов в) ?$/;
/** Where it was, or with what meal. */
const WHERE = /\bat (?:home|work|school)|\bfor (?:breakfast|lunch|dinner)|\ben (?:casa|el trabajo)|집|회사|직장|家|公司|\bo (?:nha|cong ty)|дома|на работе|в гостях|завтрак|обед|ужин/;
/** A cup of one's own. */
const CUP = /\b(?:glass|cup|mug|tumbler)\b|\b(?:vaso|taza|tazon)\b|컵|잔|머그|텀블러|杯|\b(?:ly|coc|tach)\b|стакан|круж|чаш/;
/** At one place, or with one meal: two such counts are of two helpings. */
const AT_A_TIME = new RegExp(`${WHERE.source}|breakfast|\\blunch|dinner|supper|noon|morning|evening|tonight|desayuno|almuerzo|\\bcena|mediodia|아침|점심|저녁|밤|[早午晚]餐|早上|中午|晚上|\\b(?:sang|trua|chieu|txi)\\b|утром|днем|вечером|\\bat (?:the|my) [a-z]+|\\ben (?:el|la|mi) [a-z]+|[가-힣]{2,}에서|在[^,，。]{1,6}|\\bo (?:cho|phong|tiem|quan)\\b|(?<![а-я])(?:в|на) [а-я]{3,}`);
/** The doors and windows that the sheet means. */
const OUR_HOUSE = /door|window|puerta|ventana|창문|현관|門|窗|\bcua\b|двер|окн|окон/;
/** Beyond the number, as a plain statement. */
const PAST = /\b(?:over|more than|past|beyond|above|longer than|at least|mas de|al menos|pas[ao](?:n|ron)? (?:de|las?))(?: [a-z]+)? ?#|# ?(?:시간|일|파운드|도)? ?(?:이상|넘|초과)|(?:超過|多於|不止|至少)[^,，。\d]{0,2}#|#[^,，。\d]{0,2}(?:以上|多)|\b(?:hon|tren|it nhat)(?: [a-z]+)? ?#|(?<!не )(?:больше|более|свыше|дольше|минимум)(?: чем)? ?#/;
/** But a limit, a wish or an if is none. */
const WISH = /n't|\bnot?\b|never|\bwant|should|(?<!sw)allow|suppos|\bif\b|\bwhen\b|limit|sheet|paper|\bsays?\b|\bsaid\b|\btold\b|doctor|\bmax|until|\bkeep|\bstay|\bhoja|papel|limite|\bdice|\bsi\b|cuando|debo|puedo|제한|한도|기준|종이|라고|이면|으면|하면|되면|안 |單子|上限|規定|說|如果|不能|不可|[不沒]有?[^，。,.\d]{0,3}(?:超過|多於)|\bgiay\b|gioi han|\bmuc\b|khong|\bneu\b|лист|предел|врач|норм|если|нельзя|не /;
/** All of it together, said outright. */
const SUM = /total|altogether|\bin all\b|\bsum\b|\badd(?:s|ed|ing)? up|\b(?:came|(?:it|that|all) added)(?: out)? (?=\d)|\b(?:came|(?:it|that|all) added)(?: out)? $|en total|\bsuma|todo junto|총|합계|합쳐|합치|(?:전부|모두)(?= ?(?:다 ?)?(?:합|해서|더하|#|$))|다 ?해서|다 ?합|더해서|더하면|더하니|더한|總共|一共|共|總計|合計|加起來|tong cong|ca thay|tat ca|\btong\b|итого|в сумме|в общ|всего за|вместе|вышло|вышел|получил(?:ось|ся)/;
/** The number is told for one of them. With its accents, because "mỗi" is each and "mới" is new. */
const EACH = /\beach\b|\bapiece\b|\bevery\b|\b(?:a|per|one) (?:can|bottle|pack(?:et)?|bag|bowl|cup|slice|serving|piece|box|bar|glass)\b|\bcada\b|\bpor (?:lata|bolsa|paquete|porción|vaso|botella|plato|rebanada|taza)\b|씩|마다|(?:봉지|그릇|병|캔|개|조각|팩|컵|잔|줄|장|인분)(?:에|당)|[每一][^,，。\d]{0,2}[碗包瓶杯罐份個片條盒][^,，。\d]{0,8}$|每|mỗi|từng|một (?:gói|chai|tô|lon|ly|bát|cốc|cái) (?:có|là|chứa)|кажд|(?<![а-я])по(?![а-я])|в одн/;
/** Poured out into somebody, as often as it says. */
const EMPTIED = /\bdr[aiu]nk\b|\bate\b|\bhad\b|empt|fill|finish|down(?:ed|ing)|\btom[eo]\b|\bbeb[io]|\bcomi\b|\bllen[eo]|\bacab|\bvaci[eo]|마[셨시]|먹|비[웠우]|채[웠우]|[喝吃裝倒]|\buong\b|\ban\b|\brot\b|\bdo day\b|выпи|(?<![а-я])пил|съе|налива|наполн|осуши/;
/** Another matter that is measured in the same unit. @type {Record<string, RegExp>} */
const OTHER = {
  mass: /\brice\b|flour|potato|grocer|luggage|suitcase|\blift|\bcarr(?:y|ied)|arroz|\bcargu?[eoa]|쌀|짐을|상자|가방|들다|들고|米|行李|搬|\bgao\b|\bvac\b|(?<![а-я])рис|сумк|мешок|поднял|pill|tablet|capsul|medic|\bmeds?\b|vitamin|potassium|calcium|magnesium|protein|sugar|carb|fiber|caffeine|cholesterol|aspirin|pastilla|tableta|medicina|vitamina|potasio|calcio|magnesio|proteina|azucar|cafeina|colesterol|알약|약(?! *[\d#])|비타민|칼륨|칼슘|마그네슘|단백질|설탕|카페인|콜레스테롤|藥|維他命|維生素|鉀|鈣|鎂|蛋白|咖啡因|膽固醇|\bthuoc\b|\bvien\b|\bkali\b|\bcanxi\b|\bmagie\b|таблет|лекарств|капсул|витамин|кали[йя]|кальци|магни|белок|сахар|кофеин|холестерин/,
  volume: /urin|\bpee|\boil\b|gasoline|fuel|\brain\b|\bplants?\b|\btank\b|\bwash|\bbath|orina|aceite|gasolina|combustible|lluvia|plantas?\b|tanque|lavar|소변|오줌|기름|휘발유|연료|화분|빗물|탱크|설거지|尿|汽油|燃料|澆花|水塔|洗|nuoc tieu|\bxang\b|\bbon\b|\brua\b|моч[иеуа]|бензин|топлив|дожд|цвет|мыть/,
  heat: /fever|\b(?:my|his|her)(?: own)? temp|mi temperatura|체온|\bbody\b|forehead|\boven\b|outside|outdoor|fiebre|cuerpo|\bhorno|afuera|열이|체온|오븐|밖|바깥|發燒|體溫|烤箱|外面|戶外|\bsot\b|than nhiet|\blo nuong|ngoai troi|температура тела|лихорад|духовк|улиц/,
  length: /\bgas can|fuel|\btank|tanque|bidon|기름통|油桶|канистр|(?<![а-я])бак|\btall\b|\bhigh\b|\bwide\b|\blong\b|\bdeep\b|height|width|length|\bcord\b|cable|\balt[oa]\b|\banch[oa]\b|\blarg[oa]\b|profund|cordon|키|높이|너비|폭|길이|깊이|전선|코드|高|寬|長|深|電線|\bcao\b|\brong\b|\bdai\b|\bsau\b|\bday dien|высот|ширин|длин|глубин|провод|шнур|кабел|рост/,
  time: /\bsle(?:ep|pt)|\bdr(?:ive|ove)|\bwork|\bdose|\bpill|\bcook|\bcharg|\bbattery|\bshift\b|\bflight\b|\bopened\b|dorm|durm|maneja|trabaj|dosis|pastilla|cocin|carg|bater|잤|수면|운전|출근|일했|근무|약을|충전|배터리|睡|開車|上班|工作|藥|充電|電池|\bngu\b|\blai xe|\blam viec|\bthuoc\b|\bsac\b|\bpin\b|спал|сплю|ехал|ехать|работ|таблет|лекарств|заряд|батаре/,
};

/** So much in so much: the first count worked it out. */
const RATE = /(?:\bper|\bin|\bpor|\bcada|\ben|\btrong|\bmoi|(?<![а-я])(?:на|в)|\/|每) ?(?:cada )?100 ?(?:g|gram|克|公克|г)|100 ?(?:g|그[램람])(?:당|에)|100 ?g(?:rams?)? (?:has|contains?|tiene)/;
/** More or less than something that nobody can look up. */
const THAN = /^ ?(?:more|less|fewer|mas|menos|больше|меньше) (?:than|de lo que|que|чем) (?!\d|an? |the (?:limit|sheet|max)|i'?m? (?:am )?allowed|(?:me|nos) (?:dejan|permit))/;
/** The one before it was wrong. */
const RATHER = /actually|\bin fact\b|\bwait\b|\bi mean|\bsorry\b|\boops\b|make (?:that|it)\b|\bcorrection\b|scratch that|backwards|upside down|al reves|거꾸로|반대로|[看讀]反|nguoc|наоборот|\bmis(?:read|count|spoke|took|typed)|turn(?:s|ed) out|en realidad|\bdigo\b|perdon|lo siento|equivoq|resulto|\b(?:ay|uy),? no\b|espera(?:te|me)|\ba khong\b|\ba,? quen\b|\b(?:ua|a|u),? lon\b|啊不|不是[,，、]|(?<![а-я])ой(?![а-я])|погоди|실제|사실|아니[,. ]|정정|아차|죄송|미안|잘못|알고 ?보니|其實|更正|不對|抱歉|[說講打看記]錯|結果|thuc ra|xin loi|\bnham\b|hoa ra|извин|прости|ошиб|оказал|на самом деле|вернее|точнее|то есть нет/;
/** Another time of the day. What is said of it puts nothing right. */
const NEW_TIME = /tonight|evening|at night|dinner|lunch|supper|afternoon|\blater\b|\bthen\b|\bnoche\b|\btarde\b|\bcena|almuerzo|\bluego\b|despues|저녁|점심|오후|밤에|나중|그 ?뒤|晚[上餐飯]|下午|中午|後來|然後|\b(?:t[ox]i|chieu|trua) nay\b|buoi (?:t[ox]i|chieu|trua)|\bsau do\b|вечер|обед|ужин|потом/;
/** They first thought so, in the clause before: "думала, что 2". */
const THOUGHT_THAT = /(?:думал|(?<![а-я])(?:по)?казал(?:ось|ась|ись|ся)|считал|полагал|решил)[а-я]*, (?:что|будто)[^,.\d]*$/;
/** One more beside the limit: "my two liters, and then another cup". */
const ON_TOP = /#.*\b(?:another|more|extra)\b|\b(?:plus|and then|on top)\b(?!.*\bor\b)|\by (?:luego |despues |ademas )?#(?:otr[oa]|.*# ?mas\b)|#.*#(?: ?(?:mas\b|nua\b)|[가이도는은을를]? ?더)|더 ?#|[又再還多另]\S{0,4}#|\bthem (?:\S+ )?#|(?:еще|плюс)(?: [а-я]+)? #|сверх/;
/** What people do at an hour of their own. */
const MEALS = /\b(?:eat|ate|eating|cook\w*|grill\w*|serv\w+|bak(?:e|ing)|fr(?:y|ied)|dinner|lunch|breakfast|supper|party|guests?|meeting|appointment|church|call(?:ed|ing)?|text(?:ed)?|bed|shower)\b|\b(?:com(?:er|i|emos|imos)|cen(?:a|ar|e|amos)|cocin\w+|almorz\w+|almuerzo|desayun\w+|asar|fiesta|visita|cita|misa|llam\w+|acost\w+)\b|먹|굽|구워|요리|끓여|볶|손님|약속|예약|교회|전화|통화|[吃煮炒烤]|晚餐|午餐|早餐|客人|約會|打電話|\b(?:an com|an t[ox]i|an trua|an sang|nau|nuong|goi dien|khach|hen)\b|(?<![а-я])(?:ем|ели|есть|поесть|поел[аи]?|съе\S+|готов\S+|пожар\S+|жар\S+|ужин\S*|обед\S*|завтрак\S*|гост\S+|встреч\S+|позвон\S+)(?![а-я])/;
/** But that it was on again belongs to it. */
const AGAIN_ON = /\b(?:back|on again|came on|return\w*|restor\w*|still (?:out|off)|went (?:out|off))\b|volvi|regres|\bvino\b|se (?:fue|corto|apago)|돌아|들어[왔오]|켜|복구|끊|꺼|나[갔가]|정전|[來来停斷]了?[電电]|又[停斷断跳]了?(?![車下止])|恢復|co (?:dien )?lai|co dien|\b(?:mat|cup) dien|дали|верну|включ|появил|отключ|выключ|погас|пропал/;
/** Not even as much as the line asks for. */
const SHORT = /(?:less than|\bunder|(?:closer|nearer|shorter) than|not (?:even|quite)|n't (?:even|quite)|menos de|mas cerca (?:de|que)|ni siquiera|不到|不足|小於|低於|短於|近於|\bchua (?:den|toi|du|day)|\bduoi|\bhon|(?<!не )(?:меньше|менее|ближе|короче)(?: чем)?) *(?:a |an |one |el |los )?#|# *(?:도 ?)?(?:미만|안 ?[되됐된]|못 ?[되미]|보다 ?(?:짧|가까|적|덜))/;
/** Drinks, which are no servings of something salty. */
const DRINK = /water|\btea\b|coffee|juice|milk|soda|\bagua\b|\bcafe\b|\bte\b|jugo|leche|물|(?<![가-힣])차|커피|주스|우유|水|茶|咖啡|果汁|奶|\bnuoc\b|\btra\b|\bsua\b|вод|(?<![а-я])ча[йяю]|кофе|(?<![а-я])сок|молок/;
/** Between a number and the unit it has. */
const FILL = /^[ -]?(?:(?:more|extra|full|whole|additional|other|big|small|large|little|long|good|straight|mas|полн\S+|больш\S+|маленьк\S+|лишн\S+)[ -])?/, STEPS = /^(?:paces?|steps?|strides?|pasos?|걸음|발짝|발자국|大?步|buoc|шаг[а-я]*)(?![a-z])/;
/** One more of what was named before. */
const ANOTHER = /^(?:another(?: one)?|one more|otr[oa](?: mas)?|un[oa] mas|еще од(?:ин|ну|на))(?![a-zа-я])(?! (?:liter|hour|day|minute|hora|dia|litro|литр|час|день|\d))/;

/** Asked about, or still ahead: "can I have another glass?" */
const AHEAD = /(?:마셔|먹어)(?:야|도) ?(?:하|되|돼|할|괜)|\b(?:can|may|could|should|shall|will|would) (?:i|we|it|they|he|she)\b|\b(?:ok(?:ay)?|safe|alright|fine) to\b|\bi'?ll\b|going to|\bpuedo|\bpodemos|\bpodria|\bdebo\b|\bdebemos|\bhay que\b|\btengo que\b|\bvoy a\b|\bhace falta|\bnecesit|도 ?(?:돼|되|될|됨|됩|괜찮|상관)|야 ?(?:하|할|되|돼|될|겠)|[을할볼될]까|려고|可以|能(?!量)|要不要|該不該|應該|需要|打算|\bco (?:the|nen|duoc|can)\b|\bduoc (?:uong|an|khong)\b|\bphai\b|\bcan (?:phai )?(?:dun|uong|an|them)\b|\bphai khong\b|можно|нужно|надо|должн|(?<![а-я])буду|собира/;
/** On the days that came after. */
const NEXT_DAYS = /\bnext\b|following|after that|\bthen\b|later|siguient|despues|luego|다음|이후|그 ?뒤|뒤로|나중|接下來|後[面來兩二三四五]|之後|tiep theo|\bsau do\b|следующ|потом|затем|после/;
/** Heavier than then: that is the whole body, and no other gain. */
const SINCE = /yesterday|last (?:week|time|night)|this morning|\bayer\b|semana pasada|어제|지난 ?주|그제|昨|上[週周]|\bhom qua\b|tuan truoc|вчера|прошл/;
/** Taken off a length. */
const MINUS = /minus|subtract|less the|\bresta|\bquit|빼면|뺀|줄이|扣掉|減[去掉]|\btru (?:di|ra)\b|\bbot\b|минус|отнять|вычесть|убрал/;
/** So many times as much, and not so many times. */
const MULTIPLY = /twice|doubl|tripl|thrice|doble|배|곱|갑|倍|\bgap\b|вдвое|втрое|вчетверо|двойн|тройн|удво|^в [а-я\d]|(?<![а-я])в (?:два|три|четыре|пять|\d)/;
/** Once more, and that may be anything: the bus, the rain, a call. */
const ONCE_MORE = /^(?:again|once more|one more time|(?:a|the) (?:second|third) time|una vez mas|por (?:segunda|tercera) vez|(?:во? )?(?:второй|третий) раз|еще раз|otra|de nuevo|nuevamente|volvi a|또|다시|연속|거듭|마지막 ?|[又再]|最後|繼續|接著|tiep|снова|опять)$/;
/** Nothing but "and again tonight": what was told before happened once more. */
const JUST_AGAIN = /(?<![a-zа-я])(?:and|then|it|did|so|that|the|same|again|once|more|one|time|a|second|third|just|also|too|tonight|today|this|last|yesterday|now|later|since|next|day|morning|afternoon|evening|night|at|in|on|by|happened|y|e|luego|otra|vez|de|nuevo|una|mas|lo|mismo|paso|igual|tambien|en|la|el|por|noche|tarde|manana|hoy|ayer|esta|segunda|va|roi|lai|them|mot|lan|nua|toi|txi|nay|sang|chieu|trua|dem|hom|qua|cung|vay|the|и|а|снова|опять|еще|раз|второй|третий|во|в|сегодня|вечером|утром|днем|ночью|вчера|потом|тоже|так|же|это)(?![a-zа-я])|(?:그리고|똑같이|마찬가지로|한 ?번|또|다시|더|오늘|어제|아침|점심|저녁|오전|오후|밤|에는?|도|은|는|이|그랬|그렇|그러|했|어요|습니다|네요|었)|[又再一次今天晚上早下午昨也是了這樣然後同]|[^\p{L}]/gu;
/** So many hours or minutes, in the words that stand behind "every". @type {Record<string, number>} */
const SO_MANY = { half: 0.5, "half an": 0.5, "half a": 0.5, "couple of": 2, other: 2, two: 2, three: 3, four: 4, media: 0.5, dos: 2, tres: 3, cuatro: 4, 두: 2, 세: 3, 네: 4, 반: 0.5, 半: 0.5, 兩: 2, 二: 2, 三: 3, 四: 4, nua: 0.5, hai: 2, ba: 3, bon: 4, пол: 0.5, полу: 0.5, два: 2, две: 2, три: 3, четыре: 4 };
const MANY_WORDS = ["\\d+", ...Object.keys(SO_MANY).sort((a, b) => b.length - a.length), "an?", "one", "una?", "한", "一", "mot"].join("|"), A_TIME = "(?:(hours?|hrs?|horas?|시간|[個个]?(?:小時|鐘頭)|tieng|gio|час[а-я]*)|(?:min(?:ute)?s?|minutos?|분|分鐘?|phut|мин(?:ут)?[а-я]*))";
/** "Every 20 minutes", cada dos horas, 每隔一小時. And 30분마다, 두 시간에 한 번, 兩小時一杯, 2 tiếng một lần, where the time stands first. */
const EVERY_SO = new RegExp("^(?:each|every|per|cada|por|매|每隔?|(?:cu )?moi(?: dau)?|cu|кажд[а-я]+) ?(?:(" + MANY_WORDS + ") ?)?" + A_TIME + "(?![a-zа-я])"), SO_OFTEN = new RegExp("(?:(" + MANY_WORDS + ") ?)?" + A_TIME + " ?(?:마다|간격|에 ?한 ?(?:번|잔|컵|병|모금)|喝?一[次回杯瓶碗]|(?:mot|1) (?:lan|ly|coc|chai|chen))", "g");
/** How often that is in the eighteen hours that somebody may be awake. Nothing when no such time stands there. @param {string} f @param {number} at @param {number} end */
function rounds(f, at, end) {
  const back = Math.max(0, at - 10), m = EVERY_SO.exec(f.slice(at, end + 22)) ?? [...f.slice(back, end + 6).matchAll(SO_OFTEN)].find((t) => back + t.index < end && back + t.index + t[0].length > at) ?? (f.slice(at, end) === "hourly" ? ["", "1", "hour"] : null);
  return m ? Math.max(2, Math.ceil((m[2] ? 18 : 1080) / (Number(m[1]) || SO_MANY[m[1]] || 1))) : 0;
}
/** Somebody keeps a log. */
const NOTED = /\b(?:writ(?:e|es|ing|ten)|wrote|not(?:e|ed|es|ing)|log(?:s|ged|ging)?|record(?:s|ed|ing)?|check(?:s|ed|ing)?|measur(?:e|ed|es|ing)|track(?:s|ed|ing)?|apunt[a-z]+|anot[a-z]+|registr[a-z]+|revis[a-z]+|ghi|kiem tra)\b|적어|적었|적고|기록|확인|記錄|記下|寫下|登記|записыва|записал|отмеча|провер/;
/** Each time they eat or drink. */
const EVERY_TIME = /\b(?:every|each) (?:\S+ )?(?:meals?|time|hours?|break|snack|visit|trip)\b|\bper meal|\bmeals\b|\bcada (?:\S+ )?(?:comida|vez|horas?|rato)\b|\bcomidas\b|(?:끼니?|식사|때|번|시간)(?: ?때)?마다|매 ?(?:끼|식|번|회)|끼니 ?(?:때|별)|삼시|[두세네] ?끼|每(?:一|個|隔)?[^,，。]?(?:餐|頓|次|小時|鐘頭|回)|[兩三四五][餐頓]|\bmoi (?:\S+ )?(?:bua|lan|gio|tieng|dot)\b|кажд\S+ (?:\S+ )?(?:ед[аыуойе]+|раз|час|прием|обед|перекус)/;
const NTH_TIME = /(?:second|third|fourth) (?:time|round|serving|helping)|(?:segund[oa]|tercer[oa]?) (?:vez|toma|ronda|tanda|comida|plato|dosis)|(?:두|세|네|2|3) ?번째|第[二三四](?:次|趟|輪|回)|lan (?:thu )?(?:hai|ba|nhi|2|3)\b|(?:втор|трет)[а-я]{1,3} (?:раз|прием|порци|трапез)/, ASKED_TWICE = /^,? ?(?:(?:that )?(?:i|i'm|we|we're) )?(?:am |are )?(?:ask|call|writ|check|weigh|measur|preguntando|llam)[a-z]*|^ ?(?:묻|물어|여쭤|전화|문의)|^[^,，。]{0,3}(?:問|打電話)/;
/** When it was to be back is not when it was: "they said it would be on by noon", 12시에 들어온다고 했어요. Six languages, folded. */
const PROMISED = new RegExp([
  /\b(?:said|says|saying|told (?:us|me)|promis\w*|expect\w*|estimat\w*|schedul\w*|supposed|should(?! (?:i|we)\b)|would|will(?! (?:the|my|our|it) (?:milk|food|meat|be (?:ok|safe|fine)))|going to|was to|were to|due|hop(?:ed|ing)|meant)\b[^.?!]{0,44}\b(?:back|on again|on (?:at|by|around)|restor\w*|return\w*|end(?:s|ed|ing)?|over (?:at|by)|fixed|repair\w*|finish\w*)\b|\b(?:planned|scheduled|rolling)(?: \w+)? (?:outage|cut|blackout|shut ?off|maintenance)s?\b/,
  /\b(?:dij(?:o|eron|e)|dic(?:e|en)|promet\w*|iba a|va a|van a|iban a|deb(?:ia|e|eria|ian)|se supon\w*|supuest\w*|programad\w*|estimad\w*|esperan?|calculan?|anunci\w*|avis\w*)\b[^.?!]{0,44}\b(?:volv\w*|vuelv\w*|regres\w*|lleg\w*|restab\w*|termin\w*|arregl\w*|repar\w*|reconect\w*)\b|\b(?:cortes?|apagon(?:es)?) programad/,
  /(?:들어온|들어올|복구된|복구될|복구한|켜진|켜질|끝난|끝날|고쳐진|돌아온|돌아올|해결된|정상화된?|준) ?(?:다|대|댔|거라|것 ?같|예정|거래|데)|(?:복구|재개|종료|통전|완료) ?(?:예정|예상|목표)|예정 ?시[각간]|계획 ?정전|순환 ?정전|예고 ?정전/,
  /(?:說|稱|預計|預估|預定|通知|公告|本來|原本|原定|應該|答應|承諾|預告|估計|據說)[^,?!，。？！]{0,18}(?:來電|來(?=[，。]|$)|復電|恢復|修好|修復|通電|供電|結束|會來|會好)|(?:會|將會?|要到|才會)[^,?!，。？！]{0,8}(?:來電|復電|恢復|修好|修復|供電|通電)|計[畫劃划]性?停電|預告停電|輪流停電/,
  /\b(?:noi|bao|hua|du kien|thong bao|le ra|dang le|dang ly|se|sap|hen|nghe)\b[^.?!]{0,34}\b(?:co (?:dien )?lai|co dien|sua xong|khoi phuc|dong dien|cap dien)\b|\b(?:cat|cup) dien (?:theo (?:lich|ke hoach)|luan phien)\b|\blich (?:cat|cup) dien\b/,
  /(?:обещ|сказал|говор|должны|должен|должно|планир|ожида|предполаг|по плану|собира|рассчит)[^.?!]{0,44}(?:дать|дадут|дал|включ|верн|почин|восстанов|появ|законч)|планов[а-я]* отключ|отключ[а-я]* по (?:графику|плану)/,
].map((re) => re.source).join("|"));
/** They say that it is not back, whatever hour was named. */
const NOT_BACK = /\bstill (?:out|off|dark|no (?:power|lights?|electric|sign|word|luck)|nothing|down|without|waiting|pitch)|\bnothing yet\b|\bnot back\b|\bno sign\b|\bhas(?:n't| not) (?:come|been (?:back|on|restored|fixed|repaired))\b|\b(?:never|did(?:n't| not)) (?:(?:come|came|get|got|go|went|turn|turned) (?:back|on)|return|restor|happen)|\bnever did\b|\bsigue (?:sin|apagad|igual)|\bseguimos sin\b|\b(?:todavia|aun) (?:no (?:hay|ha |vuelve|volvio|regresa|regreso|llega|llego|tenemos|viene|vino)|nada|sin)|\by nada\b|\b(?:nunca|jamas|no) (?:ha )?(?:volvio|vuelto|regreso|regresado|llego|llegado|vino|se (?:restablecio|arreglo))\b|아직 ?도? ?(?:안 ?(?:들|왔|돌|켜|고)|못 ?(?:들|고|켜)|깜|소식|이에|정전|그대|없|불|전기|복구)|아직도 ?(?:안 ?(?:들|왔|돌|켜)|못|깜|정전|그대|없|불|전기|나가)|감감|깜깜|여전히 ?(?:깜|안 ?(?:들|왔|돌|켜)|못|정전|없|그대|나가)|끝내 ?안|[還仍]是?(?:黑|[沒未](?:來|有?電|恢復|修|亮|復))|結果沒|(?:依然|一直)(?:是)?(?:黑|[沒未](?:來|有?電|恢復|修|亮|復)|停電)|\bvan (?:chua (?:co|thay|den|ve)|khong (?:co|thay) (?:dien|gi)|mat dien|con (?:mat|cup|toi)|toi (?:om|thui|den)|toi$)|\bchua (?:co|thay) (?:dien|lai|gi)|\bmai (?:chua|khong) (?:co|thay|den|ve)|до сих пор (?:нет|без|темно|сидим|не (?:дали|включ|верн|появ))|все (?:еще )?нет|еще (?:нет(?:у)?(?![а-я])|не (?:дали|включ|верн|появ))|так и (?:нет|не (?:дали|включ|верн|появ))|по-прежнему (?:нет|без|темно|не (?:дали|включ|верн|появ))|не (?:дали|включили|вернули|появил)/;
/** And that it is back, whatever was promised or planned. Folded text. */
const IS_BACK = /(?<!\b(?:i|we|he|she|they|husband|wife|son|daughter|kids?|mom|dad|mother|father|neighbor)(?: just| then)? )(?<!\b(?:i|we|he|she|they|husband|wife|son|daughter|kids?|mom|dad|mother|father|neighbor)\b[^.?!;]{0,40} and )\b(?:came|went) back\b(?! (?:home|to|from|inside)\b)|\b(?:it'?s|it is|is|are|power'?s|lights are|we'?re) (?:now |already |all )?back\b(?! (?:at|by|around)\b)|\b(?:power|lights?|electricity) (?:is |are )?(?:now |already )?(?:back|on) (?:on )?(?:now|already|again)\b|(?<!\bbe )\brestored\b(?! (?:by|at)\b)|\bgot (?:it |power |the power )back\b|\b(?:ya |luego |despues )?(?:volvio|regreso) (?:la (?:luz|corriente|electricidad|energia)|todo)\b|\bya (?:hay|tenemos)\b(?! que)|\bya esta (?:(?:la )?(?:luz|corriente|electricidad|energia)|de vuelta|prendid|encendid|funcionando|conectad)|\bya (?:volvio|regreso|llego|vino)\b|(?<!안 ?|못 ?|(?:문자|메시지|메세지|톡|연락|알림|전화|집|제가|남편|아들|딸)(?:이|가|은|는|에|도)? ?)(?:들어|돌아)왔|복구(?:됐|되었)|(?:지금은|이제)[^.?!]{0,8}(?:들어와|켜져|돌아와)|(?<![沒未][^,，。]{0,3})(?:(?:已經?|現在|終於|剛剛?|後來)[^,，。]{0,6}(?:來了|來電|恢復|復電|有電)|電(?:已經|又)?來了|(?:恢復|復電|來電)了)|(?<!\bchua )\b(?:da |lai )?co (?:lai )?dien (?:lai )?(?:roi|lai)\b|(?<!\bchua )\bda co dien\b|(?<!не )(?:дали|включили|вернули|появил[а-я]*) (?:свет|электр)|(?:свет|электричество)[^.?!]{0,12}(?<!не )(?:дали|включили|вернули|появил)|уже (?:дали|включили|есть|появил)/;
/** One's own house, beside the neighbor's. */
const OUR_OWN = /\b(?:ours|mine|we|us|my (?:power|house|lights?|place|home))\b|우리|저희|내 ?집|我們|我家|\b(?:nosotros|la nuestra|en mi casa|nosotras)\b|\bnha (?:toi|minh|em|con)\b|у нас|наш/;
/** More than, less than, and not colder or happier than. */
const AMOUNT_THAN = /\b(?:more|less|fewer|bigger|larger|smaller|greater|extra|mas|menos|mayor|menor|nhieu|it|lon|nho|hon)\b(?! (?:tired|cold|hot|cansad|frio|calor|met|nong|lanh))|(?:더|덜) ?(?!피곤|춥|추운|덥|더운|아프|아픈|좋|낫|나은|일찍|늦|힘들)|많|적[은게어]|[큰작크]|[多少大小]|больше|меньше|более|менее|крупнее/;
/** Filled up once more. What stands behind the comma is another drink. */
const REFILL = /fill|rellen|리필|續杯/;
/** What people did not have to eat while they drank. */
const NO_FOOD = /(?:n't|\bnot|\bnever|\bwithout)(?: [a-z']+){0,2} (?:eat|ate|eaten|eating|(?:have|had|having) (?:any )?food)\b|\bsin comer\b|\bno (?:he )?com[io]d?o?\b|(?:밥|음식|식사|끼니|아무 ?것도)[^.,?!\d#]{0,8}(?:안|못) ?(?:먹|했|하)|(?:밥|음식|아무 ?것도)[^.,?!\d#]{0,8}먹지 ?(?:않|못)|빈속|[沒不]有?吃|\b(?:khong|chua)(?: he)? an\b|(?<![а-я])не (?:ел|ела|поел|ев)(?![а-я])/;
/** It never boiled, whatever else was done to it for so long. But "I didn't boil it for long" did. */
const NOT_BOILED = /(?:n't|\bnot|\bnever|\bwithout)(?: (?:really|actually|even|quite|ever|yet))? (?:boil(?:ed|ing)?|(?:come|came|got|brought|bring|reach(?:ed)?)(?: [a-z]+){0,2} (?:to )?a boil)\b(?!(?: [a-z]+){0,3} (?:long|for|more|over|\d))|\bno (?:la |lo |se |llego a )*(?:hirvi|herv|rompi)[a-z]*(?! (?:mucho|tanto|por|mas|\d))|\bsin hervir|(?<![가-힣])[안못] ?끓|끓(?:이|)지 ?(?:는 ?|도 ?)?(?:않|못)|[沒未不]有?(?:煮[開滾沸]|燒[開滾]|煮沸|滾|沸)|\b(?:khong|chua|chang)(?: (?:he|dun|nau))* soi\b(?! (?:lau|duoc \d))|(?<![а-я])не (?:за|вс|про)?кип[а-я]*(?! (?:долго|больше|\d))/;
/** What has to stand beside it then. */
const OF_IT = /\b(?:cups?|glass(?:es)?|bottles?|cans?|mugs?|bowls?|packs?|jugs?|servings?|portions?|vasos?|botellas?|latas?|tazas?|platos?|jarras?|sip|soup|meal|dish)\b|병|컵|잔|그릇|캔|봉지|통|한 ?개|하나|[瓶杯碗罐包份盒壺]|\b(?:chai|ly|coc|lon|bat|to|goi|hop|binh|chen)\b|бутыл|стакан|кружк|порци|пачк|банк|чашк|тарел/;
/** It was done: only then is a question about it one about what is over. */
const DONE = /\bdrank\b|\bdrunk\b|\bate\b|\bhad\b|finished|\btome\b|\bbebi\b|\bcomi\b|\btermine\b|마셨|먹었|비웠|[喝吃]了|\bda (?:uong|an)\b|выпил|съел|(?<![а-я])пил/;
/** Half of it stayed in the pot. */
/** What was left of it was taken in after all. */
const THAT_LONG = /^ ?(?:of |de |cua )?(?:that|as long|the (?:time|hours)|ese tiempo|eso|lo (?:que|mismo)|(?:thoi gian|cho|so gio) (?:do|ay|nay)|этого|того|времени|(?:그|이) ?(?:시간|만큼)|(?:的)?(?:那|這)(?:段|個)?時間|(?:的)?時間)/;
const ONE_MEAL = /breakfast|lunch|dinner|supper|snack|desayuno|almuerzo|\bcena\b|merienda|아침|점심|저녁|간식|[早午晚]餐|早上|中午|晚上|宵夜|\b(?:bua )?(?:sang|trua|chieu|txi)\b|завтрак|обед|ужин|утром|днем|вечером/, SUM_OF_DAY = /\b(?:the day|today|so far|altogether|all together|combined|both|by|after|until|before)\b|\bhoy\b|\bdia\b|hasta|despues|\bjunt|오늘|하루|까지|합쳐|합해|먹고|今天|一天|到|後|加起來|\bhom nay\b|\bca ngay\b|\bden\b|\bsau\b|сегодня|за день|вместе|после|(?<![а-я])к /;
const FINISHED_IT = /^[^.?!。？！]{0,60}(?:\bfinish(?:ed)? (?:it|them|that|the rest)\b|\b(?:me l[oa]s?|l[oa]s?) (?:termine|tome|bebi|acabe)\b|\btermine(?: de)?\b|마저|다 ?(?:마[셨시]|먹|비[웠우])|[喝吃]完|[喝吃]掉|\b(?:uong|an) (?:het|not)\b|допил|доел|доп[ьи]|прикончил)/;
const LEFT_IT = /\bleft\b|\bleav|\bdej[eo]\b|\bsobr|남[겼기았은]|버[렸리]|[剩留倒]|\bbo (?:lai|di|do)\b|\bde lai\b|\bcon lai\b|(?<![а-я])оста[вл]|вылил/;
/** What is compared with the sheet is no other amount: "less than it says on the paper". */
/** That so little is not enough. */
export const NO_GOOD = /\btoo (?:close|near|short|little)|not (?:enough|safe|ok|okay|allowed|far)|unsafe|danger|안 ?(?:된|돼|되)|위험|못 ?[쓰써]|太[近短少]|不[行夠够安可]|危險|muy cerca|\bno (?:es |esta |se )?(?:segur|suficiente|basta|debe|puede|permit)|peligr|qua (?:gan|ngan|it)|khong (?:duoc|du|an toan|nen)|nguy hiem|слишком|нельзя|опасн|недостаточн|мало/;
const PAPER = /limit|sheet|paper|(?<!sw)allow|\bhoja\b|\bpapel|limite|종이|적힌|한도|제한|기준|單子|紙|上限|規定|\bgiay\b|gioi han|лист|памятк|бумаг|норм|лимит|предел/;
/** And it went on from there. */
const ON_THEN = /another|\bmore\b|again|\bplus\b|\bthen\b|\bbut\b|\bextra\b|\botr[oa]|\bmas\b|luego|despues|\bpero\b|또|더|다시|추가|그런데|는데|지만|又|再|還|多|但|可是|\bthem\b|\bnua\b|\broi\b|\bnhung\b|еще|снова|потом|(?<![а-я])но(?![а-я])|сверху/;
/** The whole of it once more, and not only the last one. */
const WHOLE = /\ball\b|whole|entire|everything|(?:amount|volume|total)\b|\btod[oa]s?\b|cantidad|entero|전부|모두|통째|전체|분량|全部|整個|所有|的量|份量|\bhet\b|toan bo|\bca\b|полностью|целиком|(?<![а-я])вс[её](?![а-я])|объем|количеств/;
/** Added up by them, and here is what it came to. */
const WORKED_OUT = /count|figured|calculat|\btally|add(?:ed|ing)|came (?:out )?to|total|\bconte|\bcalcul|\bsum[eao]|en total|계산|세어|따져|합|총|[算數]|總|一共|\btinh\b|\bdem\b|\btong\b|\bthanh\b|сосчит|посчит|подсчит|вышло|выходит|получ|итого|всего/;
/** "Twice, no, three times." Nothing else stands between them. Folded text. */
const SAID_NO = /^[\s,.;—–-]*(?:(?:ay|ah|oh|oops|ой|a|아) ?[,.]? ?)?(?:no|nope|нет|khong(?: phai)?|아니(?:다|지|야)?|不(?:是|對)?)[\s,.;—–-]+(?:(?:wait|sorry|perdon|espera(?:te)?|погоди|잠깐만?|等等)[\s,.;—–-]+)?$/;
/** Right before a number, that it is what the others come to: "that makes 1.5 liters", 딱 1.5리터. Folded text. */
const COMES = /[:=(（：-] ?$|[—–]| - |\b(?:so|that is|that'?s|makes?|making|comes? to|came to|equals?|which is|gives?|total|es|son|da|dan|daba|dio|hacen?|sale|salen|thanh|vi chi|bang)\b|就是|等於|剛好|正好|總共|一共|(?<![不還])是|(?:즉|그래서|해서|이니|니까|(?<![가-힣])딱|셈)|это|итого|вышло|выходит|получ|ровно|равно/;
const NEXT_DAY = /\btomorrow\b|(?<!\b(?:la|esta|por la|de la|en la) )\bmanana\b|내일|明天|\b(?:ngay )?mai\b|(?<![а-я])завтра(?!к)/;
/** All the meals of a day, and not each one of them. */
const ALL_MEALS = /^(?:meals|comidas|[兩三四五][餐頓]|[두세네] ?끼)$/;
/** What the next one costs is no time on the counter. Folded text. */
const TO_PAY = /\b(?:charg(?:e|es|ed)(?= (?:me|us|for|extra|double)\b)|costs?|price|pay|receipt|insurance|cobr[a-z]+|cuesta|precio|(?:el|mi|del|al|su|nuestro) seguro|pagar)\b|가격|비용|보험|값|多少錢|價錢|保險|цен[аыу]|(?:сколько|дорого) стоит|стоит (?:\d|дорого|дешев)|стоить|заплат|страховк|\b(?:gia tien|bao hiem|tra tien)\b/;
/** It went up, on a scale or on a thermometer. */
const WENT_UP = /\bgain|\bput on|\bup\b|\brose|\bclimb|heavier|\bsubi|\baument|engord|늘|쪘|찌|불[어었]|올라|올랐|[重胖增升漲多]|\btang\b|\blen\b|nang (?:hon|them)|nong (?:hon|len|them)|치솟|더워|따뜻|warm|hott|climb|calent|\bmas calor|\bplus\b|\+|плюс|прибав|набра|набеж|накин|добав|вырос|подня|поправ|увелич|подрос|потепл|тепл|жарч/;
/** Said not to be: no more, not again, 沒有再, больше не. Before the word, or in Korean behind it. */
const NO_SUCH = /(?:\bno|\bnot|n't|\bnever|\bnothing|\bnor|\bwithout|\bsin|\bnada|\bni|不|沒|無|(?<![가-힣])[안못]|\bkhong|\bchua|(?<![а-я])(?:не|без|ни))[^,.;，。!?]{0,12}$/, NO_SUCH_KO = /^[^,.!?]{0,12}(?:않|못|없|말고)/;
/** What comes round in stretches of the same length: a cycle, a shift, a pack of batteries. */
const TURNS = /\b(?:times|cycles?|rounds?|packs?|batter(?:y|ies)|spells?|outages?|cuts|periods?|stretch(?:es)?|shifts?|candles?|sets?|stages?|naps?|movies?|episodes?|veces|ciclos?|turnos?|periodos?|apagones|cortes|tandas?|pilas?|baterias?|velas?|tramos?|lan|chu ky|dot|ca|cuc|pin|binh|cay nen)\b|번|차례|회|주기|단계|팩|배터리|건전지|양초|교대|차례|[次回輪組顆支班根包塊]|週期|階段|段|раз|отключени|период|отрез|интервал|цикл|смен|батаре|свеч|промежут|так(?:их|ие) же/;
/** Read off another device. */
const READING = /pulse|heart|pressure|\bbp\b|sugar|glucose|\bpulso|\bpresion|azucar|glucosa|맥박|혈압|혈당|심박|脈搏|心跳|血壓|血糖|\bmach\b|huyet ap|duong huyet|nhip tim|пульс|давлен|сахар|глюкоз/;
/** What else lasts for days: a new pill, a cough, a visit. */
const TALK_TIME = /\bpills?\b|\bmed(?:s|ic[a-z]*)\b|blood pressure|cough|\bfever\b|\bsick\b|staying|visiting|\bliv(?:e|ed|ing)\b|married|pastilla|medicina|\bpresion|\btos\b|gripe|fiebre|vivimos|casad|(?<![가-힣])약|기침|감기|살았|살아|와 ?있|藥|咳|感冒|發燒|住了?|\bthuoc\b|\bbi ho\b|\bsot\b|\bsong\b|o choi|таблет|лекарств|кашля|просту|болею|живем|живу|женат|гостит/;
/** The meals and the times of the day that people count by. */
const MEALS_NAMED = [/breakfast|morning|desayuno|manana|아침|早|\bsang\b|завтрак|утр/, /lunch|noon|almuerzo|mediodia|comida|점심|낮|午|\btrua\b|обед|днем/, /dinner|supper|evening|\bcena|\btarde|저녁|晚|\bchieu\b|ужин|вечер/, /snack|bed ?time|midnight|at night|merienda|noche|간식|야식|밤|宵夜|點心|睡前|\bkhuya\b|\bdem\b|полдник|перекус|ноч/], MEAL = /\bmeals?\b|\bcomidas?\b|끼니|끼|식사|[餐頓]|\bbua\b|прием|(?<![а-я])еды(?![а-я])/;
/** Where a clause ends. */
const CUT = /[.,](?!\d)|[?!。？！;；]|[，、:：()（）]| - | (?:and|but|then|while|y|pero|luego|mientras|и|а|но|потом|va|nhung|roi) |(?<=[가-힣](?:는데|은데|인데|한데|던데|지만|니까|면서|으며|더니|더니만|고|서|이에요|예요|에요|었어요|았어요|했어요|습니다|네요|거든요)) /g;
/** The matters of a sheet that are told in hours and days, by the words that name them. In one clause the first one that is named owns the number. @type {[string, RegExp][]} */
const MATTERS = [
  ["insulin", /insulin|\bpens?\b|\bvials?\b|인슐린|胰島素|инсулин|шприц|ампул/],
  ["boil-time", /\bboil|\bsimmer|\bhierv|\bherv|\bhirv|끓|煮|滾|燒開|\bsoi\b|кипя|кипе|вскип|закип/],
  ["generator-distance", /generator|generador|planta (?:electrica|de luz)|발전기|發電機|may (?:phat|no)\b|генератор/],
  ["power-out", /\bpower\b|electric|outage|blackout|\blights?\b|\bfridge|\bfreezer|refrigerat|\bluz\b|\bapagon|corriente|nevera|refri|congel|정전|전기|단전|불이|냉장고|냉동|[停沒斷缺跳]了?[電电]|電力|供電|冰箱|冷凍|冷藏|\bdien\b|tu (?:lanh|dong|da|mat)\b|(?<![а-я])свет|электрич|обесточ|холодильник|морозил/],
];
/** @param {string} what */
const matterOf = (what) => (what.startsWith("insulin") ? "insulin" : what);
/** Every clause with the matter it names. "Out of the fridge" is about the insulin where the insulin stands beside it. @param {string} f */
const clausesOf = (f) => f.split(new RegExp(CUT.source)).map((words) => MATTERS.find(([, re]) => re.test(words))?.[0] ?? null);
/** Whether the words speak of a matter at all. @param {string} what @param {string} f folded */
export const speaksOf = (what, f) => clausesOf(f).includes(matterOf(what));
/** Whose hours and days they are: the matter that the clause names, or, when wide, the last one named before it, or the first one after it. @param {string} f @param {number} from @param {number} to the clause @param {boolean} wide */
function matterAt(f, from, to, wide) {
  const own = f.slice(from, to), here = MATTERS.find(([, re]) => re.test(own));
  if (here || !wide) return here?.[0] ?? null;
  return clausesOf(f.slice(0, from)).findLast(Boolean) ?? clausesOf(f.slice(to)).find(Boolean) ?? null;
}

/** What belongs to the matter itself, whatever else stands beside it. */
const OWN = /insulin|인슐린|胰島素|инсулин|\bpens?\b|power|light|electric|fridge|freezer|\bluz\b|nevera|refri|congelador|정전|전기|불이|냉장|냉동|停電|電|冰箱|冷凍|\bdien\b|tu lanh|tu dong|свет|электрич|холодильник|морозил|\bsat\b|\btrip|travel|viaj|여행|旅|du lich|поездк|дорог/;
/** Written on a door, a price tag or a blood pressure cuff. */
const CUFF = /\d ?\/ ?$/, CUFF_AFTER = /^ ?\/ ?\d+(?!\d| ?(?:°|f\b|c\b|deg|grad|do\b|도|度))/;

/** From one number to the next with nothing but this between: one amount with two ends. */
const RANGE = /^ ?(?:-|~|to|a|den|toi|hasta|до|or|o|u|hay|hoac|или|至|到|或|에서|이나|내지) ?$/;
const LETTER = /[a-zа-я]/;
/** What may follow a number that has no unit. A noun would make it a number of that: 4,000 steps, 150 pesos. */
const BARE = /^ ?(?:구먼|구나|구만|이(?:에요|예요|고|구먼|구만|구나|네|었|라|야|죠|지|다|래|거)|였|입니|예요|$|[.,;:?!)，。；：！？、）\-+=/]|(?:at|for|in|and|but|or|then|so|today|yesterday|this|tonight|now|total|more|of (?:sodium|salt|water|fluid)|en|a|al|por|para|y|pero|hoy|ayer|de (?:sodio|sal|agua)|утром|днем|вечером|в|на|за|и|а|но|сегодня|вчера|еще|натрия|воды|vao|luc|hom|trong|va|nhung|cho|sang|trua|chieu|t[ox]i|natri|nuoc)(?![\p{L}])|[了喝吃的]|[은는이가을를도쯤]|이?요|이?에요|정도)/u;
/** Days of the week that hold a number. */
const WEEKDAY = /(?:\bthu|星期|禮拜|週|周) ?$/;
/** An hour of the day, not a length of time. */
const CLOCK = /^ ?(?:o'clock|[ap]\.?m\b|:\d\d|시(?!간)|[點点时時](?![\d.]*[公千升毫])|gio(?: (?:ruoi|kem|\d\d?))? (?:sang|trua|chieu|t[ox]i|dem|khuya)|(?:час(?:ам|ов|а)? )?(?:утра|вечера|ночи)(?![а-я])|час(?:ам|ов|а)? дня)/, AT = /(?:\b(?:at|since|from|until|till|a las?|desde las?|hasta las?|luc|tu|den)|(?<![а-я])(?:в|с|до)) ?$/, ENGLISH_AT = /\b(?:at|since|from|until|till) ?$/;
/** Told by where it lies on the clock or the calendar, not by how long it lasts. Right behind the number. */
const SPOT = /^ ?(?:ago|after|later|before|earlier|from now|old|atras|despues|antes|전|뒤|후|만에|前|後|之後|以後|truoc|sau|назад|спустя)/;
/** 3 hours 50 minutes, 2 lb 8 oz: what stands right behind is a part of the same amount. */
const ORDER = [["weeks", "days", "hours", "minutes", "seconds"], ["kg", "g", "mg"], ["lb", "oz"], ["L", "mL"], ["gallons", "quarts", "pints", "oz"], ["feet", "inches"], ["m", "cm"]], JOINT = /^(?:,? (?:and|y|и|va|le|con) | ?(?:과|하고|零|又)? ?)$/;
/** How often, and not how many bottles. */
const OFTEN = /time|vez|veces|번|회|次|раз|\blan\b|^x$/;
/** What people do so many times a day, and it fills no glass. */
const ERRAND = /bathroom|toilet|restroom|\bpee|\burin|\bpills?\b|\bmeds?\b|medic|pressure|\bbp\b|\btemp|\bweigh|\bwalk|\bcall(?:ed)?\b|\bbano\b|\borin|pastilla|\bpresion|medicina|\bpes[eo]\b|화장실|소변|(?<![가-힣])약|혈압|체온|체중|廁所|洗手間|小便|尿|藥|血壓|體溫|體重|ve sinh|\btieu\b|\bthuoc\b|huyet ap|nhiet do|туалет|моч[аеи]|таблет|лекарств|давлен|температур|взвеш/;
/** One of it, and nobody writes the one: "литр", "сутки". But "за сутки" is no length. */
const ALONE = /^(?:литр|час(?! (?:дня|ночи|утра|назад))|сутки|суток|неделю|неделя|месяц|минуту|килограмм|кило|фунт|метр)(?![а-я])/, NO_LENGTH = /(?<![а-я])(?:за|в|на|каждый|каждую|каждые|через|одну?|раз) $/;

/** What else people tell of in the same units. @type {Record<string, RegExp[]>} */
const ELSEWHERE = { time: [ELSE.doing], weight: [ELSE.goods, ELSE.another], volume: [ELSE.fluid], length: [ELSE.size], heat: [BODY_HEAT] };

/** What stands behind a unit and belongs to the number: "and a half", "1 ký 8", 兩公升五, "литр двести", "ba tiếng bốn mươi". @param {string} f @param {string} raw @param {number} end @param {string} unit */
function restOf(f, raw, end, unit) {
  HALF.lastIndex = end;
  const half = HALF.exec(f), beyond = half && unitAt(f, HALF.lastIndex + 1), none = { add: 0, end, half: false };
  // "2 cups and a half gallon": the half is of something else.
  if (half) return beyond && beyond.unit !== unit && f[HALF.lastIndex] === " " ? none : { add: piece(half[0]), end: HALF.lastIndex, half: true };
  const from = f[end] === " " ? end + 1 : end, next = numberAt(f, raw, from);
  if (!next || !Number.isInteger(next.value) || unitAt(f, next.end) || unitAt(f, next.end + 1)) return none;
  const glued = from === end && /[一-龥]/.test(f[from]), spoken = from > end && (TONES.test(raw) || /(?:k[iy]|lit)$/.test(f.slice(0, end)));
  if (["kg", "lb", "L", "m"].includes(unit) && next.value > 0 && next.value < 10 && (glued || spoken)) return { ...none, add: next.value / 10, end: next.end };
  if (["kg", "L"].includes(unit) && next.value >= 100 && next.value < 1000) return { ...none, add: next.value / 1000, end: next.end };
  if (unit === "hours" && next.value >= 5 && next.value < 60 && from > end && BARE.test(f.slice(next.end, next.end + 14))) return { ...none, add: next.value / 60, end: next.end };
  return none;
}

/** Every number with its unit, in the order they stand. @param {string} f @param {string} raw @returns {Item[]} */
export function numbersIn(f, raw) {
  /** @type {Item[]} */ const items = [];
  for (let i = 0; i < f.length; ) {
    if (LETTER.test(f[i]) && LETTER.test(f[i - 1] ?? "")) { i++; continue; }
    KO_DAY.lastIndex = i;
    const ko = KO_DAY.exec(f);
    if (ko) {
      const more = restOf(f, raw, KO_DAY.lastIndex, "days"), n = /** @type {number} */ (KO_DAYS.get(ko[2])) + (ko[1] === "열" ? 10 : ko[1] ? 20 : 0) + (more.half ? more.add : 0), end = more.half ? more.end : KO_DAY.lastIndex;
      if (n > 1 || !OFTEN_AFTER.test(f.slice(end, end + 12))) items.push({ value: n, low: n, unit: "days", at: i, end });
      i = end; continue;
    }
    const another = ANOTHER.exec(f.slice(i, i + 24));
    if (another && !unitAt(f, i + another[0].length + 1)) { items.push({ value: 1, low: 1, unit: "count", at: i, end: i + another[0].length }); i += another[0].length; continue; }
    const phone = /^(?:\d{3}-)?\d{3}-\d{4}(?!\d)|^0\d+/.exec(f.slice(i, i + 14)), after = i + (phone?.[0].length ?? 0);
    if (phone && !unitAt(f, after) && !unitAt(f, after + 1)) { i = after; continue; }
    const num = numberAt(f, raw, i), last = items[items.length - 1], front = wordsBefore(f, i, 12);
    if (!num || num.end <= i) {
      // "Kilo y medio", "día y medio", "lít rưỡi", "литр двести": one of it, and more.
      const unit = unitAt(f, i), more = unit && unit.end - i > 1 ? restOf(f, raw, unit.end, unit.unit) : null;
      if (unit && more && (more.half || (ALONE.test(f.slice(i, i + 16)) && !NO_LENGTH.test(front)))) { items.push({ value: 1 + more.add, low: 1 + more.add, unit: unit.unit, at: i, end: more.end }); i = more.end; continue; }
      i++; continue;
    }
    let { value, end } = num, low = num.low ?? value;
    if (num.shy && value === 1 && /(?:\bhalf(?: of)?|\bmitad de|\bnua|половин[ауы]) ?$/.test(front)) value = low = 0.5;
    // "Three and a quarter pounds", "три с половиной часа", 兩個半小時: the half stands in front of the unit.
    HALF.lastIndex = end;
    const early = value >= 1 && HALF.exec(f), split = /^ ?[個个]半(?=[小鐘钟月星禮])/.exec(f.slice(end, end + 5));
    if (early && (unitAt(f, HALF.lastIndex) || unitAt(f, HALF.lastIndex + 1))) { value += piece(early[0]); low += piece(early[0]); end = HALF.lastIndex; } else if (split) { value += 0.5; low += 0.5; end += split[0].length; }
    const start = end + (FILL.exec(f.slice(end, end + 20))?.[0].length ?? 0), step = STEPS.exec(f.slice(start, start + 12)), old = OLD.find(([re]) => { re.lastIndex = end; return re.test(f); });
    let unit = step ? { unit: "steps", end: start + step[0].length } : old && (value !== 1 || !/ ?[자치말](?![가-힣])/.test(f.slice(end, end + 3))) ? { unit: old[2], end: old[0].lastIndex, by: old[1] } : unitAt(f, start) ?? unitAt(f, end);
    if (unit?.unit === "deg" && raw.slice(end, end + 4).trim().startsWith("đô")) { i = end; continue; }
    if (unit?.unit === "jin") { low = value * 0.5; value *= 0.6; unit = { ...unit, unit: "kg" }; }
    const hour = CLOCK.test(f.slice(end, end + 16)) || (value < 24 && AT.test(front) && ((unit?.unit === "hours" && !(ENGLISH_AT.test(front) && /^h/.test(f.slice(start)))) || (!unit && /(?:las?|at|luc) $/.test(front)) || /^ дня(?![а-я])/.test(f.slice(end, end + 5))));
    const date = value <= 31 && (/^ ?일(?=에|날|부터|까지)/.test(f.slice(end, end + 5)) || (/(?:오늘[은이]?|今天是?|\bhoy es(?: el)?|hom nay (?:la )?(?:ngay )?) ?$/.test(front) && /^ ?(?:일(?! ?(?:째|됐|되|동안|정도|쯤|이나|이 ?[지넘됐되]))|號|号|$|[.,?!])/.test(f.slice(end, end + 5))));
    // The eight in 一公升八 is a part of it.
    if (hour || date || WEEKDAY.test(front) || (!unit && last?.unit && last.end === i && /[一-龥]/.test(f[i])) || (last?.unit && last.end === i - 1 && f[i - 1] === " " && !unit && value < 10 && TONES.test(raw))) {
      // 10시 20분, 9點15分, "7 giờ rưỡi": the minutes and the half belong to the clock.
      const mark = hour ? /^(?::\d\d| ?(?:시|[點点時时]|gio|h|час(?:ам|ов|а)?)(?: ?(?:ruoi|반|半|kem)(?![a-z가-힣]))?)/.exec(f.slice(end)) : null, to = end + (mark?.[0].length ?? 0), past = mark && !mark[0].startsWith(":") ? numberAt(f, raw, to + (f[to] === " " ? 1 : 0)) : null, minutes = past && past.value < 60 ? unitAt(f, past.end) ?? unitAt(f, past.end + 1) : null;
      i = past && past.value < 60 && (minutes?.unit === "minutes" || (!minutes && past.value >= 5 && /^ ?(?:$|[^\p{L}\d])/u.test(f.slice(past.end)))) ? minutes?.end ?? past.end : to; continue;
    }
    if (!unit && ((num.shy && !num.strong) || NAMES.test(wordsBefore(f, i, 30)) || PRICE.test(wordsBefore(f, i, 30)) || MANY.test(front) || /[$€₩#№]$/.test(front) || CUFF.test(front) || CUFF_AFTER.test(f.slice(end)) || !(BARE.test(f.slice(end, end + 14)) || /^ ?(?:toi|to|den|a|hasta|до|~|에서|到|至) ?\d/.test(f.slice(end, end + 9))))) { i++; while (i < num.end && /[\d.,]/.test(f[i])) i++; continue; }
    const by = unit && "by" in unit ? /** @type {number} */ (unit.by) : 1, more = unit ? restOf(f, raw, unit.end, unit.unit) : null, whole = more && Number.isInteger(num.value) && value >= 1 && (by === 1 || more.half) ? more : null;
    const item = { value: (value + (whole?.add ?? 0)) * by, low: (low + (whole?.add ?? 0)) * by, unit: unit?.unit ?? null, at: i, end: whole?.end ?? unit?.end ?? end };
    // "1-2 liters", 88~90도: the larger one, and the smaller one is in it.
    if (last && last.unit === null && item.unit && RANGE.test(f.slice(last.end, i))) { item.low = Math.min(item.low, last.low); item.value = Math.max(item.value, last.value); item.at = last.at; items.pop(); }
    const row = last && item.unit && ORDER.find((o) => o.includes(last.unit ?? "") && o.indexOf(/** @type {string} */ (item.unit)) > o.indexOf(last.unit ?? ""));
    if (last && row && JOINT.test(f.slice(last.end, i))) { const add = convert(item.value, /** @type {string} */ (item.unit), /** @type {string} */ (last.unit)) ?? 0; last.value += add; last.low += add; last.end = i = item.end; continue; }
    items.push(item);
    i = item.end;
  }
  return items;
}

/** How long it lasted at the least, in hours, if every time of the day that was typed belongs to it: from the first day to the last, or the round clock without its largest hole. @param {Clock[]} clocks */
function widest(clocks) {
  const known = clocks.filter((c) => c.day !== null), day = (/** @type {Clock} */ c) => (c.day ?? 0) * 1440, far = new Set(known.map((c) => c.day)).size > 1 ? Math.max(...known.map((c) => day(c) + c.lo)) - Math.min(...known.map((c) => day(c) + c.hi)) : 0;
  let least = 1440;
  // Morning or afternoon, where nobody said which: the way that makes it shortest.
  for (let way = 0; way < 2 ** clocks.length; way++) {
    if (clocks.some((c, i) => !c.half && way >> i & 1)) continue;
    const all = clocks.map((c, i) => { const lo = (c.lo + (way >> i & 1 ? 720 : 0)) % 1440; return [lo, lo + c.hi - c.lo]; });
    // A hole begins at the earliest that one of them can be. It ends where another one cannot come later any more, or where one of those before it has to come again.
    const hole = Math.max(...all.map(([from]) => Math.min(...all.map(([lo, hi]) => (lo > from ? hi : hi + 1440))) - from));
    least = Math.min(least, Math.max(0, 1440 - hole));
  }
  return Math.max(far, least) / 60;
}

/** Vietnamese words that are other ones without their tones, kept out of the way of the lists. Every letter stays in its place. @param {string} f @param {string} raw */
function apart(f, raw) {
  let out = f;
  for (const [re, other] of /** @type {[RegExp, string][]} */ ([[/chứa/g, "giuu"], [/(?<!\p{L})con(?!\p{L})/gu, "cxn"], [/(?<!\p{L})tối(?!\p{L})/gu, "txi"], [/(?<!\p{L})mẹ(?!\p{L})/gu, "mx"]])) for (const m of raw.matchAll(re)) out = out.slice(0, m.index) + other + out.slice(m.index + m[0].length);
  return out;
}

/** Would the numbers reach the line, where nothing says why one should not count?
 * @param {string} text @param {string} what @param {Line} line @param {First} first @param {number[]} limits every number of the sheet for this matter, in the unit of the line @returns {boolean} */
export function recount(text, what, line, first, limits = [line.amount]) {
  const { raw, ...bare } = plain(text), typed = TONES.test(raw) ? apart(bare.f, raw) : bare.f, f = what === "power-out" ? announced(typed) : typed, kind = measures(line.unit), cuts = [...f.matchAll(CUT)].map((m) => ({ at: m.index, end: m.index + m[0].length })), cap = line.type === "cap", lasts = kind === "time", least = line.dir === "at-most", less = least || line.dir === "less";
  const { BACK, THEN, LEFT, HALF: PARTLY, PART, INSIDE, ALL, TOOK, LATER, NAMED, NOT, BELIEF, UNTOUCHED, SPARE, TO_GO, WITHIN, BOUGHT, CUE, TO_COME } = TONES.test(raw) || VIETNAMESE.test(raw) ? NO_SPANISH : NO_VIETNAMESE, sways = swaysIn(f, raw, TONES.test(raw) || VIETNAMESE.test(raw));
  const COMES_TO = { test: (/** @type {string} */ gap) => COMES.test(gap) || ((TONES.test(raw) || VIETNAMESE.test(raw)) && (/\b(?:la|ra)\b/.test(gap) || (/\bdung\b/.test(gap) && (!TONES.test(raw) || /đúng/i.test(raw))))) };
  const near = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ off) => Math.abs(a - b) <= Math.max(a, b) * off + 1e-9;
  /** What the first count took for the number that stands there, all copies together; 0 when it worked it into another one, null when it left it alone. @param {number} at @param {number} end */
  const took = (at, end) => { const here = first.taken.filter((t) => t.at < end && t.end > at); return here.length ? here.reduce((sum, t) => sum + t.value, 0) : first.worked?.some((t) => t.at < end && t.end > at) ? 0 : null; };
  /** A bare number is one of degrees when its clause speaks of heat, or when another one before it was. @param {number} at */
  const warm = (at) => { const from = cuts.findLast((c) => c.end <= at)?.end ?? 0, to = cuts.find((c) => c.at >= at + 2)?.at ?? f.length; return HEAT.test(f.slice(from, to)) || (/\d ?(?:°|f\b|c\b|deg|grad|도|度|градус|\bdo\b)/.test(f.slice(0, at)) && !/pulse|heart|pressure|\bbp\b|pulso|presion|맥박|혈압|脈搏|血壓|\bmach\b|huyet ap|пульс|давлен/.test(f.slice(from, to))); };
  const sizeOf = (/** @type {number} */ value, /** @type {string | null} */ unit, at = 0) => {
    // Nobody writes a unit behind every number: "lunch 500 mg, dinner 2000", "72 F at home, and 90 in the car", "two minutes, and the small pot for 45".
    if (unit === null) return what === "sodium" ? (value >= 100 && value < 20000 ? convert(value, "mg", line.unit) : null) : what === "drinks" ? (value >= 100 && value < 20000 ? convert(value, "mL", line.unit) : null) : what === "insulin-temp" && value >= 60 && value <= 130 && warm(at) ? value : what === "boil-time" && value >= 10 && value < 60 && /(?:\b(?:for|another|only|just|por|otros|solo|them|chi)|(?<![а-я])(?:еще|только|лишь)|[只又再]|겨우|또|더) ?$/.test(wordsBefore(f, at, 9)) ? convert(value, "seconds", line.unit) : null;
    if (unit === "deg") return kind !== "heat" ? null : convert(value, /(?:화씨|[華华]氏|fah?ren[a-z]*|фаренгейт[а-я]*) ?\+?$/.test(wordsBefore(f, at, 12)) || (value > 60 && !/(?:섭씨|[攝摄]氏|celsius|цельси[а-я]*) ?\+?$/.test(wordsBefore(f, at, 12))) || (value > 30 && !TONES.test(raw) && !/[가-힣一-龥а-я]/.test(f)) ? "F" : "C", line.unit);
    if (unit === "months") return kind === "time" ? convert(value * 30, "days", line.unit) : null;
    if (unit === "steps") return what === "generator-distance" ? convert(value * 2.5, "feet", line.unit) : null;
    // Nobody eats 20 grams of sodium, and a pound is never salt.
    if (/^m?g$/.test(line.unit) ? !/^m?g$/.test(unit) || (unit === "g" && value > 20) : kind === "mass" && unit === "mg") return null;
    // A whole body is no change of weight.
    if (what === "weight" && (convert(value, unit, "kg") ?? 0) >= 25) return null;
    return unit === "count" || measures(unit) !== kind ? null : convert(value, unit, line.unit);
  };
  const list = numbersIn(f, raw);
  // What the first count saw and this list does not hold, or holds smaller. Two readings of a number are two chances not to miss it.
  for (const seen of first.heard ?? []) {
    const [same, ...more] = list.filter((o) => o.at < seen.end && o.end > seen.at), [a, b] = [same ? sizeOf(same.value, same.unit, same.at) : null, sizeOf(seen.value, seen.unit, seen.at)];
    // "Between twenty-one and twenty-three hours" is one length.
    if (more.length && same.at >= seen.at && more.every((o) => o.end <= seen.end)) { for (const o of more) list.splice(list.indexOf(o), 1); Object.assign(same, seen); continue; }
    if (!same) list.push({ ...seen }); else if (b !== null && (a === null || (b > a * 1.01 && !less))) Object.assign(same, { ...(a !== null && { grew: true }), value: seen.value, low: seen.low, unit: seen.unit, at: Math.min(same.at, seen.at), end: Math.max(same.end, seen.end) });
  }
  /** "Two meals, 450 and 700": as many as there are numbers, one right behind the other and nothing else beside them. @param {number} n how many there are said to be, 0 for as many as are told @param {number} at @param {number} end */
  const oneEach = (n, at, end) => {
    const row = [...list].sort((a, b) => a.at - b.at), ours = (/** @type {Item | undefined} */ o) => !!o?.unit && ["mg", "g", "mL", "L", "oz", "cups"].includes(o.unit) && measures(o.unit) === kind;
    // "450 and 700 mg": the unit stands once.
    const told = row.filter((o, i) => ours(o) || (o.unit === null && ours(row[i + 1]) && JOINER.test(f.slice(o.end, row[i + 1].at)))), last = told[told.length - 1];
    return told.length > 1 && (!n || told.length === n) && told.slice(1).every((o, i) => JOINER.test(f.slice(told[i].end, o.at))) && (at >= last.end || (end <= told[0].at && !ALIKE.test(f.slice(end, told[0].at)))) && !THIRD.test(f.slice(last.end, last.end + 30));
  };
  const oneByOne = (/** @type {number} */ n, /** @type {number} */ end) => n > 1 && /^ ?(?:餐|頓|끼|meals?\b|comidas?\b|bua\b|при[её]м)/.test(f.slice(end, end + 10)) && oneEach(n, end - 1, end);
  const items = list.sort((a, b) => a.at - b.at).map((item) => ({ ...item, size: sizeOf(less ? item.low : item.value, item.unit, item.at) })), sizes = /** @type {(Item & { size: number })[]} */ (items.filter((item) => item.size !== null));

  /** The words of its own clause, and of the ones beside it that hold no number of this kind. @param {Item} s @param {Item[]} [all] */
  const around = (s, all = sizes) => {
    const before = all.findLast((o) => o.end <= s.at)?.end ?? 0, after = all.find((o) => o.at >= s.end)?.at ?? f.length;
    return `${f.slice(cuts.find((c) => c.at >= before && c.end <= s.at)?.end ?? before, s.at)} # ${f.slice(s.end, cuts.findLast((c) => c.at >= s.end && c.end <= after)?.at ?? after)}`;
  };
  /** Where its own clause begins and ends. @param {Item} s @returns {[number, number]} */
  const bounds = (s) => [Math.max(cuts.findLast((c) => c.end <= s.at)?.end ?? 0, sizes.findLast((o) => o.end <= s.at)?.end ?? 0), Math.min(cuts.find((c) => c.at >= s.end)?.at ?? f.length, sizes.find((o) => o.at >= s.end)?.at ?? f.length)];
  /** Only the words of its own clause. @param {Item} s @param {string} [text] with its accents, or without */
  const clause = (s, text = f) => { const [from, to] = bounds(s); return `${text.slice(from, s.at)} # ${text.slice(s.end, to)}`; };
  const sentence = (/** @type {Item} */ s) => { const end = s.end + (/[.?!。！？;；](?!\d)|$/.exec(f.slice(s.end))?.index ?? 0); return f.slice(cuts.findLast((c) => c.end <= s.at && /[.?!。！？;；]/.test(f[c.at]))?.end ?? 0, end); };
  const asked = (/** @type {Item} */ s) => /^[^.!。！;；]*[?？]/.test(f.slice(s.end));

  /** Any word around it that could be a reason. That is enough where the first count saw the number and made it smaller. @param {string} words around it @param {string} [own] of its own clause */
  const loosely = (words, own = words) => BACK.test(words) || THEN.test(own) || (!lasts && PARTLY.test(words)) || ((LEFT.test(words) || (!lasts && PART.test(words))) && !/finish|\bdrank\b|마셨|[喝吃]了|\buong\b|выпил|\btome\b/.test(words)) || INSIDE.test(words) || (kind && OTHER[kind]?.test(words)) || THEM.test(words) || TOLD.test(words);

  // "I ate at my aunt's": that is where, and not who.
  const folk = f.replace(AT_THEIRS, (m) => " ".repeat(m.length)).replace(WROTE, (m) => " ".repeat(m.length)), who = folk.replace(WROTE, (m) => " ".repeat(m.length)).replace(new RegExp(`${THEM.source}|${NEXT_DOOR.source}`, "g"), (m) => "§".padEnd(m.length));
  /** Whether a number belongs to what the first words name and not to what the second ones do. Its own clause says so, or else the last such word before it, unless its clause speaks of what is ours. @param {Item} s @param {RegExp} yes @param {RegExp} no @param {RegExp} [ours] */
  const belongs = (s, yes, no, ours = no) => {
    const every = new RegExp(yes.source, "g"), [from, to] = bounds(s), own = folk.slice(from, to).replace(every, "§");
    if (no.test(own)) return false;
    if (own.includes("§")) return true;
    if (kind === "heat") return false;
    const told = folk.slice(Math.max(0, s.at - 120), from).replace(every, "§"), last = told.lastIndexOf("§");
    return last >= 0 && !ours.test(folk.slice(from, to)) && !no.test(told.slice(last)) && (told.slice(last).match(/[.?!。？！](?!\d)/g) ?? []).length < 2;
  };
  /** "2.5 liters, no sorry, 1.5": the words between two numbers say that the second one is meant. @param {string} gap @param {number} end of the second one */
  const putRight = (gap, end) => { const at = gap.length < 70 ? gap.search(RATHER) : -1, after = f.slice(end, end + 24); return at >= 0 && !ADDS.test(gap + after) && !NEW_TIME.test(gap.slice(at) + after); };
  /** A number of the sheet itself. In another unit it is a little off: 3 lb are 1.4 kg. */
  const isLimit = (/** @type {number} */ size, /** @type {string | null} */ unit) => limits.some((l) => Math.abs(size - l) <= l * (unit === line.unit ? 0.001 : kind === "heat" ? 0.007 : 0.03));
  /** The number of the sheet, told as that: "the sheet says 20 feet", "is it over 3 pounds?" */
  const onPaper = (/** @type {Item & { size: number }} */ s) => isLimit(s.size, s.unit) && (PAPER.test(clause(s)) || asked(s));
  const theirs = (/** @type {Item} */ s) => !SUM.test(clause(s)) && ((!!first.over && HE.test(clause(s, raw)) && !I_DID.test(clause(s, who))) || belongs(s, (lasts && what !== "boil-time") || kind === "length" ? NEXT_DOOR : THEM, I_DID, kind === "length" ? OUR_HOUSE : I_DID));
  /** Every number of this kind, and for a weight whole bodies too. */
  const all = () => (what === "weight" ? items.filter((o) => (o.unit && measures(o.unit) === "mass") || (first.over && o.unit === null && o.value > 1)) : first.over ? items.filter((o) => o.size !== null || (o.unit === null && o.value > 1)) : sizes);
  /** The words right at a number that say why it need not be counted, or "". @param {Item & { size: number }} s */
  const reason = (s) => {
    const [from, to] = bounds(s), own = `${f.slice(from, s.at)}#${f.slice(s.end, to)}`, next = sizes.find((o) => o.at >= s.end), gap = next ? f.slice(s.end, next.at) : "", eaten = cap && !lasts;
    if (first.elsewhere?.some((t) => t.at < s.end && t.end > s.at)) return "counted elsewhere";
    if (lasts && first.moments?.some((t) => t.at < s.end && t.end > s.at)) return "a moment";
    if (NOT.test(own) && !NOT_ONLY.test(own)) return "not so many";
    if (next && putRight(gap, next.end)) return "put right";
    if (next && (BELIEF.test(own) || THOUGHT_THAT.test(wordsBefore(f, s.at, 40)))) return "thought so";
    if (eaten && UNTOUCHED.test(what === "drinks" ? own.replace(NO_FOOD, " ") : own) && !drankAll(f)) return "not taken in";
    if (!eaten && TOMORROW.test(own)) return "still to come";
    if (what !== "insulin-warm" && (LONG_AGO.test(own) || LAST_WEEK.test(own)) && what !== "weight" && !TODAY.test(own)) return "another day";
    if (eaten && TODAY.test(f) && belongs(s, THEN, TODAY)) return "another day";
    if (eaten ? SPARE.test(own.replace(/\bcon (?=#[^.?!]{0,12} (?:la|vao|luc) (?:luc|buoi|bua|sang|trua|chieu|toi|khuya)\b)/, "")) && !EATEN.test(own) && !FINISHED_IT.test(f.slice(s.end)) : lasts && TO_GO.test(own)) return "left over";
    if (WITHIN.test(own) && sizes.some((o) => o !== s && o.size > s.size)) return "in another one";
    if (kind && OTHER[kind]?.test(own) && !(kind === "heat" && /insulin|인슐린|胰島素|инсулин|냉장고/.test(own)) && !(lasts && (OWN.test(own) || what === "insulin-warm"))) return "another thing";
    if ((first.taken.length || first.elsewhere) && ME.test(f) && theirs(s) && (first.elsewhere || all().some((o, i, list) => !theirs(o) && !isLimit(sizeOf(o.value, o.unit, o.at) ?? 0, o.unit) && (I_DID.test(first.over ? who.slice(Math.max(list[i - 1]?.end ?? 0, f.lastIndexOf(".", o.at) + 1), o.end) : clause(o, who)) || (!first.over && !HE.test(raw.slice(list[i - 1]?.end ?? 0, o.end))))))) return "somebody else";
    if (kind === "length" && (NEXT_DOOR.test(own) || BOOK.test(own)) && sizes.length > 1) return "another place";
    if (kind === "mass" && medicinesAt(own).length > 0) return "a medicine";
    if (TOLD.test(own)) return "advice";
    if (eaten && BOUGHT.test(own) && !EATEN.test(around(s))) return "only bought";
    if (lasts && TO_COME.test(own)) return "still to come";
    if (lasts) { const whose = matterAt(f, from, to, !!first.elsewhere); if (whose && whose !== matterOf(what)) return "another matter"; }
    if (lasts && !OWN.test(own) && TALK_TIME.test(own)) return "another matter";
    if (!OWN.test(own) && ELSEWHERE[what === "weight" ? "weight" : kind ?? ""]?.some((/** @type {RegExp} */ re) => own.search(re) >= 0 || clause(s, raw).search(re) >= 0)) return "another matter";
    if (lasts && SPOT.test(f.slice(s.end)) && !OWN.test(own) && !AGAIN_ON.test(own) && matterAt(f, from, to, false) !== matterOf(what) && !/\b(?:sat|was|been|stayed|left|kept|lasted|out)\b|\bde ngoai\b|밖|\bfuera\b|外面/.test(own)) return "a moment";
    return "";
  };


  // How often each size was counted: "Each bottle is 600 mL. I drank 2 at the gym and 2 at home." A count goes with the size right behind it, or with the last one before, or with the first one of all.
  /** @type {Map<Item, { n: number, end: number, again: boolean, all: boolean, more: boolean }[]>} */ const counts = new Map();
  /** "One bottle of 2 liters, and half a bottle more": the one says nothing until there is a half beside it. @type {Set<Item>} */ const ones = new Set();
  /** So many times to the bathroom. But "a cup of 250 ml, nine times" fills nine. @param {number} at @param {number} end */
  const errand = (at, end) => {
    const words = f.slice(cuts.findLast((o) => o.end <= at)?.end ?? 0, cuts.find((o) => o.at >= end)?.at ?? f.length);
    return OFTEN.test(f.slice(at, end + 7)) && (ERRAND.test(words) ? !DRINK.test(words) && !PART.test(words) : !EMPTIED.test(words) && words.replace(f.slice(at, end), "").replace(/times?|veces|vez|about|maybe|like|that|\bso\b|como|이요|입니다|했어요|정도|쯤|요|吧|大[概約]|khoang|примерно|[^\p{L}]/gu, "").replace(/[가-힣一-龥]/g, "xxx").length > 5);
  };
  if (cap && !lasts) for (const [i, c] of items.entries()) {
    const words = around(c, items);
    // Cups that the first count measured are a drink of their own.
    if ((c.size !== null && (c.unit !== "cups" || took(c.at, c.end))) || oneByOne(c.value, c.at) || oneByOne(c.value, c.at + 1) || oneByOne(c.value, c.at + 2) || !["count", "cups", null].includes(c.unit) || c.value > 20 || c.value < 0.5 || first.moments?.some((t) => t.at < c.end && t.end > c.at) || errand(c.at, c.end) || (kind !== "volume" && DRINK.test(words))) continue;
    const next = items[i + 1], own = next && next.size !== null && next.unit !== "cups" && !(COMES_TO.test(f.slice(c.end, next.at)) && sizes.some((o) => o.end <= c.at && o.unit !== "cups")) && !/^에 |[가-힣](?:고|는데|은데|지만|다가|에다) /.test(f.slice(c.end, next.at)) && ((next.at - c.end < 24 && !/[\d,，.;。+]/.test(f.slice(c.end, next.at))) || (next.at - c.end < 34 && !/[\d.;。+]/.test(f.slice(c.end, next.at)) && /^ ?(?:each|apiece|a (?:glass|cup|bottle|mug|can)|cada un[oa]|씩|moi |кажд|一[瓶杯])/.test(f.slice(next.end, next.end + 14)))) ? next : sizes.findLast((s) => s.end <= c.at && s.unit !== "cups") ?? sizes.find((s) => s.unit !== "cups"), of = (own && counts.get(own)) ?? [];
    // "One and a half, so less than two." "Two at lunch, altogether 40 oz."
    if (!own || (own.at >= c.end && (SUM.test(f.slice(c.end, own.at)) || SUM.test(f.slice(own.end, own.end + 12)))) || TOLD.test(clause(c)) || NOT.test(`${f.slice(bounds(c)[0], c.at)}#${f.slice(c.end, bounds(c)[1])}`) || UNTOUCHED.test(clause(c)) || SPARE.test(clause(c).replace(" # ", "#")) || (BOUGHT.test(clause(c)) && !EATEN.test(f)) || (ME.test(f) && belongs(c, THEM, I_DID)) || (c.unit === null && c.value === line.amount && CUE.test(words)) ) continue;
    if (c.value === 1 && !/\d/.test(f.slice(c.at, c.end)) && !TOOK.test(words) && !LATER.test(words)) { ones.add(own); continue; }
    // "Twice, no, wait, three times": three.
    const last = of[of.length - 1];
    if (last && (putRight(f.slice(last.end, c.at), c.end) || SAID_NO.test(f.slice(last.end, c.at)))) of.pop();
    of.push({ n: c.value, end: c.end, again: of.some((o) => o.n === c.value) && asked(c) && !TOOK.test(words.replace(/^.*#/, "#")) && !TOOK.test(words), all: ALL.test(words) || /^[^\d(（]{0,24}(?:[:：]|[(（](?![^\d]{0,16}[)）]))/.test(f.slice(c.end)), more: own !== next && !of.length && own.end <= c.at && LATER.test(`${f.slice(own.end, c.at)} ${f.slice(c.at, c.end)} ${words}`) });
    counts.set(own, of);
  }
  /** Its clause from one end to the other, whatever other numbers stand in it. */
  const phrase = (/** @type {Item} */ s, text = f) => text.slice(cuts.findLast((c) => c.end <= s.at)?.end ?? 0, cuts.find((c) => c.at >= s.end)?.at ?? f.length);
  /** "Four in all: two at work, two at home." "A bottle of 1.5 liters, and later another one." @param {Item} s */
  const often = (s) => {
    const all = counts.get(s) ?? [], sum = (/** @type {typeof all} */ some) => some.reduce((total, c) => total + c.n, 0), n = all.find((c) => c.all && all.length > 1 && near(c.n, sum(all) - c.n, 0.01))?.n ?? sum(all.filter((c) => !c.again)) + (all[0]?.more ? 1 : 0);
    return Math.max(n < 1 && n > 0 && ones.has(s) ? 1 + n : n, EACH.test(phrase(s, raw)) && !RATE.test(f) ? some(s) : 0);
  };
  /** "I ate two pot pies, each labeled 800 mg": what is counted near a number that is told for one of them, whatever it is. @param {Item} s */
  const some = (s) => {
    const next = sizes.find((o) => o.at >= s.end && o.unit !== "cups")?.at ?? f.length; let n = 0, spot = false;
    for (let i = Math.max(0, s.at - 140, sizes.findLast((o) => o.end <= s.at && o.unit !== "cups")?.end ?? 0); i < Math.min(next, s.end + 110); ) {
      if (LETTER.test(f[i]) && LETTER.test(f[i - 1] ?? "")) { i++; continue; }
      const num = numberAt(f, raw, i), unit = num && (unitAt(f, num.end) ?? unitAt(f, num.end + 1));
      if (!num || num.end <= i) { i++; continue; }
      const front = wordsBefore(f, i, 14), after = f.slice(num.end, num.end + 14), article = !unit && (num.value === 1 || (num.shy && /[일이삼사오육칠팔구십一-龥]/.test(f[i]))), others = i > s.end && next < f.length && next - num.end < 24 && !cuts.some((c) => c.at >= num.end && c.end <= next);
      if (Number.isInteger(num.value) && num.value > 0 && num.value <= 12 && !oneByOne(num.value, num.end) && !article && !others && (!unit || ["count", "cups", "pills"].includes(unit.unit)) && !sizes.some((o) => o.unit !== "cups" && o.at < num.end && o.end > i) && !first.moments?.some((t) => t.at < num.end && t.end > i) && !CLOCK.test(after) && !AT.test(front) && !NAMES.test(front) && !PRICE.test(front) && !MANY.test(front) && !errand(i, num.end) && !(/[.?!。？！](?!\d)/.test(i > s.end ? f.slice(s.end, i) : f.slice(num.end, s.at)) && !EMPTIED.test(f.slice(cuts.findLast((c) => c.end <= i)?.end ?? 0, cuts.find((c) => c.at >= num.end)?.at ?? f.length))) && !/^[-/:]\d|^ ?(?:%|years?|anos|살|歲|tuoi|лет)/.test(after)) { const here = AT_A_TIME.test(`${front}#${f.slice(num.end, num.end + 22)}`); n = !n || LATER.test(`${front} ${after}`) || (here && spot) ? n + num.value : Math.max(n, num.value); spot = here; }
      i = Math.max(num.end, unit?.end ?? 0);
    }
    return n;
  };

  /** The largest count of things between two places. @param {number} from @param {number} to */
  const many = (from, to) => {
    let n = 0;
    for (let i = from; i < to; ) {
      const num = LETTER.test(f[i]) && LETTER.test(f[i - 1] ?? "") ? null : numberAt(f, raw, i), unit = num && (unitAt(f, num.end) ?? unitAt(f, num.end + 1));
      if (!num || num.end <= i) { i++; continue; }
      const front = wordsBefore(f, i, 14), after = f.slice(num.end, num.end + 14);
      if (Number.isInteger(num.value) && num.value > 1 && num.value <= 12 && !oneByOne(num.value, num.end) && (unit ? ["count", "cups"].includes(unit.unit) : !num.shy || num.strong || !/[가-힣]/.test(f[num.end] ?? "")) && !first.moments?.some((t) => t.at < num.end && t.end > i) && !CLOCK.test(after) && !AT.test(front) && !NAMES.test(front) && !PRICE.test(front) && !MANY.test(front) && !errand(i, num.end) && !/^[-/:]\d|^ ?(?:%|years?|anos|살|歲|tuoi|лет)/.test(after)) n = Math.max(n, num.value);
      i = Math.max(num.end, unit?.end ?? 0);
    }
    return n;
  };

  // The first count says "over". One number that reaches the line by itself, and that no word takes back, is enough for that.
  // Where it came from a sum or from a number of bottles, this count has to come to it too, unless words add to it that no number says.
  if (first.over) {
    const mine = sizes.filter((s) => took(s.at, s.end) !== null), sure = mine.filter((s) => { const own = clause(s); return (!near(took(s.at, s.end) ?? 0, s.size, 0.01) && !s.grew) || !TAKEN_AWAY.has(reason(s)) && !(APART_BY.test(own.replace(" # ", "#")) && !s.grew && near(took(s.at, s.end) ?? 0, s.size, 0.01)) && !(sizes.length > 1 && (MISREAD.test(own) || IF_SO.test(own))); });
    const over = (/** @type {number} */ all) => (less ? all < line.amount || (least && all === line.amount) : cap ? all > line.amount * (1 + 1e-6) : all >= line.amount - 1e-9);
    // The first count may have added up what the person did too, and the sum stands there: that is one number.
    const stands = sizes.filter((s) => !isLimit(s.size, s.unit) && !TAKEN_AWAY.has(reason(s)) && !(APART_BY.test(clause(s).replace(" # ", "#")) && !s.grew && near(took(s.at, s.end) ?? s.size, s.size, 0.01)) && !(sizes.length > 1 && (MISREAD.test(clause(s)) || IF_SO.test(clause(s)))));
    // Ten seconds yesterday, a minute and a half today. Steps of two feet, eleven of them.
    if (less && (lasts ? stands.some((s) => (s.unit === "seconds" || s.unit === "minutes") && s.size > line.amount && !theirs(s) && !isLimit(s.size, s.unit) && (!COOLING.test(phrase(s)) || SINCE_BOIL.test(phrase(s))) && !ELSE_WHERE.test(phrase(s)) && !reason(s)) : (LAID.test(f) || sizes.some((s) => near(s.size, first.given ?? 0, 0.01))) && sways.some((h) => (h.kind === "each" || h.kind === "times") && (!errand(h.at, h.end) || LAID.test(f)) && sizes.some((s) => s.unit !== "steps" && s.size <= 7 && s.size * Math.max(many(0, f.length), h.kind === "times" ? foldOf(h.text) : 0) >= line.amount)))) return true;
    // "Hers were out for thirty hours, ours for half of that."
    if (lasts && !less && NEXT_DOOR.test(f) && mine.every((s) => near(took(s.at, s.end) ?? 0, s.size, 0.03)) && sways.some((h) => h.kind === "part" && took(h.at, h.end) === null && THAT_LONG.test(f.slice(h.end, h.end + 28)) && !(NEXT_DOOR.test(phrase(/** @type {any} */ (h))) && !OUR_OWN.test(phrase(/** @type {any} */ (h)))))) return true;
    // Two and a half liters were made, somebody drank 600 of it, and I the rest.
    if (cap && REST.test(f) && sizes.some((s) => theirs(s)) && Math.max(...sizes.map((s) => s.size)) - sizes.filter(theirs).reduce((all, s) => all + s.size, 0) <= line.amount) return true;
    if (!mine.length || [...sure, ...stands].some((s) => over(s.size)) || mine.some((s) => PAST.test(clause(s).replace(" # ", "#")))) return false;
    if (!cap && !lasts) return sure.length < mine.length;
    // A number of cups that this count gives to another size than the first one did: fifteen small cups, and one bottle.
    const crossed = cap && !lasts && mine.some((s) => { const n = (took(s.at, s.end) ?? 0) / s.size; return n > 1.5 && [...counts].some(([own, of]) => own !== s && of.some((c) => near(c.n, n, 0.01) || (c.n > 2 && near(c.n + 1, n, 0.01)))) && !(counts.get(/** @type {any} */ (s)) ?? []).some((c) => near(c.n, n, 0.01)); });
    return (sure.length < mine.length || crossed) && !over(sure.reduce((all, s) => all + (crossed ? s.size * Math.max(1, often(s)) : (took(s.at, s.end) ?? 0)), 0) + (first.periods ?? 0));
  }

  // "One at lunch, and half of one more in the evening": the half comes on top.
  if (cap && !lasts) for (const h of sways) if (h.kind === "part") {
    const from = cuts.findLast((c) => c.end <= h.at)?.end ?? 0, to = cuts.find((c) => c.at >= h.end)?.at ?? f.length;
    if (sways.some((o) => o.kind === "again" && o.at >= from && o.at < to && o.at - h.end < 12 && h.at - o.end < 12) && (EATEN.test(f.slice(from, to)) || EMPTIED.test(f.slice(from, to))) && sizes.some((s) => s.at < from && near(took(s.at, s.end) ?? 0, s.size * partOf(h.text), 0.01) && s.size * (1 + partOf(h.text)) > line.amount && !reason(s))) return true;
  }

  // Two weights: how much lies between them, where the first count did not compare these two.
  if (what === "weight") {
    const bodies = items.filter((s) => !(s.unit === null && READING.test(clause(s))) && (s.unit ? measures(s.unit) === "mass" && (convert(s.value, s.unit, "kg") ?? 0) >= 25 : s.value >= 60 && s.value < 600 && items.some((o) => o !== s && o.unit && measures(o.unit) === "mass" && Math.abs(o.value - s.value) < o.value * 0.15))).map((s) => ({ ...s, size: convert(s.value, s.unit ?? /** @type {string} */ (items.find((o) => o.unit && measures(o.unit) === "mass" && Math.abs(o.value - s.value) < o.value * 0.15)?.unit), line.unit) ?? 0 })).filter((s) => !reason(s));
    for (const [i, a] of bodies.entries()) for (const [j, b] of bodies.slice(i + 1).entries()) if (!(first.pair?.includes(a.value) && first.pair.includes(b.value)) && Math.abs(a.size - b.size) >= (j ? line.amount : Math.min(line.amount, ...limits)) - 1e-6) return true;
  }

  if (what === "boil-time" && less && !first.short && NOT_BOILED.test(f)) return true;

  // When they will eat, or did, is no end of it.
  const clocks = (first.clocks ?? []).filter((c) => { const from = cuts.findLast((o) => o.end <= c.at)?.end ?? 0, to = cuts.find((o) => o.at >= c.end)?.at ?? f.length; return c.hi - c.lo < 720 && (c.used || !MEALS.test(f.slice(from, to)) || AGAIN_ON.test(f.slice(from, to))); }).slice(0, 8);
  if (lasts && what !== "boil-time" && clocks.length > 1 && clocks.some((c) => !c.used) && (convert(widest(clocks), "hours", line.unit) ?? 0) >= line.amount) return true;

  // "Went out going on one, came back around ten to five": nobody looked at the clock, and it is close.
  if (lasts && what === "power-out" && first.given && first.given >= line.amount - 0.34 && clocks.some((c) => c.used && ROUGHLY.test(wordsBefore(f, c.at, 16)))) return true;

  // From one hour to the other, and the second one was only promised, or the words say that it is still out.
  if (what === "power-out" && !first.elsewhere && (first.periods ?? 0) > 0 && (NOT_BACK.test(f) || (PROMISED.test(f) && !IS_BACK.test(f))) && !sizes.some((s) => near(s.size, first.periods ?? 0, 0.06))) return true;

  if (what === "insulin-warm" && !first.elsewhere && MONTH.test(f) && !(first.clocks ?? []).some((c) => c.used)) return true;
  if ((cap || lasts) && PAST_IT.test(f)) return true;
  // "It had reached the limit on the sheet, and then I left it out for another week."
  const full = cap || lasts ? AT_LIMIT.exec(f) : null, on = full ? f.slice(full.index + full[0].length) : "";
  if (full && !NO_SUCH.test(wordsBefore(f, full.index, 20)) && !/^[^,.;，。]{0,20}[?？]/.test(on) && (sizes.some((s) => s.at >= full.index + full[0].length) || sways.some((h) => h.kind === "again" && h.at >= full.index + full[0].length)) && ON_THEN.test(on)) return true;
  /** "Lunch was 1,400 mg in total": the total of one meal, not of all. @param {Item & { size: number }} s */
  const ofOneMeal = (s) => { const own = clause(s), told = f.slice(sizes.findLast((o) => o.end <= s.at)?.end ?? 0, s.at); return !SUM_OF_DAY.test(own) && ((ONE_MEAL.test(told) && !SUM_OF_DAY.test(told)) || ONE_MEAL.test(own) || sizes.filter((o) => SUM.test(clause(o))).length > 1); };
  /** @type {(Item & { size: number, n?: number, said: number, all: boolean, sum: boolean, more: boolean })[]} */ const kept = [];
  /** @type {(Item & { size: number })[]} */ const twins = [];
  /** What their own cup holds, when they said that. A cup may then be that much. */
  const mug = cap && !lasts ? sizes.find((s) => s.unit !== "cups" && s.unit !== "count" && !isLimit(s.size, s.unit) && s.size > (convert(1, "cups", line.unit) ?? Infinity) && s.size < 5 * (convert(1, "cups", line.unit) ?? 0) && CUP.test(clause(s)) && !EATEN.test(clause(s))) : undefined;
  /** What the words add that no number says, in the unit of the line, when the numbers alone come to so much. Everything that the first count made something of is left out, and so is what a word beside it takes back. @param {number} most the largest amount */
  const grown = (most) => {
    const alone = sways.length === 1, open = sways.filter((h) => !(h.kind === "each" && (/^(?:meals|comidas)$/.test(h.text) ? oneEach(MEALS_COUNTED(f.slice(0, h.at)), h.at, h.end) : /^[兩三四五][餐頓]$/.test(h.text) ? oneEach("兩三四五".indexOf(h.text[0]) + 2, h.at, h.end) : BOTH.test(h.text) ? oneEach(2, h.at, h.end) : h.text === "分別" && oneEach(0, h.at, h.end))) && !(h.kind === "times" && cap && !lasts && !MULTIPLY.test(f.slice(Math.max(0, h.at - 2), h.end)) && foldOf(h.text) > 1 && oneEach(foldOf(h.text), h.at, h.end)) && !(alone && h.text === "them" && sizes.length === 1 && /\btang $/.test(f.slice(0, h.at)))
      // "On again" ends it. Two weights say all that "up again" could add. "Less tired than yesterday" is no amount.
      && !(lasts && h.text === "again" && /\b(?:on|up|back|lit|working|running|alive) $/.test(wordsBefore(f, h.at, 12)))
      && !(what === "power-out" && h.kind === "than" && /\bless $/.test(wordsBefore(f, h.at, 8)) && sizes.some((s) => s.size === line.amount && s.at === h.end + 1))
      && !(what === "weight" && !!first.pair && h.kind !== "part" && items.some((o) => o.at > h.at && first.pair?.includes(o.value)))
      && !(h.kind === "than" && cap && !lasts && !AMOUNT_THAN.test(f.slice(Math.max(0, h.at - 24), h.end + 12))) && !items.some((o) => (o.size !== null || (cap && !lasts && h.kind === "times")) && o.at < h.end && o.end > h.at) && !first.moments?.some((t) => t.at < h.end && t.end > h.at));
    if (!sways.length || !most) return 0;
    const worked = (/** @type {Item & { size: number }} */ s) => { const had = took(s.at, s.end); return had !== null && (!near(had, s.size, 0.01) || !!s.grew); };
    /** So many of them were counted, and that is all that the first count made of it. */
    const byCount = (/** @type {Item & { size: number }} */ s) => cap && !lasts && near(took(s.at, s.end) ?? 0, s.size * Math.max(1, often(s)), 0.01);
    const face = Math.max(0, ...sizes.filter((s) => took(s.at, s.end) !== null).map((s) => s.size)) || most;
    /** "With every meal", 끼니마다: each time, and not each bottle. @param {import("./sway.js").Sway} h */
    const everyTime = (h) => h.kind === "each" && EVERY_TIME.test(f.slice(Math.max(0, h.at - 7), h.end + 16));
    /** "A second time", and only one time was told. @param {import("./sway.js").Sway} h */
    const untold = (h) => { const nth = h.kind === "again" ? NTH_TIME.exec(f.slice(Math.max(0, h.at - 6), h.end + 6)) : null; return !!nth && !ASKED_TWICE.test(f.slice(h.end)) && kept.length < (/third|tercer|[세三3]|\bba\b|трет/.test(nth[0]) ? 3 : 2); };
    /** Meals that a total has in it already, before it or behind it. @param {import("./sway.js").Sway} h */
    const inTotal = (h) => cap && !lasts && h.kind === "each" && ALL_MEALS.test(h.text) && sizes.some((s) => SUM.test(wordsBefore(f, s.at, 40)) || SUM.test(clause(s)) || first.taken.some((t) => t.total && t.at < s.end && t.end > s.at));
    let more = 0, at = 0;
    for (const h of sways) if (h.kind === "same" && cap && !lasts) {
      const again = took(h.at, h.end), before = kept.filter((s) => s.end <= h.at).reduce((all, s) => all + s.size, 0), from = cuts.findLast((c) => c.end <= h.at)?.end ?? 0;
      if (again !== null && before > again * 1.01 && WHOLE.test(f.slice(from, cuts.find((c) => c.at >= h.end)?.at ?? f.length))) more += before - again;
    }
    for (const cut of [...cuts, { at: f.length, end: f.length }]) {
      const [from, to] = [at, cut.at], words = f.slice(from, to), here = open.filter((h) => h.at >= from && h.at < to && !inTotal(h) && !(lasts && BOTH.test(h.text) && !sizes.length && /^ times\b/.test(f.slice(h.end))) && !(lasts && TO_PAY.test(words))), own = sizes.filter((s) => s.at >= from && s.at < to);
      at = cut.end;
      if (!here.length) continue;
      const beside = own.length ? own : [sizes.findLast((s) => s.end <= from), sizes.find((s) => s.at >= to)].filter((s) => s !== undefined);
      const each = here.some((h) => h.kind === "each" || h.kind === "times");
      if (here.every((h) => h.kind === "again" && ONCE_MORE.test(h.text)) && !own.length && words.replace(JUST_AGAIN, "") && !(lasts ? matterAt(f, from, to, false) === matterOf(what) || AGAIN_ON.test(words) : what === "weight" || EATEN.test(words) || EMPTIED.test(words) || DRINK.test(words) || OF_IT.test(words) || words.replace(/[^\p{L}]/gu, "").replace(/[가-힣一-龥]/g, "xxx").length < 14)) continue;
      if (here.some((h) => took(h.at, h.end) !== null) || (!here.some(everyTime) && own.some((s) => worked(s) && (!byCount(s) || each)))) continue;
      // "I write it down every hour."
      if (cap && !lasts && !own.length && NOTED.test(words) && here.every((h) => h.kind === "each" && rounds(f, h.at, h.end))) continue;
      // The number of a clause beside it was worked on, and no word there says why.
      if (!own.length && !here.some(everyTime) && beside.some((s) => worked(s) && !byCount(s) && !open.some((h) => { const [a, b] = bounds(s); return h.at >= a && h.at < b; }))) continue;
      // A total was told, and this stands before it.
      if (cap && sizes.some((s) => s.at >= to && (WORKED_OUT.test(f.slice(to, s.at)) || SUM.test(clause(s)) || first.taken.some((t) => t.total && t.at < s.end && t.end > s.at)))) continue;
      // On a scale and on a thermometer it has to go up. "The same again" says that by itself, right behind the first number.
      if ((what === "weight" || kind === "heat") && !WENT_UP.test(words) && !(here.some((h) => h.kind === "each") && own.length) && !(here.some((h) => h.kind === "same" || h.kind === "times" || h.kind === "part" || h.kind === "than" || (h.kind === "again" && !words.replace(JUST_AGAIN, ""))) && WENT_UP.test(f.slice(0, from)))) continue;
      // Two more pots are no longer time on the stove.
      if (what === "boil-time" && !own.length && /\bpots?\b|\bpans?\b|kettles?|\bollas?\b|냄비|주전자|[鍋壺]|\bnoi\b|\bam\b|кастрюл|чайник/.test(words)) continue;
      if (cap && !lasts && NEXT_DAY.test(words) && !TODAY.test(words)) continue;
      if (cap && !lasts && THEN.test(words + (/^ ?(?:as|que|como|сколько|как|чем|nhu) [^.?!,]*/.exec(f.slice(cut.end))?.[0] ?? "")) && !TODAY.test(words)) continue;
      if (ME.test(f) && belongs({ value: 1, low: 1, unit: null, at: here[0].at, end: here[0].end }, lasts || kind === "length" ? NEXT_DOOR : THEM, I_DID)) continue;
      if (lasts) { const whose = matterAt(f, from, to, false); if (whose && whose !== matterOf(what)) continue; }
      /** One for every meal is three, unless the meals are named. @param {import("./sway.js").Sway} h */
      const of = (h) => { const every = h.kind === "each" ? rounds(f, h.at, h.end) : 0; return every ? every : h.kind === "times" ? foldOf(h.text) : Math.max(BOTH.test(h.text) ? 2 : 1, many(0, f.length), lasts ? 0 : MEAL.test(words) ? 3 : 0, lasts ? 0 : MEAL.test(words) || MEALS_NAMED.some((re) => re.test(words)) ? MEALS_NAMED.filter((re) => re.test(f)).length : 0); };
      const adds = here.some((h) => h.kind === "again" || h.kind === "same" || h.kind === "than");
        const share = !!first.short && here.some((h) => h.kind === "part");
      more += Math.max(0, ...here.filter((h) => !share || (h.kind !== "again" && h.kind !== "same")).filter((h) => !NO_SUCH.test(f.slice(from, h.at)) && !NO_SUCH_KO.test(f.slice(h.end, to)) && !THEM.test(f.slice(from, h.at)) && !(h.kind !== "each" && AHEAD.test(words) && (!DONE.test(words) || AHEAD.test(f.slice(Math.max(from, h.at - 16), h.end + 14)))))
        // "Another 500 ml", "4 pounds more": how much more it is stands beside it. "Half of the 1.5 liter jug" is less than was typed, and "half of the limit" is told of the paper.
        .filter((h) => !((h.kind === "again" || h.kind === "same") && !untold(h) && sizes.some((s) => (s.at >= h.end && s.at - h.end < (h.kind === "same" ? 8 : 26) && !(h.kind === "same" ? /[,.?!。？！;；，、\d]/ : /[.?!。？！;；\d]/).test(f.slice(h.end, s.at)) && !(REFILL.test(h.text) && cuts.some((c) => c.at >= h.end && c.end <= s.at) && !LATER.test(clause(s)) && !near(s.size, sizes.findLast((o) => o.end <= h.at)?.size ?? 0, 0.05))) || (s.end <= h.at && h.at - s.end < 9 && !cuts.some((c) => c.at >= s.end && c.at < h.at)))) && !(h.kind === "part" && ((own.length && !adds) || LEFT_IT.test(words) || !sizes.some((s) => s.at < to) || NAMED.test(f.slice(h.end, h.end + 24)))) && !(lasts && h.text === "還" && f[h.end] === "有") && !(h.kind === "than" && ((what === "weight" && (sizes.filter((s) => !reason(s) && !onPaper(s)).length < 2 || SINCE.test(f.slice(Math.max(0, h.at - 8), h.end + 14)))) || PAPER.test(words))) && !(h.kind === "again" && cap && !lasts && many(from, to) && sizes.some((s) => (took(s.at, s.end) ?? 0) >= s.size * (many(from, to) + 0.99))) && !(h.kind === "times" && !MULTIPLY.test(f.slice(Math.max(0, h.at - 2), h.end)) && errand(h.at, h.end))
          // Told one by one: "twice: an hour and a half in the morning, two hours in the evening".
          && !(((h.kind === "times" && !MULTIPLY.test(f.slice(Math.max(0, h.at - 2), h.end))) || (h.kind === "each" && !BOTH.test(h.text))) && kept.length > 1 && kept.length - kept.filter((s) => SNACK.test(f.slice(...bounds(s)))).length >= of(h))).map((h) => h.kind === "part" ? partOf(h.text) * most : h.kind === "times" ? (of(h) - (MULTIPLY.test(f.slice(Math.max(0, h.at - 2), h.end)) ? 0 : 1)) * face : h.kind === "than" ? most : h.kind !== "each" ? Math.max(1, many(from, to)) * (WHOLE.test(words) ? Math.max(most, first.given ?? 0, kept.reduce((all, s) => all + s.size, 0)) : most)
        : (of(h) - 1) * (own[0] ? Math.max(own[0].size, everyTime(h) ? took(own[0].at, own[0].end) ?? 0 : 0) : face)));
    }
    return more;
  };
  for (const [i, s] of sizes.entries()) {
    if (first.short) { if (s.size < line.amount) kept.push({ ...s, said: s.size, all: false, sum: false, more: false }); continue; }
    const own = mug && s.unit === "cups" && s !== mug ? Math.max(s.size, s.value * mug.size) : s.size, had = took(s.at, s.end), words = around(s), gap = i ? f.slice(sizes[i - 1].end, s.at) : "", [from, to] = bounds(s), at = `${f.slice(from, s.at)}#${f.slice(s.end, to)}`;
    const limit = isLimit(own, s.unit), free = !had || lasts || !cap;
    // "Five cups, each of 250 ml": they count, and hold no more than that. Steps of three feet are no distance.
    if (s.unit === "cups" && !had && [sizes[i - 1], sizes[i + 1]].some((o) => o && o.unit !== "cups" && took(o.at, o.end) !== null)) continue;
    if (kind === "length" && [items[items.indexOf(s) - 1], items[items.indexOf(s) + 1]].some((o) => o?.unit === "steps" && Math.min(Math.abs(o.at - s.end), Math.abs(s.at - o.end)) < 16)) continue;
    if (cap && THAN.test(f.slice(s.end))) return true;
    // "The sheet says less than 20 feet is too close", and theirs is farther.
    if (less && limit && SHORT.test(clause(s)) && PAPER.test(clause(s)) && NO_GOOD.test(clause(s)) && sizes.some((o) => o !== s && o.size > line.amount * 1.02 && (took(o.at, o.end) !== null || !reason(o)))) continue;
    if (less && limit && SHORT.test(clause(s)) && !asked(s)) return true;
    // Worked into another number by the first count: "all but 200 mL of it".
    if (had === 0 && (LEFT.test(sentence(s)) || PARTLY.test(sentence(s)) || PART.test(sentence(s)) || TOLD.test(sentence(s)) || BACK.test(sentence(s)) || RATE.test(f))) continue;
    // “Twenty hours, less than a day” sets an upper bound on those same hours.
    if (what === "power-out" && own === line.amount && kept.length && /^[,; ]*(?:less than|menos de) $/.test(gap)) continue;
    if (free && reason(s)) continue;
    // The limit said back. Where the first count says so too, any word that goes with a limit will do.
    if (free && limit && (CUE.test(at) || ALMOST.test(at) || (NAMED.test(words) && first.quoted?.some((t) => t.at < s.end && t.end > s.at)))) {
      const next = items.find((o) => o.at >= s.end && (o.size !== null || o.unit === "count" || o.unit === "cups"));
      if ((cap || lasts) && next && !/[.?!。？！]/.test(f.slice(s.end, next.at)) && ON_TOP.test(`${f.slice(s.end, next.at)}#${f.slice(next.at, next.end)}#${f.slice(next.end, next.end + 6)}`) && !loosely(around(next, items))) return true;
      // "It has been out for more than four hours" says no limit back, it says that it is reached.
      if (!less && PAST.test(at) && !WISH.test(at) && !asked(s)) return true;
      continue;
    }
    if (kept.length && putRight(gap, s.end)) kept.pop();
    // Said again: in another unit, as a sum, without a word between, or when they ask about it.
    if (lasts && gap.length < 14 && kept.some((o) => near(o.size, own, 0.05)) && !LATER.test(`${gap}${clause(s)}`) && !/\b(?:and|y|va|roi|also)\b|(?<![а-я])и(?![а-я])|[和跟]|하고|[과와] /.test(gap)) continue;
    const twin = kept.find((o) => near(o.size, own, o.unit === s.unit && !lasts ? 0 : 0.05));
    // Water and tea, at home and at work: as much of each.
    if (twin && !(cap && !lasts && [DRINK, WHERE].some((re) => { const [a, b] = [twin, s].map((x) => re.exec(f.slice(x.end, x.end + 16))?.[0]); return a && b && a !== b; })) && !TOOK.test(`${f.slice(Math.max(sizes[i - 1]?.end ?? 0, cuts.findLast((c) => c.end <= s.at)?.at ?? 0), s.at)}#${words}`) && (kept.some((o) => near(o.size, own, 0.05) && o.unit !== s.unit) || ALL.test(clause(s)) || CUE.test(clause(s)) || /^[\s,.;:()~-]*(?:yes|yeah|yep|si|claro|네|예|응|對|是的|嗯|да|ага|vang|dung)?[\s,.]*$/.test(f.slice(Math.max(sizes[i - 1]?.end ?? 0, cuts.findLast((c) => c.end <= s.at)?.end ?? 0), s.at)) && /^[^.!?。！？]*$/.test(gap) && !(lasts && gap.length > 14) || (gap.length < 8 && !/\b(?:and|y|va)\b|,|(?<![а-я])и(?![а-я])|[和랑과]|하고/.test(gap)) || (asked(s) && !/\b(?:and|y|va)\b|(?<![а-я])и(?![а-я])|[和跟]|하고|[과와] /.test(gap.slice(-12))))) { if (!asked(s)) twins.push(s); continue; }
    if (first.other?.some((t) => t.at < s.end && t.end > s.at)) continue;
    if (!cap && !lasts) { if (less ? own < line.amount || (least && own === line.amount) : own >= line.amount) return true; continue; }
    // Less than was typed, and a word says why: "a third of the 2,200 mg can".
    const n = lasts ? 1 : Math.max(1, often(s)), size = had === null ? (RATE.test(f) ? 0 : own * n) : !lasts && had < own * 0.97 && (loosely(words, `${clause(s)}\n${clause(s, raw)}`) || RATE.test(f)) ? had : Math.max(had, own * n);
    kept.push({ ...s, size, n, said: own * n, all: ALL.test(`${gap}${clause(s)}`), sum: (SUM.test(`${gap}${clause(s)}`) && !(kept.length && ofOneMeal(s) && !near(s.size, kept.reduce((all, o) => all + o.size, 0), 0.03))) || (!(kept.length && ofOneMeal(s) && !near(s.size, kept.reduce((all, o) => all + o.size, 0), 0.03)) && !!first.taken.some((t) => t.total && t.at < s.end && t.end > s.at)), more: LATER.test(`${gap} ${clause(s)}`) });
  }
  // "110 seconds, and it went off when half of it was over": what a part of it comes to.
  if (first.short) { const most = Math.max(first.given ?? 0, ...kept.map((s) => s.size)), more = grown(most); return more > 0 && most + more >= line.amount - 1e-9; }
  if (less && !lasts && !first.elsewhere && (LEFT.test(f) || MINUS.test(f)) && sizes.some((a, i) => sizes.slice(i + 1).some((b) => !onPaper(a) && !onPaper(b) && Math.abs(a.size - b.size) < line.amount && a.size !== b.size))) return true;
  if (less) return kept.some((s) => took(s.at, s.end) === null && s.size < line.amount) || (!first.elsewhere && !least && !!first.given && sways.some((h) => h.kind === "part" && took(h.at, h.end) === null && !items.some((o) => o.at < h.end && o.end > h.at) && !first.moments?.some((t) => t.at < h.end && t.end > h.at) && (first.given ?? 0) * Math.min(partOf(h.text), 1 - partOf(h.text)) < line.amount));
  if (what === "insulin-temp" && !first.elsewhere && first.given && items.some((o) => (o.unit === "deg" || o.unit === "C" || o.unit === "F") && o.value <= 40 && WENT_UP.test(clause(o)) && (first.given ?? 0) + o.value * (o.unit === "F" || (o.unit === "deg" && items.some((b) => b !== o && (b.unit === "F" || b.value > 45))) ? 1 : 1.8) >= line.amount && !near(sizeOf(o.value, o.unit, o.at) ?? 0, first.given ?? 0, 0.01))) return true;
  if (what === "insulin-temp" && !first.elsewhere && first.given && WENT_UP.test(f) && sways.some((h) => h.kind === "part" && took(h.at, h.end) === null && !items.some((o) => o.size !== null && o.at < h.end && o.end > h.at) && (first.given ?? 0) * (1 + partOf(h.text)) >= line.amount)) return true;
  if (!cap && !lasts) {
    if (first.elsewhere || (what !== "weight" && kind !== "heat")) return false;
    // "A kilo in the first two days, and in the next three days 400 grams more than that."
    const both = what === "weight" ? sizes.filter((s, i) => (took(s.at, s.end) !== null || !reason(s)) && !isLimit(s.size, s.unit) && sizes.findIndex((o) => near(o.size, s.size, 0.02)) === i) : [];
    /** One of them may be the sum of the others: "a pound, and then half a pound, that's a pound and a half". @param {number[]} each */
    const whole = (each) => { const sum = each.reduce((a, b) => a + b, 0); return each.find((one) => each.length > 2 && near(one, sum - one, 0.03)) ?? sum; };
    const all = Math.max(first.given ?? 0, both.slice(1).some((s, i) => NEXT_DAYS.test(f.slice(both[i].end, s.at))) ? whole(both.map((s) => took(s.at, s.end) ?? s.size)) : 0), more = grown(first.given ?? 0);
    return (all > (first.given ?? 0) || more > 0) && all + more >= line.amount - 1e-9;
  }
  const add = (/** @type {typeof kept} */ some) => some.reduce((all, s) => all + s.size, 0);
  let sum = add(kept);
  /** "Six cups of 250 ml, so 1.5 liters", "500 ml, 500 ml and 500 ml, that makes 1.5 liters": the last one is what the others come to, with all that was left out as said again. @param {typeof kept[number]} s @param {number} i */
  const product = (s, i) => {
    if (!i || i !== kept.length - 1 || (s.n ?? 1) !== 1) return false;
    const gap = f.slice(kept[i - 1].end, s.at), before = add(kept.slice(0, i)), doubled = twins.filter((t) => t.at < s.at).reduce((all, t) => all + t.size, 0);
    return COMES_TO.test(gap) && !LATER.test(gap) && (((kept[i - 1].n ?? 1) > 1 && near(s.size, before, 0.03)) || (doubled > 0 && near(s.size, before + doubled, 0.01)));
  };
  // A sum was named: what stands before it is in it, and so is a list behind it. What comes on top says so.
  const whole = kept.findLast((s, i) => { const before = kept.slice(0, i).reduce((all, o) => all + o.said, 0); return kept.length > 1 && (((s.all || s.sum) && (before ? s.size >= before * 0.97 && (s.sum || near(s.size, before, 0.05)) : near(s.size, sum - s.size, 0.05))) || (kept.length > 2 && near(s.size, sum - s.size, 0.03) && (i === 0 ? /^[^,.;!?]{0,24}[:(（：=-]/.test(f.slice(s.end)) : i === kept.length - 1 && COMES_TO.test(f.slice(kept[i - 1].end, s.at)))) || product(s, i)); });
  if (whole) {
    const before = kept.slice(0, kept.indexOf(whole)), full = before.length > 1 && near(whole.size, add(before), 0.03);
    // A total that is just what was named before it is full: what was eaten besides, in a sentence of its own, is on top of it.
    const besides = (/** @type {typeof kept[number]} */ s) => full && /[.;?!。？！；]/.test(f.slice(whole.end, s.at)) && EATEN.test(clause(s)) && !PARTLY.test(sentence(s)) && !kept.some((o) => o !== s && near(o.size, s.size, 0.03));
    const on = kept.slice(kept.indexOf(whole) + 1).map((s) => (besides(s) ? { ...s, more: true } : s)), behind = on.filter((s) => !s.more);
    sum = add(behind) > whole.size * 1.03 ? sum - whole.size : whole.size + add(on.filter((s) => s.more));
  }
  if (lasts) {
    // "Three hours, maybe four." "Twelve hours: from six to six."
    if (kept.length === 2 && /^[\s,.;:()~了-]*(?:其實|maybe\b|or\b|perhaps\b|almost\b|nearly\b|quiza|tal vez|casi\b|o\b|아니|아마|거의|或|還是|可能|快|hay\b|co the\b|gan\b|или(?![а-я])|может|почти)[^.?!。]{0,8}$/.test(f.slice(kept[0].end, kept[1].at))) sum = Math.max(kept[0].size, kept[1].size);
    // "Off from one to three, and later for two hours". But "from eight to half past eleven, three and a half hours" is one length.
    if ((kept.some((s) => s.more) || (LATER.test(f) && kept.length)) && !(near(sum, first.periods ?? 0, 0.1) && !LATER.test(f.replace(/\b(?:lai|roi|nua)\b|\b(?:mas o menos|more or less|todavia|still)\b|(?<![а-я])(?:все )?еще (?!\S*\d|час|сут|ден|дня|дней|раз|на |по )[а-я]+/g, " ")))) sum += first.periods ?? 0;
  }
  // As much as the line allows is not over it.
  const reaches = (/** @type {number} */ all) => (cap ? all > line.amount * (1 + 1e-6) : all >= line.amount - 1e-9);
  if (reaches(sum) || (first.elsewhere && !cap)) return reaches(sum);
  const more = grown(Math.max(first.given ?? 0, ...kept.map((s) => s.size)));
  return more > 0 && reaches(Math.max(sum, first.given ?? 0) + more);
}
