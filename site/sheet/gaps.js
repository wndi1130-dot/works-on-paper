// A number may be small and still say nothing. "I had a liter, the rest I couldn't tell you." "Two hours without power, and the fridge door stood open."
// Before "not over" is said, the words are read once more for what the number leaves out. It never makes an answer calmer, only more careful:
//   - nobody counted, or they do not know how much or since when
//   - something else they had is named, and no number belongs to it
//   - the number is only what a doctor allows
//   - what the line takes for granted was not so: the door was open, the generator is in the garage, the scale is broken
// The text is folded: no accents, е for ё, traditional characters. Each list goes English, Spanish, Korean, Chinese, Vietnamese, Russian.

import { wordsBefore } from "./units.js";
import { DRINKS, DRINKS_VI, FOODS, FOODS_VI } from "./foods.js";
import { pointed } from "./elsewhere.js";
import { groundGone } from "./ground.js";

/** @typedef {{ at: number, text: string, unit?: string | null, aside?: unknown }} Told */

/** Without its accents Vietnamese has words that are other ones in English and in Spanish: "se" is will, "may" is how many. So its part of a list is marked, and only one of the two readings is ever used.
 * @param {TemplateStringsArray} parts @param {string[]} values */
const vi = (parts, ...values) => ({ vi: String.raw(parts, ...values) });
/** @param {(string | { vi: string })[]} parts @param {string} [flags] @returns {[RegExp, RegExp]} for the five, and for Vietnamese */
const any = (parts, flags = "") => { const five = parts.filter((p) => typeof p === "string"), one = parts.flatMap((p) => (typeof p === "string" ? [] : [p.vi])); return [new RegExp(five.join("|") || "$^", flags), new RegExp(one.join("|") || "$^", flags)]; };
/** Whether it is Vietnamese, also when it is typed without its accents. */
const VIETNAMESE = /[ăơưạ-ỹ]|\b(?:tui|xong|buoi|roi|thoi|khoang|cung|trong|phong|nhiet|duoi|tieng|phut|uong|nuoc|khong|natri|duoc|hom nay|dien|ngay|nguoi)\b/;

// ---- they do not know ---------------------------------------------------------------------------

/** No, never, nobody, without. The second is Vietnamese. */
const NO = [String.raw`(?:\b(?:no|not|never|nobody|no one|none|nothing|neither|nor|without|cannot|hardly|ain'?t|dont|didnt|doesnt|isnt|wasnt|wont|cant|couldnt|havent|hasnt|hadnt|arent|werent)\b|n't\b|\b(?:nunca|jamas|nadie|nada|ni|sin|tampoco|ningun[oa]?)\b|(?<![가-힣])(?:안 (?=[가-힣])|안(?=[했됐되돼봤보적쟀재셌세썼나잡알])|못 ?(?=[가-힣]))|않|못|없|不|沒|無|未|(?<![а-я])(?:не|ни|нет|никто|никак|нечем)(?![а-я]))`, String.raw`\b(?:khong|ko|hong|hok|hk|hem|chang|cha(?= (?:ai|biet|nho|dem|ro|hay|thay|co|ranh|de|xem|tinh|ghi)\b)|chua|dau co)\b`];
/** To know, to see, to write down: what people say they did not do. */
const KNOW = [String.raw`(?:\b(?:kn[eo]w[a-z]*|remember\w*|recall\w*|say\w*|tell\w*|told|ask|sure|certain|clear|clues?|idea|foggiest|not(?:e|ed|ice|iced|ing)|catch|caught|see|saw|seen|hear|heard|check\w*|look\w*|wr[io]t\w*|mark\w*|track\w*|tabs|tally|tallied|clock\w*|time it|figure\w*|pin\w*|guess\w*|count\w*|measur\w*|log\w*|record\w*|accounting|reckon\w*|score|keep\w* up|kept up|picture|way of knowing|attention)\b|\b(?:se|sab\w+|supe|supo|supimos|acuerd\w*|acord\w*|recuerd\w*|fij[eoa]\w*|vi|vio|vimos|vieron|viera|not[oea]|anot\w*|apunt\w*|idea|cuenta|cont[eoa]\w*|med[ií]\w*|decir\w*|dijo|dijeron|dato|cifra|forma|modo|registr\w*|llev[eo]|llevara|seguro|segura|claro|consta)\b|알|모르|기억|봤|보지|본 ?(?:게|건|사람)|확인|적|기록|재|쟀|(?<!드)세(?!요)|셌|짐작|가늠|감|신경|눈치|챙|헤아|측정|계량|셈|파악|자신|생각|구분|따져|정확|확실|知|曉|記|看|注意|留意|算|確定|清楚|懂|講|說|印象|概念|把握|數|查|量|猜|準|顧|(?<![а-я])(?:зна|помн|упомн|вспомн|замет|запис|запом|отмет|отмеч|отслед|услед|вид|смотр|угляд|разгляд|скаж|сказ|уточн|засек|понят|представл|след|счит|посчит|подсч|мер|разобр|спраш|спрос|сообщ|отложил|выясн|фикс|зафикс|поймал|занес|занос|засчит|внимани|уверен)[а-я]*|(?<![а-я])(?:в курсе|понятия)(?![а-я]))`, String.raw`\b(?:biet|bit|nho|ro|hay|thay|de y|ghi|xem|ngo|tuong|ranh|chac|nam|dem|do|coi|tinh|luu|thong ke|theo doi|ngo duoc|noi|ke)\b`];
/** They do not know, or do not remember. Some words say it alone. */
const UNKNOWN = any([
  String.raw`${NO[0]}(?:[^.?!;。？！；]{0,18}?)${KNOW[0]}`, vi`${NO[1]}(?:[^.?!;]{0,16}?)${KNOW[1]}`, String.raw`${KNOW[0]}[^.?!;,。？！；，]{0,8}?(?:않|못|없|안 ?(?:나|됐|됨|돼|되|잡|가|서)|\b(?:nothing|zero)\b|[不沒](?:出|起|清|準|到|了))`, vi`${KNOW[1]}[^.?!;,]{0,8}?\b(?:khong|chang) (?:noi|xue|duoc|ra)\b`,
  String.raw`\b(?:myster\w+|anybody's guess|anyone's guess|your guess|guesswork|beats me|dunno|idk|unsure|unknown|unclear|unmeasured|uncounted|unaccounted|untracked|unlisted|blurry|(?:a )?blanks?|blind spot|beyond (?:me|my)|up for debate|who knows|(?:god|lord|heaven|goodness) knows|off the (?:books|record|radar|list|chart)|forg[eo]t(?:ten)?|lost (?:track|count)|slipp?ed|vanished|slept (?:right )?through|i wonder|out of my head)\b`,
  String.raw`\b(?:quien sabe|(?:dios|sepa|solo dios) sab\w+|sepa|sabra|ni idea|vaya (?:uno |usted )?a saber|olvid\w+|se me (?:fue|paso|borro|escapo|olvido)|perdi(?:mos)? la cuenta|sin (?:medida|numero|dato|cuenta|contar|medir|anotar)|volo|ignoro|desconozco|a saber)\b`,
  String.raw`모르|몰라|몰랐|모름|모릅|몰겠|까먹|깜빡|잊어|잊었|잊고|헷갈|가물|오리무중|흐지부지|알 ?(?:길|수|방법|도리)|알겠|어찌 ?알|놓[치쳤쳐]|어림도|자신 ?없|기록이 ?끊|장부에`,
  String.raw`忘|記不[得清住]|搞不[懂清]|說不[準上來]|誰知道|天曉得|不敢說|毋知|霧煞煞|放水流|放空|沒個準|難講|難說|只能猜|無咧`,
  vi`\b(?:quen|ai (?:ma )?(?:biet|dem|do|nho)|chiu|kho noi|bo qua|sao noi|mu (?:tit|mo)|dau (?:co )?(?:biet|nho|dem|do))\b`,
  String.raw`(?<![а-я])(?:забыл[а-я]*|запамятовал[а-я]*|(?:бог|черт|кто|хз|фиг) (?:его |ж |же )?знает|без (?:понятия|счета|учета)|сбил[а-я]* со счета|потерял[а-я]* счет|вылетел[а-я]* из головы|мимо (?:кассы|учета)|трудно сказать|неизвестно|непонятно|хз|проспал[а-я]*|прозевал[а-я]*|упустил[а-я]*|недосуг|неведомо|тайна)(?![а-я])`,
], "g");
/** @param {string} s @param {0 | 1} in_ */
const blank = (s, in_) => { const found = UNKNOWN[in_].test(s); UNKNOWN[in_].lastIndex = 0; return found; };
/** What it is that they do not know. */
const ASKS = {
  much: /\bhow (?:much|many)\b|\bthe (?:amount|exact)\b|\bwhat (?:she|he|i|we|they|mom|dad) (?:drank|had|ate|took)\b|\bcuant[oa]s?\b|\bque tant[oa]s?\b|\bla cantidad\b|얼마|몇(?! ?(?:시|일|번째|살))|(?:마신|드신|먹은|마신 ?물) ?(?:양|건|것|거|게|몫)|多少|幾(?![點號歲])|\bbao nhieu\b|\bmay (?:ly|coc|chai|lon|to|bat|chen|lan|binh|tach|goi|muong|ngum)\b|сколько|(?<![а-я])количеств/g,
  long: /\bhow long\b|\b(?:since )?when\b|\bwhat time\b|\bwhat hour\b|\bhow many (?:hours|minutes|days|weeks)\b|\b(?:start(?:ing)? time|the (?:\w+ )?start|the beginning|start of it|beginning of it|it (?:start|begin)|(?:the|what|which) (?:day|date)(?= (?:i|we|he|she|it|they)\b|$| *[.,!]))\b|\bcuant[oa]s? (?:tiempo|rato|horas|minutos|dias|semanas)\b|\bcuanto (?:lleva|llevo|llevamos|estuvo|duro|hace|ha)\b|\b(?:desde|hace) cuan(?:do|to)\b|\bcuando\b|\b(?:que|el) dia(?= (?:que |lo |la |los |las )*(?:saque|sacamos|saco|abri|fue|empez))|\bla fecha\b|\ba que hora\b|\bla hora\b|\bel (?:inicio|principio|comienzo)\b|얼마나|몇 ?(?:시|시간|분|일|주)|언제|(?:시작|꺼진|나간|끊긴|끊어진|정전된?|처음)[가-힣]{0,2} ?(?:시각|시간|시점|때|순간|언제)|시작(?:은|이|을)|多久|多長|幾(?:個?小時|點|分鐘?|天|時)|什麼時[候陣]|啥時|何時|哪時候?|哪一?天|哪一?日|幾號|起頭|開頭|(?:確切|開始)(?:的)?時間|\bbao lau\b|\b(?:luc|khi|hoi|tu|hom|ngay|bua) nao\b|\bmay (?:gio|tieng|phut|ngay|hom)\b|\b(?:luc|hoi) (?:no|dien|den|bat dau) ?(?:cup|tat|mat)?\b|\b(?:gio|thoi diem) (?:bat dau|cup|mat)\b|как (?:долго|давно)|сколько(?! (?:там |сейчас )?(?:градус|стоит|денег|возьм))|(?<![а-я])когда|во сколько|в как(?:ой|ую|ое) (?:миг|момент|час|время|минут)|время начала|начало|с как(?:ого|их) (?:момента|времени|часа|пор)|момент|давно ли/g,
  hot: /\bhow (?:hot|warm|high|cold)\b|\bwhat temp|\bthe temperature\b|\bque (?:tan (?:caliente|alta)|temperatura)\b|\bla temperatura\b(?! (?:maxim|limite|correct|ideal|adecuad|recomendad|permitid))|\bcuant[oa]s? (?:grados|calor)\b|\ba cuanto\b|몇 ?도|얼마나 ?(?:더|뜨|올)|온도|多熱|幾度|多高|溫度|\bnong (?:bao nhieu|co nao|den dau|toi dau)\b|\bbao nhieu do\b|\bnhiet do\b|насколько|сколько градус|температур/g,
  far: /\bhow (?:far|close|near)\b|\bthe distance\b|\bque tan (?:lejos|cerca)\b|\ba que distancia\b|\bcuant[oa]s? (?:pies|metros|pasos)\b|\bcuanto hay\b|\bla distancia\b|얼마나 ?(?:떨어|멀|먼|가까)|몇 ?(?:미터|피트|걸음|발짝|m)|거리|多遠|多近|幾(?:公尺|英尺|呎|米|步)|距離|\bbao xa\b|\bcach bao\b|\bbao nhieu (?:met|feet|buoc)\b|\bmay (?:met|feet|buoc)\b|\bkhoang cach\b|как далеко|насколько|сколько (?:метр|фут|шаг)|расстояни/g,
};
/** But how much they may have, what it is in cups, when the power comes back: all of that leaves their own number whole. Read in the clause around the question word. */
const NO_GAP = any([
  String.raw`\b(?:can(?!'t|not)|may|allowed|allowance|should|supposed|ok|okay|safe|healthy|limit|maximum|max|sheet|paper|chart|guideline|too (?:much|many|long|hot|warm|high)|costs?|left|normal|recommended|enough|more i|nurse (?:is|comes|gets)|next (?:visit|appointment))\b|\b(?:that|this|it) (?:is|makes|would be|equals|comes to|translates)\b(?! (?:been|gone|out|off))|\bin (?:cups|ounces|oz|liters?|litres?|ml|pounds|kilos|kg|lbs?|feet|meters|fahrenheit|celsius|teaspoons)\b|\b(?:will|going to|gonna)\b|'ll\b|\b(?:come|comes|coming|be|is|get|gets) back\b|\buntil\b|\btill\b|\bfix|\brepair|\brestor|\b(?:it|this|food|insulin|stuff|things|milk|meat) (?:keeps?|lasts?|stays?|holds?)\b|\bto (?:boil|wait|keep|call|throw|drink|have|take|eat|give|leave|let|run)\b|\b(?:out|off) again\b|\bagain\b|\bexpir\w*`,
  String.raw`\b(?:puedo|puede|pueden|podemos|podria|debo|debe|debemos|deberia|me (?:dejan?|permiten?|toca|corresponde)|limite|maximo|hoja|papel|permitid\w+|es (?:eso|mucho|demasiado|lo (?:normal|maximo))|(?:eso|esto) (?:es|son|equivale)|son en|es en|en (?:tazas|onzas|litros|libras|kilos|pies|metros|vasos|grados)|queda|quedan|quedo|falta|cuesta|va a|van a|vuelv[ae]|volvera|volver|regres[ae]|regresar|arregl\w*|llegue|llegara|llega|viene|hasta cuando|dura|aguanta\w*|normal|seguro|otra vez|vuelvan|a cortar|demasiado|recomendad\w+|permitid\w+|decia (?:la caja|el papel)|antes o despues|caduc\w*|venc\w*)\b`,
  String.raw`까지(?! ?(?:마셨|먹었|갔|올랐))|(?:되는|될|돼도 ?되는|해도 ?되는|괜찮|좋은|맞는|안전|정상)[가-힣]{0,2} ?(?:지|건지|는지|은지|가)|마셔도|먹어도|한도|제한|기준|(?:잔|컵|온스|파운드|킬로|미터|피트|리터|밀리|도)(?:이|가)?(?:인|되는|쯤)?지|남았|남은|(?:올|될|갈|릴|들|칠|날|줄|할|걸릴)지|버티|버틸|비싸|또 ?(?:나갈|꺼질|끊길|이럴|그럴)|(?:가는|가나|버티는)지|적정|권장|규정|허용|목표|하루에 ?얼마|유통기한|유효기간|만료`,
  String.raw`可以|(?<!可)能(?!量)|該|上限|限制|規定|最多|(?:會不會|是不是)?太[多久熱高]|才[會能]|會(?!議)|恢復|來電|来電|修|等於|換算|是多少(?:杯|盎司|磅|c|毫升|公升|公斤)|剩|還要|撐|多少錢|安全|正常|壞|再停|又停|算多|算少|過量|夠不夠|控制在|過期|到期|期限|(?:護理師|護士|醫生)(?:什麼時[候陣]|何時|幾點)`,
  vi`\b(?:duoc (?:uong|an|phep|de|dung)|co the|nen (?:uong|an|de)|gioi han|toi da|nhieu khong|qua (?:nhieu|khong)|la bao nhieu (?:ly|coc|oz|lit|pound|kg)|(?:binh|chai|am|noi)[^.?!,]{0,12} con (?:lai|bao)|con (?:lai |bao nhieu )?(?:trong|o) (?:binh|chai|am|noi)|se|co (?:dien )?lai|co dien|nang bao nhieu|can nang|de duoc|giu duoc|binh thuong|an toan|cup (?:nua|lai|tiep)|mat (?:nua|lai|tiep)|la (?:duoc|du|vua|nhieu|it)|(?:it|nhieu) hay (?:it|nhieu|vua)|cho phep|het han|nguong|muc nao|du|to giay|dan (?:uong|an)?|cho du)\b`,
  String.raw`(?<![а-я])(?:можно|нужно|надо|разреш[а-я]*|положено|должн[а-я]*|лимит[а-я]*|предел[а-я]*|норм[а-я]*|много ли|(?:это|эта|этого) (?:в|будет|получается|равно)|будет|будут|осталось|остается|дадут|включат|починят|вернут|появится|продержит[а-я]*|хранит[а-я]*|стоит|вешу|весит|безопасно|придет|приедет|снова|опять|еще раз|много это|это много|до предела|норму?|годн[а-я]*|истека[а-я]*|памятк[а-я]*|врач[а-я]*)(?![а-я])`,
]);

// ---- nobody counted -----------------------------------------------------------------------------

/** "Not counting the coffee", "I stopped writing it down", 안 셌어요. */
const UNCOUNTED = any([
  String.raw`(?<!\b(?:not|never|without|hardly|didn't|don't|did not|do not) )\blo(?:st|se|sing) (?:count|track)\b`,
  String.raw`\b(?:stopped|quit|gave up|given up|skipped) (?:on )?(?:counting|measuring|tracking|logging|writing|recording|keeping)\b`,
  String.raw`\bforg[eo]t(?:ten)? (?:\w+ )?to (?:count|measure|track|log|write|record|note|mark|jot|include|add (?:up|in|it|them|the (?:coffee|tea|soup|juice|milk|rest|other)))\b`,
  String.raw`(?:\b(?:cannot|can't|never|not|without|nobody|no one|ain'?t|isnt|wasnt|dont|didnt|doesnt|havent|hasnt|werent|arent)\b|n't\b)(?: (?:really|even|been|quite|actually|always|ever|exactly|properly|getting|get|got|being|be|it|that|them|part|of|any))* (?:count(?:ed|ing|s)?(?! on\b)|measur(?:e|ed|ing)|track(?:ed|ing)?|log(?:ged|ging)?|record(?:ed|ing)?|keep(?:ing)? (?:track|count|up|tabs|score)|kept (?:track|count|up|tabs|score)|writ(?:e|ing|ten)|wrote|not(?:ed|ing)|jot(?:ted|ting)?|includ(?:e|ed|ing)|figur(?:e|ed|ing)|cover(?:ed|s)?|add(?:ed|ing)? (?:up|in|it|them)|tall(?:y|ied)|looked up|in (?:that|the|this|my|his|her) (?:number|count|total|figure|tally|sum)|part of (?:that|the|it|this))\b`,
  String.raw`\b(?:outside|not in|out of|left out of|off) (?:of )?(?:that|the|this|my|his|her) (?:number|count|total|figure|tally|sum|water count)\b|\b(?:leav(?:e|ing)|left|keep|kept|leave) (?:out|off|it off|it out)\b(?! of (?:the|my) (?:fridge|freezer))|\bis extra\b`,
  String.raw`(?<!\bno )\b(?:perdi|perdimos|perdio|perdiendo|se me (?:fue|perdio|olvido)) la cuenta\b|\bdej[eo] de (?:contar|medir|anotar|apuntar|registrar|llevar)`,
  String.raw`\bno (?:l[oae]s? |me |se |esta |estan |va |van |entra |entran |viene )*(?:he |habia |estoy |estaba )?(?:cont[eo]|contad[oa]s?|contamos|contando|cuento|cuenta|cuentan|medi|medid[oa]s?|midiendo|anot[eo]|anotad[oa]s?|anotando|apunt[eo]|apuntad[oa]s?|registr[eo]|registrad[oa]s?|llev[eo] (?:la )?cuenta|llevando (?:la )?cuenta|incluy[eo]|incluyendo|incluid[oa]s?|sume|sumad[oa]s?|cargue|meti|puse|ahi)\b`,
  String.raw`\b(?:olvide|olvido|olvidamos|me olvide de|se me olvido|se me paso) (?:contar|medir|anotar|apuntar|registrar|sumar|incluir)|\bsin (?:contar|medir|medida|anotar|incluir|meter|apuntar|sumar|numero|tomar en cuenta)\b|(?<!\b(?:nada|sin dejar \w+) )\bfuera de (?:la|esa|mi) cuenta\b|\b(?:queda|quedo|deje|anda|va) (?:por )?(?:fuera|aparte|sin)\b|\bni quien (?:lo viera|llevara)`,
  String.raw`(?:안|못) ?(?:적(?!은|게)|쟀|재(?:고|서|어|봤| ?봤|었)|세(?:어|었|고|봤| ?봤|서|다가|면서)|셌|셈|기록|계산|측정|합산|더했|들어갔|들어가|꼈|낀|잡(?:혀|혔|힘|힌)|넣|챙|매겨|나왔|쳤|침|친)|(?:적(?=지)|재|세|기록하|기록|계산하|계산|측정하|포함되|포함하|포함|반영되|카운트)(?:지|진|질)?(?: ?(?:를|는|도|이|가))? ?(?:않(?!은 ?양)|못|안)|기록(?:을|은|도|에)? ?(?:안|못|없)`,
  String.raw`(?:적|재|세|기록하|계산하|측정하)는 ?(?:걸|것을|거를?|것도|걸로)? ?(?:깜빡|까먹|잊)|세다가 ?(?:말|까먹|잊|헷갈|놓)|(?:재|쟀|잰|세|셌|센|적은|달아)[가-힣]{0,2} ?(?:건|게|거|것)(?:은|는)? ?아니|느낌(?:상|으로)|감으로|어림(?:잡|으로|짐작)|눈대중|(?:숫자|계산|집계|수치|목록|합계|장부|기록)(?:에|에는|엔)? ?(?:안|없|못|빠)|누락|논외|미포함|제외`,
  String.raw`(?:忘了|忘記|沒有?|未|懶得|來不及|無)(?:去|再|有|在|咧)?(?:記[錄下]?|量|算|數|計算|計|寫下?|登記|列|加)(?!得|住|者|憶|體重|體溫|血壓|血糖|字)|數不清|算不[清出]|記不清|記不得|不(?:在|列)(?:這個|這|那個|那)?(?:數字|裡面|入|內|計算)|(?:不|沒)(?:算|計|加|列|放|記)(?:進|入|在)|另外(?:算|記|計)|扣[掉除]|(?<![沒別不]有?)漏[記掉了]|空白|撇開|排除|分開(?:算|記)|另外(?:記|算)`,
  vi`\bquen (?:mat )?(?:dem|ghi|tinh|theo doi)\b|\b(?:khong|ko|hong|chua|chang) (?:co |nam |duoc |thay |luu )*(?:ghi|tinh|theo doi|cong|ke|bao gom|gom|dem|trong (?:con so|bang|so)|thong ke|luu)\b(?! (?:chuyen|so nha))|\bngung (?:dem|ghi)\b|\bdem (?:khong|ko) (?:noi|xue|duoc)|\b(?:tach|de|danh|tinh) (?:ra )?rieng\b|\bbo (?:ngoai|qua|ra)\b`,
  String.raw`(?<![а-я])(?:сбил[а-я]* со счета|потерял[а-я]* счет|перестал[а-я]* (?:считать|записывать|мерить)|забыл[а-я]* (?:записать|посчитать|измерить|замерить|учесть|отметить))|(?<![а-я])не (?:[а-я]+ )?(?:счита|посчит|подсчит|мерил|мерял|измер|замер|замеров|записыва|записал|запиши|пиши|отмеч|учл|учел|учит|учтен|включ|вписал|влез|вош|вход|добавл|прибавл|вела счет|вел счет|веду счет|следил|занес|занос)[а-я]*(?!,? (?:что|это|нужным))|(?<![а-я])(?:без (?:учета|счета)|сверх того|отдельно|особняком|вне (?:счета|учета))(?![а-я])`,
]);
/** "Không đếm" is did not count; without its tones it could be the night. */
const UNCOUNTED_VI = /(?:không|chưa|quên|hổng|ko|chả|chẳng) (?:có |ai )?(?:đếm|đo|ghi|tính|theo dõi)(?!\p{L})/u;
/** Nobody looked at the clock. */
const UNTIMED = any([
  String.raw`(?:\b(?:never|not|without|nobody|no one|didnt|forgot to)\b|n't\b)(?: (?:really|even|been|actually|exactly))* (?:tim(?:e|ed|ing) it|clock(?:ed|ing)?|look(?:ed|ing)? at (?:the|my|a) (?:clock|watch|time)|check(?:ed|ing)? (?:the|my) (?:clock|watch|time)|set (?:a|the) timer|watch(?:ing)? the clock)\b|\blost track of (?:the )?time\b`,
  String.raw`\b(?:no|nadie) (?:l[oa] |se |me )*(?:cronometre|tome el tiempo|mir[eo] (?:el reloj|la hora)|vi[oe]? (?:el reloj|la hora)|fij[eo] en la hora|(?:tiene|tenia|tenga) apuntad[oa])\b|\bsin (?:mirar|ver) (?:el reloj|la hora)\b`, String.raw`시[간계](?:을|를|은|는|도)? ?(?:안|못) ?(?:쟀|재|봤|보)|시[간계](?:을|를)? ?(?:재|보)지 ?(?:않|못)`,
  String.raw`(?:沒有?|忘了|忘記)(?:在)?(?:計時|看(?:時間|時鐘|錶|鐘)|設(?:定)?(?:計時|鬧鐘))|看不到(?:時間|幾點|時鐘)|(?:手機|錶|時鐘)(?:也)?(?:沒電|停了|壞了)`, vi`\b(?:khong|chua|quen|ko) (?:co |ai )?(?:canh|bam|xem|nhin|coi) (?:gio|dong ho)\b`, String.raw`(?<![а-я])не (?:засек|смотрел[аи]? на (?:часы|время)|следил[аи]? за временем)`,
]);

// ---- the rest of it -----------------------------------------------------------------------------

/** The rest, the others, what came after. */
const REST = any([
  String.raw`\bthe (?:whole )?(?:rest|remainder)\b(?! of (?:my|the|our|his|her) (?:pills|meds|medicines?|family|house|kids|week|month|night|sheet|paper|lines))|\brest of (?:it|that|what|the (?:drinks?|food|stuff))\b|\bremainder\b|\b(?:what|whatever|everything|anything) (?:came|else|past|after|beyond|since|(?:he|she|i|they|we) (?:drank|had|ate|took|sipped)) ?(?:after|past|since|later|then)?\b`,
  String.raw`\b(?:el|del|al) resto\b|\b(?:lo|los|las) demas\b|\bde ahi (?:en|para) (?:mas|adelante|fuera|delante|aca)\b|\bde alli en adelante\b`, String.raw`나머지|(?:그|이) ?(?:뒤|다음|후|담|이후)(?:로|에)?(?:는|은|엔|ㄴ)|그 ?외(?:에|는|엔)|남은 ?(?:건|것은)|다른 ?(?:건|것은|거는)`, String.raw`其[他餘它]|剩下(?:的|那)|後面的|別的(?:東西|飲料|食物|[喝吃沒])`,
  vi`\b(?:phan |may (?:thu|mon) )?con lai\b|\bphan (?:sau|kia|khac)\b|\b(?:nhung|may) (?:thu|mon) (?:khac|kia)\b|\bcon (?:sau do|them)\b`, String.raw`(?<![а-я])(?:остальн[а-я]+|прочее)(?![а-я])`,
]), LATER = any([
  String.raw`\b(?:after|past|since|beyond|following) (?:that|then|which|it|this)\b|\bafterwards?\b|\bfrom (?:then|there) on\b|\blater\b|\b(?:other than|outside of|beyond) (?:that|it|this)\b|\ball (?:afternoon|evening|morning)\b`,
  String.raw`\b(?:despues(?! de (?:la|el|mi|los|las) (?:medicina|pastillas?|comida|cena))|luego|a partir de ahi|desde entonces|mas tarde)\b`, String.raw`(?:그|이) ?(?:뒤|다음|후|담|이후)|그때부터|이후|뒤에 ?(?:마신|먹은)`, String.raw`之後|後[來面]`, vi`\bsau (?:do|nay)\b|\btu (?:do|luc do)\b|\bve sau\b|\broi thi\b`, String.raw`(?<![а-я])(?:потом|после (?:этого|того)|дальше|далее|затем|с тех пор)(?![а-я])`,
]);
/** Nothing else was had: then there is no rest. */
const NOTHING = any([
  String.raw`\bnothing\b|\bnone\b|\bno (?:more|other|coffee|tea|soup|juice|soda|milk|snacks?|salt|food|drinks?)\b|(?:n't|\bnot|\bnever)(?: \w+){0,2} (?:drink|drank|drunk|have|had|eat|eaten|ate|touch(?:ed)?|sip|get|got|take|took)\b(?! (?:a chance|time|around))|\bnot a (?:drop|sip|bite|thing)\b|\bzero\b|\bskipped\b`,
  String.raw`\b(?:ya )?no (?:he |ha |hemos |me |se )*(?:tom[eo]|tomado|tomamos|beb[io]|bebido|com[io]|comido|prob[eo]|probado)\b|\bnada (?:mas|de)\b|\bni (?:una gota|un trago|cafe|sopa)\b|\bsin (?:cafe|te|sopa|refresco|jugo|sal|comer|tomar|beber)\b`,
  String.raw`안 ?(?:마셨|마셔|마심|먹었|먹어|먹음|드셨|드시|드심)(?!는지|나)|(?:마시|먹|드시)지 ?(?:도 ?)?(?:않|못)|아무것도|입에도|한 ?(?:모금|방울|입|숟갈)도|(?:외에|말고|밖에)(?:는|도)? ?(?:아무|없|안)`,
  String.raw`沒(?:有)?(?:再|其他)?(?:喝|吃|碰)|(?:都|也|再)沒|不(?:再)?(?:喝|吃)|什麼都沒|沒別的|沒有(?:其他|別的)`, vi`\b(?:khong|chua|ko|hong|chang|cha) (?:co |he |con )?(?:uong|an|dung|dong)\b(?! (?:do|dem))|\bkhong (?:con |co )?(?:gi|mon gi|thu gi)\b`,
  String.raw`(?<![а-я])(?:ничего|больше) (?:[а-я]+ )?не (?:пил|пью|ел|ем|пробовал|трогал|было|брал)|(?<![а-я])не (?:пил|ел|притрагивал|притронул)[а-я]*(?! (?:только|лишь))|(?<![а-я])ни (?:капли|глотка|крошки)`,
]);
/** That it is all of it: "in all", 다 합쳐서, 總共. */
const WHOLE = any([
  String.raw`\b(?:in all|in total|total(?:ed|s|ing|ly)?(?! (?:myster|blank|guess|blur|loss|mess))|altogether|all together|all in|everything(?! (?:after|past|else|beyond|that (?:came|isn't|aint)))|(?<!n't |not |isnt |ain't )included|(?<!not |n't )including|(?<!not |n't |stopped |wasn't )counting|combined|nothing (?:else|more|besides|on top|other)|no other|(?:whole|entire) (?:day's|amount|thing|day|lot)|every (?:drop|sip|last|bit|single|drink|bite)|all (?:of it|drinks?|liquids?|fluids?|the (?:drinks|liquids|fluids|food))|(?<!(?:n't|\bnot|\bnever|\bisnt|\bwasnt|\bonly)\b[^.?!]{0,30})counted|(?:nothing|not a thing) (?:\w+ )?(?:left out|overlooked|missing|missed)|no more than that|the lot|(?:that's|that is|thats) with (?:the|my)|added (?:it|them|that|everything) (?:all )?up|start to finish|all day long|all (?:i|he|she|we) (?:had|drank|ate|took|got down)|not (?:a|one) (?:drop|sip|bite) more|period|full stop|(?:that's|that is|thats|that was|its|it's) (?:all|it|everything)\b(?! (?:i|we|she|he) (?:know|remember|count|wrote|recall|got|have|can)))\b`,
  String.raw`\b(?:en total|(?:un|el) total|todo (?:el dia|junto|sumado|incluido|contad\w*|lo (?:que|de|del))|de todo|(?:hasta )?ahi (?:llego|quedo|va todo)|(?<!sin )contando|(?<!no )(?<!no esta )(?<!no va )incluid[oa]s?|(?<!no )incluyendo|(?<!no )incluyen?|nada mas|es todo|fue todo|ya con|sumando|sumad[oa]s?|juntos|completo|ni una gota mas|ni mas ni menos|y punto|y ya)\b`,
  String.raw`다 ?합|전부 ?(?:합|다|해|포함)|모두 ?(?:합|포함|해)|통틀어|(?<![가-힣])총|합계|합쳐|합치면|(?:까지|이랑|랑|하고) ?(?:다 ?)?해서|(?:국물?|커피|차|음료|음료수|주스|우유|김치|반찬|간식|소스|양념)(?:까지|도)? ?(?:다|전부|모두|싹)? ?(?:포함|합|넣)|(?:그게|이게|이거|그거) ?(?:다|전부)(?:예|이|야|입|임|인|에|$|[.! ])|뿐(?:이|입|임)|(?:외에|말고|밖에)(?:는|도)? ?(?:아무|없|안)|빠짐없이|(?:빠진|빠뜨린) ?(?:것|거|게|반찬|음식|음료)?[가-힣 ]{0,3}없|하나도 ?(?:안 ?빼|빠)|(?:오늘|하루)[가-힣 ]{0,6} ?전부(?:예|이|입|야|임|다|라)`,
  String.raw`全天(?!候)|總共|一共|(?<!不是)全部|加起來|合計|(?<!不)(?:都|全)(?:有)?算|(?<![不沒])算[進在](?:去|內|來)?|(?<![不沒])包[括含]|連[^,，。]{1,10}(?:都|也)?(?:算|在內|加)|就這(?:些|樣)|沒(?:有)?(?:其他|別的|再)|整天就|全都|通通|算落去`,
  vi`\b(?:tong (?:cong|lai|la)|tat ca|het thay|(?<!khong )(?<!chua )tinh (?:ca|luon|het|chung)|gom (?:ca|luon|het|tat)|ke ca|cong (?:het|lai|don|tat)|chi (?:co |uong |an )?(?:vay|the|bay nhieu|dung)|het roi|khong (?:sot|thieu)|(?<!khong )(?<!chua )tinh (?:rao|het)|dung (?:nhieu|bang)|du (?:ca|het)|khong (?:con |co )?(?:gi|mon gi|thu gi) (?:khac|nua|them)|bao gom|ca ngay|sach (?:tron|ca|bach))\b`,
  String.raw`(?<![а-я])(?:всего|итого|итог|вс[её] вместе|вместе с[ои]?|в сумме|суммарно|в общей сложности|вс[еёя] (?:это )?за (?:весь )?(?:день|сегодня|сутки)|за весь день|за все сутки|это (?:и )?(?:все|весь)|это (?:уже |все )?(?:вместе )?со?(?= )|в том числе|(?<!не )посчитал[аи]? все|все (?:это )?(?:по|под)?считал[аи]?|больше (?:ничего|не|ни капли)|весь (?:мой |ее |его )?(?:день|питьевой|рацион|объем)|(?<!не )учтен[а-я]*|(?<!не )учел[а-я]*|посчитан[оаы]? все|все посчит[а-я]*|(?<!не )включая|(?<!без )с учетом|весь (?:мой |ее |его |сегодняшний )?натрий|вся (?:жидкость|вода|соль)|все,? что)(?![а-я])`,
]);
/** Wanted, liked, asked about: not had. */
const WISH = any([
  String.raw`\b(?:want\w*|would like|would love|crav\w+|can (?:i|he|she|we)|could (?:i|he|she|we)|may i|should (?:i|he|she|we)|lov(?:e|es|ed)|likes?|miss(?:es)?|hat(?:e|es)|allerg\w+|gave up|given up|instead of|makes?|making|cooks?|cooking|brews?|brewing|buy\w*|bought|store|garden|recipe|tomorrow|will|going to|gonna|for (?:the )?(?:kids?|dog|cat|guests?))\b|'ll\b|'d like`,
  String.raw`\b(?:quier[oea]\w*|quisiera|gust\w+|encant\w+|antoj\w+|puedo|puede|podria|debo|manana|voy a|va a|comprar|compre|receta|en vez de|en lugar de|para (?:los ninos|el perro|la visita))\b`,
  String.raw`마셔도 ?(?:되|돼|괜)|먹어도 ?(?:되|돼|괜)|마시고 ?싶|먹고 ?싶|좋아하|좋아해|내일|사 ?(?:왔|올|오|러)|샀|대신|그립|그리워|생각(?:이 ?)?나|끓이는|만드는`, String.raw`想[喝吃]|要[喝吃]|可以[喝吃再]|能[喝吃再]|喜歡|愛[喝吃]|明天|買`,
  vi`\b(?:muon|them|thich|co duoc|duoc khong|ngay mai|mai|mua|se)\b`, String.raw`(?<![а-я])(?:хочу|хочет|хочется|люблю|любит|можно|завтра|куплю|купил[а-я]*|вместо|буду|будет|варю|варит|варить|ставить|готовлю|готовит|готовить)(?![а-я])`,
]);

/** What people say one after the other. The "con" of Spanish is "with", in Vietnamese it begins the next thing. */
const CUTS = [/[?!;:。？！；，、：\n—–()…]+|[.,](?!\d)|(?<=[一-龥]) (?=[一-龥])| (?:and(?! (?:a|one) (?:half|quarter)| three quarters)|but|then|plus|so|because|cause|while|y(?! (?:medi[oa]|(?:un )?cuarto|pico)\b)|pero|luego|entonces|porque|mientras|и|а|но|зато|однако) |(?<=[가-힣](?:고|데|만|며|서|요|까|다|음|임|함|됨|어|야|지)) /g, /[?!;:。？！；，、：\n—–()…]+|[.,](?!\d)| (?=(?:con|va|nhung|roi|ma|vi|chu|nen) )/g];
/** @param {string} s @param {0 | 1} in_ @returns {{ at: number, end: number, text: string }[]} */
function pieces(s, in_) {
  const cuts = [...s.matchAll(CUTS[in_])], from = [0, ...cuts.map((m) => m.index + m[0].length)], to = [...cuts.map((m) => m.index), s.length];
  return from.map((at, i) => ({ at, end: to[i], text: s.slice(at, to[i]) })).filter((p) => p.text.trim());
}

/** "Besides the tea", 커피 빼고: right before a name, and right behind it. */
const BESIDES = [/\b(?:besides|aside from|apart from|on top of|except(?: for)?|excluding|in addition to|other than|minus|leaving out|beyond)(?: (?:the|my|all|some|any|a|that|his|her|morning))* $|\b(?:aparte|ademas|fuera)(?: del?)?(?: (?:la|el|los|las|mi|un|una))* $|(?:不算|沒算|不包括|不包含|不含|不計|沒包括|沒計入|扣掉|除了)(?:上|入|了|有)?(?:那?些|早上|中午|晚上|的|我|喝|吃)*$|\bngoai (?:ly |coc |to )?$|(?<![а-я])(?:кроме|помимо|сверх|вдобавок к|не включая|не считая|без учета) (?:[а-я]+ )?$/, /^(?:[은는을를도이가]| ?(?:종류|같은 ?거))? ?(?:빼고|빼놓고|제외|안 ?(?:쳤|치고|친|셌|세고|센|포함)|빼면|미포함|말고(?! ?물만))|^(?:都|也|還)?(?:不算|沒算|沒計|沒包括|除外|另外|另計)/];
/** "And some juice", 커피도 마셨어요: had on top of it. */
const AS_WELL = [/\b(?:and|plus|then|also|with|just)(?: (?:then|also|maybe|probably|had|drank|ate|just))* (?:some|a (?:lot|little|lil|bit|few|bunch|ton)(?: of)?|lots of|plenty of|tons of|too much|so much|several|a couple of)(?: (?:more|other|hot|iced|black|green|cold|salty|orange|apple|grape))* $|\b(?:y|con|luego|tambien)(?: (?:tambien|luego|ademas|despues|tome|comi))* (?:algo de|un poco de|un poquito de|much[oa]s?|bastantes?|vari[oa]s|algun[oa]?s?|un[oa]s) $|\by tambien(?: (?:tome|comi|bebi))? (?:un |una |el |la )?$|(?:也|還|又)有?(?:[喝吃]了?|來了)(?:一?些|很多|不少|一?點|幾[杯瓶罐碗包])?的?$|\b(?:va|con|roi|voi)(?: (?:uong|an|them))* (?:nhieu|it|may|mot it|mot chut|chut|vai|kha nhieu) $|\b(?:uong|an) (?:ca|them) $|(?<![а-я])(?:и|плюс|а|потом)(?: (?:еще|потом|также))* (?:еще|немного|чуть-чуть|много|несколько|какой-то) $/, /^,? (?:too|as well)\b|^ tambien\b|^도 ?(?:좀|조금|많이|꽤|계속|약간|자주|몇 ?[잔번컵])? ?(?:마셨|마심|먹었|먹음)(?!던|을)|^ тоже(?! не)(?![а-я])/];
/** Its amount comes right behind: "and some coffee, about 300 ml". */
const MEASURED = /^[\s,，、:(]*(?:(?:about|around|like|maybe|roughly|unos|unas|como|casi|약|한|대략|大概|大約|約|khoang|chung|около|примерно|где-то) ?)*(?:\d|(?:one|two|three|four|five|six|half|a (?:cup|glass|pint|quart)|un|una|dos|tres|cuatro|medi[oa]|mot|hai|ba|bon|nua|од(?:ин|на|ну)|дв[ае]|три|пол[а-я]*)(?![a-zа-я])|[한두세네반] ?[잔컵병캔]|[一二兩三四半])/;
/** And more of it, without a name. */
const AND_MORE = /\b(?:plus|and|with) (?:whatever|who knows what|god knows what|something else|other (?:stuff|things|drinks|snacks|food))\b|\by (?:otras cosas|algo mas|quien sabe que)\b|(?<![а-я])и (?:еще )?(?:что-то|всякое)(?![а-я])/;

const WATER = /\bwater\b|\bagua\b|(?<![가-힣])(?:생수|냉수|물)(?=[ 은을만이도,.]|$)|水|\bnuoc(?: (?:loc|suoi|trang|lanh))?\b|(?<![а-я])вод[аыуе](?![а-я])/;
const JOINS = String.raw`(?:and then|and|but|then|so|because|y luego|y|pero|luego|porque|а потом|а|и|но|зато|mà|ma|nhưng|nhung|rồi|còn)`, JOINED_KO = String.raw`(?<=[가-힣](?:고|는데|은데|인데|지만|다가|며))`;
/** What comes before the last word that joins, and what comes after the next one. */
const BEFORE_JOIN = new RegExp(`^.*(?:(?<![\\p{L}])${JOINS}|${JOINED_KO}) `, "iu"), AFTER_JOIN = new RegExp(`(?: ${JOINS}(?![\\p{L}])|${JOINED_KO} ).*$`, "iu");
/** The words around a place, from one breath to the next, short enough to be said back. @param {string} raw @param {number} at @param {number} end */
export function wordsAt(raw, at, end) {
  const front = /(?:[^,，、;；.。?？!！\n—–:：]|[.,:](?=\d)){0,34}$/.exec(raw.slice(0, at))?.[0] ?? "", back = /^(?:[^,，、;；.。?？!！\n—–:：]|[.,:](?=\d)){0,34}/.exec(raw.slice(end))?.[0] ?? "";
  // Never half a word, and never more than sixty letters.
  const whole = (/** @type {string} */ s, /** @type {boolean} */ first) => (s.length < 34 ? s : first ? s.replace(/^\S*\s/, "") : s.replace(/\s\S*$/, "")), middle = raw.slice(at, end);
  let [a, b] = [whole(front, true).replace(BEFORE_JOIN, ""), whole(back, false).replace(AFTER_JOIN, "")];
  while (a.length + middle.length + b.length > 58 && (a || b)) if (b.length >= a.length) b = /\s/.test(b.trim()) ? b.trimEnd().replace(/\s\S*$/, "") : ""; else a = /\s/.test(a.trim()) ? a.trimStart().replace(/^\S*\s/, "") : "";
  const said = (a + middle + b).trim().replace(new RegExp(`^${JOINS} `, "iu"), "").slice(0, 58), short = said === raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") ? pieceAround(raw, at, end) : null;
  // All of the message is no quotation: nobody would be shown it.
  return short ? raw.slice(...short) : said;
}
/** From a number to what stands beside it: "900 mg of sodium today and a bowl of", 900mg이랑, 毫克鈉還有一碗. */
const JOINED_TO = /^(?: (?:of |de |d')?(?:sodium|salt|water|sodio|sal|agua|natri|muoi|nuoc|натрия?|соли|воды)| ?(?:나트륨|소금|물)|的?(?:鈉|鹽|水))?(?: (?:today|so far|hoy|hom nay|сегодня)| ?오늘|今天)? ?(?:(?:and|plus|y|mas|va|voi|cong|и|плюс)(?: (?:then|also|tambien|them|еще))? |(?:이랑|랑|하고|과|와|에(?: ?다가?)?) ?|(?:和|跟|加上?|還有|以及|又[吃喝]了?))(?:(?:some|a (?:big |small |little )?(?:bowl|cup|plate|glass|can|bag|bit|bottle|slice|piece|pack|packet|mug) of|a little|an?|the|one|my|unos|unas|un poco de|una? (?:plato|taza|vaso|lata|tazon|rebanada|botella|bolsa) de|una?|la|el|mi|(?:mot )?(?:to|ly|chen|bat|chai|dia|lon|goi|coc)|mot|немного|тарелк[ау]|чашк[ау]|стакан|миск[ау]) |[一兩][碗杯瓶份盤罐包] ?){0,2}/;
/** One word that says what kind it is: "and tomato soup". Not "and no soup". */
const KIND_OF = /^(?!(?:no|not|zero|without|sin|ningun[oa]?|never|khong|ni|или|or|without|then|nothing|is|was|are|were|had|i|we|he|she|it) )[a-z]{3,14} $/;
/** And that they did not have it after all. */
const NOT_HAD = /^(?:은|는|을|를)? ?(?:안|못) ?(?:먹|마)|^(?:은|는)? ?(?:빼고|말고|없이)|^[^,.?!，。？！]{0,6}[沒不]/;
/** The same thing in another form: "soup" and "soups", квас and квасу. @param {string} a @param {string} b */
const same = (a, b) => (a.includes(" ") && b.includes(" ") ? a === b : a.slice(0, 4) === b.slice(0, 4)); // "iced tea" is no iced coffee, and "nuoc cam" no "nuoc ngot"
/** Wine and beer that nobody had. "Without the wine" may be what was left out of the number, so it is not here, and "no more beer after two" speaks of two. Folded text, in the order of the languages. */
const DRY = new RegExp([
  String.raw`\b(?:no|zero) (?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju)(?:(?:,? (?:or|and|nor) (?:any )?|, (?:no )?)(?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju))*\b(?! (?:until|till|before|left|limit|glass|after|for))|\b(?:doesn't|does not|didn't|did not|don't|do not|hasn't|has not|haven't|have not|never|no longer|stopped|quit|gave up)(?: (?:ever|even|really|drinks?|drinking|drank|drunk|have|had|has|having|touch(?:es|ed)?|taken?|took))* (?:any |a drop of )?(?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju)(?:(?:,? (?:or|and|nor) (?:any )?|, (?:no )?)(?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju))*\b(?! (?:until|till|before))|\bwithout any (?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju)(?:(?:,? (?:or|and|nor) (?:any )?|, (?:no )?)(?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju))*\b|(?<=\bwater\b[^.;?!]{0,14}), without (?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju)(?:(?:,? (?:or|and|nor) (?:any )?|, (?:no )?)(?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju))*\b`,
  String.raw`\b(?:nada de|ningun[oa]?|cero|ni|(?:no|nunca) (?:bebe|toma|bebio|tomo|bebi|tome|bebo|probo|hubo|quiso)(?: nada de| ni)?|dejo) (?:(?:el |la )?(?:cervezas?|vino|alcohol|licor|tequila|ron))(?:(?:,? (?:ni|o|y) |, )(?:(?:el |la )?(?:cervezas?|vino|alcohol|licor|tequila|ron)))*\b(?! hasta)|(?<=\bagua\b[^.;?!]{0,14}), sin (?:(?:el |la )?(?:cervezas?|vino|alcohol|licor|tequila|ron))(?:(?:,? (?:ni|o|y) |, )(?:(?:el |la )?(?:cervezas?|vino|alcohol|licor|tequila|ron)))*\b`,
  String.raw`(?:맥주|소주|와인|막걸리|양주|술|알코올)(?:(?:이?나|이?랑|하고|도|과|와|,) ?(?:맥주|소주|와인|막걸리|양주|술|알코올))*(?:은|는|을|를|도|이|가)? ?(?:전혀 |한 ?(?:방울|잔|모금)도 |이제 |요즘 )?(?:(?:안|못) ?(?:마셔|마셨|마심|마시고|마시는|드셔|드셨|드세|먹었|먹어)|끊[었은]|(?:마시|드시|먹)지 ?(?:는 ?|도 ?)?않|없[었어이])[가-힣]*`,
  String.raw`(?:(?:從不|沒有?|不|未|滴)(?:喝|碰|沾)|戒了?|沒有?)(?:任何|過)?(?:啤酒|紅酒|白酒|葡萄酒|米酒|酒)(?:(?:也|跟|和|或|、|,){1,2}(?:沒有?|不)?喝?(?:啤酒|紅酒|白酒|葡萄酒|米酒|酒))*`,
  String.raw`\b(?:khong|chua|chang|ko|hong) (?:he |bao gio |con |co )*(?:(?:uong|dung|dung toi|dong toi) )?(?:mot giot |giot |ti )?(?:bia|ruou(?: vang| bia)?)(?:(?:,? (?:hoac|hay|va|cung khong(?: uong)?|khong(?: uong)?) |, ?(?:khong )?| )(?:bia|ruou(?: vang| bia)?))*\b(?! cho den)`,
  String.raw`(?<![а-я])(?:не (?:пь[а-я]+|пил[аи]?|выпил[аи]?|употребля[а-я]+|трога[а-я]+)|ни|никакого|бросил[аи]? (?:пить )?) ?(?:пив[оа]|вин[оа]|алкогол[ья]|водк[иу]|спиртно[а-я]+)(?:(?:,? (?:и|или|ни) |, )(?:пив[оа]|вин[оа]|алкогол[ья]|водк[иу]|спиртно[а-я]+))*(?![а-я])|(?<![а-я])(?:пив[оа]|вин[оа]|алкогол[ья]|водк[иу]|спиртно[а-я]+)(?:(?:,? (?:и|или|ни) |, )(?:пив[оа]|вин[оа]|алкогол[ья]|водк[иу]|спиртно[а-я]+))* (?:не (?:было|пил[аи]?|пь[а-я]+)|нет)(?![а-я])|(?<=вод[ыу][^.;?!]{0,14}), без (?:пив[оа]|вин[оа]|алкогол[ья]|водк[иу]|спиртно[а-я]+)(?:(?:,? (?:и|или|ни) |, )(?:пив[оа]|вин[оа]|алкогол[ья]|водк[иу]|спиртно[а-я]+))*(?![а-я])`,
].join("|"), "g");
/** The text without them, every other letter in its place. The reader looks for alcohol in the typed words, and finds it there still. @param {string} f */
export const dry = (f) => { const out = f.replace(DRY, (m) => " ".repeat(m.length)); return out === f || STILL_WET.test(out) || out.search(DRINKS) >= 0 || out.search(DRINKS_VI) >= 0 ? f : out; };
/** "No wine, but a liter of beer", "but plenty of juice": there was something else, and every doubt stays. */
const STILL_WET = /\b(?:beers?|wines?|liquor|booze|whiske?y|vodka|rum|gin|cider|champagne|sake|brandy|soju|makgeolli|cervezas?|chelas?|vino|licor|tequila|ron|cava|sidra|bia|ruou)\b|맥주|소주|와인|막걸리|양주|위스키|보드카|샴페인|사케|酒|威士忌|伏特加|香檳|(?<![а-я])(?:пив|вин[оау](?![а-я])|водк|водочк|коньяк|виски|шампанск|самогон|ликер)/;

// A count can omit a drink. Only a denial of drinking it can remove that doubt.
// This reads the original, never the spaces left behind by dry().
const DENIED = new RegExp([
  String.raw`\b(?:no|zero|(?:didn't|did not|doesn't|does not|don't|do not|hasn't|has not|haven't|have not|never) (?:drink|drank|drunk|have|had|touch|touched)(?: any)?) (?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju)(?: (?:or|and|nor) (?:beers?|wine|alcohol|liquor|booze|whiske?y|vodka|soju))*\b`,
  String.raw`\b(?:nada de|ningun[oa]?|cero|(?:no|nunca) (?:bebe|toma|bebio|tomo|bebi|tome|bebo|probo|pruebo|prueba|toco|toca|hubo)(?: nada de| el)?) (?:cervezas?|vino|alcohol|licor|tequila|ron)(?: (?:ni|o|y) (?:cervezas?|vino|alcohol|licor|tequila|ron))*\b`,
  String.raw`(?:맥주|소주|와인|막걸리|양주|술|알코올)(?:은|는|을|를|도|이|가)? ?(?:전혀 ?|한 ?(?:방울|잔|모금)도 ?)?(?:(?:안|못) ?(?:마셔|마셨|마심|드셔|드셨|먹었|먹어)|입에도 안 ?[대댔]|(?:마시|드시|먹)지 ?않)[가-힣]*`,
  String.raw`滴酒不沾|(?:從不|沒有?|不|未)(?:喝|碰|沾)(?:過|任何)?(?:啤酒|紅酒|白酒|葡萄酒|米酒|酒)(?:(?:也|跟|和|或|、)(?:沒有?|不)?喝?(?:啤酒|紅酒|白酒|葡萄酒|米酒|酒))*`,
  String.raw`\b(?:khong|chua|chang|ko|hong) (?:he |bao gio )?(?:uong|dung|cham)(?: toi| den| vao)? (?:mot giot )?(?:bia|ruou(?: vang| bia)?)\b`,
  String.raw`(?<![а-я])(?:не (?:пь[а-я]+|пил[аи]?|выпил[аи]?|употребля[а-я]+) (?:пив[оа]|вин[оа]|алкогол[ья]|водк[иу]|спиртно[а-я]+)|(?:пив[оа]|вин[оа]|алкогол[ья]|водк[иу]|спиртно[а-я]+) (?:сегодня )?(?:не (?:было|пил[аи]?|пь[а-я]+)|нет))(?![а-я])`,
].join("|"), "g");
const OTHER_SCOPE = /\b(?:yesterday|tomorrow|last night|before|after|until|left|except|if|without|counting|excluding|not|said|say|told|quit|stopped|ayer|manana|antes|hasta|sin|contar|excepto|hom qua|ngay mai|tru|khong tinh)\b|어제|내일|제외|빼고|없이|[昨明]天|不算|除了|(?<![а-я])(?:вчера|завтра|без|не считая|кроме)(?![а-я])/;
const HAS_ALCOHOL = /\b(?:alcohol|alcoholic|merlot|lager|bourbon|tequila|cocktails?)\b|(?<![가-힣])술|알코올|폭탄주|香檳|(?<![а-я])(?:алкогол|спиртно)/;
/** Named like one, and none is in it: root beer, 무알콜 맥주, a wine glass of water, "vino mi hija". */
const NO_ALCOHOL = /\b(?:root|ginger) beers?\b|\b(?:non|zero|no)[- ]?alcohol(?:ic)?(?: beers?| wine)?\b|\balcohol[- ]free(?: beers?| wine)?\b|\bwine glass(?:es)?(?= of (?:water|tea|juice|milk)\b)|\b(?:(?:cervezas?|vino) )?sin alcohol\b|\bvino (?=(?:mi|a|la|el|su|una?) (?:hij|herman|ver|visit|enfermer|doctor|medic|vecin|niet|mama|papa))|\bron (?=(?:drank|had|has|is|was) )|(?:무|논)알(?:콜|코올) ?(?:맥주|와인)?|소주잔(?=으로 ?물|에 ?물)|[無无零]酒精(?:啤酒)?|酒店|(?<![а-я])безалкогольн[а-я]+(?: пив[оа])?(?![а-я])|(?<![а-я])(?:моя|твоя|не его) вина(?![а-я])/g;
/** @param {string} typed original folded text */
export function alcoholLeft(typed) {
  const f = typed.replace(NO_ALCOHOL, " ");
  if (!STILL_WET.test(f) && !HAS_ALCOHOL.test(f)) return false;
  const rest = f.replace(DENIED, (part, at) => {
    const before = f.slice(0, at).split(/[.;!?。！？；]/).at(-1) ?? "";
    const after = f.slice(at + part.length).split(/[.;!?,。！？；]/)[0];
    return OTHER_SCOPE.test(before + " " + after) || /n't\b|没|沒|않/.test(before) ? part : " ";
  });
  return STILL_WET.test(rest) || HAS_ALCOHOL.test(rest);
}
/** "No beer today", 커피는 없음. "Without the coffee" may be what was left out of the number, so it is not here. */
const NONE_OF = [/\b(?:no|zero) $/, /^(?:은|는|도|이|가)? ?없(?!이)/];
/** Something else they had is named, and no number belongs to it: "a burger at 860 mg, the fries were not part of that". @param {string} f @param {string} raw @param {"drinks" | "sodium"} what @param {Told[]} told @param {0 | 1} in_ @returns {string} the words, or nothing */
function unnumbered(f, raw, what, told, in_) {
  const accents = in_ && /[ăâđêôơưạ-ỹ]/i.test(raw), lists = accents ? [DRINKS_VI, ...(what === "sodium" ? [FOODS_VI] : [])] : [DRINKS, ...(what === "sodium" ? [FOODS] : [])];
  const found = lists.flatMap((re) => [...(accents ? raw : f).matchAll(re)]).filter((m) => f[m.index] !== " " && (in_ || !(NONE_OF[0].test(wordsBefore(f, m.index, 8)) || NONE_OF[1].test(f.slice(m.index + m[0].length, m.index + m[0].length + 8))))).sort((a, b) => a.index - b.index);
  // "Besides the tea", 커피도 마셨어요: said to be on top of the number, wherever that stands.
  for (const m of found) {
    const front = wordsBefore(f, m.index, 44), back = f.slice(m.index + m[0].length, m.index + m[0].length + 24);
    if (/\b(?:nothing|anything|none|no|nada)\b/.test(front) || /^[^,?!，。？！]{0,6}[沒不]/.test(back)) continue;
    if (BESIDES[0].test(front) || BESIDES[1].test(back) || ((AS_WELL[0].test(front) || AS_WELL[1].test(back)) && !MEASURED.test(back) && !WHOLE[in_].test(f))) return wordsAt(raw, m.index, m.index + m[0].length);
  }
  const more = AND_MORE.exec(f);
  if (more) return wordsAt(raw, more.index, more.index + more[0].length);
  if (WHOLE[in_].test(f)) return "";
  /** @type {Set<number>} */ const both = new Set();
  for (const a of told) if (a.unit && !a.aside) {
    const end = a.at + a.text.length, join = JOINED_TO.exec(f.slice(end, end + 60)), at = end + (join?.[0].length ?? 0), m = join && found.find((o) => o.index === at || KIND_OF.test(f.slice(at, o.index))), after = m ? m.index + m[0].length : 0;
    // "1.5 liters of water and tea" are both of them. "1 liter of water and a cup of tea" is not.
    if (what === "drinks" && join && /^(?: (?:of |de )?(?:water|agua|nuoc|воды)|물|的?水)/.test(join[0]) && /(?:and|y|va|voi|и|이랑|랑|하고|과|와|和|跟) ?$/.test(join[0]) && !/today|so far|\bhoy\b|hom nay|сегодня|오늘|今天/.test(join[0])) { both.add(at); continue; }
    if (m && !NOT_HAD.test(f.slice(after, after + 16)) && !told.some((o) => o.at >= end && o.at - after < 24)) return wordsAt(raw, a.at, after);
  }
  const all = pieces(f, in_).map((p) => ({ ...p, names: found.filter((m) => m.index >= p.at && m.index < p.end && !both.has(m.index)).map((m) => m[0]), first: found.find((m) => m.index >= p.at && m.index < p.end)?.index ?? -1, water: WATER.test(p.text), numbered: told.some((a) => a.at >= p.at && a.at < p.end) }));
  const known = all.flatMap((p) => (p.numbered ? p.names : [])), denied = new RegExp(NO[in_]);
  const alone = all.find((p, i) => {
    if (!p.names.length || p.numbered || p.names.every((n) => known.some((k) => same(k, n)))) return false;
    if (NOTHING[in_].test(p.text) || WISH[in_].test(p.text) || (YESTERDAY.test(p.text) && !TODAY.test(p.text))) return false;
    const doubt = denied.test(p.text) || blank(p.text, in_), j = all.findIndex((o, n) => n > i && o.numbered), next = all[j], back = all.slice(0, i).findLastIndex((o) => o.numbered), before = all[back], stops = (/** @type {number} */ a, /** @type {number} */ b) => /[.?!。？！](?!\d)/.test(f.slice(a, b));
    if (next && !doubt) {
      // "A ham sandwich and some chips, 900 mg": the number that comes next without a name is theirs.
      if (!next.names.length && !next.water) return false;
      // "Beans, cornbread and collards ran 700 mg": one number for the whole row.
      if (!stops(p.end, next.at) && /^\W*(?:and|y|e|и|va|và)\W*$/.test(f.slice(all[j - 1].end, next.at)) && next.first - next.at < 14 && all.slice(i + 1, j).every((o) => o.names.length)) return false;
    }
    // "900 mg, soup and bread together": the number came first, and nothing was named before it.
    // "1,400 at four o'clock, and later we went for hot pot": that came after it.
    if (before && (AFTERWARDS.test(p.text) || (COUNTED_AT.test(before.text) && AT_NIGHT.test(p.text)))) return true;
    if (before && !doubt && !before.names.length && !before.water && !all.slice(0, back).some((o) => o.names.length) && !stops(before.end, p.at)) return false;
    return true;
  });
  return alone ? wordsAt(raw, alone.first, alone.first + alone.names[0].length) : "";
}

/** What came after the count, in so many words. */
const AFTERWARDS = /\b(?:(?:and |but )?(?:then|later|afterwards?|after that|since then) (?:\w+ ){0,3}(?:went|had|ate|drank|got|ordered|finished|a|an|some|the))\b|\b(?:luego|despues|mas tarde|ya despues)\b|그 ?(?:뒤|후|다음)에?|나중에|이따가?|먹고 ?나서|後來|然後|之後|接著|\b(?:sau do|roi (?:di|an|uong|lai|toi)|lat sau)\b|(?<![а-я])(?:потом|после этого|затем|позже)(?![а-я])/;
/** Counted at some hour of the day, and not at its end. */
const COUNTED_AT = /\b(?:by|at|as of|until|up to) (?:noon|lunch(?:time)?|about |around )?(?:\d|noon|four|five|six|three|two)|\bso far\b|\b(?:hasta|a) (?:las? \d|mediodia|el mediodia)|\bhasta ahora\b|\d ?시(?:에|까지|쯤)|점심(?:때)?까지|[點時][^,]{0,4}(?:算|量|前|的時候)|到[^,]{0,5}(?:為止|點)|\b(?:luc|den|toi) \d+ ?(?:gio|h)\b|(?<![а-я])(?:к|до|в) (?:\d|обед|полуд|четыр|пят|трем)/;
const AT_NIGHT = /\b(?:tonight|this evening|(?:for |at )?(?:dinner|supper)|at night)\b|\b(?:en|a) la (?:noche|cena)\b|저녁|밤에|晚上|晚餐|宵夜|\b(?:toi nay|buoi toi|hoi toi|an toi)\b|вечером|на ужин|ужинал/;

/** "I poured 1200 ml, gave my brother half and drank the rest": that rest is part of the number. The sharing, and the rest that they had. */
const SHARED = [
  /\b(?:gave|give|shared?|split|spill(?:ed|t)|poured|threw|tossed|half|third|quarter|opened)\b|\b(?:di|dio|dimos|compart\w+|repart\w+|derram\w+|tir[eo]|servi|abri|mitad|tercio)\b|줬|주고|나눠|나눴|쏟|버리|버렸|따라|반은|절반|반을|[給分倒灑]|一半|半杯|\b(?:cho|chia|do|rot|nua)\b|(?<![а-я])(?:отдал|поделил|пролил|вылил|налил|половин|треть|разделил)/,
  /\b(?:drank|had|finished|ate|took|downed) (?:all )?the (?:rest|remainder)\b|\b(?:me )?(?:tome|bebi|comi|termine) el resto\b|\bel resto (?:me )?(?:l[oa] )?(?:tome|bebi|comi|termine)\b|나머지(?:는|를|만)? ?(?:제가|내가|저는|다|전부|싹)?(?: ?다)? ?(?:마셨|먹었|마심|먹음|마시)|剩下的?(?:都|全|是)?(?:我|被我|自己)?(?:都|全|自己)*[喝吃]|\b(?:uong|an) (?:het )?(?:phan )?con lai\b|\bphan con lai (?:thi )?(?:toi|em|minh|con|me|ba|bo) (?:uong|an)\b|(?<![а-я])(?:допил|выпил|доел|съел)[аи]? (?:все )?остальное|(?<![а-я])остальное (?:я )?(?:допил|выпил|доел|съел)/,
];

// ---- only what somebody allows ------------------------------------------------------------------

const DOCTOR = /\b(?:doctors?|docs?|dr|nurses?|cardiologist|clinic|hospital|pharmacist|dietitian|dietician|nutritionist|paper|sheet|chart|orders|discharge)\b|\b(?:doctora?|medic[oa]|enfermer[oa]|cardiolog[oa]|clinica|hospital|papel|hoja|receta|nutriolog[oa])\b|의사|주치의|간호사|병원|선생님|보건소|원장|약사|종이|영양사|담당의|[醫护護]|大夫|藥[師袋]|單子|營養師|\b(?:bac si|bs|y ta|dieu duong|benh vien|duoc si|to giay|giay)\b|(?<![а-я])(?:врач|доктор|медсестр|сестричк|больниц|кардиолог|фельдшер|листк|бумаг|бумаж|выписк)/;
const A_DAY = [/(?:\b(?:a|per|each|every) day|\bdaily|\bal dia|\bpor dia|\bdiari[oa]s?|하루(?:에|종일)?|[一每]天|每日|一日|\b(?:moi|mot|1) ngay|в (?:день|сутки))[^.?!。？！\d]{0,14}$/, /^[^.?!,。？！，\d]{0,12}?(?:\b(?:a|per|each|every) ?day\b|\bdaily\b|\/ ?(?:day|dia|ngay)|\bal dia\b|\bpor dia\b|\bdiari[oa]s?\b|\bcada dia\b|\b(?:mot|moi|1) ngay\b|\bngay\b|[一每]天|в (?:день|сутки))/];
const CAPPED = [/(?:\blimit(?:ed)?\b|\bcapped\b|\bno more than\b|\bat most\b|\bmax\w*\b|\bup to\b|\bonly\b|\bput (?:me|him|her|my \w+) (?:at|on)\b|\bno mas de\b|\bmaximo\b|\bsolo\b|\bhasta\b|只能?|最多|不超過|\bchi\b|\bkhong qua\b|\btoi da\b|(?<![а-я])(?:не (?:больше|более)|максимум|только|до))[^.?!。？！\d]{0,16}$/, /^ ?(?:[가-힣]{0,3} ?)?(?:제한|이내|이하|까지|넘기지|넘지|밖에|만 ?(?:마시|드시|먹))|^ ?(?:tops|max\b|limit)|^(?:以內|就好|就夠|為限)|^ ?(?:nuoc )?thoi\b|^ ?(?:리터|ml)?(?:로|을|를)? ?(?:제한|마시라|마시래|먹으라|먹으래|드시라|드시래)/];
const HAD = /\b(?:drank|had|sipped|finished|downed|took|got down|got through|managed|ate|has had)\b[^.?!,]{0,24}$|\b(?:tome|tomo|tomamos|bebi|bebio|comi|comio|lleva(?:mos)?|llevo|le di)\b[^.?!,]{0,24}$|[喝吃]了[^,?!。？！，]{0,10}$|\b(?:da|vua|moi) (?:uong|an)\b[^.?!,]{0,20}$|(?<![а-я])(?:выпил|съел|пил|попил)[а-я]*[^.?!,]{0,24}$/, HAD_AFTER = /^ ?(?:[가-힣]{0,3} ?)?(?:마셨|드셨|먹었|마심|먹음|들이켰)/;
/** Is it only what a doctor or a sheet of paper allows: "the nurse put him at 1500 ml a day". @param {string} f @param {number} at @param {number} end */
export function allowedBy(f, at, end) {
  const from = Math.max(0, ...[...f.slice(0, at).matchAll(/[.?!;。？！；\n](?!\d)/g)].map((m) => m.index + 1)), stop = /[.?!;。？！；\n](?!\d)/.exec(f.slice(end)), to = stop ? end + stop.index : f.length, front = f.slice(from, at), back = f.slice(end, to), near = front.slice(-44);
  if (HAD.test(near) || HAD_AFTER.test(back)) return false;
  const day = A_DAY[0].test(front) || A_DAY[1].test(back), cap = CAPPED[0].test(front) || CAPPED[1].test(back);
  return DOCTOR.test(front + back.split(/[,?，？]/)[0].slice(0, 60)) ? day || cap : day && /\blimit|\bcapped|제한|한도|限|\blimite\b|лимит|\bgioi han\b/.test(near + back.slice(0, 24));
}

// ---- what the line takes for granted ------------------------------------------------------------

const NOT_SO = String.raw`(?:\b(?:never|not|nobody|no one|without|didnt|don't|do not|keep it|should i|can i|if i|before i)\b|n't\b|\b(?:nunca|nadie|sin|ni|no (?:la|lo|el|se|he|hemos|ha)?)\b|안 ?|않|말고|沒有?|別|不要|\b(?:khong|chua|dung|chang)\b|(?<![а-я])(?:не|ни разу|никто)(?![а-я]))`;
/** By the line: what breaks it, and how it reads when it did not. @type {Record<string, [[RegExp, RegExp], RegExp]>} */
const BROKEN = {
  // The fridge keeps cold for four hours only while it is shut.
  "power-out": [any([
    String.raw`\b(?:fridge|refrigerator|freezer|icebox|door)\b[^.?!]{0,28}\b(?:(?<!\b(?:i|we|to|and) )open(?! (?:it|the(?! (?:whole|entire|full|night|day))|up))|ajar|cracked)\b|\bdoor (?:pops|swings|comes|falls|drifts) open\b|\b(?:kept opening|keeps? opening|opening (?:and closing )?|opened (?:and closed )?|left open|wide open|in and out of)\b[^.?!]{0,20}\b(?:fridge|refrigerator|freezer|icebox|door|it)\b[^.?!]{0,24}(?<=\b(?:kept|keeps?|left|wide|in and out)\b[^.?!]{0,60}|\b(?:a lot|again and again|all day|all the time|several|many|few|every|times|constantly)\b)|\bdoor (?:didn't|doesn't|won't|wasn't|wouldn't) (?:shut|close|closed|seal)|\b(?:smells?|smelled|smelling|tastes?) (?:\w+ ){0,2}(?:bad|off|funny|sour|weird|rotten|spoiled)|\b(?:milk|meat|food|stuff|everything|fridge|eggs?|chicken|fish|butter|leftovers)\b(?! (?:soup|coffee|tea|sauce))[^.?!,]{0,20}\b(?:warm|warming|hot|thawed|melted|slimy|soft|sour)\b`,
    String.raw`\b(?:puerta|refri(?:gerador)?|nevera|heladera|hielera|congelador)\b[^.?!]{0,24}\b(?:abiert[oa]|abrian|no (?:cerro|cierra|cerraba|sella))\b|\b(?:(?:siguen|seguian|estan|estuvieron|andan) abriendo|abrian|abren y cierran|abre y cierra)\b[^.?!]{0,18}\b(?:refri(?:gerador)?|nevera|heladera|congelador|puerta)\b|\b(?:abrieron|abrimos|abri|abrio|abren|abre)\b[^.?!]{0,24}\b(?:a cada rato|varias veces|muchas veces|todo el tiempo|seguido)\b|\bhuel[ea]n? (?:\w+ )?(?:mal|feo|raro|agrio|podrido)|\b(?:leche|carne|comida|refri)\b[^.?!]{0,18}\b(?:tibi[oa]|caliente|descongelad[oa]|derretid[oa])`,
    String.raw`(?:냉장고|냉동고|냉동실|문)[^.?!]{0,16}(?:열려|열린|열어 ?(?:놨|놓|뒀|두|놔)|여닫|안 ?닫|덜 ?닫|못 ?닫|들락|(?:자꾸|계속|여러 ?번|수시로|몇 ?번(?:이나|씩)) ?열)|(?:자꾸|계속|여러 ?번|수시로) ?(?:냉장고|냉동고|냉동실|문)[^.?!]{0,8}열|냄새(?:가|도)? ?(?:이상|나(?!나|요\?)|좀|시큼)|상한 ?냄새|쉰 ?(?:내|냄새)|미지근|(?:다|거의) ?녹았`,
    String.raw`(?:冰箱|冷凍庫)[^?!。？！]{0,10}(?:開著|沒關|一直開|開開關關|沒有關|關不緊|沒蓋|開了(?:好幾|很多|幾)次)|(?:一直|常常|不停|好幾次)[^?!。？！]{0,4}開[^?!。？！]{0,6}(?:冰箱|冷凍庫)|(?:有|聞起來|聞到)[^?!。？！]{0,4}(?:怪|臭|酸|異)味|(?:變|都|有點)(?:溫|熱|酸|臭)了|不冰了|(?<!拿出來)退冰|融化了`,
    vi`\b(?:cua|tu lanh|tu dong)\b[^.?!]{0,20}\b(?:mo (?:suot|toang|he|ra|hoai|lien tuc|cua)|dang mo|bi mo|khong dong|chua dong|dong khong (?:kin|chat)|he)\b|\bmo (?:cua )?(?:tu lanh|tu dong)\b|\b(?:cu|hoai|lien tuc) mo tu\b|\bmo tu (?:hoai|lien tuc|may lan|lay do)\b|\b(?:co mui|mui (?:la|chua|hoi)|thiu|am am|het lanh|ra dong|tan da)\b`,
    String.raw`(?:холодильник|морозилк|дверц)[а-я]*[^.?!]{0,24}(?:открыт|приоткр|не закры)|(?:постоянно|все время|то и дело|несколько раз|много раз|без конца)[^.?!]{0,16}открыва|открыва[а-я]*[^.?!]{0,24}(?:постоянно|все время|то и дело|несколько раз|много раз)|(?:оставил|стоял)[а-я]*[^.?!]{0,16}открыт[а-я]*[^.?!]{0,16}(?:холодильник|морозилк|двер)|дверц?[а-я]*[^.?!]{0,16}сам[аи]? (?:отходит|открывается|распахивается)|(?:постоял|стоял)[а-я]* (?:при)?открыт[а-я]*|(?<![а-я])(?:пахнет|воняет|прокис[а-я]*|подтаял[а-я]*|(?:мяс|кур|рыб|морожен|продукт|молок|все|морозилк)[а-я]*[^.?!]{0,24}растая[а-я]*|теплое|теплый|теплая)(?![а-я])`,
  ]), new RegExp(String.raw`${NOT_SO}[^.?!。？！]{0,18}(?:open|abiert|abri|열|開|\bmo\b|откр|smell|warm|huel|냄새|味|mui|пахн)|\bopen(?:ed)? (?:it|the \w+)? ?(?:now|yet)\b|열지|열어도|안 ?열|都沒開|沒開|有沒有|是不是|會不會|還沒|have to open|need to open|\bto open\b|para abrir|открыть`)],
  // Outside only, and away from doors, windows and vents.
  "generator-distance": [any([
    String.raw`\b(?:in|inside|into) (?:the |my |our |an? |his |her )?(?:\w+ )?(?:garage|house|basement|shed|carport|porch|crawl ?space|kitchen|hallway|barn|building|tent|trailer|sunroom|laundry room)\b|\bindoors?\b|\b(?:under|underneath|beneath|below) (?:the |my |our |a |his |her |their )?(?:\w+(?:'s)? ){0,3}(?:window|porch|carport|deck|awning|vent|eaves)\b|\b(?:next to|beside|right by|against|facing|in front of|close to|near|right outside) (?:the |my |our |a |an |his |her |their )?(?:\w+(?:'s)? ){0,3}(?:windows?|doors?|vents?|air conditioner|ac|intake)\b|\b(?:exhaust|fumes?|smoke)\b[^.?!]{0,24}\b(?:(?:to|at|into|toward|towards|in) (?:the|my|our|his|her|their) (?:\w+ )?(?:house|windows?|doors?|vents?|kitchen|room)|(?:com(?:es?|ing)|blow(?:s|ing)?|drift(?:s|ing)?|gets?|getting) in(?:side|to)?)\b`,
    String.raw`\b(?:dentro de|adentro de|en|bajo|debajo de) (?:la |el |mi |nuestr[oa] |una |un )?(?:cochera|garaje|garage|sotano|cuarto|cocina|porche|bodega|cobertizo|carpa|marquesina|casa)\b|\b(?:adentro|bajo techo)\b|\b(?:junto a|al lado de|cerca de|(?:justo |a)?(?:de)?bajo de|abajito de|debajito de|bajo|pegad(?:it)?[oa] a|frente a) (?:la |una |mi |las |un |su )?(?:ventana|puerta|rejilla|ventilacion|aire acondicionado)`,
    String.raw`(?:차고|집 ?안|실내|지하실?|창고|베란다|거실|부엌|주방|방 ?안|천막|텐트|복도|현관)(?: ?안)?(?:에(?!서 ?(?:\d|[한두세네]))|이에|예|입|인|이고|이야|임)|(?:창문|문|환기구|에어컨|실외기)[^.?!\d]{0,4}(?:바로|옆|밑|아래|근처|가까)|처마 ?(?:밑|아래)|(?:안|집|실내|현관|차고|베란다)(?:으?로|에)? ?(?:들여 ?(?:놨|놓|놔|왔)|옮겨 ?(?:놨|놓|놔))`,
    String.raw`(?:在|放|擺|搬)[^,，。]{0,4}(?:車庫|屋內|屋裡|室內|地下室|陽台|倉庫|家裡|客廳|廚房|走廊|騎樓|帳篷|房間|棚)|(?<!(?:從|距離?|離|到|隔)[^,，。\s]{0,4})(?:窗[戶口]?|門口?|通風口|冷氣)[^,，。\d]{0,2}(?:旁|下|邊|前|附近|隔壁)`,
    vi`\b(?:trong|duoi) (?:nha xe|ga ?ra|nha|tang ham|kho|bep|phong|hien|leu|mai hien|san co mai)\b|\b(?:canh|gan|sat|duoi|ngay|truoc|ke) (?:ben )?(?:cua so|cua|lo thong gio|may lanh)\b`,
    String.raw`(?<![а-я])в (?:гараже|доме|подвале|квартире|комнате|кухне|сарае|палатке|помещении|коридоре)|(?<![а-я])на (?:веранде|балконе|крыльце)|(?<![а-я])под (?:окн|навес|крыльц)[а-я]*|(?<![а-я])(?:у|возле|рядом с|около|прямо под) (?:самого |самой )?(?:окн|двер|вентиляц|кондиционер)[а-я]*`,
  ]), new RegExp(String.raw`${NOT_SO}[^.?!。？！]{0,14}(?:in the|inside|indoor|dentro|adentro|안에|裡|內|trong|в гараж|в дом)|\b(?:should|can|could|may) (?:i|we)\b|\bpuedo\b|\bpodemos\b|되나|될까|돼요|면 ?안 ?(?:된|돼|되)|可以|可不可以|不[能可]|\bduoc khong\b|\bkhong duoc\b|можно ли|нельзя|\b(?:must|should)(?:n't| not)\b|\bno (?:se )?(?:debe|puede)`)],
  // Days out of the fridge count only below 86 F.
  "insulin-warm": [any([
    String.raw`\b(?:hot|parked|sunny|burning) (?:car|truck|van|trunk|room|sun|window|garage|attic)\b|\bin (?:the |direct |full )*sun(?:light|shine)?\b|\b(?:near|next to|by|on|beside) the (?:stove|heater|oven|radiator|fire|fireplace)\b|\b(?:glove ?box|glove compartment|dashboard|windowsill)\b|\b(?:froze|frozen|freezing)\b|\b(?:got|gets|was|been|be|is|it's|probably|basically|all|half) cooked\b|\bcooked (?:in|on|up|out) |\bgot (?:really |very |too |so )?(?:hot|warm)\b`,
    String.raw`\b(?:carro|coche|auto|troca|camioneta|cajuela|guantera)\b[^.?!]{0,16}(?:calient|calor|sol\b)|(?:calient|calor)[^.?!]{0,16}\b(?:carro|coche|auto|troca)\b|\bal sol\b|\b(?:bajo|en) el sol\b|\bjunto a la (?:estufa|calefaccion)\b|\bse (?:congelo|calento)\b|\bcongelad`,
    String.raw`(?:뜨거운|더운) ?(?:차|방|곳)|(?:자동)?차 ?안|햇[볕빛]|직사광선|난로|히터|가스레인지|불 ?옆|얼었|얼어|언 ?거|뜨거워|뜨끈`, String.raw`(?:熱|悶)[^,，。]{0,3}車|車[上裡內][^,，。]{0,6}(?:熱|曬)|曬[到了太]|太陽(?:下|底下|直|曬)|大太陽下|暖氣|爐子|瓦斯爐|結冰|凍[到過了]|很[熱燙]`,
    vi`\b(?:xe|o to|oto)\b[^.?!]{0,10}\b(?:nong|nang)\b|\b(?:nong|nang)\b[^.?!]{0,10}\bxe\b|\b(?:ngoai|duoi|phoi) nang\b|\bgan (?:bep|lo)\b|\bbi dong\b|\bdong (?:da|bang)\b`, String.raw`(?<![а-я])(?:жарк|горяч|раскален)[а-я]* (?:машин|комнат|авто)|на солнце|(?<![а-я])в машине[^.?!]{0,16}(?:жар|солн)|(?<![а-я])(?:у|возле|около|рядом с) (?:плит|батаре|обогрев|печ)[а-я]*|замерз|заморож`,
  ]), new RegExp(String.raw`${NOT_SO}[^.?!。？！]{0,14}(?:hot|sun|froz|freez|sol\b|calient|얼|햇|曬|凍|熱|nong|nang|dong|солнц|замер|жар)`)],
  // A scale that lies, or another scale.
  "weight": [any([
    String.raw`\bscale\b[^.?!]{0,24}\b(?:broken|broke|off|acting up|acts up|wrong|unreliable|not (?:working|right|accurate|reliable)|jump\w*|lying|lies|weird|funny|battery|dying|dead|busted|wonky)\b|\bscale (?:isn't|doesn't|won't)\b|\b(?:different|another|somebody else's|neighbor's|new|other) scale\b|\bdon't trust\b[^.?!]{0,14}\bscale\b|\bscale\b(?:[^.?!]|\.(?=\d)){0,30}\b(?:different (?:number|reading|weight|result)s?|differs?|varies|changes) ?(?:every|each)?|\b(?:different|another) (?:number|reading|weight)s? (?:every|each) time`,
    String.raw`\b(?:bascula|balanza|pesa)\b(?:[^.?!]|\.(?=\d)){0,30}\b(?:numeros? (?:distint|diferent)|(?:distinto|diferente) cada vez|varia|cambia)`, String.raw`(?:체중계|저울)(?:[^.?!]|\.(?=\d)){0,16}(?:다르게|다른 ?(?:숫자|값)|달라|제각각)|잴 ?때마다 ?(?:다르|달라)`, String.raw`(?:體重計|體重機|磅秤|秤)[^.。?!]{0,10}(?:每次[^,，。]{0,5}不(?:一樣|同)|數字不(?:一樣|同))|每次(?:量|秤)[^,，。]{0,5}不(?:一樣|同)`,
    vi`\bcan (?:\S+ ){0,3}(?:moi lan (?:mot|1) (?:khac|kieu|so)|moi lan moi khac|ra so khac nhau|bi lech|lech)\b`, String.raw`(?<![а-я])вес[ыо](?:[^.?!]|\.(?=\d)){0,24}(?:по-разному|разн(?:ые|ое|ый)|кажд[а-я]+ раз)`,
    String.raw`\b(?:bascula|balanza|pesa)\b[^.?!]{0,24}(?:\bno (?:sirve|funciona|anda|jala|marca bien|esta bien|es exacta)|descompuest|\bmal\b|\brot[ao]\b|\bfalla|\bloca\b|\bmiente)|\b(?:otra|distinta|diferente) (?:bascula|balanza|pesa)\b|\b(?:bascula|balanza|pesa) (?:distinta|diferente|nueva)\b`,
    String.raw`(?:체중계|저울)[^.?!]{0,14}(?:고장|이상|안 ?맞|부정확|못 ?믿|오락가락|들쭉|왔다 ?갔다|배터리|망가|안 ?좋|바꿨|바뀌|바뀐)|(?:다른|새|바뀐|남의|옆집) ?(?:체중계|저울)`,
    String.raw`(?:體重計|體重機|磅秤|秤)[^,，。]{0,8}(?:壞|不準|怪|亂跳|沒電|故障|有問題|不穩)|(?:換|別|不同|另一)[^,，。]{0,4}(?:體重計|磅秤|秤)`,
    vi`\bcan (?:\S+ ){0,3}(?:hong|hu|sai|khong (?:dung|chinh xac|chuan)|lung tung|het pin|chap chon)\b|\b(?:can khac|doi can|can moi)\b`,
    String.raw`(?<![а-я])вес[ыо][^.?!]{0,20}(?:сломан|сломал|врут|врет|не (?:работа|точн)|неточн|барахл|шал|скач|глюч)|(?:друг(?:ие|их)|нов(?:ые|ых)|чуж(?:ие|их)) весах?`,
  ]), /\bscale is (?:fine|right|good)\b|\bnever lies\b|\bnunca miente|(?:체중계|저울)[^.?!]{0,6}(?:멀쩡|정상|새)|без (?:одежды|обуви)|without (?:clothes|shoes)|sin (?:ropa|zapatos)|沒穿/],
  "insulin-temp": [any([
    String.raw`\b(?:thermometer|gauge|sensor|thermostat)\b[^.?!]{0,24}\b(?:broken|broke|off|acting up|wrong|unreliable|not (?:working|right|accurate)|dead|battery|busted|old)\b|\bthermometer (?:isn't|doesn't|won't)\b`, String.raw`\btermometro\b[^.?!]{0,24}(?:\bno (?:sirve|funciona|marca bien|es exacto)|descompuest|\bmal\b|\broto\b|\bfalla)`, String.raw`온도계[^.?!]{0,14}(?:고장|이상|안 ?맞|부정확|못 ?믿|배터리|망가)`,
    String.raw`溫度計[^,，。]{0,8}(?:壞|不準|怪|沒電|故障|有問題)`, vi`\bnhiet ke (?:\S+ ){0,3}(?:hong|hu|sai|khong (?:dung|chinh xac|chuan)|het pin)\b`, String.raw`(?:термометр|градусник)[а-я]*[^.?!]{0,20}(?:сломан|сломал|врет|не (?:работа|точн)|неточн|барахл)`,
  ]), /$^/],
};
/** Clothes and shoes on the scale. Today they make a small gain look larger, so it stays small. The day before they hide one. */
const CLOTHED = /\b(?:clothes|shoes|boots|sneakers|coat|jacket|sweater|robe|jeans|pajamas)\b|\b(?:ropa|zapatos|tenis|botas|abrigo|chamarra|chaqueta|sueter|bata|pijama)\b|옷|외투|코트|패딩|점퍼|잠바|신발|구두|부츠|衣服|外套|大衣|羽絨|鞋|靴|\bquan ao\b|\bao (?:khoac|am|len)\b|\bgiay\b(?! (?:ghi|noi|bao))|\bung\b|(?<![а-я])(?:одежд|обув|ботин|сапог|куртк|пальто|шуб|халат|плащ|свитер)/;
/** Without them, unless somebody forgot to take them off. */
const UNDRESSED = /\b(?:without|barefoot|no|took off|taking off)\b|\bsin\b|\bme quite\b|벗|안 ?(?:입|신)|맨발|沒穿|脫|光腳|\bkhong (?:mac|mang)\b|\bcoi\b|(?<![а-я])(?:без|снял|сняв)/, FORGOT = /forg[eo]t|didn't take|olvid|깜빡|깜박|잊|까먹|안 ?벗|忘|\bquen\b|забыл|не снял/;
/** What the line about the freezer takes for granted. */
const THAWED = /thaw|melt|soft|warm|descongel|derret|tibi|\bbland|녹|미지근|물렁|退冰|融化|不冰|軟|解[凍冻涷]|ra dong|tan da|het lanh|am am|\bmem\b|растая|подтая|оттая|тепл|мягк/;
/** The size of a bottle, and a goal: numbers that nobody drank. Before the number, and behind it. */
const SIZE = [/\b(?:holds?|fits|takes)(?: (?:about|like|around|exactly|only))* $|\b(?:capacidad de|le caben|es de|son de|de a) (?:como |unos )?$|(?:容量|可以裝|(?:水壺|水瓶|杯子|瓶子|保溫[瓶杯]|壺)[^,，。\d]{0,4}[是裝])$|\b(?:dung tich|chua(?: duoc)?|loai)(?: (?:la|khoang))? $|\b(?:binh|chai|coc|ly)(?: (?:cua|nuoc)?(?: ?(?:toi|em|con|me|ba|minh))?)? (?:la )?$|(?<![а-я])(?:вмещает|объемом|бутылка на|кружка на|кувшин на|графин на)(?: \S+)? $|\b(?:have|got|bought|use|using) an? $/, /^ ?(?:짜리|들이|용량)|^的(?:水壺|水瓶|杯子|瓶子|保溫|，|。|$)|^ (?:jug|bottle|cup|mug|pitcher|thermos|tumbler|flask|jar|canteen)\b/],
  GOAL = [/\b(?:goal|target|aim(?:ing)?|trying to (?:stay|keep|get|hold|stick)|shoot(?:ing)? for)\b[^.?!\d]{0,30}$|\b(?:meta|objetivo|trato de|intento)\b[^.?!\d]{0,30}$|목표[^.?!\d]{0,10}$|(?:目標|盡量|試著)[^?!。？！\d]{0,10}$|\b(?:muc tieu|co gang)\b[^.?!\d]{0,30}$|(?<![а-я])(?:цель|стара(?:юсь|емся|ется)|пытаюсь)[^.?!\d]{0,30}$/, /^[^.?!\d]{0,8}(?:목표|目標)/];
/** Still at it, or how many nobody says: "I've been sipping from it all day", "I keep filling it". */
const SIPPING = /\b(?:sip\w*|keep (?:filling|drinking|refilling)|kept (?:filling|drinking)|fill(?:ed|ing) it|refill\w*|all day|from it|out of it)\b|\b(?:todo el dia|de ella|de el|rellen\w+|la lleno)\b|계속|하루 ?종일|종일|수시로|채워|마시고 ?있|整天|一直|裝滿|都在喝|\b(?:ca ngay|suot|uong hoai|rot them)\b|весь день|постоянно|доливаю|наполняю|пью из/;

// ---- together -----------------------------------------------------------------------------------

/** "There are four of us in the house" is no generator in the house, "I cooked the rice for 20 minutes" is no salt that was eaten and no insulin that got cooked, 차 is a car before it is tea. */
const BESIDE_THE_POINT = new RegExp([
  String.raw`\b(?:us|people|kids|children|adults|family)(?: (?:are|is|live|living|all|here|staying|sleeping))* in (?:the|our|this|my) (?:house|basement)\b`, String.raw`\b(?:somos|vivimos|viven|personas|ninos|familia)\b[^.?!,;]{0,14} en (?:la |mi |nuestra |esta )?casa\b`,
  String.raw`집 ?안에 ?(?:\d+|[한두세네]|다섯|여섯|일곱) ?(?:명|사람|식구)`, String.raw`(?:人|小孩|人口)[^,，。]{0,2}(?:在|住在?)(?:家裡|屋裡|屋內)|(?:在|住)?(?:家裡|屋裡)有?(?:\d+|[一二兩三四五六七八九十幾])個?人`,
  String.raw`\bnguoi (?:o |song |dang o )?trong nha\b|\btrong nha (?:toi |em |minh )?co \S+ nguoi\b`, String.raw`(?<![а-я])(?:нас|живем|живут|человека?|людей|дети|детей|семья)(?![а-я])[^.?!,;]{0,12} в (?:этом |нашем )?доме(?![а-я])|(?<![а-я])в (?:этом |нашем )?доме (?:нас |живут |живет )?\S+ (?:человек|людей|дет)`,
  String.raw`\b(?:cooked|baked|fried|steamed|simmered|grilled|roasted) (?!in\b|on\b|up\b|out\b|there\b|for\b|by\b|inside\b)(?:\w+ ){1,3}for (?:about |like |maybe )?\S+ (?:minutes?|mins?|hours?|hrs?)\b(?![^.?!;]{0,24}\b(?:ate|had|eat|some|half|piece|bite|taste)\b)`,
  String.raw`\b(?:cocine|cocinamos|hornee) (?:\w+ ){1,3}(?:por |durante |unos |como )*\S+ (?:minutos?|min|horas?)\b(?![^.?!;]{0,24}\b(?:com[io]|probe|tome)\b)`,
  String.raw`(?:밥|국|찌개|쌀|고기|면|계란|죽)[을를은는]? ?(?:\d+|[가-힣]+) ?(?:분|시간)(?: ?(?:동안|쯤|정도|간))? ?(?:했|지었|끓였|끓임|삶|쪘|구웠|익혔|안쳤|데웠|볶|돌렸)`, String.raw`엔진 ?오일|차(?:에|를|가|는|로)? ?(?=엔진|기름|주유|타고|타서|몰고|세우|세워|세웠|주차|막혀|막혔|고장|운전)`,
  String.raw`(?:飯|湯|肉|麵|菜|粥|蛋)[^,，。]{0,2}[煮炒燉蒸烤滷煎]了?(?:\d+|[一二兩三四五六七八九十半幾]+)(?:分鐘|個?小時)`, String.raw`\bnau (?:\S+ ){1,3}\d+ (?:phut|tieng|gio)\b`, String.raw`(?<![а-я])(?:[а-я]+ )?(?:варил|готовил|жарил|тушил|пек|запекал)[аи]? (?:[а-я]+ ){0,2}\d+ (?:минут|час)[а-я]*`,
].join("|"), "g");

/** Of what they do not know, only what is asked about counts: a glass nobody measured says nothing about salt. */
const SALTY = /\bsodium\b|\bsalt(?:y|s)?\b|\bsodio\b|\bsal\b|나트륨|소금|염분|鈉|鹽|\bnatri\b|\bmuoi\b|натри|(?<![а-я])сол[ьи](?![а-я])/, DRUNK = /\b(?:drank|drinks?|drinking|drunk|sip\w*|water|tom[eoa]\w*|beb[ie]\w*|agua|uong|nuoc)\b|마셨|마신|마시|드신|물|喝|水|(?<![а-я])(?:(?:вы|по)?пи(?:л|ть)[аи]?|пьет|вод[аыу])/, WEIGHED = /\bweigh|\bpes[oae]\b|체중|몸무게|體重|公斤重|\bcan nang\b|\bnang\b|(?<![а-я])(?:веш|вес)/;
const YESTERDAY = /\byesterday\b|\blast night\b|\bayer\b|\banoche\b|어제|어젯밤|昨[天晚日]|\b(?:hom|sang|trua|chieu|toi|dem) qua\b|(?<![а-я])вчера/, TODAY = /\btoday\b|\bnow\b|\bthis (?:morning|afternoon|evening)\b|\bhoy\b|\bahora\b|오늘|지금|今[天早晚日]|現在|\b(?:hom|sang|trua|chieu|toi) nay\b|(?<![а-я])(?:сегодня|сейчас)/;
const SINCE = [/(?:\b(?:since|than|from|against|compared (?:to|with)|desde|que|contra|tu|so voi|hon)|(?<![а-я])(?:со?|чем|по сравнению со?)|[比跟從]) ?$/, /^ ?(?:보다|부터|에 ?비해|대비|比)/];
const ON_PAPER = /\b(?:paper|sheet|printout|handout|hoja|papel|giay|to giay)\b|종이|[紙单單]子?|(?<![а-я])(?:бумаж|бумаг|листк|листе|памятк)/, HAD_SOME = /\b(?:had|ate|took|got|com[ií]|tom[eé]|an)\b|먹|드신|吃|(?<![а-я])(?:съел|ел|ела)(?![а-я])/;
/** "What was in the soup". */
const CONTENTS = /\b(?:what|whatever)(?:'s| is| was| were| all)? (?:in|on|they put|they use)|\bque (?:tenia|llevaba|le (?:ponen|echan|pusieron))\b|뭐가 ?들|裡面有什麼|放了什麼|\bco gi trong\b|что (?:там )?было в/;
/** The only part they are sure of. */
const ONLY_THAT = /\bonly (?:thing|part|one|bit) (?:i'?m |i |we |that i )(?:know|sure|remember|counted|can|got|have)|\ball i (?:know|remember|counted|wrote|got|can (?:say|tell))\b|\bthat much (?:i|is)\b|\bsolo (?:se que|me acuerdo|recuerdo|le se|tengo (?:anotad|apuntad)|anote|apunte)|\blo unico que (?:se|recuerdo|anote|tengo)|\bde lo que me acuerdo\b|(?:것|거)만 ?(?:알|기억|확실)|까지만 ?(?:알|기억|셌|적)|확실한 ?(?:건|것은)|只(?:記得|知道|算[了到]|量[了到]|有記|確定)|有記錄的是|\bchi (?:biet|nho|dem|ghi|do) (?:duoc |co )?|(?<![а-я])(?<!не )(?:знаю|помню|посчитал[аи]?|записал[аи]?) только/;

/** Where one question ends and the next one begins. */
const SECOND_QUESTION = / (?:or|nor|and) (?:what|whether|if|how|when|where|who|which)\b| (?:o|ni|y) (?:que|si|como|cuando|cuant[oa]s?|donde|quien)\b|(?<=지)(?:도|랑|하고)? (?=[^.?!]{0,16}(?:지|까))| (?:или|и|ни) (?:что|как|когда|сколько|где|чем|во сколько)(?![а-я])| (?:hay|hoac|va) (?:la )?(?:khi nao|bao|thit|do an|co|may)\b|[和跟或](?=[^,，。]{0,8}(?:會|要|怎|什麼|多久|幾))/;

/** A breath that says nothing but that they are not sure: "not sure though", 확실하진 않아요, 不太確定. What they are not sure of is what they just said. */
const NOT_SURE = any([
  String.raw`^[^\p{L}\d]*(?:(?:but|and|though|although|well|honestly|like|or|um|uh|tbh|really|actually) )*(?:(?:i'?m|im|i am|am|we'?re) )?(?:(?:honestly|really|just|kinda|still) )*not (?:(?:really|totally|entirely|completely|fully|absolutely|100%|100 percent|a hundred percent|all that|that|too|so|very|quite|exactly|even|super|at all) )*(?:sure|certain|positive|100%|100 percent)(?: (?:about|of|on) (?:it|that|this|the number|the amount))?(?: (?:though|tho|honestly|at all|anymore|either|exactly|tbh|really|now|right now))*[^\p{L}\d]*$`,
  String.raw`^[^\p{L}\d]*(?:(?:but|and|so|or|well|please) )*(?:(?:i|we) )?(?:don'?t|do not|can'?t|cannot|couldn'?t|wouldn'?t) (?:quote me(?: on (?:it|that|this))?|hold me to (?:it|that|this)|swear to (?:it|that)|(?:really |exactly |quite |honestly )?(?:know|remember)(?: (?:exactly|for (?:sure|certain)|anymore|honestly|tbh))?)[^\p{L}\d]*$`,
  String.raw`^[^\p{L}\d]*(?:(?:but|and|so|or|well) )*(?:i (?:could|may|might) (?:well |easily )?be (?:wrong|off|mistaken|misremembering)|(?:it'?s |that'?s |this is )?(?:just |only |kind of |more of )?(?:a |my best |my )?(?:rough |wild |total )?(?:guess|guessing|guesstimate)|i'?m (?:just |only |kind of )?guessing|hard to say|give or take a lot|no promises|idk|dunno|who knows)(?: (?:about that|there|though|tho|honestly|really|exactly))*[^\p{L}\d]*$`,
  String.raw`^[^\p{L}\d]*(?:(?:pero|aunque|y|o|la verdad|bueno|pues|ya|eso si) )*no (?:estoy|estaba|ando) (?:(?:muy|tan|bien|del todo|completamente|totalmente|100%|al cien|al 100) )*segur[oa]s?(?: (?:de (?:eso|ello|esto|la cantidad|el numero)|la verdad|del todo|al cien))*[^\p{L}\d]*$`,
  String.raw`^[^\p{L}\d]*(?:(?:pero|aunque|y|o|la verdad|bueno|pues|ya) )*(?:no (?:me hagas?n? caso|lo se(?: (?:bien|con certeza|exactamente|exacto|de cierto))?|se(?: (?:bien|la verdad|exactamente|exacto))?|me acuerdo(?: bien)?|recuerdo(?: bien)?|lo juraria|es seguro|te lo (?:juro|aseguro))|(?:puede (?:ser )?que |puedo |a lo mejor |quiza )(?:estoy|este|estar|esta) (?:mal|equivocad[oa])|(?:puede que |a lo mejor |quiza )?me (?:equivoque|equivoco)|es (?:solo )?un calculo(?: a ojo)?|a ojo|al tanteo|quien sabe|a saber)[^\p{L}\d]*$`,
  String.raw`^[^\p{L}\d]*(?:(?:근데|그런데|하지만|다만|사실|솔직히|저도|나도|뭐|음|아|이게|그게|이것도|이건|그건|숫자는|양은|정확히는?) ?)*(?:(?:100 ?%|백 ?퍼센트|완전히?|아주|딱|별로|그렇게|잘) ?)*(?:확실(?:하진|하지는?|치는?|친|힌|한 ?(?:건|거는?|것은))? ?(?:않|아니|안|모르|몰)[가-힣]*|정확(?:하진|하지는?|치는?|친|한 ?(?:건|거는?|것은)) ?(?:않|아니|안|모르)[가-힣]*|모르겠[가-힣]*|모름|몰라요?|자신 ?(?:은|이)? ?없[가-힣]*|장담(?:은)? ?못 ?[가-힣]*|틀릴 ?수도 ?있[가-힣]*|아닐 ?수도 ?있[가-힣]*|긴가민가[가-힣]*|가물가물[가-힣]*|헷갈[가-힣]*|불확실[가-힣]*)[^\p{L}\d]*[ㅋㅎㅠㅜ]*[^\p{L}\d]*$`,
  String.raw`^[^\p{L}\d]*(?:我|但是?|不過|可是|其實|也|就|這|這個|數字|好像|老實說)*(?:(?:不|沒)(?:太|那麼|很|大|敢|能|是|完全|百分之百|100%){0,3}(?:確定|肯定|確認|保證|有把握|把握|準)|沒(?:有)?(?:什麼|太大)?把握|說不(?:準|定)|記不(?:太)?(?:清楚?|得)|不敢(?:說|保證)|不(?:太)?知道|不(?:太)?曉得|(?:有)?可能(?:會)?(?:記錯|算錯|有誤|不準|搞錯)|(?:搞|弄)不清楚?|用猜的|猜的|亂猜的|不一定)(?:了|啦|耶|喔|哦|欸|吧|呢|就是了|的|對不對|準不準)*[^\p{L}\d]*$`,
  vi`^[^\p{L}\d]*(?:(?:nhung|ma|toi|em|minh|con|chau|cung|that ra|noi that|ma thoi|thuc ra) )*(?:khong|ko|k|chua|chang|hong|hok|hk) (?:(?:dam|duoc|co|he) )*(?:chac|ro|biet|nho|nho ro|biet ro|chinh xac|bao dam)(?: (?:chan|an|lam|nua|dau|nhe|nha|a|han|dung khong|la dung|cho lam|may))*[^\p{L}\d]*$`,
  vi`^[^\p{L}\d]*(?:(?:nhung|ma|toi|em|minh|con|chau) )*(?:doan (?:vay |the |mo |dai )?(?:thoi|a)?|doan mo|co (?:the|khi) (?:toi |em |minh |con )?(?:nham|sai|nho nham|nho sai))[^\p{L}\d]*$`,
  String.raw`^[^\p{L}\d]*(?:(?:но|а|и|хотя|я|если честно|честно говоря|честно|вообще|это|только) )*(?:(?:точно|до конца|совсем|вполне|полностью|на (?:100|сто) процентов|на (?:100%|все 100)|стопроцентно|особо) )*не (?:(?:очень|совсем|до конца|вполне|полностью|точно|сильно|особо|прям|сто процентов|на (?:100%|сто процентов)) )*(?:уверен[аы]?|знаю|помню|ручаюсь|поручусь|точно|скажу|факт)(?: (?:точно|в этом|в цифре|если честно|наверняка|до конца|сейчас|уже))*[^\p{L}\d]*$`,
  String.raw`^[^\p{L}\d]*(?:(?:но|а|и|хотя|я) )*(?:могу (?:и )?(?:ошиб|путать|соврать)[а-я]*|мо(?:г|гла) (?:и )?(?:ошиб|перепут)[а-я]*|может(?: быть)? (?:я )?(?:ошиб|пута)[а-я]*|точно не (?:скажу|уверен[аы]?|знаю|помню)|врать не буду|(?:это )?(?:просто |чисто )?(?:догадка|навскидку|на глаз|наугад)|кто (?:его )?знает)[^\p{L}\d]*$`,
], "u");
/** That it only seems so. It may stand between the number and the doubt, and beside a doubt that comes first it makes the number the thing that is doubted. */
const SEEMS = /\b(?:i (?:think|guess|believe|suppose)|maybe|probably|perhaps|or so|ish|about|around|roughly|something like|like|creo|supongo|tal vez|quiza|quizas|como|mas o menos|a lo mejor|hinh nhu|co le|chac(?: la)?|khoang|chung|dau do|hay sao)\b|(?:것|거) ?같|아마|대충|대략|쯤|정도|[가-힣](?:었|았|였|이)?나(?=$|[^가-힣])|吧|大概|大約|可能|好像|差不多|應該|左右|(?<![а-я])(?:кажется|вроде(?: бы)?|наверное|наверно|думаю|где-то|примерно|около|может(?: быть)?|типа|по-моему)(?![а-я])/;
const ONLY_SEEMS = /^[^\p{L}\d]*(?:(?:but|and|so|y|pero|o|и|но|а|ma|nhung|la|thi) )*(?:i (?:think|guess|believe|suppose)(?: so)?|maybe|probably|perhaps|or so|or something(?: like that)?|creo(?: que si| yo)?|supongo|tal vez|quiza|quizas|mas o menos|a lo mejor|algo asi|hinh nhu(?: (?:vay|the))?|chac (?:vay|the|la vay)|co le(?: vay)?|dau do|아마(?:도)?(?:요)?|그 ?정도|그쯤|대충|(?:그런|그랬던|한|했던) ?(?:것|거) ?같[가-힣]*|大概吧?|可能吧?|好像吧?|應該吧?|差不多吧?|左右吧?|кажется|вроде(?: бы)?|наверное|наверно|думаю|может(?: быть)?|по-моему|как-то так|где-то так)[^\p{L}\d]*$/u;
const A_NUMBER = /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|half|quarter|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|medi[oa]|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi|ruoi|nua)\b|[한두세네]|다섯|여섯|일곱|여덟|아홉|열|반|[일이삼사오육칠팔구십백천](?=[ 십백천]|리터|도|분|시간|일|킬로|파운드|미터|피트|밀리)|[一二兩三四五六七八九十百千半]|(?<![а-я])(?:один|одн[аоу]|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|полтор[аы]|пол[а-я]*)(?![а-я])/;
/** A question about the number: whoever is not sure behind it is not sure of the answer. */
const A_QUESTION = /\b(?:if|whether|is (?:it|that|this)|is \d|are|should|can i|ok|okay|too (?:much|many|long|high|low|close|hot)|enough|safe|si (?:es|esta|son|puedo|debo|\d)|demasiado|mucho|bien|suficiente|co (?:duoc|sao|qua|on)|duoc khong|qua khong)\b|[는은]지|(?:인|한|된|일|을|를)지|괜찮|되나|되는|안전|맞나|맞는|넘나|넘는|넘은|可[不以]|行不|能不|會不|是不是|有沒有|太多|太少|夠|[嗎吗]|(?<![а-я])(?:ли|можно|нормально|много|хватит|достаточно|безопасно)(?![а-я])/;
/** What they are not sure of comes behind a comma: "не уверена, можно ли столько". */
const DEPENDS = /^[^\p{L}]*(?:if|whether|how|what|when|why|si|cuanto|cuando|como|por que|что|как|сколько|когда|где|почему|можно|нужно|надо|стоит|хватит)(?!\p{L})|(?<!\p{L})ли(?!\p{L})/u;
/** "I don't know, maybe three hours": said while thinking. */
const FILLER = /^[^\p{L}]*(?:i )?(?:don'?t know|dunno|idk)[^\p{L}]*$|^[^\p{L}]*(?:no se|не знаю|不知道|khong biet|뭐|글쎄)[^\p{L}]*$/u;
/** The words of a doubt that is about a number, or nothing. @param {string} f folded, without what was set aside @param {string} whole the same with it @param {{ at: number, end: number, text: string }[]} all one breath after the other @param {0 | 1} in_ @returns {{ at: number, end: number } | null} */
function doubtOf(f, whole, all, in_) {
  const asks = (/** @type {number} */ i) => A_QUESTION.test(all[i].text) || /[?？]/.test(f.slice(all[i].end, all[i + 1]?.at ?? f.length));
  for (const [i, p] of all.entries()) {
    if (!NOT_SURE[in_].test(p.text) || asks(i) || (all[i + 1] && !/[.!。！\n]/.test(f.slice(p.end, all[i + 1].at)) && DEPENDS.test(all[i + 1].text))) continue;
    let j = i - 1;
    while (j >= 0 && ONLY_SEEMS.test(all[j].text)) j--;
    if (j >= 0 && A_NUMBER.test(all[j].text) && !asks(j) && f.slice(all[j].end, p.end) === whole.slice(all[j].end, p.end)) return p;
    // "I'm not sure, but I think it was a liter and a half."
    const next = all[i + 1], k = next && ONLY_SEEMS.test(next.text) ? i + 2 : i + 1;
    if (all[k] && !FILLER.test(p.text) && A_NUMBER.test(all[k].text) && !asks(k) && (k > i + 1 || SEEMS.test(all[k].text)) && !/[.!。！\n]/.test(f.slice(p.end, all[k].at))) return p;
  }
  return null;
}

// Shoes may be mentioned after the readings, in a sentence giving their weight.
// Do not try to subtract that number from either person on the scale.
const FOOTWEAR = /(?<!\p{L})(?:shoes?|trainers?|sneakers?|boots?|footwear|sandals?|zapatos?|zapatillas?|botas?|tenis|calzado|giay|dep|ung|кроссовк\p{L}*|кед\p{L}*|ботинк\p{L}*|сапог\p{L}*|туфл\p{L}*|обув\p{L}*)(?!\p{L})|운동화|신발|구두|등산화|부츠|장화|鞋|靴/u;
const BARE_FEET = /(?<!\p{L})(?:barefoot(?:ed)?|bare feet|without (?:my |his |her |the )?(?:shoes|boots)|shoes off|descalz[oa]s?|sin (?:zapatos|botas)|chan (?:tran|dat|khong)|bo giay|thao giay|босиком|бос(?:ая|ой|ые)|без обуви)(?!\p{L})|맨발|벗고|벗은|안 ?신고|赤腳|光腳|沒穿鞋|脫鞋/u;
/** What is sour by its name. */
const SOUR = /\b(?:dua|nem|canh|sua|ca|mang|com|me|bun|khe) $/;
/** Words that name what the line is there for: the freezer's line speaks of thawed food, so thawed food takes nothing from the hours. @param {string} f folded @param {{ what: string, limit: { amount: number, unit: string } }} verdict */
export const gapless = (f, { what, limit }) => what === "power-out" && limit.unit === "hours" && limit.amount > 12 && THAWED.test(f);

/** The words that take the ground from under a number that would not be over, or nothing. @param {string} f folded @param {string} raw the same with its accents @param {string} what @param {Told[]} told the amounts that were heard @param {{ hours?: number, share?: number }} [line] the hours of the line, when it is about hours, and how much of the limit was told @returns {string} */
export function gapIn(f, raw, what, told = [], { hours = 0, share = 1 } = {}) {
  f = dry(f.replace(BESIDE_THE_POINT, (m) => " ".repeat(m.length)));
  const eaten = what === "drinks" || what === "sodium", /** @type {0 | 1} */ in_ = VIETNAMESE.test(f) || VIETNAMESE.test(raw) ? 1 : 0, kind = eaten || what === "weight" ? "much" : what === "insulin-temp" ? "hot" : what === "generator-distance" ? "far" : ["power-out", "insulin-warm", "boil-time"].includes(what) ? "long" : null;
  if (!kind && !BROKEN[what]) return "";
  const at = (/** @type {number} */ from, /** @type {number} */ end) => wordsAt(raw, from, end), hit = (/** @type {RegExpExecArray | RegExpMatchArray} */ m, from = 0) => at(from + (m.index ?? 0), from + (m.index ?? 0) + m[0].length);
  // "Chưa" is not yet, "chua" is sour: pickles, tomatoes, yogurt.
  if (in_) f = f.replace(/\bchua\b/g, (m, at) => (raw.slice(at, at + 4) !== "chưa" && (/[ăâđêôơưạ-ỹ]/i.test(raw) || SOUR.test(f.slice(Math.max(0, at - 6), at))) && !/\bmui $/.test(f.slice(Math.max(0, at - 5), at)) ? "sour" : m));
  const SENTENCE = /(?:[^.?!;。？！；\n]|\.(?=\d))+/g, parts = (/** @type {string} */ s) => [...s.matchAll(SENTENCE)].flatMap(({ 0: one, index }) => pieces(one, in_).map((p) => ({ at: index + p.at, end: index + p.end, text: p.text })));
  const typed = f;
  f = pointed(f, what, told, parts(f));
  const broken = BROKEN[what], sentences = [...f.matchAll(SENTENCE)];
  if (broken && !(what === "insulin-warm" && told.some((a) => a.unit === "F" || a.unit === "C"))) for (const { 0: s, index } of sentences) { const m = broken[0][in_].exec(s); if (m && !broken[1].test(s) && !(hours > 12 && THAWED.test(m[0]))) return hit(m, index); }
  if (what === "weight" && BARE_FEET.test(f)) {
    const shoes = FOOTWEAR.exec(f);
    if (shoes && told.filter((a) => !a.aside && (!a.unit || a.unit === "lb" || a.unit === "kg")).length >= 2) return hit(shoes);
  }
  if (what === "weight") for (const { 0: s, index } of sentences) {
    for (const p of pieces(s, in_)) { const m = CLOTHED.exec(p.text); if (m && YESTERDAY.test(p.text) && !TODAY.test(p.text) && (!UNDRESSED.test(p.text) || FORGOT.test(p.text))) return hit(m, index + p.at); }
    // "Yesterday I had just come in, and stood there in my coat."
    for (const m of s.matchAll(new RegExp(CLOTHED.source, "g"))) {
      // "Since yesterday" is no day on which they wore it.
      const last = (/** @type {RegExp} */ day) => [...s.slice(0, m.index).matchAll(new RegExp(day.source, "g"))].filter((d) => !SINCE[0].test(wordsBefore(s, d.index, 16)) && !SINCE[1].test(s.slice(d.index + d[0].length))).at(-1)?.index ?? -1, then = last(YESTERDAY), own = s.slice(Math.max(0, then), m.index + m[0].length + 10);
      if (then >= 0 && then > last(TODAY) && (!UNDRESSED.test(own) || FORGOT.test(own))) return hit(m, index);
    }
  }
  const gone = groundGone(f, what, told, in_, parts(f));
  if (gone) return at(gone[0], gone[1]);
  if (!kind) return "";
  const own = told.filter((a) => a.unit && !a.aside && !(what === "sodium" && !/g$/.test(a.unit)));
  if (eaten && own.length && own.every((a) => { const front = wordsBefore(f, a.at, 40), back = f.slice(a.at + a.text.length); return GOAL[0].test(front) || GOAL[1].test(back) || (what === "drinks" && (SIZE[0].test(front) || SIZE[1].test(back)) && SIPPING.test(f)); })) return at(own[0].at, own[0].at + own[0].text.length);
  const only = ONLY_THAT.exec(f);
  if (only) return hit(only);
  const doubt = doubtOf(f, typed, parts(f), in_);
  if (doubt) return at(doubt.at, doubt.end);
  for (const { 0: s, index } of sentences) {
    if (eaten && YESTERDAY.test(s) && !TODAY.test(s)) continue;
    const said = raw.slice(index, index + s.length), accented = in_ === 1 && /[ăâđêôơưạ-ỹ]/i.test(raw), named = what === "drinks" ? DRINKS : FOODS, names = named.test(s); named.lastIndex = 0;
    const other = what === "drinks" ? (SALTY.test(s) || WEIGHED.test(s)) && !DRUNK.test(s) && !names : what === "sodium" ? WEIGHED.test(s) && !SALTY.test(s) && !names : what === "weight" && !WEIGHED.test(s) && !/\bgain|\bput on\b|\bsub[ií]|\baument|늘|쪘|찐|胖|重|\btang\b|\blen\b|прибав|набрал/.test(s);
    if (other) continue;
    // "I forgot to write down when the nurse comes", "I never counted how much is left": that is no gap.
    const missed = UNCOUNTED[in_].exec(s) ?? UNCOUNTED_VI.exec(said), about = missed ? s.slice(Math.max(s.lastIndexOf(",", missed.index), s.lastIndexOf("，", missed.index), missed.index - 34, 0), missed.index + missed[0].length) + (/^(?:[^,，、]|,(?=\d)){0,34}/.exec(s.slice(missed.index + missed[0].length))?.[0] ?? "") : "";
    if (((kind === "much" && what !== "weight") || kind === "far" || kind === "hot") && missed && !NO_GAP[in_].test(about)) return hit(missed, index);
    // "About an hour, nobody looked at the clock": only a time that is near the line needs one.
    const untimed = kind === "long" && share > 0.7 && share < 1.6 && UNTIMED[in_].exec(s);
    if (untimed) return hit(untimed, index);
    if (eaten) for (const [i, p] of pieces(s, in_).entries()) {
      if (own.some((a) => a.at >= index + p.at && a.at < index + p.end) || NOTHING[in_].test(p.text) || NO_GAP[in_].test(p.text)) continue;
      if (SHARED[1].test(s.slice(Math.max(0, p.at - 14), p.end)) && SHARED[0].test(s.slice(0, p.end)) && own.some((a) => a.at < index + p.at && !HAD.test(f.slice(Math.max(index, a.at - 44), a.at)) && !HAD_AFTER.test(f.slice(a.at + a.text.length)))) continue;
      if (REST[in_].test(p.text) && !(accented && REST[1].test(p.text) && !/còn lại|phần (?:sau|kia|khác)|(?:thứ|món) (?:khác|kia)|còn (?:sau đó|thêm)/.test(said)) && !WISH[in_].test(p.text) && !WHOLE[in_].test(p.text)) return at(index + p.at, index + p.end);
      if (LATER[in_].test(p.text) && !WISH[in_].test(p.text) && (blank(p.text, in_) || blank(pieces(s, in_)[i + 1]?.text ?? "", in_) || DRUNK.test(p.text) || new RegExp(NO[in_]).test(p.text))) return at(index + p.at, index + p.end);
    }
    const inside = (kind === "long" ? /(?:언제|몇 ?시|얼마나)[^.?!]{0,16}(?:는|은|된|간|난|인|던|킨)지|(?:什麼時[候陣]|何時|幾時|啥時|哪時候?|幾點|多久)[^,?!，。？！]{0,6}(?:開始|停|斷|跳|熄|沒電)|(?<![а-я])(?:с какого (?:момента|времени|часа)|в как(?:ой|ую|ое) (?:миг|момент|час|время|минуту)|момент|промежуток)(?![а-я])[^.?!]{0,30}(?:вырубил|отрубил|отключ|пропа|погас|начал|рубану|не стало|не заметил|не засчитал)/ : kind === "much" ? /(?:얼마|몇 ?[가-힣])[^.?!]{0,14}(?:셨|셧|신|은|먹|마신|든)(?:는|은)?지/ : null)?.exec(s);
    if (inside && !NO_GAP[in_].test(s.slice(Math.max(0, inside.index - 12), inside.index + inside[0].length + 6))) return hit(inside, index);
    // "I don't know how much after that", "how much after that, I don't know".
    const words = [...s.matchAll(ASKS[kind])];
    for (const no of words.length ? s.matchAll(UNKNOWN[in_]) : []) for (const ask of words) {
      const after = ask.index >= no.index, gap = after ? ask.index - no.index - no[0].length : no.index - ask.index - ask[0].length, end = ask.index + ask[0].length;
      if (gap > (after ? 30 : 48)) continue;
      const from = after ? Math.min(no.index + no[0].length, ask.index) : Math.max(s.lastIndexOf(",", ask.index), s.lastIndexOf("，", ask.index)) + 1, clause = s.slice(from, end) + (/^(?:(?!(?<=[一-龥]) (?=[一-龥]))[^,，、—–]|,(?=\d))*/.exec(s.slice(end, end + 46))?.[0] ?? "").split(SECOND_QUESTION)[0];
      // "It was on the paper, and I don't remember how much."
      if (from > 0 && ON_PAPER.test(s.slice(Math.max(0, from - 64), Math.min(no.index, ask.index))) && !DRUNK.test(clause) && !HAD_SOME.test(clause)) continue;
      if (!NO_GAP[in_].test(clause)) return at(index + Math.min(no.index, ask.index), index + Math.max(no.index + no[0].length, end));
    }
    const inIt = what === "sodium" && blank(s, in_) && CONTENTS.exec(s);
    if (inIt) return hit(inIt, index);
  }
  return !eaten ? "" : unnumbered(f, raw, /** @type {"drinks" | "sodium"} */ (what), own, in_);
}

// ---- a piece of what they typed, to be read back to them ----------------------------------------

const MOST_QUOTED = 40, letters = (/** @type {string} */ s) => /[\p{L}\p{N}]/u.test(s), HAN = /\p{Script=Han}/u;
/** Do these two belong to one word or one number? Chinese is written without spaces, so there only the digits do. @param {string | undefined} a @param {string | undefined} b */
const oneWord = (a, b) => !!a && !!b && ((/[\p{L}\p{N}\p{M}]/u.test(a) && /[\p{L}\p{N}\p{M}'’-]/u.test(b) && !HAN.test(a) && !HAN.test(b)) || (/['’-]/.test(a) && /[\p{L}\p{M}]/u.test(b) && !HAN.test(b)));
/** The point of 1.5, the colon of 7:30 and the points of p.m. end nothing. @param {string} text @param {number} i */
const endsHere = (text, i) => {
  const c = text[i];
  if (/[.,:．，：]/.test(c) && /\p{N}/u.test(text[i - 1] ?? "") && /\p{N}/u.test(text[i + 1] ?? "")) return false;
  if (c === "." && (/(?:^|[^\p{L}])[ap]\.? ?m$/iu.test(text.slice(Math.max(0, i - 5), i)) || /\p{L}/u.test(text[i + 1] ?? ""))) return false;
  return /[.,，．、;；:：?？!！。｡…()（）[\]"“”«»「」|\n~]/.test(c) || (/[-–—]/.test(c) && text[i - 1] === " " && text[i + 1] === " ");
};
/** Words that lead on to something else. A piece neither begins nor ends with one that lost what it belongs to. */
const AND = "(?:and|but|so|then|or|y|e|pero|luego|o(?! sea)|va|và|roi|rồi|nhung|nhưng|и|а|но|потом|или|그리고|근데|그런데|그래서)";
const LEADS_IN = new RegExp(`^(?:${AND} )+`, "iu"), LAST_AND = new RegExp(`^.*(?:[ ,]${AND}|[가-힣](?:는데|은데|인데|한데|던데|지만|고|며)) `, "isu");
const HANGS = /(?:^| )(?:a|an|the|and|or|but|so|of|to|in|at|on|for|from|with|by|as|than|since|until|every|each|per|my|his|her|our|their|i|he|she|we|it|they|(?:he|she|it|that)'s|i'm|(?:we|they)'re|was|is|are|had|has|y|o|de|del|la|el|los|las|un|una|en|al?|con|por|para|desde|hasta|cada|que|su|mi|se|и|а|но|в|во|на|с|со|за|к|от|до|для|по|из|у|или|я|он|она|каждый|каждые|và|va|với|voi|của|cua|là|la|ở|thì|thi|mà|ma|mỗi|một|mot|cho|vào|vao|lúc|luc|từ|및|또|그|한|두)$|(?:^| )[\p{N}.,]*\p{N}$/iu, HANGS_ZH = /(?<=.)(?:[的和跟把在被與与就也還还每喝吃]|\p{N}+)$/u, HANGS_FRONT = /^(?:of|to|by|than|de|del) /iu;
/** What belongs to the word behind it: "20 feet", "on Monday", "the same", "wakes up". Without "no", "half" or "less than" they would be quoted with something they did not say. */
const BELONGS = /(?:(?<![\p{L}\p{N}\p{M}])(?:[\p{N}.,]*\p{N}|the|an?|my|his|her|our|their|in|at|on|by|with|from|past|after|before|since|until|for|no|not|never|without|\p{L}+n['’]t|this|that|half|quarter|(?:half|quarter) of|less|more|than|about|around|almost|nearly|under|over|up to|least|most|last|next|el|la|los|las|lo|un|una|mi|su|esta|este|en|con|por|desde|hasta|al|hace|sin|ni|nunca|jamás|medio|media|casi|unos|unas|como|(?:menos|más|mas|cerca|antes|después|mitad) de|на|в|во|с|со|за|из|от|к|у|до|по|не|ни|без|пол|около|почти|меньше|больше|более|менее|một|hai|ba|các|nửa|hơn|dưới|gần|khoảng|thứ|hôm|ở|vào|với|trong|từ|lúc|không|chưa|đừng|chẳng|한|두|세|네|안|못|몇|반|약|거의)\s+|[不沒没未別别半每]|不到|不是|超過|大約|大概|將近|差不多)$/iu, PARTICLE = /^(?:up|off|out|down|back|away)$/i;
/** "Lunch and dinner the same": who is quoted with the second meal alone did not say that. */
const MEAL = "(?:breakfast|lunch|dinner|supper|noon|desayuno|almuerzo|comida|cena|sáng|trưa|tối|chiều|завтрак\\p{L}*|обед\\p{L}*|ужин\\p{L}*|утром|днём|днем|вечером|아침|점심|저녁|早餐|午餐|晚餐|早上|中午|晚上)";
const MEAL_NEXT = new RegExp(`^(?:(?:[和跟與]|(?:the|el|la|в|на|за|и|y|and|và|với) )*)${MEAL}`, "iu"), MEAL_FIRST = new RegExp(`(?<![\\p{L}\\p{M}])(?:(?:the|el|la|в|на|за) )?${MEAL}(?:(?:이랑|하고|과|에도?|은)? | (?:and|y|и|và|với) |[和跟與]?)$|${MEAL}[和跟與]?$`, "iu");
/** A "not" further in front, in the same thought: "I did not have another beer". And one that comes behind, as in Korean. */
const NOT_BEFORE = /(?<![\p{L}\p{M}])(?:no|not|never|without|nobody|none|cannot|\p{L}+n['’]t|nunca|jamás|sin|ni|не|ни|без|không|chưa|đừng|chẳng|khong|chua)(?![\p{L}\p{M}])|[不沒没未別别]/giu, NOT_BEHIND = /않|못|없|아니|안 |말고/;
/**
 * A piece of what was typed, around a word or a number: to the end of the clause, or from its beginning when the word stands at the end. A number is quoted with its whole clause, if that is short. At most 40 characters, never half a word.
 * @param {string} text exactly as it was typed @param {number} at @param {number} end @param {number[]} [edges] where Chinese words begin @returns {[number, number] | null} never the whole message, which would be no quotation
 */
export function pieceAround(text, at, end, edges = []) {
  const bare = (/** @type {number} */ a, /** @type {number} */ b) => { while (a < b && !letters(text[a])) a++; while (b > a && !/[\p{L}\p{N}\p{M}%]/u.test(text[b - 1])) b--; return /** @type {[number, number]} */ ([a, b]); };
  [at, end] = bare(at, end);
  if (at >= end) return null;
  while (at > 0 && (oneWord(text[at - 1], text[at]) || (/[.,．，:]/.test(text[at - 1]) && !endsHere(text, at - 1)))) at--;
  while (end < text.length && (oneWord(text[end - 1], text[end]) || (/[.,．，:]/.test(text[end]) && !endsHere(text, end) && /\p{N}/u.test(text[end + 1] ?? "")))) end++;
  let first = at, last = end;
  while (first > 0 && !endsHere(text, first - 1)) first--;
  while (last < text.length && !endsHere(text, last)) last++;
  [first, last] = bare(first, last);
  // "8 metres, no, 4": a word that short says nothing without what comes behind it.
  if (!HAN.test(text[at]) && [...text.slice(first, last)].length <= 4 && letters(text.slice(last))) { while (!letters(text[last])) last++; while (last < text.length && !endsHere(text, last)) last++; [first, last] = bare(first, last); }
  if (PARTICLE.test(text.slice(at, end))) at -= /[\p{L}'’]+\s+$/u.exec(text.slice(first, at))?.[0].length ?? 0;
  for (let m; (m = BELONGS.exec(text.slice(first, at)));) at -= m[0].length;
  const meals = (/** @type {number} */ from) => text.slice(from, last).match(new RegExp(MEAL, "giu"))?.length, beside = at - (MEAL_FIRST.exec(text.slice(first, at))?.[0].length ?? 0);
  if (MEAL_NEXT.test(text.slice(at, last)) && meals(at) === 1 && last - beside <= MOST_QUOTED) at = beside;
  const not = [...text.slice(first, at).matchAll(NOT_BEFORE)].at(-1);
  if (not && !LAST_AND.test(text.slice(first + not.index, at))) at = first + not.index;
  // "Did not", 드시지 않았고: the no by itself is half a word.
  if (not || /^(?:않|못|없|말)/.test(text.slice(at))) at -= (/^(?:않|못|없|말)/.test(text.slice(at)) ? /[가-힣]+\s+$/ : /(?<![\p{L}])(?:did|does|do|has|have|had|is|are|was|were|can|could|will|would|should|i)\s+$/iu).exec(text.slice(first, at))?.[0].length ?? 0;
  const all = bare(0, text.length), size = (/** @type {number} */ a, /** @type {number} */ b) => [...text.slice(a, b)].length;
  const short = (/** @type {number} */ a, /** @type {number} */ b) => size(a, b) <= MOST_QUOTED && !(a <= all[0] && b >= all[1]);
  /** May a cut be made here? @param {number} i */
  const edge = (i) => { const l = text[i - 1] ?? "", r = text[i] ?? ""; return !oneWord(l, r) && !(HAN.test(l) && HAN.test(r) && edges.length && !edges.includes(i)) && !(/\p{N}/u.test(l) && /[\p{N}\p{Script=Han}.,．，:]/u.test(r)) && !(/[.,．，:]/.test(l) && /\p{N}/u.test(r)); };
  /** Without the blanks at both ends, and without words that hang in the air. @param {number} a @param {number} b @param {boolean} cutFront @param {boolean} cutBack @returns {[number, number]} */
  const trim = (a, b, cutFront, cutBack) => {
    for (;;) {
      [a, b] = bare(a, b);
      const said = text.slice(a, b), front = LEADS_IN.exec(said) ?? (cutFront ? HANGS_FRONT.exec(said) : null), back = cutBack ? HANGS.exec(said) ?? HANGS_ZH.exec(said) : null;
      if (front && front[0].length < said.length) a += front[0].length; else if (back && back.index > 0) b -= back[0].length; else return [a, b];
    }
  };
  /** @param {number} a @param {number} b @param {boolean} front whether the front may be cut, and not the end @returns {[number, number]} */
  const fit = (a, b, front) => {
    const from = a, to = b;
    if (front && !short(a, b)) a += LAST_AND.exec(text.slice(a, at))?.[0].length ?? 0;
    while (front && a < at && !(short(a, b) && (a === from || (edge(a) && !BELONGS.test(`${text.slice(from, a).trimEnd()} `))))) a++;
    while (!front && b > end && !(short(a, b) && (b === to || edge(b)))) b--;
    // 마시지 않았어요: without its end it would say the opposite.
    if (b !== to && /[가-힣]/.test(text.slice(a, b)) && NOT_BEHIND.test(text.slice(b, to))) return [a, a];
    return trim(a, b, a !== from, b !== to);
  };
  // Two or three letters behind the word say nothing by themselves: 不準. Several words can stand alone.
  if (size(at, last) <= 3) end = last;
  const alone = !letters(text.slice(end, last)) && !(/\S\s+\S+\s+\S/u.test(text.slice(at, end)) || /\p{Script=Han}{4}/u.test(text.slice(at, end))), whole = trim(first, last, false, false);
  // "1000 mg and the fries came with it", all of the message: what stands behind the last "and" is the news.
  const news = !short(at, last) ? at + (LAST_AND.exec(text.slice(at, last))?.[0].length ?? 0) : at;
  return [...(/\p{N}/u.test(text[at]) && short(...whole) ? [whole] : []), ...(news > at && /\p{N}/u.test(text[at]) && /\S\s+\S/.test(text.slice(news, last)) ? [bare(news, last)] : []), alone ? fit(first, end, true) : fit(at, last, false), fit(at, end, false), ...(news > at ? [bare(news, last)] : [])].find(([a, b]) => size(a, b) >= 2 && short(a, b)) ?? null;
}

/** Did they say that they had none of it? @param {string} typed original folded text @param {number} at */
export const saidNone = (typed, at) => [DENIED, DRY].some((re) => typed.replace(re, (part) => "\u0000".repeat(part.length))[at] === "\u0000");

/** Where the alcohol stands that alcoholLeft() speaks of. @param {string} typed original folded text @returns {{ at: number, end: number } | null} */
export function alcoholAt(typed) {
  const same = (/** @type {string} */ part) => " ".repeat(part.length), all = typed.replace(NO_ALCOHOL, same), wet = all.replace(DENIED, same);
  for (const f of [wet, all]) for (const re of [STILL_WET, HAS_ALCOHOL]) { const m = new RegExp(re.source, re.flags.replace("g", "")).exec(f); if (m && letters(m[0])) return { at: m.index, end: m.index + m[0].length }; }
  return null;
}
