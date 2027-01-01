// What a sheet is silent about, as far as code can know that with no model at all: lists of words, in the six languages of the sheets.
//
// "Can he have a glass of wine with dinner?" The sheet has a line about drinks, and it says how much, not what. One glass is
// far under two liters, and "not over the limit" would sound like a yes that nobody has given. So wine and beer are never waved
// through by arithmetic: the sheet says nothing about them, and the screen says that. So it is with a medicine that is on no line.
//
// "He missed his morning pills, should he take them now?" The three lines for the morning are no answer to that, and shown alone
// they would look like one. The sheet lists what to take. It never says what to do about a dose that was missed, or take more, or stop.
//
// And "hi", "what can you do?" are no questions for a sheet. They get a sentence of their own, and no model is asked for it.

import { MEDICINE } from "../sheet/calm.js";
import { countedWords } from "../sheet/check.js";
import { DRINKS, FOODS } from "../sheet/foods.js";
import { hear, plain } from "../sheet/hear.js";
import { medicinesAt } from "../sheet/medicines.js";
import { places, quote, standsAt } from "./pointer.js";

/** @typedef {import("../sheet/sheet.js").Sheet} Sheet */
/** @typedef {import("./local.js").Answer} Answer */
/** @typedef {import("./local.js").Verdict} Verdict */

const r = String.raw;
/** Phones write ’ where these lists have '. Every letter keeps its place. */
const straight = (/** @type {string} */ text) => text.replace(/[’‘`´]/g, "'");
const word = (/** @type {string} */ inside) => `(?<![\\p{L}\\p{N}])(?:${inside})(?![\\p{L}\\p{N}])`;

const LATIN = /\p{Script=Latin}/u, HANGUL = /\p{Script=Hangul}/u, HAN = /\p{Script=Han}/u, CYRILLIC = /\p{Script=Cyrillic}/u;
/** One pattern for each piece, with the script it is written in. A phone builds a pattern when it first needs it, and nobody has to wait for the Russian words when the question is Korean. */
const byScript = (/** @type {[RegExp, string][]} */ pieces) => pieces.map(([script, piece]) => ({ script, list: new RegExp(piece, "giu") }));
/** What they find in a text, in the order of the text. @param {ReturnType<typeof byScript>} lists @param {string} text */
const findAll = (lists, text) => lists.filter(({ script }) => script.test(text)).flatMap(({ list }) => [...text.matchAll(list)]).sort((a, b) => a.index - b.index);

/** The text with something else in the place of all that they find. @param {string} text @param {ReturnType<typeof byScript>} lists @param {string} by */
const without = (text, lists, by) => lists.reduce((rest, { script, list }) => (script.test(rest) ? rest.replace(list, by) : rest), text);

// ---- drinks with alcohol, and drinks that only look like it -------------------------------------

/** The bottle says that there is none in it: Heineken 0.0, 하이트제로, 海尼根零, bia 0 độ. */
const NO_ZERO = r`(?! ?(?:0[.,]0|0 ?%|zero|cero|sin alcohol|alcohol[- ]free|제로|논 ?알|무 ?알|零|無酒精|无酒精|không cồn|0 độ|безалк|ноль))`;
/** Behind a number, an article or a verb of drinking a name is a drink. Alone Corona is a virus, Tiger an animal and Жигули a car. */
const HAD = r`(?<=(?<!\p{L})(?:\d+|oz|ounces?|onzas?|ml|cl|cc|мл|(?:ml|cl|cc|oz|onzas?) de|one|two|three|four|five|six|an?|another|some|drank|drinking|drinks?|drunk|of|una?|unas|dos|tres|cuatro|cinco|seis|varias|otra|tom\p{L}{1,5}|beb\p{L}{1,5}|lon|chai|ly|c[oố]c|k[eé]t|u[oố]ng|бутыл\p{L}*|банк\p{L}*|кружк\p{L}*|литр\p{L}*|пол-?литра|л|пил\p{L}?|выпи\p{L}{1,2}) [«"“]?)`;
const BEERS = r`heineken|budweiser|bud (?:light|ice)|bud|coors(?: light)?|michelob(?: ultra)?|yuengling|sam(?:uel)? adams|pabst|blue moon|stella artois|guinness|carlsberg|tuborg|pilsener|dos equis|tecate|cusque[nñ]a|quilmes|medalla light|modelo (?:especial|negra)|negra modelo|asahi|sapporo|kirin|tsingtao|hoegaarden|white claws?`;
const SPIRITS = r`smirnoff|absolut|bacard[ií]|hennessy|jack daniel'?s?|jim beam|johnn(?:ie|y) walker|jameson|crown royal|captain morgan|grey goose|tito'?s|jos[eé] cuervo|don julio|j[aä]germeister|chivas(?: regal)?|bailey'?s|kahl[uú]a|campari|fireball|remy martin`;
// Local names and descriptions on a label can be all we have for an unfamiliar drink.
const OTHER_DRINK = [
  word(r`(?:a few|a couple(?: of)?|several|some|too many) drinks? (?:at|after|during|before|with) (?:the |a |my |our )?(?:party|pub|bar|club|wedding|friends|happy hour|reception)|cold ones? (?:at|from) (?:the |a )?(?:bar|pub|party)`),
  // A person can be drunk even if the only measured drink mentioned is water.
  word(r`(?:(?:is|was|were|got|getting|gets|sounds?|looks?|seems?|came home|still|very|half|too|quite|already|really) )+(?:drunk|tipsy|intoxicated|wasted)(?! by)|hung[- ]?over|hangover|borrach\p{L}*|emborrach\p{L}*|embriag\p{L}*|ebri[oa]s?|tomad[oa] de m[aá]s|xỉn|say (?:rượu|bia|xỉn|khướt|mèm)|nhậu(?: nhẹt)?|пьян(?:ый|ая|ое|ые|ы|а|ого|ым|ую|еньк\p{L}*)?|напи(?:лся|лась|лись)|навеселе|подшофе`),
  word(r`(?:had|have|has|having|downed|drank|bought|ordered|shared|after) (?:a few|a couple(?: of)?|several|some|too many) drinks?(?! (?:of|from|without|like|for) )|(?:a couple of |a few |some |two |three |a |another )cold ones?|(?:unas|dos|tres|varias|un par de) (?:fr[ií]as|heladas|chelas|birras)|(?:выпи\p{L}+|опрокин\p{L}+|махну\p{L}+|накат\p{L}+) (?:по )?(?:сто|100|пятьдесят|50|двести|200) (?:грамм(?:ов|а)?|г)(?! (?:воды|чая|молока|сока|кофе|супа|кефира|компота))`),
  r`(?<![가-힣])(?:취했|취해|취한|취하셨|취기가|술기운|만취|숙취|과음|쏘주|소쥬|쏘쥬|쐬주|쐬쥬)|喝[得到]?醉|醉[了著着倒醺]|酩酊|微醺|(?<=[喝罐瓶杯])金牌(?!選手|得主|獎)|金牌(?:台啤|啤酒|[一兩两三四\d][罐瓶杯])`,
  word(r`cheladas?|cheladitas?|chavelas?|cervezas? preparadas?|beer cocktails?|alcohol by volume|abv|alc[.]? (?:by )?vol[.]?|grados? de alcohol|graduaci[oó]n alcoh[oó]lica|độ cồn|nồng độ cồn|негрони|челад[ауы]|алкогольн\p{L}* напит\p{L}*|градусов алкоголя`),
  r`(?:산딸기|산수유|오미자|매실담금|과일소|딸기소|청포도소|사과소|자몽소)주|첼라다|알코올 ?도수|[內内]格[羅罗]尼|米[釀酿]酒|酒精(?:度[數数]?|含量)`,
].join("|");
const UNFAMILIAR_DRINK = new RegExp(OTHER_DRINK, "giu");
/** Left out: root beer and ginger ale, beer without alcohol, rubbing alcohol, "a wine glass of water", "vino" when it means that somebody came, "вина" when it means guilt. */
const ALCOHOL = byScript([
  [/\p{L}/u, OTHER_DRINK],
  [LATIN, word([
    r`(?<!(?<!\p{L}|\d|\d[.,])(?:root|ginger|birch|butter|(?:non-?|no |zero[- ]|0[- ]?)alcohol(?:ic)?|alcohol[- ]free|dealcoholi[sz]ed|n\/?a|0[.,]0 ?%?|0 ?%|virgin)[- ]?)(?:beers?|lagers?|ales?)(?![- ]?(?:mugs?|glass(?:es)?|steins?|batter|bread|bell(?:y|ies))(?!\p{L}))(?! (?:without alcohol|0[.,]0|zero))`,
    r`(?<!(?<!\p{L}|\d|\d[.,])(?:(?:non-?|no |zero[- ]|0[- ]?)alcohol(?:ic)?|alcohol[- ]free|dealcoholi[sz]ed|cooking|0[.,]0 ?%?|0 ?%)[- ])wines?(?![- ]?(?:glass(?:es)?|goblets?|vinegar)(?!\p{L}))(?! without alcohol)`,
    r`(?<!(?<!\p{L}|\d|\d[.,])(?:rubbing|isopropyl|no|zero|without|0 ?%|sin|cero) )alcohol(?![- ](?:wipes?|swabs?|pads?|prep|rub|free|gel)(?!\p{L}))|(?<!(?:non-?|no ))alcoholic (?:drinks?|beverages?)`,
    r`liquors?|booze|whiske?ys?|bourbon|vodka|tequilas?|cognac|champagne|prosecco|soju|makgeolli|(?<!(?:virgin|shrimp|prawn|fruit|juice|seafood) )(?:mojitos?|cocktails?|martinis?|daiquiris?|pi[nñ]a coladas?|bloody marys?)|sangria|mimosas?|mezcal|hard (?:ciders?|seltzers?|lemonades?)|gin (?:and|&) tonics?|scotch(?! tape)|rum(?! (?:raisin|cake))|(?:some|of|a|with) brandy`,
    r`gin(?! rummy)|moonshine|schnapps|absinthe|vermouth|merlot|cabernet(?: sauvignon)?|chardonnay|pinot(?: noir| grigio)?|riesling|malbec|sauvignon blanc|moscato|ipas?|stouts?|pilsn?ers?|negronis?|aperol(?: spritz)?|spritz(?:es|ers?)?|long island iced teas?|sherry|port wine|rosé|(?<!(?:for|the|s|s'|'s|my|his|her|god) )sake(?! of)`,
    `(?:${BEERS}|${SPIRITS})${NO_ZERO}`, `${HAD}(?:coronas?|modelos?|margaritas?|tiger|ken|saigon|s[aà]i g[oò]n|333(?! ?(?:ml|cc|g|mg)(?!\\p{L}))|huda|larue|pacificos?|victorias?|stella|vang|indio|aguila|[aá]guila|polar|miller(?: lite)?|busch(?: light)?)(?! (?:de (?!\\d|la noche)|dental|virus))${NO_ZERO}`,
  ].join("|"))],
  [LATIN, word([
    r`cervezas?(?! (?:sin(?: alcohol|(?! \p{L}))|cero|0[.,]0|0 ?%|de (?:ra[ií]z|jengibre))(?!\p{L}))|cervecitas?|chelas?|cheves?|caguamas?|micheladas?|aguardiente|guaro|pulque|pisco|fernet|vermut|licor(?:es)?|g[uü]isquis?|co[nñ]ac|champ[aá]n|champa[nñ]a|vinitos?|sidra|rompope|cubas? libres?|caipiri[nñ]has?|ginebra|bebidas? alcoh[oó]licas?|(?<=(?<!\p{L})(?:unos|dos|tres|cuatro|varios|par de) )(?:tragos|traguitos)(?! de)|(?<=(?<!\p{L})(?:unas|dos|tres|cuatro|varias|par de) )(?:copas|copitas)(?! de)`,
    r`(?<=(?<!\p{L})(?:de|un|con) )(?:vino|ron)|(?<=(?<!\p{L})(?:el|solo|s[oó]lo|era|fue) )(?:ron|vino(?! (?:a|al|mi|su|el|la|ayer|hoy|tarde)(?!\p{L})))|(?<=(?<!\p{L})(?:tom|beb)\p{L}{1,6} (?:el |su |m[aá]s |solo |s[oó]lo )?)(?:vino|ron)|vino (?:tinto|blanco|rosado|de mesa)`,
  ].join("|"))],
  [HANGUL, r`(?<!(?:무|논|비) ?알(?:콜|코올) ?|제로 ?)(?:맥주|소주|와인|막걸리)(?! ?(?:잔|컵) ?(?:으로|에|만한|크기))(?! ?(?:제로|0[.,]0))|(?<![가-힣])(?:포도주|양주|정종|사케|동동주|소맥|매실주|복분자주|고량주|빼갈|이과두주|럼주|[생캔병]맥|혼술|낮술|폭탄주|브랜디|모히토|샹그리아|진토닉)|위스키|보드카|데킬라|테킬라|칵테일|하이볼|샴페인`],
  [HANGUL, `(?<![가-힣])(?:참이슬|처음처럼|좋은데이|청하(?= ?(?:\\d+ ?(?:ml|밀리|미리|병|잔)|한 ?(?:병|잔)|두 ?(?:병|잔)))|진로(?= ?(?:이즈백|소주|\\d|한 ?(?:병|잔)|두 ?(?:병|잔)))|새로(?= ?(?:소주|\\d+ ?(?:ml|밀리)))|카스(?!테|텔|트)|테라(?!피|스|바|포)|켈리|하이트(?!닝|라)|한맥|필라이트|클라우드(?= ?(?:맥주|\\d|한|두|세))|하이네켄|버드와이저|칭따오|칭다오|아사히|기네스|삿포로|산토리|호가든|스텔라|코로나(?= ?(?:맥주|\\d+ ?(?:ml|밀리|병|캔)|(?:한|두|세|네) ?(?:병|캔)))|조니 ?워커|발렌타인(?! ?데이)|시바스 ?리갈|잭 ?다니엘|짐 ?빔|글렌피딕|맥캘란|로[얄열] ?살루트|앱솔[루릇]트|바카디|헤네시|골든 ?블루)${NO_ZERO}`],
  [HANGUL, r`(?<!(?:무|논|비) ?|소독용 ?)알(?:콜|코올)(?! ?(?:솜|스왑|소독|티슈|맥주|와인|프리|없는|0))|(?<![가-힣]|(?:한|두|몇|세|첫|큰|작은|밥) )술(?:은|을|이|도|만|이랑|하고|이나|로|과|에|좀|자리)?(?![가-힣])|(?<![가-힣]|(?:한|두|몇|세|첫) )술(?:(?= ?(?:마[시셨신실]|마셔|먹|드[시셨]))| ?(?:한|두|세|몇) ?(?:잔|병|모금|방울))`],
  [HAN, r`(?<!(?:無|无|不含|零|0[.]0)(?:酒精)?的?)(?:啤|紅|红|白|米|葡萄|高粱|黃|黄|清|雞尾|鸡尾|藥|药|燒|烧|梅|調|调|[水蘋苹芒]果|百香果|奇異果|奇异果)酒(?![精店家吧窩窝杯瓶釀酿樓楼席])|(?<![啤紅红白米萄粱黃黄清尾藥药燒烧梅調调果無无零戒代])酒(?![精店家吧窩窝杯瓶釀酿樓楼席])|(?<!(?:無|无|不含|零|非|沒有?|没有?|消毒|擦|噴|喷|用|%|％)[^，。,.]{0,1})酒精(?![棉片消擦噴喷濃浓燈灯膏過过濕湿])|(?<=[生黑冰喝罐瓶杯])啤(?!酒)|[台臺]啤|威士忌|伏特加|香檳|香槟|白蘭地|白兰地|龍舌蘭|龙舌兰|蘭姆|茅[台臺]|五糧液|五粮液|二鍋頭|二锅头|高粱(?![飯粥米麵面糖酒])|女兒紅|維士比|保力達|約翰走路|軒尼詩|人頭馬|麥卡倫`],
  [HAN, `(?:海尼根|百威|可樂娜|科羅娜|麒麟(?=啤|一番|[\\d一兩两])|朝日(?=啤|[\\d一兩两])|青[島岛](?=啤|[\\d一兩两]))${NO_ZERO}`],
  [LATIN, word(r`(?<!(?<!\p{L})(?:c[oố]c|ly|v[aạ]i)(?: \p{L}+)? u[oố]ng )(?:bia(?: hơi| tươi)?(?! (?:0(?:[.,]0)?(?!\d|[.,]\d)|(?:không|ko|khong) (?:cồn|con|độ|do)(?!\p{L})))|r[uư][oợ]u(?: vang| đế| trắng| nếp| thuốc)?)|(?<=(?:ly|chai|cốc) )vang|vang (?:đỏ|trắng)|(?<!(?<!\p{L})không )có cồn|(?:đi )?nhậu`)],
  [CYRILLIC, word([
    r`(?<!безалкогольн\p{L}{1,4} )(?:пив(?:о|а|у|ом|ко|ка|ас|асик\p{L}?)|вин(?:о|ом|цо|ца)|шампанск\p{L}{2,3})(?! без алкоголя)|(?<!(?<!\p{L})(?:моя|твоя|его|ее|её|их|наша|ваша|чья|не) )вина(?! (?:моя|твоя|его))`,
    r`водк(?:а|и|у|ой)|водочк\p{L}{1,2}|коньяк(?:а|у|ом)?|коньячк\p{L}{1,2}|виски|вискар(?:ь|я)|самогон(?:а|ки|ку|ка)?|лик[её]р(?:а|у|ом|чик\p{L}?)?|(?<!без )алкогол(?:ь|я|ю|ем)|(?<!без )(?:спиртн|алкогольн)(?:ое|ого|ые|ых|ый|ым)|рюм(?:к|очк)\p{L}{1,2}(?! (?:воды|чая|сока|компота|морса|корвалола|валерьян\p{L}+))`,
    r`текил(?:а|ы|у)|джин(?:а|у)?|бренди|вермут(?:а|у)?|мартини|портвейн(?:а|у)?|кагор(?:а|у)?|наливк(?:а|и|у)|глинтвейн(?:а|у)?|медовух(?:а|и|у)|абсент(?:а|у)?|хайнекен|хейнекен|туборг|карлсберг|клинское|балтик[аиу](?= ?(?:№ ?)?\d)|настойк(?:а|и|у|ой)(?! (?:\p{L}+ )?(?:валер|пустырн|боярышн|прополис|йод|календул|пион))`, `${HAD}(?:жигул(?:и|ей|ёвское|ёвского|евское|евского)|балтик[аиу]|корон(?:а|ы|у)|ром(?:а|у)?|(?:красн|бел|розов|сух|полусладк|игрист)(?:ого|ое)(?= (?:сух|полусух|полуслад|слад|вин|игрист)|\s*(?:[.,!?]|$)))`,
  ].join("|"))],
  // More names, by kind: beer, wine, spirits, liqueurs, cocktails, servings. Cider, ginger beer, eggnog and "un tinto" may also be without: in doubt nobody says "not over".
  [LATIN, word([
    r`(?<!(?<!\p{L}|\d|\d[.,])(?:(?:non-?|no |zero[- ]|0[- ]?)alcohol(?:ic)?|alcohol[- ]free|dealcoholi[sz]ed|virgin|0[.,]0 ?%?)[- ])(?:ciders?(?! (?:vinegar|do(?:ugh)?nuts?|without))|ginger beers?|perry|mead|eggnog|(?:mulled|rice) wines?)|radlers?|shand(?:y|ies)|hefeweizen|wei(?:ss|z)bier|witbier|k[oö]lsch|doppelbock|saison|lambic|brewskis?|tall ?boys?|malt liquor|strongbow|angry orchard|natty light|natural light|keystone light|peroni|beck'?s|amstel|sierra nevada|lagunitas|fat tire|shiner bock|estrella (?:galicia|damm|jalisco)|mahou|cruzcampo|twisted tea|four loko|mike'?s hard|smirnoff ice|hard (?:kombucha|teas?|soda)`,
    r`bubbly(?! (?:water|soda))|cr[eé]mant|asti|lambrusco|chianti|sangiovese|rioja|tempranillo|zinfandel|shiraz|syrah|bordeaux|beaujolais|chablis|sauternes|grenache|barolo|barbera|pinotage|viognier|gew[uü]rztraminer|ros[eé] wine|(?:glass|bottle|cup|pint)(?:es|s)? of (?:red|white|ros[eé]|port|bubbles)(?! (?:grape|cranberry|tea|juice|milk|label))|(?:tawny|ruby) port|mo[eë]t|veuve clicquot|dom p[eé]rignon|freixenet|yellow tail|franzia|sutter home|sparkling (?:ros[eé]|red|white)`,
    r`liqueurs?|grappa|armagnac|calvados|ouzo|rak[iı]|arak|sambuca|limoncello|amaretto|cointreau|triple sec|grand marnier|chartreuse|frangelico|cura[cç]ao|pimm'?s|baijiu|sh?ochu|umeshu|cacha[cç]a|everclear|hooch|rye whisk(?:e)?y|j[aä]ger(?:bombs?)?|courvoisier|maker'?s mark|wild turkey|bulleit|macallan|glenlivet|glenfiddich|laphroaig|lagavulin|dewar'?s|ballantine'?s|seagram'?s|casamigos|hornitos|tanqueray|bombay sapphire|beefeater|hendrick'?s|stolichnaya|stoli|ketel one|svedka|belvedere|disaronno|chambord|southern comfort|hibiki|yamazaki`,
    r`(?:frozen|strawberry|mango|lime|spicy|pitcher of) margaritas?|mai tais?|mint juleps?|highballs?(?! glass)|moscow mules?|bellinis?|kir royale|hot todd(?:y|ies)|glogg|wassail|irish coffees?|jack and coke|jell-?o shots?|spiked (?!tires?|shoes?|fever)\p{L}+|adult beverages?|nightcaps?|long islands?|gin[- ]?tonics?|(?:an|two|three) old[- ]fashioneds?|draft(?:s| beers?)`,
    r`(?<=(?<!\p{L})(?:did|doing|took|had|drank|downed|two|three|four|five|few|some|\d) )shots(?! of (?:espresso|coffee|insulin|water|juice|ginger|wheat ?grass|the|medicine|milk|ozempic)| (?:in|for|at|from) )|(?<=(?<!\p{L})(?:one|a) )shot of (?!espresso|coffee|insulin|water|juice|ginger|wheat ?grass|the|medicine|milk|ozempic|his|her|my)\p{L}+`,
    `${HAD}(?:manhattans?|cosmopolitans?|cosmos|porters?|bocks?|pilsen|white russians?|black russians?|screwdrivers?|palomas?|presidentes?|[aá]guilas?|bohemias?|indios?|san miguel|alhambras?|martell|malib[uú]|patr[oó]n|gordon'?s|suntory|h[aà] n[oộ]i|tr[uú]c b[aạ]ch)(?! (?:de (?!\\d)|\\p{L}+ (?:sc?hool|hotel)))${NO_ZERO}`,
  ].join("|"))],
  [LATIN, word([
    r`birras?|birritas?|cervez(?:ona|[oó]n)|chelitas?|litronas?|caguam[oó]n(?:es)?|botell[ií]n(?:es)?(?! de (?:agua|jugo|zumo))|kalimotxo|calimocho|rebujito|tintos? de verano|clericot|(?:una?|dos|tres) claras?(?! de| del)(?= (?:con|\d)|\s*[.,!?]|$)|c[oó]ctel(?:es|ito)?(?! (?:de (?:frutas?|camar)|sin alcohol|molotov))|sangr[ií]as? (?:de vino|con vino)|sangr[ií]as?(?! (?:sin|por))`,
    // "Caña" is a small beer, and it is sugar cane.
    `${HAD}(?:ca[nñ](?:as?|itas?)|tercios?|quintos?|pintas?)(?! (?:de (?!\\d|cerveza)|del |con agua))`, r`(?<=(?<!\p{L})(?:de|un|una|con|el|su|m[aá]s|solo|s[oó]lo|brind\p{L}+|copas?|botellas?|copitas?) )cava(?! (?:un|una|el|la|para))|cava(?= (?:brut|catal[aá]n|rosado))`,
    r`chupitos?|cubatas?|copazos?|carajillos?|caf[eé] irland[eé]s|orujo|pachar[aá]n|patxaran|queimada|grapa|cachaza|cocuy|singani|canelazo|raicilla|sotol|bacanora|charanda|tequilitas?|mezcalitos?|coquito|chicha (?:de jora|fermentada)|curado de \p{L}+|anisado|(?:copa|copita|trago) de an[ií]s|ribera del duero|albari[nñ]o|verdejo|(?:copas?|copitas?|botellas?|vasos?) de (?:tinto|blanco|rosado|jerez|oporto|vermú)|vermú|g[uü]isqu[ií]s?|espumos[oa]s?|espumantes?`,
    `${HAD}(?:tintos?|jerez|oporto|ron(?:es|cito)?)(?! de |\\p{L})`, r`(?<=(?<!\p{L})(?:una|otra) )cop(?:a|ita)(?! (?:de|del|con (?:agua|jugo|hielo)|menstrual))|(?<=(?<!\p{L})(?:un|otro) )trag(?:o|uito)(?! (?:de|del) )`,
  ].join("|"))],
  [LATIN, word([
    r`u[ýy]t[- ]?ki|c[oô][- ]?nh[aắ]c|s[aâ]m[- ]?(?:b|p)anh|c[oố]c[- ]?tai|cuốc lủi|quốc lủi|nước mắt quê hương|(?:ba )?xị đế|(?<=(?<!\p{L})(?:ml|ly|chén|chai|xị|cốc) )đế|(?<=(?<!\p{L})(?:nửa|một|hai|ba|mấy|vài|\d+) )xị(?! (?:nước|trà|sữa))|bia sệt`,
  ].join("|"))],
  [HANGUL, r`(?<![가-힣])(?:(?:과일|포도|매실|더덕|인삼|산삼|머루|복분자|오디|담금|담근|반주|약|뱀|독|찹쌀|쌀|해장|곡|벌)술|(?:인삼|산삼|더덕|오디|머루|국화|이강|문배|과하|담금|탁|곡|과실|전통|가양|약|백|홍|사과|벌꿀|배|유자|솔잎|구기자|안동소|백세|경주법|독|진달래|연태고량|공부가|독한|맥|화)주(?![가-힣]*(?:택|민|간|일|말|머니|사|문|세요|셨|신|의|차))|청주(?= ?(?:한|두|세|반|\d|병|잔|를|만|랑))|백화수복|산사춘|설중매|매화수|복분자(?= ?(?:\d|한|두))|마오타이|오량액|수정방)`],
  [HANGUL, r`(?<![가-힣])(?:치맥|피맥|양맥|흑맥|에일|페일 ?에일|라거|스타우트|필스너|필스너우르켈|아이피에이|호프(?= ?(?:한|두|\d|집))|오백 ?(?:한|두|세|네) ?잔|스파클링 ?와인|스파클링(?! ?워터)|프로세코|까바|모스카토|뱅쇼|상그리아|모히또|마티니|마르가리타|마가리타(?! ?피자)|피나 ?콜라다|진 ?토닉|잭 ?콕|럼 ?콕|깔루아|칼루아|베일리스|예거(?: ?밤|마이스터)?|코냑|꼬냑|압생트|리큐[르어]|버번|스카치(?! ?테이프)|싱글 ?몰트|츄하이|추하이|사와(?= ?(?:한|두|\d))|준마이|(?:진|럼)(?= ?(?:한|두|세) ?잔| ?\d+ ?(?:ml|밀리))|잎새주|순하리|자몽에이슬|청포도에이슬|이슬톡톡|이슬이|일품진로|(?:한라산|대선|시원|화요|청하|맥스|오비|크러시|블랑|버드)(?= ?(?:소주|맥주|\d+ ?(?:ml|밀리|도|병|캔)|(?:한|두|세|반) ?(?:병|잔|캔)))|칼스버그|크로넨버그|에델바이스|파울라너|코젤|산 ?미구엘|타이거(?= ?(?:맥주|\d|한|두))|싱하|비어라오)`],
  [HAN, r`花雕|陳紹|陈绍|紹興(?=[\d一兩两半幾几])|劍南春|剑南春|瀘州老窖|泸州老窖|竹葉青|竹叶青|燒刀子|烧刀子|白[乾干]兒?|大[麴曲](?!線|线)|獺祭|獭祭|[燒烧][酌酎]|精[釀酿]|(?:雪花|燕京|虎牌|時代|时代|生力|三得利)(?=啤|[\d一兩两幾几])|嘉士伯|健力士|喜力(?!拉)|威士卡|干邑|馬爹利|马爹利|拿破[崙仑](?=[\d一兩两])|朗姆|冧酒|特基拉|力[嬌娇]酒?|[氣气]泡酒|普羅賽克|莫[吉希]托|瑪格麗特(?=[\d一兩两調调])|馬[丁天]尼|马[丁天]尼|長島冰茶|长岛冰茶|自由古巴|血腥[瑪玛]麗|琴湯尼|琴通寧|琴[湯汤]力|高球(?=[\d一兩两])|嗨棒|沙瓦|百利甜|君度|水割|(?<=[喝飲饮]了?[點点]?)[白紅红啤]的|酒[釀酿]`],
  [CYRILLIC, word([
    r`сидр(?:а|у|ом|ы|чик\p{L}?)?|пивасик\p{L}?|пивишк\p{L}|эл(?:ь|я|ем)(?! (?:фаннинг))|стаут(?:а|ом)?|портер(?:а|ом)?|крафт(?:а|ов\p{L}+)|нефильтрованн\p{L}+|(?<=кружк\p{L} |бутылк\p{L} )(?:светлого|темного|тёмного|разливного)|винишк\p{L}|винчик\p{L}?|шампусик\p{L}?|игрист(?:ое|ого|ым)|просекко|(?<=бокал )кавы|брют(?:а|ом)?|херес(?:а|ом)?|мадер(?:а|ы|у)|крепл[её]н(?:ое|ого)|полусладк(?:ое|ого)|(?<=бокал\p{L}{0,2} |стакан\p{L}{0,2} |рюмк\p{L} |рюмочк\p{L} )(?:красного|белого|сухого|розового|красненького|беленького|беленькой)(?! (?:чая|сока|молока|борща|соуса|винограда))|портвешк?ок?\p{L}?`,
    r`водяр(?:а|ы|у)|беленьк(?:ая|ой|ую)(?= ?\d|\s*[.,!?]|$)|горилк(?:а|и|у|ой)|первач(?:а|ом)?|чач(?:а|и|у|ей)|грапп(?:а|ы|у)|ракий|раки[яию]|кальвадос(?:а|ом)?|арманьяк(?:а|ом)?|бурбон(?:а|ом)?|саке|соджу|сливянк(?:а|и|у)|сливовиц(?:а|ы|у)|вишн[её]вк(?:а|и|у)|рябиновк(?:а|и|у)|перцовк(?:а|и|у)|зубровк(?:а|и|у)|хреновух(?:а|и|у)|клюковк(?:а|и|у)|лимонч?елл[оа]|егермейстер\p{L}?|бейлиз|бейлис\p{L}?|аперол(?:ь|я)|браг(?:а|и|у)|бражк(?:а|и|у)|пунш(?:а|ем)?|грог(?:а|ом)?|сангри(?:я|и|ю)|спирт(?:а|ом)?(?! (?:для|на|протер))|портвейн\p{L}{0,2}|хеннесси|бакарди|чивас|джек дэниэ?лс?|джим бим|горячительн\p{L}+`,
    r`(?<!(?<!\p{L})(?:молочн|кислородн|фруктов|протеинов|белков|безалкогольн|овощн|ягодн)\p{L}{1,3} )коктейл(?:ь|я|ю|ем|и|ей|ьчик\p{L}?)(?! (?:из фруктов|без алкоголя))|мохито|маргарит(?:а|ы|у)(?= \d)|пина ?колад\p{L}|джин-?тоник\p{L}?`,
    // A glass that is only used for it, unless they say what was in it.
    r`(?:стоп(?:ка|ку|ки|кой|очк\p{L})|фужер(?:а|ов|чик\p{L}?)?|бокал(?:а|ов|ом|чик\p{L}?)?|чекушк\p{L}|чекушечк\p{L}|шкалик\p{L}?)(?! (?:с |из |для |от |моей |на |вин|пив|шамп|водк|конья|виск|ликёр|ликер|самогон|вод|сок|чая|молок|квас|морс|компот|лимонад|минерал|кефир|бума|книг|документ|газет|дров|бель|тарел))`,
    `${HAD}(?:скотч(?:а)?|бальзам(?:а|у)?|миллер(?:а)?|козел|козла|невское|невского|белуг(?:а|у|и)|абсолют(?:а)?)`,
  ].join("|"))],
]);
/** Words that only go with such a drink, and name none. They count when nothing else to drink is named: "we made a toast with apple juice", 건배하고 물 200ml. */
const TOAST = byScript([
  [LATIN, word([
    r`(?:made|make|making|raised|raise|gave|proposed|drank|drink|did|for|share\p{L}*) (?:a|the|one|another) (?:\p{L}+ )?toast(?! (?:with (?:butter|jam|eggs?|cheese|avocado|honey)|and (?:eggs?|jam|butter)))|toast(?:ed|ing) (?:to|with|him|her|them|the (?:bride|couple|new year))|raised (?:a|his|her|their|our|my) glass(?:es)?|clink(?:ed|ing) (?:our |their |his |her )?glasses|bottoms up|drank to (?:his|her|their|our|the|my) (?:health|memory|birthday)|happy hour|(?:at|from|in) the (?:pub|bar|tavern|brewery|winery|beer garden)|bar ?hopping|(?:got|gets|getting|is|was|were|so|very|half|still|too) drunk(?! by)|tipsy|hung[ -]?over|hangover|binge(?:d| drank| drinking)?`,
    r`brind(?:is|ar|[oóeé]|amos|aron|aba|aban|ando|ado)(?! (?:\p{L}+ )?(?:ayuda|apoyo|atenci|cuidad|servici|informaci))|borrach\p{L}+|emborrach\p{L}+|embriag\p{L}+|(?<!\p{L})ebri[oa]|resaca|bot[eé]ll[oó]n|(?:levant|alz)\p{L}+ (?:la|su|las|una) copas?|chin[- ]?ch[ií]n|se (?:ech[oó]|tom[oó]) un(?:as|os) cuant[ao]s`,
    r`c[aạ]n (?:ly|chén|cốc)|c[uụ]ng (?:ly|chén|cốc)|(?:nâng|nang) (?:ly|chén|cốc)|d?zô|(?:bị |quá |hơi )?say (?:rượu|xỉn|khướt|mèm|bí tỉ)|xỉn|lai rai|nhậu nhẹt|giải say`,
  ].join("|"))],
  [HANGUL, r`건배|원샷|음주|과음|폭음|만취|숙취|혼술|회식|(?<![가-힣])반주(?:로|를|삼아| ?(?:한|두))|(?<![가-힣])(?:취했|취해|취하|취한|취기)|얼큰하게|(?<![가-힣])(?:딱 ?)?한 ?잔 ?(?:했|하셨|하시|하고|하자|걸쳤|걸치|꺾|기울이)`],
  [HAN, r`[乾干]杯|[碰舉举]杯|小酌|對酌|对酌|獨酌|独酌|微醺|喝醉|醉了|宿醉|酩酊|應酬|应酬|續[攤摊]|不醉不|(?<=[喝飲饮]了?)[兩两幾几]盅`],
  [CYRILLIC, word(r`чокн\p{L}+|чокал\p{L}+|накат(?:ил\p{L}?|ить|им)|хлопну(?:л\p{L}?|ть)|тяпну(?:л\p{L}?|ть)|бухн?(?:ул\p{L}?|ал\p{L}?|ает|ать)|опохмел\p{L}+|похмель\p{L}+|напи(?:лся|лась|лись)|пьян(?:ый|ая|а|ые|ого|ым|ствова\p{L}+)?|выпивк\p{L}|за здоровье|(?:подня|под|за|произн)\p{L}* тост\p{L}*|(?:выпи|опрокину|махну)\p{L}* (?:по )?(?:сто|100|50|пятьдесят|двести|150) (?:грам\p{L}*|г)`)],
]);
/** Beer without alcohol. It is a drink like any other, until somebody asks whether it counts as beer. */
const FREE = new RegExp([
  word([
    r`(?:non-?alcoholic|alcohol[- ]free|(?:no|zero|0%)[- ]alcohol|dealcoholi[sz]ed|0[.,]0 ?%?|n\/a) (?:beers?|lagers?|wines?|drinks?|cocktails?|champagne|heineken|bud|ciders?|ginger beers?|sangria|mojitos?|gin|spritz)|(?:beers?|wines?|ciders?) (?:without alcohol|0[.,]0 ?%?)|mocktails?`, `(?:${BEERS}|coronas?) (?:0[.,]0|zero|cero)`,
    r`(?:cervezas?|vinos?|sidra|c[oó]ctel(?:es)?|champ[aá]n|cava|sangr[ií]a|mojitos?) (?:sin(?: alcohol)?(?! (?!alcohol)\p{L})|cero|0[.,]0 ?%?|0 ?%)`, r`(?:bia|r[uư][oợ]u)(?: \p{L}+)? (?:(?:không|ko|khong) (?:cồn|con|độ)|0 ?(?:độ|%|[.,]0 ?%?))`, r`безалкогольн\p{L}+(?: \p{L}+)?|(?:пив|вин)\p{L}{1,2} без алкоголя|нулевк\p{L}`,
  ].join("|")),
  r`(?:무|논|비) ?알(?:콜|코올)(?: ?(?:맥주|와인|칵테일|음료|막걸리|샴페인|하이볼|스파클링))?|제로 ?맥주|(?:카스|하이트|테라|클라우드|하이네켄|칭따오) ?(?:제로|0[.,]0)`,
  r`(?:海尼根|百威|[台臺]啤)? ?(?:0[.]0 ?%?)?(?:無|无|不含|零)酒精的?(?:啤酒|紅酒|红酒|葡萄酒|雞尾酒|鸡尾酒|飲料|饮料)?|(?:海尼根|百威) ?(?:0[.]0|零)`,
].join("|"), "giu");
/** Is it beer, then? "Does it count as alcohol?" */
const AS_ALCOHOL = /\b(?:counts?|considered|classed|same as|still|really) (?:as |an? |like |to be )*(?:alcohol\p{L}*|beer|wine|booze|drinking)|\bis (?:it|that|this) (?:an? )?(?:alcohol\p{L}*|beer)|cuenta como (?:alcohol|cerveza|vino|bebida alcoh)|es (?:alcohol|como cerveza)|술(?:로|이|인|에)|알(?:콜|코올)로|(?:算|當|当)(?:是|作|成)?有?[喝飲饮]?酒|(?:tính|coi|xem|kể) (?:là|như) (?:rượu|bia|có cồn)|(?:считается|это|как) (?:за |тоже |уже )?(?:алкогол|пив|спиртн)/iu;

/** Somebody asks whether it is all right. Then "no" and "not" deny nothing: "Can't he have a beer?" A can of beer asks nothing. */
const MAY_I = /(?<!(?<!\p{L})(?:an?|one|two|three|per|each|the|this|that|half|whole|\d+|ml|oz|of|beer|tin|small|big|large) )\bcan(?!\p{L})(?! of\b)|\b(?:could|may|might|ok|okay|alright|all right|allowed|safe|fine|puede\p{L}*|puedo|podemos|podr[ií]a\p{L}*|se vale|est[aá] bien)(?!\p{L})|(?:도|면) ?(?:되|돼|괜찮)|안 ?(?:되|돼)|가능|可以|能不能|能[喝飲饮吃]|可不可|行[嗎吗]|được không|có được|được uống|можно|разреш/iu;
/** The same, and whether it does harm: "is that a problem?", 괜찮아?, 會不會, "có sao không?". */
const IS_IT_BAD = /\b(?:should (?:i|we|he|she) (?:worry|be worried|call|stop|wait)|a problem|any problem|bad for|is (?:it|that|this) bad|hurt (?:me|him|her|anything)|harm\p{L}*|dangerous|interact\p{L}*|mix(?:es)? with|clash\p{L}*|affect\p{L}*|hac(?:e|er|en) da[nñ]o|problemas?|pasa algo|es malo|peligros\p{L}*|choca\p{L}*|afecta\p{L}*|me hace mal)(?!\p{L})|괜찮|문제 ?(?:없|있|되|될)|상관 ?없|해롭|위험|[會会]不[會会]|[沒没]有?(?:關係|关系|問題|问题)|要緊|要紧|好[嗎吗]|[衝冲]到|影響|影响|(?:sao|hại|ảnh hưởng|nguy hiểm)(?: gì)? (?:không|ko|hông|hok)|ничего(?=\s*[?!]|\s*$)|нормально|опасн|страшно|вредн|влияет|смеша|так можно/iu;
const asks = (/** @type {string} */ text) => MAY_I.test(text) || IS_IT_BAD.test(text);
/** They want to be told which, how many or when, and the lines say that. */
const WHICH = /\b(?:what|which|when|how many|how much|qu[eé]|cu[aá]l\p{L}*|cu[aá]nt\p{L}*|cu[aá]ndo)(?!\p{L})(?! (?:if|about|happens|should|do (?:i|we) do|now|hago|pasa|debo hacer))|무슨|어떤|뭐|뭘|몇|언제|什麼|什么|哪|幾|几[顆颗粒]|(?<!\p{L})(?:gì|nào|mấy|bao giờ|khi nào|какие|какую|какая|какой|сколько|когда|что (?:он|она|я|мне|ему|ей|пить|принимать|утром|вечером|на ночь))(?!\p{L})/iu;

// ---- what was not had ----------------------------------------------------------------------------

/** A word that denies what comes after it: "no wine", "without beer", "không uống rượu", без вина. */
const NO = /(?<!\p{L})(?:(?<!why |porqu[eé] |por qu[eé] )(?:no|not)|never|without|don'?t|didn'?t|doesn'?t|hasn'?t|haven'?t|hadn'?t|isn'?t|wasn'?t|instead of|rather than|quit|gave up|stopped|nunca|nada de|ning[uú]n[ao]?|cero|zero|sin|ni|nor|jam[aá]s|en (?:vez|lugar) de|dej[oóeé]|kh[oô]ng|ko|hông|hong|hok|ch[uư]a|đừng|kiêng|cữ|bỏ|thay vì|не|без|ни|вместо|бросил\p{L}?)(?!\p{L})/giu;
/** And what may stand between it and the drink. Anything else begins something new: "no water only two beers", "hasn't eaten yet and had a beer", "not much wine". */
const BETWEEN = new Set(("any a an one single drop drops sip sips glass bottle can cup shot of the his her my their our even have had has having drink drinks drank drunk drinking touch touched touching take took taken taking get getting like likes want wants wanted need really ever been be do does did allowed supposed should going to him himself for this anymore with strong cold red white light dark or nor buy today tonight yesterday feel feeling felt "
  + "he ha has hemos han había me se te le lo la el los las un una nada de ni o puede puedo debe debo quiere quiero gusta hay hubo con su mi algo alguna ningún ninguna ninguno gota trago copa vaso botella lata ya hoy ayer nunca jamás toma tomo tomó tomé tome tomar tomado tomamos tomaba tomando bebe bebo bebí bebió beber bebido probó probé probado probar tenido tengo tiene "
  + "uống uong hề có được dám thể đụng chạm vào giọt ngụm ly lon chai chút tí nào một cả gì hay hoặc nữa phải là thích bao giờ nên cho thấy bị còn "
  + "пил пила пили пить пью пьет пьёт пьем пьют выпил выпила выпили выпить выпивал выпивала употребляю употребляет употреблял употребляла трогал трогала было был была буду будет хочу хочет люблю любит может могу можно нужно надо или капли капельки глотка глоток грамма бокала рюмки стакана бутылки банки никакого никакой никаких какого даже уже совсем вообще сегодня вчера стал стала он она я мы у меня него нее неё").split(" "));
const JOINED = new Set(["and", "y", "e", "và", "и", "with"]);
/** In Chinese it stands close, and what may come between is short: 沒有喝過一口酒. "不小心喝了酒" is another matter. */
const NO_ZH = /(?:[沒没]有?|未|戒了?|從不|从不|代替|不|別|别)有?(?:再|能|可以|可|要|想|敢|愛|爱|喜歡|喜欢|會|会|准|許|许|應該|应该)?(?:喝|飲|饮|碰|沾)?(?:過|过|到)?(?:任何|什麼|什么|半|一)?[點点滴口杯瓶罐]?都?$/u;
/** 能不能, 要不要, 有沒有 ask. */
const OR_NOT = /([能要可會会想喝敢是愛爱])不\1|有[沒没]有/u;
/** And after it: 술은 안 마셨어요, 啤酒一口都沒喝, "алкоголь не пил". Not: "couldn't resist it", "not all of it", "was told not to". */
const NOT_AFTER = new RegExp([
  r`^[은는을를도이가]?(?: ?같은 ?(?:건|거|것)[은도]?)? ?(?:전혀 ?|절대 ?|아예 ?|오늘은? ?|어제는? ?|평소에? ?|원래 ?|요즘은? ?|(?:한|단 ?한) ?(?:방울|모금|잔|캔|병|입|번)도 ?|이제 ?)*(?:안(?! ?(?:세|셌|센|넣|쳤|치|넘|남))|못(?! ?(?:참|이기))|끊|없|말고|대신|(?:마시|드시|먹)지(?:는|도)? ?(?:않|못|마|말)|(?:마신|먹은|드신) ?적 ?(?:이 ?)?없)(?![가-힣 ]{0,10}(?:더니|려다|려고|게 ?했))`,
  r`^(?:하|거리)?지[는도]? ?않`,
  r`^(?:我|他|她|今天|昨天|一[口滴杯點点])?(?:都|也|就|完全|根本)?(?:[沒没]有?|不)[喝飲饮碰沾](?![完到夠够])`,
  r`^ (?:thì |con |tôi |em |mẹ |ba |bố |cũng |hôm nay |tuyệt đối )*(?:không|ko|chưa)(?: hề| có| bao giờ)? (?:uống|đụng|động|chạm)(?! (?:hết|xong|nổi|nhiều|quá))`,
  r`^,? (?:я |он |она |мы |вообще |совсем |сегодня |вчера |тоже |точно |никогда |уже )*(?:не (?:пи|пь|выпи|употребля|трога|бы|буд)\p{L}+(?! (?:много|больше|вс[её]))|нет(?!\p{L})|ни капли)`,
  r`^ (?:yo |[eé]l |ella |hoy |ayer |ya )*(?:no|nunca|jam[aá]s) (?:he |ha |hemos |han )?(?:tom|beb|prob)\p{L}+(?! (?:m[aá]s|mucho|tanto))`,
].map((one) => `(?:${one})`).join("|"), "u");
/** It lies behind them, or something else came in its place. Then a question in the same breath asks about the rest: 술은 안 마셨는데 물 마셔도 돼요? */
const WAS_NOT = /(?:didn'?t|hasn'?t|haven'?t|did not|has not|have not|instead of|rather than|without|(?<!\p{L})sin(?!\p{L})|en (?:vez|lugar) de|(?<!\p{L})no (?:me |se |te |nos )?(?:tom[oóeé]|beb[ií]|prob[oóeé]|h[ea] )\p{L}*|ch[uư]a|thay vì|(?<!\p{L})без(?!\p{L})|(?<!\p{L})не (?:вы)?пил\p{L}?|вместо|[沒没]|代替)/iu, WAS_NOT_AFTER = /^.{0,24}?(?:(?:안|못) ?(?:마[셨신]|드[셨신]|먹[었은])|지[는도]? ?(?:않았|못했)|없[었어]|끊었|말고|대신|[沒没]|не (?:вы)?пил|không uống)/u;

/** "He didn't have wine today": none was had, and an amount after it is of something else. "He doesn't like wine but he had 200 ml" and "술 끊었는데 오늘 300ml" deny nothing about today. */
const NONE_HAD = /^(?:no(?! (?:(?:me|se|te|le|les|nos) )?(?:gust|quier|suel|beb[eo](?!\p{L})|tom[aoe](?!\p{L})))|not (?:an?|one|any|even)|(?:didn'?t|did not|hasn'?t|has not|haven'?t|have not) (?:even |really )?(?:have|had|drink|drunk|touch\p{L}*|take|taken|get)|without|instead of|rather than|zero|cero|sin|ni|ning[uú]n[ao]?|nada de|en (?:vez|lugar) de|thay vì|ch[uư]a|kh[oô]ng có uống|не (?:вы)?пил\p{L}?|не был\p{L}|без|вместо|ни)(?!\p{L})/iu;
const NONE_HAD_AFTER = /^.{0,24}?(?:(?:안|못) ?(?:마[셨신]|드[셨신]|먹[었은])|지[는도]? ?(?:않았|못했)|없[었이]|말고|대신|[沒没][喝飲饮碰有]|не (?:вы)?пил|не был|no (?:tom[oóeé]|beb[ií])|ch[uư]a)/u;
/** Yesterday, or as a rule: then today is left open. */
const NOT_TODAY = /(?<!\p{L})(?:yesterday|last (?:night|week|month|year)|before|ever|usually|normally|ayer|anoche|antes|normalmente|hôm qua|tối qua|bình thường|вчера|раньше|обычно)(?!\p{L})|어제|그제|평소|원래|보통|전에는|昨天|昨晚|平常|平時|平时|通常|以前/iu;

/** Where one thing they had ends and the next begins. A comma between two digits is none. */
const APART = /(?<!\d)[,;]|[,;](?!\d)|[.!?](?=\s|$)|[。！？，、；\n]| (?:and|then|plus|with|y|e|con|m[aá]s|và|với|rồi|и|с|потом|плюс) |(?<=[가-힣])(?:이랑|랑|하고|과|와) |그리고|그 ?다음|[和跟配]|還有|还有|加上|然後|然后/giu;
/** Where one thought ends. "I had a liter of water, can I have a beer?" are two. */
const CLAUSE = /(?<!\d)[,;:]|[,;:](?!\d)|[.!?](?=\s|$)|[。！？，；\n]| (?:and|but|so|y|pero|entonces|và|mà|nhưng|vậy|и|а|но|так что) |(?<=[가-힣](?:는데|은데|인데|지만|고|고요|니까)) /giu;
/** The parts of a text between the cuts, as places in it. @param {string} text @param {RegExp} cut @returns {[number, number][]} */
function parts(text, cut) {
  /** @type {[number, number][]} */ const out = [];
  let from = 0;
  for (const { 0: { length }, index } of text.matchAll(cut)) { out.push([from, index]); from = index + length; }
  out.push([from, text.length]);
  const full = out.filter(([a, b]) => /[\p{L}\p{N}]/u.test(text.slice(a, b)));
  return full.length ? full : [[0, text.length]];
}

/** Do their words say that there was none of it? @param {string} text with straight marks @param {number} at @param {number} end @param {boolean} [sure] only when they say it of today */
function denied(text, at, end, sure = false) {
  const from = Math.max(...[".", "!", "?", "。", "！", "？", "\n"].map((c) => text.lastIndexOf(c, at - 1))) + 1, front = text.slice(at ? from : 0, at);
  let after = text.slice(end);
  // "맥주도 와인도 안 마셨어요", 啤酒紅酒都沒喝: the "no" stands behind the second drink and covers both.
  if (/^(?:도|나|이나|랑|이랑|하고|와|과|[和跟、])? ?[가-힣\p{Script=Han}]/u.test(after)) {
    const next = findAll(ALCOHOL, after.slice(0, 14))[0];
    if (next && /^(?:도|나|이나|랑|이랑|하고|와|과|[和跟、])? ?$/u.test(after.slice(0, next.index))) after = after.slice(next.index + next[0].length);
  }
  let past = false, none = false;
  const before = [...front.matchAll(NO)].some(({ 0: no, index }) => {
    const gap = front.slice(index + no.length);
    if (gap.length > 60 || /[^\p{L}\p{M}\p{N}\s'/-]/u.test(gap)) return false;
    // "No wine and beer": one "no" for both.
    const words = without(gap, ALCOHOL, "\u0001").toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}']+|\u0001/gu) ?? [];
    // "No, had a beer", typed without its comma.
    if (/^no$/i.test(no) && /^(?:(?:he|she|i|we|they) )?(?:had|has|have|drank|took|got|drinking)(?: |$)/.test(words.join(" "))) return false;
    const plain = words.every((one, i) => one === "\u0001" || BETWEEN.has(one) || (JOINED.has(one) && words[i - 1] === "\u0001"));
    if (plain && WAS_NOT.test(front.slice(index))) past = true;
    if (plain && NONE_HAD.test(front.slice(index))) none = true;
    return plain;
  });
  const close = front.slice(-14), zh = NO_ZH.test(close) && !OR_NOT.test(close), behind = NOT_AFTER.test(after);
  if (!before && !zh && !behind) return false;
  if (sure && (NOT_TODAY.test(text) || !(none || (zh && /[沒没未]|代替/.test(close)) || (behind && NONE_HAD_AFTER.test(after))))) return false;
  if ((zh && /[沒没未]|代替/.test(close)) || (behind && WAS_NOT_AFTER.test(after))) past = true;
  // "술은 안 되나요?" and "Can he not have a beer?" ask for it.
  const [a, b] = parts(text, CLAUSE).find(([a, b]) => a <= at && b >= at) ?? [0, text.length];
  return past || !MAY_I.test(text.slice(a, b));
}

// "None since lunch" and "none except one" leave part of today's drinking
// unaccounted for. A fresh affirmative verb also ends a previous denial.
const DRINK_WINDOW = /(?<!\p{L})(?:since|after|from) (?:this |my |our )?(?:breakfast|lunch|dinner|supper|noon|midday|brunch|morning|afternoon|evening)|(?<!\p{L})(?:desde|despu[eé]s de) (?:el |la |mi )?(?:desayuno|almuerzo|comida|cena|mediod[ií]a|mañana|tarde)|(?:아침|점심|저녁|오전|오후|정오)(?: ?식사)? ?(?:이후|부터|먹고|후로)|(?:早上|早餐|中午|午餐|午飯|下午|晚飯|晚餐)(?:以|之|過)?[後后起]|(?<!\p{L})(?:từ|sau) (?:bữa |lúc )?(?:sáng|trưa|chiều|tối)|(?<!\p{L})(?:с|после|начиная с) (?:самого )?(?:утра|завтрака|обеда|полудня|ужина|вечера)(?!\p{L})/iu;
const DRINK_EXCEPTION = /(?<!\p{L})(?:except|apart from|other than|unless|save for|just (?:one|a single)|only (?:one|a single)|salvo|excepto|menos (?:un[ao]?|\d)|s[oó]lo un[ao]?|trừ (?:một|lúc|khi|hôm|lon|ly)|chỉ (?:một|có một|uống một)|кроме|за исключением|только одн\p{L}*)(?!\p{L})|빼고|제외하고|[한두] ?(?:잔|캔|병)만|除了|除外|只有?[喝飲饮]了?一[杯罐瓶口]/iu;
const NEW_DRINK = /(?<!\p{L})(?:and|but|y|pero|và|nhưng|и|но|а) (?:he |she |i |we |se |он |она |я )?(?:had|drank|ordered|took|bought|tom[oóeé]|beb[ií]|bebi[oó]|uống|пил[аи]?|выпил[аи]?)(?: (?:a|an|one|some|una?|một|ly|lon|стакан|бокал|рюмку)){0,3} $/iu;
const DRINK_CLOCK = /(?<!\p{L})(?:since|from|after|desde (?:la|las)|từ|sau|с|после) (?:[01]?\d|2[0-3])(?::[0-5]\d| ?(?:[ap][.]?m|giờ|час\p{L}*|h))(?![\p{L}\d])|(?:\d{1,2}|한|두|세|네|다섯|여섯) ?시 ?(?:이후|부터|후로)|[一二兩三四五六七八九十\d]{1,2}[點点]半?(?:以|之)?[後后起]/iu;
/** @param {string} text @param {number} at @param {number} end */
function partialDenial(text, at, end) {
  const left = text.slice(Math.max(0, at - 64), at).split(/[.!?;。？！；\n]/).at(-1) ?? "";
  const right = text.slice(end, end + 64).split(/[.!?;。？！；\n]/)[0];
  if (NEW_DRINK.test(left) && left.search(NO) >= 0) return true;
  const near = left + text.slice(at, end) + right;
  if (!(DRINK_WINDOW.test(near) || DRINK_CLOCK.test(near) || DRINK_EXCEPTION.test(near))) return false;
  return near.search(NO) >= 0 || /안 ?(?:마|먹|드)|마시지 ?않|[沒没未不][有再就過过]*[喝飲饮]|не (?:вы)?пи/iu.test(near);
}

/** The words for a drink with alcohol that they had or want, and where each stands. @param {string} text @param {boolean} [sure] leave out only what they say was not had today, and not what they do not like @returns {[number, number][]} */
export function alcoholIn(text, sure = false) {
  text = straight(text);
  /** @type {[number, number][]} */ const all = [];
  // Beer without alcohol is asked about as if it were beer: "that does not count as drinking, does it?"
  if (text.search(FREE) >= 0) {
    const thoughts = parts(text, CLAUSE).map(([a, b]) => text.slice(a, b));
    if (AS_ALCOHOL.test(text) || thoughts.some((one, i) => MAY_I.test(one) && (one.search(FREE) >= 0 || (i > 0 && thoughts[i - 1].search(FREE) >= 0 && !other(one))))) for (const { 0: { length }, index } of text.matchAll(FREE)) all.push([index, index + length]);
  }
  // "Alcohol-free cider" holds the word cider. And a toast is drunk with wine, unless they say with what.
  const free = [...text.matchAll(FREE)].map(({ 0: { length }, index }) => [index, index + length]), toasts = findAll(TOAST, text);
  // "рюмку водки" is one thing.
  for (const { 0: { length }, index } of [...findAll(ALCOHOL, text), ...(toasts.length && !other(text) ? toasts : [])].sort((a, b) => a.index - b.index)) {
    if ([...all, ...free].some(([at, end]) => at < index + length && end > index)) continue;
    const last = all.findLast(([, end]) => end <= index);
    if (last && text.slice(last[1], index) === " ") last[1] = index + length; else all.push([index, index + length]);
  }
  return all.filter(([at, end]) => !denied(text, at, end, sure) || partialDenial(text, at, end)).sort((a, b) => a[0] - b[0]);
}

const WATER = /\bwater\b|\bagua\b|(?<![가-힣])(?:생수|냉수|물)(?=[ 은을만이도,.\d]|$)|水|\bnuoc\b|(?<![а-я])вод[аыуе](?![а-я])/;
const WATERS = /(?<!\p{L})(?:water|agua|nước(?: lọc| suối)?|nuoc|вод[аыу])(?!\p{L})|(?<![가-힣])(?:생수|냉수|물)(?=[ 은을만이도]|$)|(?:白開|白开|開|开)?水/giu;
/** Does this piece name something else to drink? Water that they had none of is nothing. @param {string} piece */
function other(piece) {
  piece = straight(piece);
  const dry = piece.replace(WATERS, (water, /** @type {number} */ at) => (denied(piece, at, at + water.length) || /[藥药]$/.test(piece.slice(0, at)) ? " " : water)), { f } = plain(without(dry.replace(FREE, " tea "), ALCOHOL, " "));
  return WATER.test(f) || f.search(DRINKS) >= 0;
}
/** "It was red wine", "맥주였어요": it says what the amount before it was, and is not one thing more. */
const IT_WAS = /^\s*(?:(?:and |y |и )?(?:it|that|they|those|all|both)(?: of (?:it|them))? (?:was|were|is|are)|it's|that's|just|only|mostly|era|eran|fue|fueron|todo|todas|pura|это|было|là|toàn|(?:都|全)?是)(?![\p{Script=Latin}\p{Script=Cyrillic}])|이었|였|이에요|예요|이야|입니다|이고/iu;
const ONE_MORE = /(?<!\p{L})(?:an?|one|two|three|four|some|una?|unas|unos|dos|tres|một|hai|ba|один|одну|одна|два|две|три|ещё|еще|another|\d+)(?!\p{L})|(?:한|두|세|네) ?(?:잔|병|캔)|[一二兩两三半\d][杯瓶罐口]/iu;

/**
 * The wine in a question to a sheet that has a line about drinks. words: how they said it, with its amount. only: nothing else was counted.
 * before: the question before this one, when this one only adds a number to it: "Can I have wine?" "Just 150 ml."
 * @param {string} text @param {Sheet} sheet @param {Date} now @param {string | null} [before]
 */
function wineIn(text, sheet, now, before = null) {
  if (!sheet.lines.some((l) => l.what === "drinks" || l.id === "no-alcohol")) return null;
  // "He doesn't like wine but he had 200 ml": nothing else is named that the 200 ml could be of.
  const had = alcoholIn(text), alone = !had.length && !other(text), maybe = alone ? alcoholIn(text, true) : [], here = had.length ? had : maybe, asked = !here.length && before && alone ? alcoholIn(before, true) : [];
  if (!here.length && !asked.length) return null;
  // Both messages as one text, and every place as a place in it.
  const said = before ? [before, text] : [text], whole = straight(said.join("\n")), start = whole.length - text.length, found = here.length ? here.map(([a, b]) => [a + start, b + start]) : asked;
  // What was counted, as places in what they typed, and the pieces of the sentence that each amount and each wine stands in.
  const counted = sheet.lines.some((l) => l.what === "drinks") ? countedWords(sheet, "drinks", { said, now }).flatMap((one) => { const place = standsAt(one, said[one.turn]), move = one.turn === said.length - 1 ? start : 0; return place ? [[place[0] + move, place[1] + move]] : []; }) : [];
  if (maybe.length && !counted.length) return null;
  const pieces = parts(whole, APART), pieceAt = (/** @type {number} */ at) => pieces.findLastIndex(([from]) => from <= at), piece = (/** @type {number} */ i) => whole.slice(...pieces[i]);
  const holds = pieces.map((_, i) => found.some(([at]) => pieceAt(at) === i)), others = pieces.map((_, i) => other(piece(i)));
  /** Is this amount wine, as far as anybody can tell? @param {number} at */
  const ofIt = (at) => {
    const i = pieceAt(at);
    if (holds[i]) return true;
    if (others[i]) return false;
    // "He had 2 glasses. It was red wine": the next piece says what the amount was.
    const next = holds.findIndex((is, k) => is && k > i), near = holds.findLastIndex((is, k) => k < i && (is || others[k]));
    if (next === i + 1 && (IT_WAS.test(piece(next)) || !ONE_MORE.test(piece(next)))) return true;
    // "Two beers today, 330 ml each": the second piece names nothing, and it is still the beer.
    if (near >= 0) return holds[near];
    return next >= 0 && !others.slice(i, next).some(Boolean);
  };
  const only = counted.length ? counted.every(([at]) => ofIt(at)) : !other(whole.slice(here.length ? start : 0));
  // "a glass of wine", 와인 한 잔: the amount belongs to the quotation when it stands beside it.
  const [at, end] = found[0], [from, to] = partialDenial(whole, at, end) ? [at, end] : counted.find(([a, b]) => pieceAt(a) === pieceAt(at) && (a > end ? whole.slice(end, a) : whole.slice(b, at)).length <= 4) ?? [at, end];
  // When the wine is all they typed, it is no quotation of a part, and it is still what the sheet does not speak of.
  // The container can be the only clue for a short name. Keep the original
  // context when matching and require the drink to have survived denial.
  const caution = found.some(([a, b]) => partialDenial(whole, a, b)) ||
    [...whole.matchAll(UNFAMILIAR_DRINK)].some((m) => found.some(([a, b]) => a <= m.index && m.index < b));
  return { only, caution, words: quote(whole.slice(Math.min(at, from), Math.max(end, to)), said) ?? quote(whole.slice(at, end), said) ?? said.join("\n").slice(at, end) };
}

// ---- signs of danger -------------------------------------------------------------------------------

/** The signs that a line for emergencies can name, in the words people have for them. @type {Record<string, RegExp>} */
const SIGNS = {
  "chest-pain": new RegExp([
    word(r`chest (?:does|did)(?:n't| not) (?:really )?(?:hurt|ache|feel)|(?:chest|heart) (?:is |was |really |still )*(?:pains?|hurts?|hurting|ach(?:e|es|ing)|pressure|tight\p{L}*|discomfort|feels? (?:tight|heavy|funny))|(?:pains?|pressure|tight\p{L}*|ache|squeez\p{L}+|crushing|burning)[^.?!]{0,20} (?:chest|breastbone)`),
    word(r`(?:dolor\p{L}*|opresi[oó]n|presi[oó]n|punzad\p{L}+|ardor|duel\p{L}*|apriet\p{L}*|oprim\p{L}*)[^.?!]{0,30} pecho|pecho[^.?!]{0,16} (?:duel|dol|apriet|oprim)\p{L}*`),
    r`(?<![가-힣])가슴[^.?!]{0,8}?(?:아프|아파|아픈|아팠|통증|답답|조이|조여|조임|쥐어|뻐근|눌리|짓누)|흉통|胸[口部腔]?[^，。？！,.?!不沒没]{0,4}?[痛悶闷疼緊紧壓压]|胸[口部腔]?(?:都|並|并|也|完全)?不(?:太|會|会|再)?[痛悶闷疼]|心[絞绞]痛`,
    word(r`(?:đau|tức|nặng|thắt|nhói|dau|tuc)[^.?!]{0,8} (?:ngực|nguc)|ngực(?: (?!nhưng|mà|và)\p{L}+){0,3} (?:đau|tức|nặng|nhói)(?! (?:đầu|chân|lưng|bụng|gối|răng|tay|họng|vai|mắt))`),
    word(r`(?:бол(?:ит|ь|и|ела|ело)|дав(?:ит|ило|ящ\p{L}+)|жм[её]т|жжет|жжёт|сжимает|колет|тяжесть)[^.?!]{0,14} груд(?:ь|и|ью|ной)|груд(?:ь|и|ью)(?:(?! но )[^.?!]){0,14} (?:бол(?:ит|ь|и|ела|ело)|дав(?:ит|ило)|жм[её]т|жжет|жжёт|сжимает|колет)|за грудиной`),
  ].join("|"), "giu"),
  "trouble-breathing": new RegExp([
    word(r`(?:trouble|difficult\p{L}*|hard|problems?|struggl\p{L}+|can'?t|cannot|unable|short(?:ness)?(?: of)?|out of|gasping|labou?red)[^.?!]{0,16} breath\p{L}*|(?:short(?:ness)? of|out of) breath|breathing (?:is )?(?:hard|heavy|problems?|trouble|difficult\p{L}*)|breathless\p{L}*|gasping|wheez\p{L}+|(?:chest|breath(?:ing)?|lungs?)(?: \p{L}+){0,2} (?:whistl|rattl|crackl)\p{L}*|(?:whistl|rattl)\p{L}* (?:when|as|while) (?:\p{L}+ )?breath\p{L}*`),
    word(r`falt(?:a|aba|[oó]) (?:de |el |de el |un poco el )?(?:aire|aliento)|(?:dificultad\p{L}*|trabajo|cuesta|no pued\p{L}*|no pod[ií]a\p{L}*|problemas?)[^.?!]{0,16} respirar\p{L}*|respir\p{L}+ (?:mal|con dificultad)|sin aliento|(?:me|se|le) (?:ahog|asfixi|sofoc)\p{L}+|sibilanci\p{L}*|(?:le |me )?(?:silb|chifl)\p{L}* (?:el |los )?(?:pecho|pulmon\p{L}*)|(?:pecho|respira\p{L}*)(?: \p{L}+){0,2} (?:silb|chifl)\p{L}*`),
    r`숨(?:이|도|은)? ?안 ?(?:차|찬|찼|가쁘|가빴)|숨(?:이|을|도|만|은)? ?(?:너무 |자꾸 |좀 |많이 |더 )?(?:차|찬|찼|막히|막혀|가쁘|가빠|가빴|(?:잘 ?)?[못안] ?쉬|쉬기 ?(?:가 ?)?(?:힘|어려|곤란))|호흡 ?(?:곤란|이 ?(?:힘|어렵|가쁘))|[쌕색]{2}|쌕쌕|그[렁르]렁|가르랑|천명음|喘(?!息藥|息药)|哮鳴|哮鸣|(?:咻咻|嘶嘶|呼嚕呼嚕)(?:聲|声|叫|的)?|呼吸(?:困難|困难|急促|不過來|不过来|不順|不顺)|吸不到[氣气]|上[氣气]不接下[氣气]`,
    word(r`khó thở|kho tho|không (?:thể )?thở (?:được|nổi)|thở (?:không (?:nổi|được|ra hơi)|khó|dốc|gấp|hổn hển|rít|khò khè|khè khè)|khò khè|hụt hơi|ngộp thở|nghẹt thở|(?:тяжело|трудно|нечем|сложно|не (?:могу|может|мог|могла))[^.?!]{0,10} дыша\p{L}*|дыша\p{L}* (?:тяжело|трудно|нечем|не)|хрип(?:ит|ел[аи]?|ы|ов|ами|ят|еть)?|(?:в груди |дыхание |грудь )(?:\p{L}+ )?(?:свист|хрип|клоко)\p{L}*|(?:свист|клоко)\p{L}* (?:в груди|при дыхании|в легких|в лёгких)|одышк\p{L}*|задыха\p{L}*|не хватает воздуха|воздуха не хватает`),
  ].join("|"), "giu"),
  fainting: new RegExp([
    word(r`faint(?:ed|ing|s)?(?! (?:smell|line|odor|taste|print|sound|light))|pass(?:ed|es|ing)? out(?! (?:the|of|some|candy|flyers|snacks))|black(?:ed|ing)? out|lost consciousness|unconscious|collapsed|desmay\p{L}*|perd\p{L}+ (?:el conocimiento|la conciencia)|inconsciente|se me (?:fue|nubl[oó]) la vista`),
    r`기절|실신|쓰러(?:졌|지|질|짐|져)|의식[을이]? ?(?:잃|없)|정신[을이]? ?잃|눈 ?앞이 ?(?:캄캄|깜깜|하얘|까매)|昏倒|[暈晕]倒|昏迷|[昏暈晕][過过]去|失去意[識识]|眼前(?:一|發|发)?黑|不省人事`,
    word(r`ngất(?: xỉu)?|xỉu|bất tỉnh|xây xẩm|tối sầm|обморок\p{L}*|(?:по)?теря(?:л|ла|ли|ть|ет) созна\p{L}*|без сознания|в глазах (?:по)?темне\p{L}*|темнеет в глазах`),
  ].join("|"), "giu"),
  "smell-gas": new RegExp([word(r`(?:smell\p{L}*|smelt|stinks?|reeks?)[^.?!]{0,20} gas|gas (?:smell|odou?r|leak)|(?:huele|olor|oler|fuga)[^.?!]{0,8} gas|mùi (?:khí )?ga|(?:пахнет|запах|воняет|утечка) газ\p{L}*|газом (?:пахнет|воняет)`), r`가스 ?(?:냄새|새)|(?:瓦斯|煤氣|煤气|天然氣)(?:味|外洩|漏)|(?:聞|闻)到(?:瓦斯|煤氣)`].join("|"), "giu"),
};
// People often describe what happened instead of naming a symptom. Keep these matches
// separate so "no" before one story cannot swallow a sign we already heard later on.
/** @type {Record<string, RegExp>} */
const DESCRIBED = {
  "chest-pain": new RegExp([
    word(r`(?:weight|rock|stone|brick|elephant|something heavy|someone sitting) (?:sitting |pressing |down )?(?:on|in|across) (?:my|his|her|the) chest|(?:clutch|grab|hold|grip)\p{L}* (?:at )?(?:my|his|her|the) chest|chest (?:is |was |feels? |felt |being |like |it'?s |getting |really |very )*(?:squeez\p{L}*|crush\p{L}*|heavy|burn\p{L}*|constrict\p{L}*|tight\p{L}*)`),
    word(r`(?:agarr|apret|estruj|pes|cerr|oprim|comprim|quem|ard)\p{L}* (?:fuerte )?(?:el |mi |su )?pecho|(?:peso|losa|piedra) (?:en|sobre) (?:el |mi |su )?pecho|pecho (?:se |me |le |lo |muy |como |si |est[aá] |siente )*(?:apret|cierr|estruj|pes|comprim|ard)\p{L}*`),
    r`(?<![가-힣])가슴(?!살|둘레|팍에 ?글)[^.,?!]{0,12}?(?:조인|조여|조였|조일|죄[어는인듯]|옥죄|쥐어짜|쪼이|쪼여|쪼인|무겁|무거워|눌[려린]|압박|뻐근|찌르|뻐개)|胸[口部腔]?[^。.，,？！?!]{0,9}?(?:[擠挤夾夹絞绞壓压]住|像[被有]|勒[緊紧]|[縮缩]起|重物|大石|石頭|石头|刺痛|[揪絞绞]著)`,
    word(r`(?:bóp|siết|đè|ép|buốt)(?: \p{L}+){0,2} (?:ngực|lồng ngực)|ngực(?: (?:như|bị|cứ|ai|có|rất|lại)){0,4} (?:bóp|nghẹt|siết|đè|ép|thắt|buốt|nhói)`),
    word(r`(?:сжало|сжал[аи]сь|сдав\p{L}+|сжим\p{L}+|стиснул\p{L}*|придавил\p{L}*|зажал\p{L}*|жжение|плита|камень|груз|тяжело|печ[её]т)(?: в| на| за)? груд(?:ь|и|ью|ную клетку|иной)|груд(?:ь|и|ью) (?:как |будто |словно |сильно |всё |все )*(?:сжал\p{L}*|сдав\p{L}+|сжим\p{L}+|стиснул\p{L}*|камень|плита|тяжело|жжение|печ[её]т)`),
  ].join("|"), "giu"),
  "trouble-breathing": new RegExp([
    word(r`(?:can'?t|cannot|couldn'?t|could not|unable to|struggling to|hard to|struggles? to) (?:seem to )?(?:get|draw|take|pull|suck) (?:in )?(?:enough |any |much |a full |a deep )?(?:air|breath)|(?:starved|hungry|fighting|gasping) for air|(?:air|breath) (?:won't|doesn't|will not) (?:go|come) in|(?:can't|cannot) inhale`),
    word(r`(?:no (?:pued\p{L}*|pod[ií]\p{L}*|logr\p{L}*|consig\p{L}*|alcanz\p{L}*)|cuesta|dif[ií]cil|lucha por) (?:agarrar|tomar|coger|jalar|aspirar|inhalar|meter|conseguir|recuperar) (?:el |suficiente )?(?:aire|aliento)|no (?:me |le |se )?(?:entra|llega|alcanza) (?:el )?aire|se qued\p{L}* sin aire|respira a duras penas`),
    r`숨(?:이|을|도|은)? ?(?:잘 ?|제대로 ?|거의 ?|너무 ?|자꾸 ?)*(?:안 ?쉬[어여]|쉬어지지 ?않|쉬기[가도]? ?버거|들이[마쉬][^.,?!]{0,6}[못안]|넘어갈|막[힌힐혔]|가쁜|가쁨)|공기가 ?안 ?들어|호흡이 ?가빠|[吸呼](?:不[進进到上來来]|不到|不了|不上來)(?:去|來|来)?(?:空)?[氣气]|[氣气](?:不[夠够]|吸不[進进]|接不上)|透不[過过][氣气]|缺氧`,
    word(r`(?:hít|thở|lấy hơi) (?:vào )?(?:không|chẳng|chưa) (?:được|đủ|nổi|ra)(?: không khí| hơi)?|không (?:thể )?(?:hít|lấy) (?:đủ )?(?:hơi|không khí)|thiếu (?:hơi|không khí)|thở (?:rất |quá )?(?:mệt|nặng nhọc|khò khè)`),
    word(r`(?:не (?:получается|уда[её]тся|может|могу|мог\p{L}*)|трудно|тяжело|невозможно) (?:нормально |глубоко |полной грудью )?(?:вдохнуть|выдохнуть|надышаться|дышать|сделать вдох)|(?:мало|не хватает|не хватало|недоста[её]т) воздуха|воздух\p{L}* (?:мало|не хватал\p{L}*|не поступает)|лов\p{L}+ воздух ртом|не могу отдышаться`),
  ].join("|"), "giu"),
  fainting: new RegExp([
    // Seeing a black label or a screen going dark is not losing one's sight.
    word(r`(?:saw|see|seeing|sees) (?:only |all )?black(?= *[,.!?;]|$| (?:when|as|after|on|upon|then|and|for|just|standing|getting|again|when|before))|(?:everything|it all|(?:my |his |her )?(?:vision|sight)|the room|the world) (?:suddenly |just |briefly )?(?:went|goes|turned|turns|got|gets|faded to) (?:all |completely |pitch[- ]?)?(?:black|dark|blank|dim)|(?:lost|losing) (?:my |his |her )?(?:senses|consciousness)|(?:almost|nearly|about to|might|going to) (?:collapse\p{L}*|keel\p{L}* over|fall|fell|go down|black out)|(?:felt|feels?|got|getting|became|was|is) (?:very |so |really |suddenly )?(?:dizzy|light[- ]?headed|woozy)|(?:had|having) a blackout`),
    word(r`(?:vi|vio|ve|veo|ve[ií]a|vieron) (?:todo |todo de |de pronto )?(?:negro|oscuro)|se (?:me |le )?(?:puso|hizo|qued[oó]) (?:todo (?:negro|oscuro)|la vista (?:negra|oscura))|(?:se (?:me |le )?)?(?:qued\p{L}*|estuv\p{L}*|cay[oó]) sin (?:conocimiento|consc?iencia|sentido)|(?:se )?(?:desvaneci\p{L}+|desplom\p{L}+)|(?:casi|por poco) (?:me |se )?(?:caigo|cae|cay[oó]|ca[ií]|desplom\p{L}*)|(?:se (?:me |le )?)?(?:oscureci[oó]|nubl[oó]) (?:la vista|todo)`),
    r`눈 ?앞(?:이|에|가|은)? ?(?:갑자기 ?|순간 ?|다 ?|온통 ?|잠깐 ?|새)*(?:까맣|까매|캄캄|깜깜|컴컴|어두워|어두[웠워]|흐려|하얘|검게|아득)|(?:의식|정신)[을이가]? ?(?:잠깐 ?|순간 ?|아찔하게 ?)*(?:잃|놓[았을쳤]|나갔|가물|아득|끊[겼어]|희미)|휘청|핑 ?돌|어지러[워웠]|어지럽|眼前(?:突然|[剛刚]才|一下子?|一片|一陣|一阵|整[個个]|全[都部]?|[發发變变]|都|就|[暫暂]時|一){0,5}(?:[漆烏乌]?黑|[暗花]|看不[見见到])|失去(?:了)?(?:知[覺觉]|意[識识])|[暈晕]厥|[暈晕]了[過过]去|差[點点][兒儿]?(?:就|要)?(?:倒下|摔倒|[暈晕昏])`,
    word(r`(?:thấy|nhìn|mắt|trước mắt|tự nhiên) (?:toàn |bỗng |tối )?đen(?: sì| kịt| cả mắt| thui| ngòm)?|(?:hoa|mờ|tối|choáng) mắt|choáng(?: váng)?|chóng mặt|suýt (?:ngã|té|gục)|mất (?:ý thức|tri giác)|lịm (?:đi|người)`),
    word(r`(?:в глазах|перед глазами) (?:вдруг |сразу |вс[её] )*(?:(?:по)?темне\p{L}*|стало темно|потемнело|почернел\p{L}*)|(?:потемнел\p{L}*|темне\p{L}*|почернел\p{L}*|стало темно) (?:в глазах|перед глазами)|(?:чуть не|едва не|почти) (?:упал\p{L}*|пада\p{L}*|свалил\p{L}*|отключил\p{L}*|потерял\p{L}* сознание)|(?:отключил(?:ся|ась)|вырубил(?:ся|ась))(?= на (?:миг|минут|секунд))|предобморочн\p{L}*|(?:за)?кружил\p{L}* голова|голова (?:за)?круж\p{L}*`),
  ].join("|"), "giu"),
};
// A symptom can start, continue or come and go. Match the body part and the
// sensation in the same breath without borrowing a pain from another body part.
const PAIN = r`(?:ache[sd]?|aching|hurt(?:s|ing)?|sore(?:ness)?|tight(?:er|ening|ness)?|heavy|burn(?:s|ing)?|painful|stinging|throbbing|cramping|pounding)`;
const ASPECT = r`(?: (?:is|was|has|have|had|been|still|keeps?|kept|getting|got|started|starts?|began|begins?|to|feels?|felt|really|so|very|just|always|now|suddenly|constantly|quite|a bit|kind of|more|again|badly|also)){0,6}`;
const RUSSIAN_PAIN = r`(?:жгл[оаи]|жжет|жжёт|жгуч\p{L}*|печ[её]т|пекло|щем\p{L}*|защем\p{L}*|прихват\p{L}*|сдавил\p{L}*|сжима\p{L}*|сжало|заболел\p{L}*|покалыва\p{L}*|резанул\p{L}*|тяжесть|камень|плита|ноет|ныло)`;
/** @type {Record<string, RegExp>} */
const SYMPTOMS = {
  "chest-pain": new RegExp([
    word(r`(?:chest|heart|breastbone)${ASPECT} ${PAIN}|(?:heaviness|soreness|burning|ache|aching|tightness|pressure|weight|pain|pinching|squeezing) (?:right |deep )?(?:in|on|across|around|over|behind) (?:the |my |his |her )?(?:chest|heart|breastbone)`),
    word(r`(?:doliendo|dolido|apretando|cerrando|ardiendo|pesando|punzando)(?: \p{L}+){0,3} (?:pecho|coraz[oó]n)|(?:pecho|coraz[oó]n) (?:se |est[aá] |muy |bien |le |me |sigue |como |algo |un poco )*(?:apretad|cerrad|dolorid|oprimid|apretand|duel|doliend|arde|pesa)\p{L}*`),
    r`(?:가슴(?!살|둘레)|심장|명치)[^.,!?。]{0,16}?(?:쑤[셔시셨]|쓰[리려렸]|따끔|뻐근|찌릿|찌르|무거[워웠]|얹[힌혀혔]|누르는|눌린|누르듯|옥죄|조인|쥐어짜|답답|아프|아파|아팠|통증)|(?:胸[口部腔]?|心口|心臟|心脏)(?:從|从|早上|中午|昨晚|剛才|刚才|[一早今晨晚下午天起直來来都在持續续還还越變变很又有點点就好著着]|開始|开始|覺得|觉得){0,14}[痛疼悶闷緊紧]|(?:心口|胸口)(?:像|好像|好似|有|被)[^，。,.?!]{0,8}[壓压勒堵悶闷]`,
    word(r`(?:ngực|lồng ngực|tim)(?: (?:ông|bà|mẹ|bố|tôi|ấy|cứ|vẫn|đang|bị|như|rất|rồi|đột nhiên)){0,5} (?:đau|nhói|tức|nặng|bóp|siết|thắt|ép|buốt|rát)|(?:đau|nhói|tức|thắt|bóp|siết) (?:vùng |ở |trong )?(?:tim|ngực)`),
    word(r`(?:сердц[еау]|груд(?:ь|и|ью)|грудиной)(?: (?:сильно|вдруг|прямо|словно|будто|как|снова|опять|все|всё|немного|так)){0,3} ${RUSSIAN_PAIN}|${RUSSIAN_PAIN} (?:в |за |на )?(?:груд(?:ь|и|ью)|грудиной|сердц[еау])`),
  ].join("|"), "giu"),
  "trouble-breathing": new RegExp([
    word(r`winded|(?:getting|got|gets|get) out of breath|breathing${ASPECT} (?:rough|ragged|labou?red|shallow|strained|uneven|hard|fast|difficult|worse)|(?:barely|hardly) (?:breathe|breathing)|(?:fighting|struggling) for (?:each |every )?breath`),
    word(r`(?:me|se|le) (?:agit\p{L}*|sofoc\p{L}*|ahog\p{L}*) (?:con|al|sin|hasta|subiendo|caminando)|respir\p{L}* (?:con esfuerzo|a duras penas|agitad\p{L}*|entrecortad\p{L}*)|apenas (?:pued\p{L}* )?respir\p{L}*`),
    r`헐떡|헉헉|숨(?:을|이|도|은)? ?(?:쉬는|쉬기가?|쉬기엔|쉬고|쉬려니|쉬기가요)(?: ?(?:게|것[이도은]?|거[도는]?))? ?(?:너무 ?|많이 ?|좀 ?|점점 ?|더 ?|참 ?)*(?:힘|어려|어렵|버거|불편|곤란)|숨(?:이|도|은)? ?(?:가쁜|차오|턱턱|턱 ?막)|호흡이? ?(?:거칠|가빠|가쁜)|透不[過过][氣气]|呼吸(?:很|好|有點|有点|變得|变得)?(?:吃力|費力|费力|急|不暢|不畅|辛苦)|[吸呼]不[到進进]去?空?[氣气]`,
    word(r`(?:hít|thở|hít thở|lấy hơi) (?:vô |vào |ra )?(?:không|ko|chẳng) (?:kịp|nổi|được|ra|vào|đủ)|thở (?:khò khè|mệt nhọc|chật vật|yếu|gấp gáp)|(?:еле|тяжело|трудно|с трудом|едва|плохо) (?:могу |может )?дыш\p{L}*|дыш\p{L}* (?:еле|с трудом|плохо|часто|тяжело|прерывисто)|задыха\p{L}*|не отдыша\p{L}*`),
  ].join("|"), "giu"),
  fainting: new RegExp([
    word(r`(?:almost|nearly|about to|close to|felt like|started to) (?:just )?(?:fall\p{L}*|fell|drop\p{L}*|slump\p{L}*|crumpl\p{L}*|go\p{L}* down|went down|toppl\p{L}*|black\p{L}* out|pass\p{L}* out|los\p{L}* consciousness)|(?:went|goes|gone|suddenly became) (?:all |completely )?(?:limp|unresponsive)|(?:legs?|knees?) (?:suddenly )?(?:gave (?:way|out)|buckled|went weak)|(?:felt|feels?|got|getting) (?:a bit |quite )?(?:woozy|faint|lightheaded|dizzy)`),
    word(r`(?:casi|por poco|a punto de) (?:(?:me|se|le|nos) )?(?:ca\p{L}+|desmay\p{L}+|desplom\p{L}+|(?:va|voy|fue|ir\p{L}*) (?:de bruces|al suelo|al piso)|perd\p{L}+ (?:el sentido|el conocimiento))|(?:me|se) mare\p{L}+|mareo (?:fuerte|intenso|repentino)|se (?:me |le )?(?:fue|nubl[oó]|oscureci[oó]) (?:el conocimiento|la vista|la visi[oó]n)`),
    r`까무[룩러]|정신(?:이|을)? ?(?:나가|놓[으쳤]|잃|아득|끊기)|다리(?:가|에|에서)? ?힘(?:이|이 쭉)? ?풀[려리렸]|거의 ?넘어질|휘청|핑 ?돌|[差險险][一點点]?[點点]?(?:就|要)?(?:倒[地了下]|昏|[暈晕]|摔)|突然(?:倒下|癱軟|瘫软)|腿一軟|全身[發发]軟|眼前(?:一片|突然|全)?[發发]黑`,
    word(r`(?:chân|đầu gối) (?:bỗng |đột nhiên )?(?:khuỵu|rụng rời|mềm nhũn)|(?:suýt|gần như) (?:gục|ngã|té|lả|ngất|xỉu)|người (?:mềm nhũn|lả đi)|(?:ч[ую]ть|едва|почти)(?: (?:на пол|на землю|сознание|прямо|совсем)){0,2} (?:не )?(?:вырубил\p{L}*|отключил\p{L}*|упал\p{L}*|рухнул\p{L}*|свалил\p{L}*|потерял\p{L}*|лишил\p{L}* сознания)|(?:перед глазами|в глазах) (?:вс[её] )?(?:поплыл\p{L}*|темно|мутн\p{L}+)|ноги (?:подкосились|отказали)`),
  ].join("|"), "giu"),
};
// Being out of breath is mostly told with a verb: "he was puffing", запыхался, 숨을 몰아쉬었어요. A stop to catch one's breath is the same thing.
const PUFFING = byScript([
  [LATIN, word(r`(?<!cheese )puffing(?! (?:on|up)(?!\p{L}))|puffed(?! (?:up|rice|wheat|corn|cereal|pastry))|puffs(?= (?:like|and|when|after|just|going|walking|climbing))|huff(?:s|ed|ing|y)?|puffy(?= (?:just |from |after |when |while |walking|climbing|going|getting))|pant(?:ing|ed)|out of puff|stop\p{L}*(?: \p{L}+){0,3} (?:for|to get) (?:air|(?:a |his |her |my )?breath)|(?:catch|catches|catching|caught|get|gets|getting|got|recover\p{L}*|regain\p{L}*) (?:my|his|her|their|our|the) breath|(?:los(?:e|es|ing|t)|runs?|ran|running) (?:out of |short of )?(?:my |his |her |their )?breath|short[- ]winded|breath\p{L}* (?:is )?(?:abnormal\p{L}*|weird\p{L}*|funny|strange\p{L}*|irregular\p{L}*)|respir\p{L}* (?:raro|rara|irregular)`)],
  [LATIN, word(r`jade(?:a|o|ando|aba|ó|aban|an)|resopl\p{L}+|buf(?:a|o|ando|aba)|(?:sin|falta(?:ba)?|perd\p{L}+) (?:el )?(?:resuello|aliento)|(?:recuper|recobr)\p{L}* (?:el )?(?:aliento|aire|resuello|respiraci[oó]n)|(?:par|deten|deti|sent)\p{L}* (?:\p{L}+ ){0,4}(?:a|para) (?:tomar|agarrar|coger|jalar) aire|(?:me|se|le) fatig\p{L}+|(?:ahog|asfixi|sofoc|fatig)[aá]ndo(?:se|me|nos)?|(?:lleg\p{L}*|termin\p{L}*|qued\p{L}*|sub\p{L}*|sent\p{L}*|iba|va|voy|vien\p{L}*|ven[ií]\p{L}*|anda\p{L}*|est[aá]) (?:muy |bien |todo |toda )?(?:agitad|ahogad|asfixiad|sofocad|fatigad)[oa]|con la lengua (?:de |a)?fuera|quedar(?:me|se|te|nos) sin (?:aire|aliento|resuello)`)],
  [HANGUL, r`숨(?:을|이|도|은)? ?(?:몰아 ?쉬|몰아 ?쉰|돌리|턱 ?(?:까지|밑)|거칠|끊어질)|숨(?:을|도)? ?(?:좀 ?)?(?:고르(?:느|려|며|기|는 ?데|고 ?(?:가|나|있|쉬))|골라|고를|고른 ?(?:뒤|다음))|헥헥|할딱`],
  [HAN, r`停(?:下來?|下来?)?[^，。？！]{0,5}(?:換|换|歇|緩|缓|順|顺)(?:一?口|一下)?[氣气]|[換换]不[過过到了](?:[來来])?[氣气]?|接不上[氣气]|[吸喘]不[過过]|大口(?:大口)?地?(?:呼吸|吸[氣气])|呼吸(?:變|变)?得?(?:很|好|越來越|越来越|有點|有点)?(?:粗|重)`],
  [LATIN, word(r`thở (?:hồng hộc|phì phò|hào hển|hì hục|như kéo bễ|đứt quãng|không ra)|(?:hết|đứt|hụt) hơi|không ra hơi|thở (?:không|ko|chẳng|kém) (?:được )?(?:bình thường|đều|tốt|êm)|thở (?:lạ|bất thường)|(?:dừng|đứng|nghỉ|ngồi)(?: \p{L}+){0,4} (?:thở|lấy (?:lại )?hơi)`)],
  [CYRILLIC, word(r`запых\p{L}*|задох\p{L}*|удушь\p{L}*|пыхт\p{L}*|пыхч\p{L}*|перев(?:ести|одит\p{L}*|[её]л\p{L}*) (?:дух|дыхание)|(?:дух|дыхание) перев(?:ести|одит\p{L}*|[её]л\p{L}*)|отдыш(?:ат|ал|ит|ус)\p{L}*|(?:дыхани\p{L}*|дух) (?:\p{L}+ )?(?:сби(?:л|в)\p{L}*|перехват\p{L}*|спира\p{L}*|сп[её]рл\p{L}*|не хвата\p{L}*)|(?:сби(?:л|в)\p{L}*|перехват\p{L}*|спира\p{L}*|сп[её]рл\p{L}*|не хвата\p{L}*) (?:дыхани\p{L}*|дух)|(?:ненормально|неровно|странно|часто) дыш\p{L}*|дыш\p{L}* (?:ненормально|неровно|странно)|дыхание (?:ненормальн|неровн|част|тяж[её]л|странн)\p{L}*`)],
]);
// And pressure is told with a picture: a stone, an elephant, a belt, somebody who sits there. The thing and the chest stand
// in one breath, in either order. What can lie on a chest without harm (a belt, a hand, a person) needs its "like".
const CHEST_EN = r`chest(?! (?:freezer|x-?ray|of(?!\p{L})))`, HEAVY_EN = r`(?:weight|rock|stone|boulder|brick|slab|anvil|elephant|concrete|ton of|something heavy)s?`, TIED_EN = r`(?:band|belt|strap|rope|vi[cs]e|clamp|corset|fist|truck|car|bear|dog|some(?:one|body)|something|person|man)`;
const HEAVY_ES = r`(?:piedra|losa|ladrillo|elefante|yunque|roca|bloque|costal|plancha|peso|tonelada)s?`, TIED_ES = r`(?:alguien|faja|cintur[oó]n|cincho|correa|banda|cuerda|soga|prensa|tenaza|pinza|mano|puño|cami[oó]n|carro|coche|algo|persona)s?`;
const HEAVY_RU = r`(?:камен|камн|кирпич|плит|слон|груз|булыжник|гир[яю]|валун|бетон|глыб)\p{L}*`, TIED_RU = r`(?:обруч|тиск|ремен|ремн|пояс|вер[её]вк|кто-то|кто|кулак|человек|что-то)\p{L}*`, AS_RU = r`(?:как|будто|словно|точно|типа)`;
const HEAVY_VI = r`(?:tảng|hòn|cục đá|viên gạch|gạch|đá|voi|núi|tạ|búa|cối|vật nặng|vật gì|cái gì|nắm đấm|nắm tay|xe|ai|người|dây|đai|kìm|kẹp)`, AS_VI = r`(?:như|giống|tựa|cảm giác|cảm thấy|tưởng)`;
const HEAVY_KO = r`(?:돌(?:덩|멩|을|이|로| )|바위|벽돌|쇳덩|코끼리|역기|띠|끈|벨트|밧줄|붕대|누가|누군가|사람이)`, HEAVY_ZH = r`(?:石|磚|砖|大象|鐵塊|铁块|重物|帶子|带子|皮帶|皮带|繩子?|绳子?|[有被]人|山|東西|东西)`;
const PICTURE = byScript([
  [LATIN, word(r`${HEAVY_EN}[^.?!;]{0,28} (?:on|in|across|onto|against|over) (?:\p{L}+'?s? )?${CHEST_EN}|${CHEST_EN}[^.?!;]{0,20} (?:like|as if|as though)(?!\p{L})[^.?!;]{0,28} (?:${HEAVY_EN}|${TIED_EN})|(?:like|as if|as though|feels?|felt)(?!\p{L})[^.?!;]{0,16} ${TIED_EN}(?!\p{L})[^.?!;]{0,28} ${CHEST_EN}`)],
  [LATIN, word(r`${HEAVY_ES}[^.?!;]{0,20} (?:en|sobre|contra|encima del?|arriba del?|al) (?:el |mi |su )?pecho|(?:como|siento|siente|sent[ií]\p{L}*|parece\p{L}*)(?!\p{L})[^.?!;]{0,16} (?:${HEAVY_ES}|${TIED_ES})(?!\p{L})[^.?!;]{0,26} pecho|pecho[^.?!;]{0,16} como(?!\p{L})[^.?!;]{0,16} (?:${HEAVY_ES}|${TIED_ES})`)],
  [HANGUL, r`${HEAVY_KO}[^.?!]{0,10}가슴(?!살|둘레)[^.?!]{0,16}?(?:같|듯|느낌|처럼|누르|눌|밟|얹|올려|앉)|(?<![가-힣])가슴(?!살|둘레)[^.?!]{0,8}${HEAVY_KO}[^.?!]{0,16}?(?:같|듯|느낌|처럼|누르|눌|밟|얹|앉|묶|감)`],
  [HAN, r`${HEAVY_ZH}[^，。？！]{0,6}(?:[壓压坐踩綁绑勒站躺箍放])[^，。？！]{0,5}胸|胸[口部腔]?[^，。？！不沒没]{0,6}(?:像|似|彷彿|仿佛|有|被|[壓压綁绑勒箍])[^，。？！不沒没]{0,5}(?:${HEAVY_ZH}|箍)`],
  [LATIN, word(r`ngực[^.?!,;]{0,12} ${AS_VI}(?!\p{L})[^.?!,;]{0,14} ${HEAVY_VI}|${AS_VI}(?!\p{L})[^.?!,;]{0,14} ${HEAVY_VI}(?!\p{L})[^.?!,;]{0,18} ngực|(?:tảng|hòn|cục) đá(?: \p{L}+){0,3} ngực`)],
  [HAN, r`[壓压]迫感`],
  [CYRILLIC, word(r`(?:тяжест|давлени|жжени|сдавленност|стеснени|боле)\p{L}* в груди|${HEAVY_RU}[^.?!,;]{0,16} груд(?:ь|и|ью)|груд(?:ь|и|ью)[^.?!;]{0,14} ${HEAVY_RU}|${AS_RU}(?!\p{L})[^.?!;]{0,14} ${TIED_RU}(?!\p{L})[^.?!;]{0,22} груд(?:ь|и|ью)|груд(?:ь|и|ью)[^.?!;]{0,12} ${AS_RU}(?!\p{L})[^.?!;]{0,12} ${TIED_RU}`)],
]);
/** @type {Record<string, ReturnType<typeof byScript>>} */
const TOLD = { "chest-pain": PICTURE, "trouble-breathing": PUFFING };
/** What may stand between a "no" and a sign: "hasn't had any", "no le". Less than for a drink, for "I don't like the chest pain he has" denies nothing. */
const FEELS = new Set(("any a an of the more his her my him he she i has had have having feel feels feeling felt get gets getting got being becoming sign signs been real "
  + "hay ha he tengo tiene tuvo tenido siento siente sintió sentido ningún ninguna dolor le me se te el la nada ni "
  + "có bị còn hề thấy cảm cơn dấu hiệu "
  + "был было была были у меня него нее неё чувствует чувствую никакой никакого никаких больше сейчас признаков "
  + "or nor hoặc hay или").split(" "));
/** And after it: 가슴 통증은 없어요, "болей в груди нет". Not: 통증이 없어지지 않아요, "no se quita", "нет сил терпеть". */
const NOT_SIGN = new RegExp([
  r`^(?: ?(?:느낌|증상|기분|통증|것)(?: ?같은 ?(?:건|것))?)?(?:[은는이가도])? ?(?:전혀 ?|아예 ?|이제 ?|지금은? ?)*(?:없(?:어(?!지|진|졌|질)|습|음|고|었|는 ?데|다|네|대|으|지만|구)|안 ?(?:나(?!아|았|을)|했|해|하|느껴|느꼈))`, r`^(?:하|거리)?지[는도]? ?않`,
  r`^,? (?:не был\p{L}|нет)(?= *(?:[.,!;]|$| (?:и|а|но|сегодня|совсем|вообще|сейчас|больше|никакой|никаких)(?!\p{L})))`, r`^,? (?:no (?:hay|tiene|tengo|tuvo|ha tenido|he tenido)|không (?:có|còn))(?= *(?:[.,!;]|$))`,
].join("|"), "iu");
/** "The chest does not hurt", in one with the sign. "The pain does not leave his chest" is no such thing. */
const NO_HURT = /(?:(?<!\p{L})(?:no|not|не|không)|n't) (?:(?:me|le|se|really|bị) )?(?:hurt|ach|feel|бол|дав|жм|жж|колет|сжим|duel|dol|apriet|oprim|đau|tức|nặng|đè|bóp|siết|thắt|nhói)|(?<![가-힣])안 ?(?:아[파프팠픈]|답답|차|찬|찼|가[쁘빴])|不(?:會|会|再)?[痛悶闷疼]/iu;
/** "Never had chest pain like this", "no chest pain until today": there is one now. */
const LIKE_THIS = /^ (?:like th|(?:this|so|that|as) (?:bad|strong|much|severe)|before|until|till|as[ií](?!\p{L})|tan |como est|hasta|antes|như(?!\p{L})|đến mức|trước|до сегодня|раньше|как сейчас)/iu;
/** "But now it hurts", "а сейчас болит": what they denied is there again. A knee that hurts is none of it. */
const CAME_BACK = new RegExp([
  word(r`(?:now|but|then|again|just|later|tonight|since)(?!\p{L})[^.?!]{0,30}? (?:(?<!(?:knee|head|back|foot|feet|legs?|stomach|belly|arms?|tooth|teeth|shoulder|hip|throat|fingers?|hands?|toes?|ear|eyes?|not|n't|no|never) )(?:hurts?|hurting|aches?|aching)|(?<!(?:not|n't|never|his|her|my|the) )(?:back|came back|coming back|return(?:ed|s|ing)|start(?:ed|s|ing)(?: up)? (?:again|now|to hurt)|(?:it|he|she|i|there) (?:does|did|is|has|do|started|starts)(?= (?:now|again|tonight)|\s*[.,;!?]|$)))|(?:it|they) (?:just )?(?:came back|started again|returned|is back)`),
  word(r`(?:pero|ahora|luego|despu[eé]s|ya|hoy|de repente)(?!\p{L})[^.?!]{0,30}? (?:(?<!no (?:(?:le|me) )?)(?:duele|dol[ií]a|doli[oó]|aprieta)(?! (?:mucho )?(?:la|el|los|las|un|una|mi|su) (?!pecho))|volvi[oó](?! a (?:tomar|beber|comer))|(?:le |me )?(?:empez[oó]|empieza|regres[oó])(?! a (?:tomar|beber|comer))|s[ií](?=\s*[.,;!?]|$| ahora| (?:le|me|lo|la) (?:duele|tiene|siente)))`),
  r`(?:지금|이제|근데|그런데|는데|지만|다가|갑자기|방금|또|다시)[^.?!]{0,16}?(?:(?<!(?:안|다리|머리|무릎|허리|배|목|발|손|어깨|팔|이|눈)[이가은는도]? ?(?:좀 ?|많이 ?|너무 ?)?)(?:아프|아파|아픈|아팠)|답답|조여|조이|(?<!안 ?)(?:차(?:요|네|서|다)|가빠|가쁘)|(?:다시|또) ?(?:시작|생겼|왔|그래|그러)|심해)`,
  r`(?:現在|现在|但|可是|後來|后来|突然|剛剛|刚刚|剛才|又|卻|却)[^，。？！]{0,8}?(?<![頭头腳脚腿膝蓋盖背肚子手腰牙喉嚨不沒没])(?:痛|悶|闷|喘|暈|晕|[發发]作|(?:開始|开始)(?=[痛悶闷喘]|$|[，。！？])|有了|不舒服)`,
  word(r`(?:nhưng|giờ|mà|lại|sau đó|rồi|vừa|tự nhiên)(?!\p{L})[^.?!]{0,24}? (?<!(?:không|chưa|hết) (?:bị |còn )?)(?:(?:đau|tức|nặng)(?! (?:đầu|chân|lưng|bụng|gối|đầu gối|răng|tay|họng|vai|mắt))|khó thở|ngất|bị lại|trở lại|tái phát)`),
  word(r`(?:но|а|сейчас|теперь|потом|вдруг|снова|опять|сегодня)(?!\p{L})[^.?!]{0,24}? (?<!(?:не|нога|голова|спина|колено|живот|зуб|рука|горло) )(?:бол(?:ит|ел[оа])(?! (?:\p{L}+ )?(?:голов|ног|спин|живот|колен|зуб|рук|горл|плеч))|заболел(?:а|о)(?! (?:голов|ног|спин|живот|колен|зуб|рук|горл))|начал[аио]сь|началось|появил(?:ась|ось|ись)|вернул(?:ась|ось|ись)|давит|прихватило|стало (?:плохо|хуже))`),
].join("|"), "iu");
/** "No chest pain at first", 어제는 없었어요: that says nothing about now. */
const EARLIER = /(?<!\p{L})(?<!(?:since|desde|from|từ|с) )(?:earlier|at first|yesterday|last night|the day before|al principio|ayer|anoche|hace (?:un )?rato|antes|hồi nãy|lúc nãy|lúc đầu|ban đầu|hôm qua|tối qua|сначала|вчера|раньше|до этого|поначалу)(?!\p{L})|아까|어제(?!부터)|처음에|전에는|剛才|刚才|昨天(?!起|開始|开始|到)|昨晚(?!起|開始|开始|到)|之前|本來|本来|原本|一開始|一开始/iu;
const AND_NOW = /(?<!\p{L})(?:(?:or|and|nor|either) (?:today|now)|(?:today|now) (?:or|and|nor) (?:yesterday|last night)|(?:ni|y|o) (?:hoy|ahora)|(?:hôm nay|bây giờ) cũng|(?:и|ни) (?:сегодня|сейчас))(?!\p{L})|(?:오늘|지금)도|(?:今天|現在|现在)也/iu;

// An exception limits a denial. In Korean it often precedes the symptom.
const EXCEPT_SIGN = /(?<!\p{L})(?:except(?: for| when| if)?|unless|only (?:when|if|while|on|after|at)|apart from|other than|salvo|excepto|menos cuando|a menos que|s[oó]lo (?:al|cuando|si)|m[aá]s que (?:al|cuando)|trừ (?:khi|lúc|nếu)|chỉ (?:khi|lúc|mỗi khi)|кроме|исключая|если только|только (?:когда|если|при|во время))(?!\p{L})|때만|때 ?빼고|경우[만는]? ?빼고|제외하|除了|只有|只在|唯獨|除非|才[會会]/iu;
const AS_USUAL = /(?<!\p{L})(?:than (?:usual|normal)|m[aá]s (?:que|de) lo habitual|hơn (?:mọi ngày|bình thường)|чем обычно)(?!\p{L})|평소보다|比平常/iu;
/** "Can't get upstairs without stopping for air", "no puede andar sin ahogarse": two times no is yes. */
const NOT_WITHOUT = /(?<!\p{L})(?:\p{L}+n't|cannot|not|never|unable|no|nunca|не|không|chưa)(?!\p{L})[^.?!,;]{0,60} (?:without|sin|без|mà không)(?: \p{L}+){0,2} ?$/iu;
/** Do they say that there is none of this sign? In doubt there is. @param {string} text with straight marks @param {string} words the sign @param {number} at */
function noSign(text, words, at) {
  const after = text.slice(at + words.length), [from, to] = parts(text, CLAUSE).find(([a, b]) => a <= at && b >= at) ?? [0, text.length], front = text.slice(from, at), asked = /^[^\p{L}]*\?/u.test(text.slice(to));
  const vicinity = text.slice(Math.max(0, at - 44), at).split(/[.!?。？！]/).at(-1) + words + after.split(/[.!?。？！]/)[0].slice(0, 58);
  // "No more pain than usual" still reports pain. A comparison about the next
  // meal belongs to its own clause, even if there is only a comma between them.
  const comparison = front.slice(-22) + words + after.split(/[,，](?! чем обычно)|[.!?;。？！；]|(?<=고) | (?:but|and|pero|nhưng|но) /iu)[0].slice(0, 28);
  if (NOT_WITHOUT.test(front) || EXCEPT_SIGN.test(vicinity) || AS_USUAL.test(comparison) || /(?<!\p{L})(?:why|how come|por qu[eé]|porqu[eé]|tại sao|sao|почему|отчего)(?!\p{L})|왜|為什麼|为什么/iu.test(front)) return false;
  if (LIKE_THIS.test(after) || /이런|이렇게|[這这]麼|[這这]么|[這这][樣样]/.test(front) || CAME_BACK.test(after) || (EARLIER.test(text.slice(from, to)) && !AND_NOW.test(text))) return false;
  if (NOT_SIGN.test(after) || NO_HURT.test(words)) return true;
  if (/(?:[沒没無无]有?|未)(?:再)?(?:感到|感覺|感觉|覺得|觉得|出現|出现|發生|发生|聞到|闻到|任何|什麼|什么)?$/u.test(front) && !OR_NOT.test(front)) return true;
  if (/不(?:會|会|再)?$/.test(front) && /^[喘暈晕]/.test(words)) return true;
  return [...front.matchAll(NO), ...front.matchAll(/(?<!\p{L})нет(?!\p{L})/giu)].some(({ 0: no, index }) => {
    // "Isn't chest pain bad?" and "¿No le duele el pecho?" ask.
    if (asked && !/\p{L}/u.test(front.slice(0, index))) return false;
    let gap = front.slice(index + no.length);
    // "No he fainted" and "нет болит грудь", typed without their comma.
    if ((/^no$/i.test(no) && /^ (?:he(?! (?:ten|sent|est))|she|i|has|had)(?!\p{L})/iu.test(gap)) || (/^нет$/iu.test(no) && /^(?:боль|болит|трудно|тяжело|обморок)(?!\p{L})/iu.test(words))) return false;
    // "No chest pain or trouble breathing": one "no" for both.
    for (const sign of Object.values(SIGNS)) gap = gap.replace(sign, " ");
    return !/[^\p{L}\p{M}\s'-]/u.test(gap) && (gap.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}']+/gu) ?? []).every((one) => FEELS.has(one));
  });
}
const NORMAL_BREATH = /(?<!\p{L})(?:breath(?:e|es|ing) (?:(?:is|was|has been|looks?|seems?|sounds?|quite|just|very|all|perfectly|completely) )*(?:normally|normal|fine|easily|easy|ok|okay|well|good|freely|comfortably|regular(?:ly)?)|respir\p{L}* (?:(?:es|est[aá]|muy|bastante|totalmente|de forma|de manera) )*(?:con (?:toda )?(?:normalidad|tranquilidad|facilidad)|normal(?:mente)?|bien|tranquil\p{L}*|sin (?:dificultad|problemas?))|(?:hơi )?thở(?: của)?(?: (?:mẹ|bố|ba|má|ông|bà|em|anh|chị|cháu|con|rất|vẫn|đều|cũng|hoàn toàn)){0,3} (?:bình thường|tốt|đều|êm|dễ(?: dàng)?|ổn)|дыш\p{L}* (?:(?:он|она|я|сейчас|сегодня|вполне|совершенно|очень) )*(?:нормально|свободно|спокойно|хорошо|ровно|легко)|(?:нормально|свободно|спокойно|хорошо|ровно|легко) дыш\p{L}*|дыхание (?:\p{L}+ )?(?:в норме|нормальн\p{L}*|ровн\p{L}*|свободн\p{L}*|спокойн\p{L}*))(?!\p{L})|숨(?:은|을|도|이)? ?(?:(?:아주 ?|정말 ?|다 ?|지금은? ?)?(?:잘|편하게|편히|편안하게|정상적으로|정상으로|고르게|제대로|문제없이|수월하게) ?(?:쉬|쉽|쉰|쉴)|쉬는 ?(?:데|거|게|건|것[은이]?) ?(?:전혀 ?)?(?:(?:문제|지장|불편)[가이은]? ?없|편|괜찮|정상))|(?:호흡|숨)(?:은|이|도)? ?(?:정상|편[안하해한]|고르[고네]|괜찮|안정)|呼吸(?:都|也|一切|還是|还是|很|非常|蠻|蛮|完全)*(?:正常|順暢|顺畅|平穩|平稳|平順|平顺|順(?!便)|顺(?!便)|沒問題|没问题|通暢|通畅)/giu;
/** "Chest is fine, no pain at all": said of the chest, and nothing after it takes it back. */
const FINE_CHEST = /(?<!\p{L})(?:chest (?:is |feels |felt |was |seems |looks )(?:all |just |completely |perfectly |totally )?(?:fine|ok|okay|good|normal|clear)|pecho (?:est[aá] |se siente |lo tiene |lo siente |lo siento )(?:muy |todo )?(?:bien|normal|tranquilo)|ngực (?:vẫn |thì |rất )?(?:bình thường|ổn|không sao)|груд(?:ь|и) (?:сейчас |сегодня )?(?:в порядке|в норме|нормально|не беспокоит))(?!\p{L})|(?<![가-힣])가슴(?:은|도|이)? ?(?:괜찮|편[안하해한]|멀쩡|정상|따뜻|뭉클|설레)|胸[口部腔]?(?:都|也|一切|是|很|非常)*(?:正常|舒服|[沒没]事|好(?!像|似)|[沒没][問问][題题])/giu;
/** A denial covers that sign only. A different positive match still wins. @param {string} text */
function signReport(text) {
  const typed = straight(text), denied = new Set();
  const present = Object.keys(SIGNS).filter((sign) => [SIGNS, DESCRIBED, SYMPTOMS, TOLD].some((list) => {
    const pattern = list[sign];
    if (!pattern) return false;
    for (const { 0: words, index } of Array.isArray(pattern) ? findAll(pattern, typed) : typed.matchAll(pattern)) {
      if (!noSign(typed, words, index)) return true;
      denied.add(sign);
    }
    return false;
  }));
  if (!present.includes("trouble-breathing")) for (const m of typed.matchAll(NORMAL_BREATH)) {
    const front = typed.slice(0, m.index).split(/[.!?。？！]/).at(-1) ?? "", tail = typed.slice(m.index + m[0].length).split(/[.!?。？！]/)[0];
    // "Not breathing normally" and "breathing normally except on stairs" are warnings.
    if (EXCEPT_SIGN.test(front.slice(-35) + tail.slice(0, 42)) || /(?:no|not|n't|never|не|không|ko) (?:(?:est[aá]|le es|está) )?$|[沒没不]有?$|안 ?$/iu.test(front) || /(?:not|n't|no|không|ko|не) (?:(?:quite|very|muy|được) )?(?:normal|fine|well|bien|bình thường|норм)|不(?:太|是很)?(?:正常|順|顺)|^ ?지 ?(?:않|못)|^ ?(?:못|안) ?/iu.test(m[0] + tail.slice(0, 8))) {
      present.push("trouble-breathing");
      break;
    }
    denied.add("trouble-breathing");
  }
  if (!present.includes("chest-pain")) for (const m of typed.matchAll(FINE_CHEST)) {
    const front = typed.slice(0, m.index).split(/[.!?。？！]/).at(-1) ?? "", rest = typed.slice(m.index + m[0].length), tail = rest.split(/[.!?。？！]/)[0];
    if (/^[^.!。！]*[?？]/u.test(rest) || EXCEPT_SIGN.test(front.slice(-35) + tail.slice(0, 42)) || CAME_BACK.test(rest) || EARLIER.test(front + tail) || /(?:not|n't|no|không|не|안|[不沒没]) ?$/iu.test(front)) continue;
    denied.add("chest-pain");
  }
  return { present, denied };
}
/** @param {string} text */
export const signsIn = (text) => signReport(text).present;

/** A chicken has a breast too, and it is eaten. With it taken out, nothing in the message may speak of an emergency. */
const ON_THE_PLATE = /닭 ?가슴살?|가슴살|[雞鸡鴨鸭]胸[肉]?|(?<!\p{L})(?:(?:кури|индюш|утин)\p{L}* грудк\p{L}*|грудк\p{L}* (?:кури|индей|индюш|утк)\p{L}*)(?!\p{L})/giu;
/** Reconcile the topic reader and the symptom reader once for both the lines
 * and the verdict. A chest freezer on the storm sheet is no gas leak.
 * @param {string} text @param {Sheet} sheet @param {number[]} [shown] */
function emergency(text, sheet, shown) {
  const urgent = sheet.lines.filter((l) => l.type === "urgent" && l.signs?.length);
  const report = urgent.length ? signReport(text) : null;
  /** @type {number[]} */ const danger = [], denied = [];
  const topic = (/** @type {string} */ words) => hear(words).topics.includes("emergency"), eaten = text.search(ON_THE_PLATE) >= 0 && !topic(text.replace(ON_THE_PLATE, " "));
  for (const line of urgent) {
    const n = /** @type {number} */ (line.n), signs = /** @type {string[]} */ (line.signs);
    if (signs.some((s) => report?.present.includes(s))) danger.push(n);
    else if (signs.some((s) => report?.denied.has(s))) denied.push(n);
    else if (signs.includes("chest-pain") && eaten) denied.push(n);
    else if (signs.includes("chest-pain") && (shown?.includes(n) || topic(text))) danger.push(n);
  }
  return { danger, denied };
}
/** @param {string} text @param {Sheet} sheet */
export const dangerIn = (text, sheet) => emergency(text, sheet).danger;

// ---- medicines -------------------------------------------------------------------------------------

/** What people ask for by its use and not by its name. None of it is on a line that names a medicine. */
const KINDS = new RegExp([
  word([
    r`(?:cold|flu|cough|allergy|sinus|pain|sleep(?:ing)?|stomach|heartburn|nausea|diarrhea|headache)(?: and flu)? (?:medicines?|medications?|meds?|pills?|tablets?|syrup)|cough drops?|pain ?killers?|pain relievers?|antibiotics?|antacids?|laxatives?|sleep aids?|melatonin|(?:multi)?vitamins?(?: [a-e]\d{0,2})?|(?:potassium|iron|calcium|magnesium|herbal|dietary) (?:pills?|supplements?|tablets?|remed\p{L}+)|supplements?|fish oil|probiotics?|cbd|(?:st\.?|saint) john'?s wort|ginseng|(?<!árbol de |árboles de )ginkgo(?! (?:trees?|leaf|leaves|street))|viagra|cialis|sildenafil|prednisone`,
    r`(?:jarabe|pastillas?|medicinas?|medicamentos?|remedio|gotas) (?:para|de|contra) (?:la |el |los |las )?(?:tos|gripe|gripa|resfr\p{L}+|catarro|alergias?|dolor(?: de (?:(?:la|las|el|los) )?\p{L}+)?|dormir|est[oó]mago|n[aá]useas?|mareos?)|antibi[oó]ticos?|analg[eé]sicos?|anti[aá]cidos?|laxantes?|vitaminas?(?: [a-e]\d{0,2})?|suplementos?|melatonina|antigripal(?:es)?|hierba de san juan`,
    r`thuốc (?:cảm(?: cúm)?|ho|giảm đau|hạ sốt|kháng sinh|ngủ|dạ dày|đau đầu|nhức đầu|dị ứng|bổ|bắc|nam|nhuận tràng|đau bao tử)|kháng sinh|vitamin(?: [a-e]\d{0,2})?|thực phẩm chức năng|si ?rô ho|nhân sâm|dầu cá`,
    r`обезболивающ\p{L}*|антибиотик\p{L}*|снотворн\p{L}*|жаропонижающ\p{L}*|витамин\p{L}*|бады?|слабительн\p{L}*|терафлю|антигриппин|но-шп\p{L}+|корвалол\p{L}*|валерьян\p{L}*|валидол\p{L}*|нитроглицерин\p{L}*|анальгин\p{L}*|успокоительн\p{L}*|(?:таблетк|лекарств|средств|сироп|капл)\p{L}* (?:от|для) (?:простуд|кашл|грипп|бол|голов|аллерги|сна|желудк|изжог)\p{L}*`,
  ].join("|")),
  r`(?:감기|두통|위장|기침|콧물|알레르기|변비|몸살) ?약|진통제|소염제|해열제|수면제|소화제|항생제|영양제|비타민(?: ?[a-e]\d?(?![a-z]))?|한약|보약|홍삼|멜라토닌|오메가 ?3|유산균|칼슘제|철분제|우황청심[원환]`,
  r`感冒(?:藥水|药水|糖漿|糖浆|藥|药)|(?:止痛|退燒|退烧|安眠|消炎|胃|過敏|过敏|咳嗽|止咳|頭痛|头痛)[藥药]水?|止咳糖[漿浆]|抗生素|[中草][藥药]|維他命|维他命|維生素|维生素|保健食?品|人參|人参|魚油|鱼油|鐵劑|褪黑激素|益生菌`,
].join("|"), "giu");

/** Medicine out of a bottle. It is measured like a drink and is none, so it must not be counted with the water. */
const SYRUPS = new RegExp([
  word(r`robitussin|delsym|vicks|triaminic|dimetapp|mylanta|maalox|gaviscon|milk of magnesia|lactulose|lactulosa|melox|bisolvon|mucosolvan|ambroxol\p{L}*|broncolin|histiacil|tukol|peptobismol|jarabe|cough syrup|(?:cough|cold) liquid|prospan|phosphalugel|gastropulgite|(?:альмагел|маалокс|фосфалюгел|гевискон|амброксол|амбробене|лазолван|мукалтин|гербион|эреспал|проспан|аскорил|бронхолитин|лактулоз|дюфалак|микстур)\p{L}*`),
  r`판콜|판피린|쌍화탕|겔포스|알마겔|개비스콘|까스 ?활명수|활명수|베나치오|콜대원|용각산|물약|시럽(?= ?(?:약|\d))|枇杷膏|川貝|川贝|友露安|胃乳|甘草止咳|止咳水|咳嗽[藥药]?水|[藥药]水(?! ?膠)|糖漿(?=\d)|糖浆(?=\d)`,
].join("|"), "giu");
const ML_OF = /\d ?(?:ml|cc|мл|毫升|미리|밀리(?:리터)?)(?: (?:of|de|del)(?: (?:the|my|his|her|el|la|un))?)?(?:的| )?$/iu, ML_THEN = /^(?:을|를|은|는)? ?\d+ ?(?:ml|cc|мл|毫升|미리|밀리)/iu;
/** 5 to 30 ml is a spoon of medicine, and not what anybody drinks. The name stands behind it or, in Korean and Chinese, before it. */
const SPOON = /(?<![\d.,])(?:[5-9]|[12]\d|30) ?(?:ml|cc|мл)(?!\p{L})(?: (?:of|de|del))? ((?!(?:of|and|y|e|và|и|more|today|hoy|hôm|сегодня|mỗi|cada|each|every|at|in|on|en|con|with|for|para|за|в)(?!\p{L}))[\p{Script=Latin}\p{Script=Cyrillic}-]{4,}(?: [\p{Script=Latin}\p{Script=Cyrillic}-]+)?)|([가-힣]{2,})(?:을|를|은|는)? ?(?:[5-9]|[12]\d|30) ?(?:ml|cc|미리|밀리(?:리터)?)|(?:[喝服吃]了?|^)([\p{Script=Han}]{2,6}?)(?:[5-9]|[12]\d|30) ?(?:毫升|ml|cc)/giu;

/** Where the medicines stand in what was typed, each with its ending: аспирина, метопрололу. @param {string} text */
function pillsIn(text) {
  const { raw, f } = plain(text);
  return medicinesAt(f).sort((a, b) => a.at - b.at).map(({ at, end, names }) => ({ names, found: places(raw.slice(at, end) + (/^[\p{Script=Latin}\p{Script=Cyrillic}]{1,4}(?!\p{L})/u.exec(raw.slice(end))?.[0] ?? ""), text) }));
}

// A bottle name is not needed when the person says what form it came in or
// explicitly says the sheet omits it. Quote what they typed, never invent a name.
const TREATMENT = new RegExp([
  word(r`кардиомагнил\p{L}*|панангин\p{L}*|колдрекс\p{L}*|мезим\p{L}*|рыб(?:ий|ьего) жир\p{L}*`),
  word(r`pepto(?:[-‐‑ ]?bismol)?|tempra|(?:gout|migraine|arthritis|anxiety|motion sickness) (?:medicine|medication|pills?|tablets?)|(?:pastilla|medicamento|medicina)s? (?:para|de) (?:la |el )?(?:gota|artritis|migraña)|thuốc (?:chữa |trị )?(?:gút|gout|khớp|đau bụng|tiêu chảy|viêm)|(?:супрастин|диклофенак|лоперамид|мелатонин|цитрамон|омепразол|цетиризин|лоратадин|смект|валокордин)\p{L}*`),
  r`(?:통풍|관절염|편두통|장염|설사|멀미|비염|수면) ?약|약국에서? ?(?:산|사 ?온) ?약|(?:痛[風风]|偏頭痛|關節炎|腹瀉|腸胃|鼻炎|止瀉|暈車)[藥药]|[藥药]局(?:裡|里|去)?(?:買|买)了?[藥药]`,
].join("|"), "giu");
const MISSING_FROM_LIST = new RegExp([
  word(r`(?:в (?:листке|списке|выписке|памятке)|в назначениях)(?: про [\p{L}-]+(?: [\p{L}-]+)?| ничего)? (?:ни слова|нет|не сказано)|(?:giấy|đơn|toa|danh sách)(?: \p{L}+){0,3} (?:ko|không|chưa) (?:có|ghi|nhắc|thấy)(?: thuốc)?`),
  r`[沒没]有?在(?:這張|这张|出院|用[藥药])?(?:[單单]子?|[藥药][單单]|清[單单])`,
  word(r`(?:\p{L}[\p{L}-]* )?(?:isn'?t|wasn'?t|is not|was not|not|never) (?:listed |mentioned |written |included |printed )?(?:on|in) (?:my |his |her |our |the |this |that )?(?:printed |discharge |medication |medicine )?(?:sheet|list|instructions|paper|papers)|(?:sheet|list|paper) (?:doesn'?t|does not|didn'?t|never) (?:mention|list|include|say anything about)(?: \p{L}+)?`),
  word(r`(?:\p{L}[\p{L}-]* )?no (?:est[aá]|aparece|figura|sale|viene|dice|pone|lo menciona)(?: escrit[ao]| anotad[ao]| incluid[ao])? en (?:la |el |esta |mi )?(?:hoja|papel|lista|receta|alta)|(?:la hoja|el papel|la lista) no (?:dice|menciona|trae|incluye)(?: \p{L}+)?`),
  r`(?:시트|약 ?목록|약 ?리스트|안내문|종이|처방전|퇴원 ?안내서|약봉지)(?:에[는도]?|엔|에는|상에)? ?(?:적혀 ?있지 ?않|적히지 ?않|안 ?적[힌혀]|없(?:는|던|다고|다|어요|어|네요|대|음))(?: [\p{L}-]+)?|(?:[單单]子?|[藥药][單单]|[紙纸]上|清[單单]|出院[單单])(?:上|裡|里|中)?(?:都|也|並|并)?(?:[沒没](?:有|提到|[寫写]|列[出在]?|[說说])?|不[在含]|找不到)|不在(?:出院|這張|这张)?(?:[藥药][單单]|清[單单]|[單单]子)`,
  word(r`(?:[\p{L}-]+ )?không (?:có|ghi|thấy|nằm|được (?:ghi|liệt kê)) (?:trong|trên) (?:tờ )?(?:giấy(?: ra viện)?|đơn(?: thuốc)?|danh sách|toa(?: thuốc)?)|(?:[\p{L}-]+ )?в (?:листке|листе|списке|выписке|памятке|назначениях|рецепте)(?: его| её| ее| этого| такого| их| ничего)? (?:нет|нету|не (?:указан\p{L}*|написан\p{L}*|упомянут\p{L}*|значится))|нет в (?:листке|листе|списке|выписке|памятке)`),
].join("|"), "iu");
const PILL_WITH_NAME = new RegExp([
  word(r`(?:caplets?|lozenges?|spoonfuls?|caps?|tabs?|vials?) (?:of|called|named) [\p{L}][\p{L}\d-]+|(?:pastillas?|tabletas?|c[aá]psulas?|gotas?|sobres?) (?:llamad[ao]s?|de nombre) [\p{L}][\p{L}\d-]+`),
  r`[\p{L}-]{2,18}(?:을|를)? ?(?:한|두|세|[1-9]) ?봉지(?:를|만)? ?(?:먹|드[셨시]|마[셨시]|삼[켰키]|복용)|(?:服用|吞服|吃下)了?[一兩两二三四1-9](?:[顆颗粒匙勺滴]|膠囊|胶囊)[\p{L}]{2,10}`,
  word(r`(?:sachets?|packets?|drops?|droppers?|capfuls?|spoonfuls?|pills?|tablets?|capsules?) (?:of|called|named) (?:a |some )?[\p{L}][\p{L}\d-]{2,}|(?:sobres?|sobrecitos?|gotas?|gotitas?|grageas?|ampollas?|c[eé]ntimetros de jarabe) de [\p{L}][\p{L}\d-]{2,}|(?:gói|ống|giọt|viên sủi|muỗng cà phê) (?:thuốc )?[\p{L}][\p{L}\d-]{2,}|(?:табл[.]|капс[.]|капель|капл[иу]|пакетик\p{L}*|драже|ампул\p{L}*) [\p{L}][\p{L}\d-]{2,}`),
  r`[\p{L}-]{2,18}(?:을|를)? ?(?:한|두|세|[1-9]) ?(?:포|봉|방울|스푼|숟가락)(?:을|를|만)? ?(?:먹|드[셨시]|마[셨시]|삼[켰키]|복용)|(?:吃|服|吞|喝)了?(?:[一兩两二三四1-9])(?:[顆颗粒匙勺滴]|包(?:藥|药)?|膠囊|胶囊)(?:叫|名叫)?[\p{L}]{2,10}|(?:吃|吞|服用?|喝)了?[\p{L}]{1,12}?(?:膠囊|胶囊|[丸膏錠锭]|藥粉|药粉|糖漿|糖浆|藥水|药水)(?:[一兩两二三四1-9][顆颗粒片包匙勺滴])?`,
  word(r`(?:pill|tablet|capsule|spoon(?:ful)?|teaspoon(?:ful)?|dose)s? of (?:some )?[\p{L}][\p{L}-]{2,}|(?:took|swallowed|gave|take|takes) (?:an? |one )?(?!(?:one|two|three|four|both|all|some|any|more|extra|only|just|another|own|other) )[\p{L}-]{3,} (?:pills?|tablets?|capsules?)`),
  word(r`(?:pastillas?|c[aá]psulas?|tabletas?|comprimidos?|cucharadas?|cucharaditas?|dosis) de (?:un[ao]? )?[\p{L}][\p{L}-]{2,}|(?:viên(?: nang)?|thìa|muỗng)(?: thuốc)? [\p{L}][\p{L}-]{2,}|(?:таблетк[уаие]|таблеток|капсул[ауые]?|ложк[уиа]|ложечку|доз[уы]) [\p{L}][\p{L}-]{2,}`),
  r`[\p{L}-]{2,18}(?:이라는|라는|란) ?(?:알)?약|[\p{L}-]{2,18}(?:을|를)? ?(?:한|두|[1-9]) ?(?:알|정|캡슐|숟갈|스푼)(?:을|를|만)? ?(?:먹|드[셨시]|삼[켰키]|복용)|(?:吃|吞|服|喝)了?(?:[一兩两二三1-9])(?:[顆颗粒片勺匙]|膠囊|胶囊)(?:叫|名叫)?[\p{L}-]{2,12}?(?:的?[藥药]|膠囊|胶囊|[錠锭])`,
].join("|"), "giu");
// With the pill first, the next word may simply say that they took it.
const TOOK_IT = /(?<!\p{L})(?:приня(?:л[аи]?|ть|та?|ты)|принима\p{L}+|(?:вы|за|про)?пи(?:л[аи]?|ть)|пь[еёю]\p{L}*|(?:про)?глот\p{L}+|дал[аи]?|дали|даю|давал[аи]?|взял[аи]?|нужно|надо|можно|были|была|есть)(?!\p{L})/iu;
// A packet of salt, a drop of lemon or an egg can be counted the same way.
const FOOD_FORM = /(?<!\p{L})(?:sauce|soy|ketchup|lemon|coffee|juice|tea|powdered milk|snacks?|crackers?|instant|noodles?|salsa|lim[oó]n|miel|caf[eé]|sopa|zumo|mì|trà|cháo|nước|đường|muối|sữa|чая|кофе|соли|сахара|лимона|сока)(?!\p{L})|(?:커피|설탕|소금|주스|간장|올리브유|기름|꿀|생수|물|우유|차) ?(?:한|두|세|[1-9]) ?(?:포|봉|방울|스푼|숟가락)|[一兩两二三四1-9][顆颗粒匙勺包滴](?:[水茶糖鹽盐飯饭湯汤奶油粥蛋麵面菜果]|蘋果|苹果|雞蛋|鸡蛋|水煮蛋|葡萄|番茄|西紅柿|橘子|橙子|香蕉|花生|餅乾|饼干|豆漿|豆浆|咖啡|洋芋片|泡麵|泡面|巧克力|醬油|酱油|堅果|坚果|早上|晚上|睡前|利尿|心臟|血壓)|(?:魚|肉|貢|花枝|牛肉|豬肉|雞肉)丸/iu;
// A spoonful of honey and a tablet of a medicine that *is* printed are both common.
const ORDINARY = /(?<!\p{L})(?:honey|sugar|salt|soup|oil|syrup|sodium|water|yogurt|rice|milk|food|miel|az[uú]car|sal|sopa|agua|leche|noche|mañana|hoy|morning|evening|bedtime|night|daily|usual|regular|these|those|his|her|the|medication|medicine|pressure|heart|mật|nước|muối|đường|sữa|đá|cơm|соли|сахара|м[её]да|воды|молока|супа|утром|вечером|сегодня|вчера|вместо|после|перед|дважды|сразу|каждый|всего|все|всё|обе|уже|как|по|nào|này|sáng|tối|trưa|chiều|mỗi|trước|theo|đúng|trong|buổi|lúc|huyết|tim|lợi|mỡ|được|là|thì|không|một)(?!\p{L})|(?:아침|점심|저녁|처방|먹는|그|평소|오늘|어제|약을|약은|약도) ?(?:한|두|[1-9]) ?(?:알|정|캡슐)|(?:나트륨|소금|설탕|꿀|밥) ?(?:한|두|[1-9]) ?(?:숟갈|스푼)/iu;

// These are packages of food. The packet by itself cannot tell us it held a drug.
const FOOD_PACKAGE = /(?<!\p{L})(?:biscuits?|cookies?|crisps?|chips?|nuts?|oats?|oatmeal|cereal|peanuts?|pretzels?|chocolate|galletas?|patatas|bánh|kẹo|cháo|ngũ cốc|snack|печенья|крекеров|сухариков|орехов|каши|семечек)(?!\p{L})|(?:과자|라면|빵|사탕|견과류|시리얼) ?(?:한|두|[1-9]) ?(?:포|봉)/iu;
// A plant is taken as a remedy with no pill or bottle in the sentence: "he takes ginkgo", 有吃銀杏. Those that nobody cooks with
// count beside any verb of taking. Garlic, ginger or a tea only when they say what it is good for.
const PLANT = byScript([
  [LATIN, word(r`(?:gin[gk]{1,2}o(?: biloba)?|ginseng|(?:st\.?|saint) john'?s wort|echinacea|valerian(?: root)?|hawthorn|ashwagandha|saw palmetto|milk thistle|kava|black cohosh|feverfew|astragalus|dong quai|red yeast rice|holy basil|rhodiola|berberine|kratom|yohimbe|butterbur|dandelion(?: root)?|nettle|moringa|licorice root|red clover)(?! (?:trees?|street|park|bush\p{L}*|hedge\p{L}*|soup|ale))|(?:herbal|natural|home|folk|traditional) (?:remed\p{L}+|medicines?|cures?|drops?|tonics?|mixtures?)|herbs(?= (?:for|to|from|that)(?!\p{L}))|(?:chinese|medicinal|healing) herbs?`)],
  [LATIN, word(r`(?:(?<!árbol de |árboles de )gin[gk]{1,2}o(?: biloba)?|ginseng|valeriana|hierba de san juan|uña de gato|equin[aá]cea|espino (?:blanco|albar)|cola de caballo|moringa|graviola|gu[aá]n[aá]bana en hojas|boldo|[aá]rnica|diente de le[oó]n|palo azul|garra del diablo|cardo mariano|pasiflora|muicle|ruda|ajenjo|chancapiedra|sangre de drago|cuachalalate)|remedios? (?:caser|natural|herbal|de hierbas)\p{L}*|(?:unas |las |sus |algunas )?hierbas (?:para|medicinales|que)|(?:medicina|tratamiento) natural`)],
  [HANGUL, r`은행 ?(?:잎|열매|알|추출)|은행(?=(?:을|도)? ?(?:먹|드[셨시]|구워))|인삼|당귀|산사(?!춘|태|람|나|이)|감초|황기|영지|동충하초|천마(?!총)|헛개|익모초|두충|가시오가피|오가피|천궁|단삼|삼칠|구기자|결명자|상황 ?버섯|약초|민간 ?요법|한방 ?(?:차|즙)|(?:양파|칡|흑염소|호박|배도라지|노니|양배추|여주|민들레|쑥|미나리)즙|달인 ?물`],
  [HAN, r`[銀银]杏(?![樹树林大路])|[當当][歸归](?![鴨鸭雞鸡麵面])|丹[參参]|[參参][茸片]|西洋[參参]|[人高黨党][參参](?![雞鸡])|[聖圣][約约]翰草|[黃黄][耆芪]|[靈灵]芝|冬[蟲虫]夏草|牛樟芝|三七|田七|川芎|天麻|何首[烏乌]|[決决]明子|[紅红][麴曲](?!米?[酒肉])|山楂(?=[茶水丸片]|降|顧|对|對)|羅漢果|罗汉果|魚腥草|鱼腥草|[草中漢汉青][藥药草][藥药]?(?=[茶湯汤方]?)(?<!青草)|偏方|秘方`],
  [LATIN, word(r`bạch quả|(?:nhân|hồng|đan|đẳng|huyền) sâm|(?<!nước )sâm(?! (?:bổ lượng|panh))|(?:nấm )?linh chi|tam thất|đông trùng(?: hạ thảo)?|đinh lăng|xạ đen|giảo cổ lam|atisô|hoa hòe|hoa hoè|đương quy|hoàng kỳ|cỏ ngọt|cỏ mực|nhàu|chùm ngây|hà thủ ô|kim tiền thảo|râu ngô|râu mèo|ngải cứu|thảo dược|lá (?:cây|sen|vối|đu đủ|dâu tằm|ổi)|rễ cây|cây thuốc|(?<=uống )(?:nước )?(?:nấm|lá|rễ|cây|củ|vỏ|hạt) [\p{L}]+|nấm lim(?: xanh)?|(?:thuốc|bài thuốc) (?:nam|dân gian|gia truyền|đông y)`)],
  [CYRILLIC, word(r`гинкго(?: билоба)?|жень-?шен\p{L}*|зверобо\p{L}*|эхинаце\p{L}*|пустырник\p{L}*|боярышник\p{L}*|валериан\p{L}*|валерьян\p{L}*|расторопш\p{L}*|элеутерококк\p{L}*|родиол\p{L}*|золот\p{L}+ корн\p{L}*|ашваганд\p{L}*|чистотел\p{L}*|тысячелистник\p{L}*|хвощ\p{L}*|чаг\p{L}|мухомор\p{L}*|девясил\p{L}*|солодк\p{L}+|мумие|мумиё|(?:лечебн|целебн)\p{L}+ (?:трав|сбор)\p{L}*|травк?[ыуаи](?= (?:от|для|из аптеки))|(?:отвар|настой|сбор)\p{L}*(?: \p{L}+)? (?:трав\p{L}*|шиповник\p{L}*|коры|корня|листьев)|травян\p{L}+ (?:капл|сбор|настой|таблет)\p{L}*|народн\p{L}+ средств\p{L}*`)],
]);
const KITCHEN = byScript([
  [LATIN, word(r`garlic|ginger|turmeric|cinnamon|cayenne|beet(?:root)?(?: juice)?|celery(?: juice)?|parsley|hibiscus|flax(?:seed)?|chia|apple cider vinegar|cider vinegar|lemon balm|herbs?|(?:herbal|green|\p{L}+) tea|ajo|jengibre|c[uú]rcuma|canela|perejil|apio|jamaica|linaza|ch[ií]a|vinagre de manzana|nopal|(?:t[eé]|infusi[oó]n|agua) de [\p{L}]+|hierbas?|hojas? de \p{L}+`)],
  [HANGUL, r`마늘|생강|강황|울금|계피|양파|부추|미나리|비트|홍초|식초|쑥|민들레|(?:[가-힣]+)?(?:즙|차|환|달인)(?=[을를은도이 ])`],
  [HAN, r`大?蒜|[薑姜][黃黄]?|肉桂|洋蔥|洋葱|芹菜|醋|枸杞|[菊玫]花|山楂|[^，。]{1,4}茶|草`],
  [LATIN, word(r`tỏi|gừng|nghệ|quế|cần tây|rau má|giấm|chanh|mật ong|trà [\p{L}]+|lá [\p{L}]+|cây [\p{L}]+`)],
  [CYRILLIC, word(r`чеснок\p{L}*|чесночн\p{L}*|имбир\p{L}*|куркум\p{L}*|кориц\p{L}*|св[её]кл\p{L}*|(?:свекольн|морковн|сельдерейн|калинов|клюквенн)\p{L}* (?:сок|морс)\p{L}*|петрушк\p{L}*|сельдере\p{L}*|калин\p{L}*|рябин\p{L}*|шиповник\p{L}*|каркаде|л[её]н|трав[ауыок]\p{L}*|отвар\p{L}*|насто[йя]\p{L}*|чай из \p{L}+`)],
]);
const GOOD_FOR = /(?<!\p{L})(?:(?:for|against) (?:\p{L}+ )?(?:heart|(?:blood )?pressure|bp|cholesterol|circulation|swelling|memory|joints?|immunity|liver|nerves|arthritis|inflammation)|(?:to|that|which) (?:lowers?|reduces?|brings? down|helps? (?:with )?|controls?|treats?|thins?) (?:\p{L}+ )?(?:heart|blood|pressure|cholesterol|swelling|bp)|as (?:a )?(?:remedy|medicine|cure)|(?:para|contra) (?:(?:el|la|los|su|mi|bajar|controlar|limpiar) ){0,3}(?:coraz[oó]n|presi[oó]n|colesterol|circulaci[oó]n|hinchaz[oó]n|memoria|nervios|h[ií]gado|sangre|articulaciones)|(?:cho|trị|hạ|bổ|giảm|chữa|để|tốt cho|ổn định)(?: (?:trái|bệnh|hạ|giảm|tốt|ổn định))* (?:tim|huyết áp|mỡ máu|mỡ|cholesterol|khớp|trí nhớ|gan|sưng)|(?:от|для|против) (?:\p{L}+ )?(?:сердца|давления|холестерина|сосудов|памяти|от[её]ков|нервов|суставов|печени|иммунитета)|чтобы (?:снизить|сбить|понизить)(?: \p{L}+)? (?:давление|холестерин))(?!\p{L})|(?:심장|혈압|콜레스테롤|고지혈|혈액 ?순환|혈관|기억력|붓기|관절|간)[에이을를 ]{0,2}[^.?!]{0,6}?(?:좋|때문|내리|내려|낮추|낮춰|위해|잡)|[顧顾護护降治保養养補补通][^，。？！]{0,3}(?:心|血壓|血压|膽固醇|胆固醇|血脂|循環|循环|血管|肝|[關关][節节])|[對对](?:心[臟脏]|血[壓压]|膽固醇|胆固醇|血管)(?:很|比較|比较)?(?:好|有[幫帮效])/iu;
const TAKES = /(?<!\p{L})(?:tak(?:e|es|en|ing)|took|had|has|have|having|drank|drinks?|drinking|eat|eats|ate|eating|us(?:e|es|ed|ing)|tr(?:y|ies|ied|ying)|mak(?:e|es|ing)|made|brew\p{L}*|on|gave|giv(?:e|es|ing)|start(?:ed|s)?|swallow\p{L}*|tom\p{L}*|us(?:o|a|é|ó|ando)|beb\p{L}*|com(?:e|o|ió|í)|di|dio|dan?|doy|prob\p{L}*|hac(?:e|en|emos)|hizo|prepar\p{L}*|uống|dùng|ăn|cho|sắc|xài|nấu|pha|дела\p{L}*|варит|варил\p{L}*|прин(?:ял|има)\p{L}*|(?:вы|по)?пи(?:л|ла|ли|ть)|пь(?:ю|[её]т|[её]м|ют)|ест|ем|ела?|съел\p{L}*|да(?:л|ла|ли|ю|[её]т)|завари\p{L}*|употребля\p{L}*)(?!\p{L})|먹|드[시셨셔신십세]|마[시셨셔신]|복용|챙[겨기겼]|달[여인]|끓[여이인]|줬|주[셨시]|[吃喝服用泡燉炖煮熬煎][了著着過过]?/iu;
/** @param {string} typed with straight marks @returns {[number, number] | null} */
function plantIn(typed) {
  for (const [from, to] of parts(typed, STOPS)) {
    const piece = typed.slice(from, to);
    if (!TAKES.test(piece)) continue;
    for (const [list, needs] of /** @type {[ReturnType<typeof byScript>, boolean][]} */ ([[PLANT, false], ...(GOOD_FOR.test(piece) ? [[KITCHEN, true]] : [])])) for (const { 0: words, index } of findAll(list, piece)) {
      const end = index + words.length;
      if (denied(typed, from + index, from + end) || /^(?:water|agua) (?:de )?$/iu.test(words)) continue;
      if (needs && !GOOD_FOR.test(piece.slice(Math.max(0, index - 26), end + 30))) continue;
      return [from + index, from + end];
    }
  }
  return null;
}

/** @param {string} text @param {Sheet} sheet */
function unlisted(text, sheet) {
  if (!sheet.lines.some((l) => l.type === "med" || l.type === "stop")) return null;
  const printed = sheet.lines.map((l) => l.text.toLowerCase()).join("\n"), typed = straight(text), pills = pillsIn(text);
  for (const { names, found: [place] } of pills) if (place && !names.some((name) => printed.includes(name))) return { words: text.slice(...place), inferred: names.includes("insulin") };
  const plant = plantIn(typed);
  if (plant && !printed.includes(typed.slice(...plant).toLowerCase())) return { words: text.slice(...plant), inferred: true };
  const kind = [...typed.matchAll(KINDS)].find(({ 0: words, index }) => !printed.includes(words.toLowerCase()) && !denied(typed, index, index + words.length));
  // "10 ml of cough medicine": so much of it was counted with the drinks.
  if (kind) return { words: text.slice(kind.index, kind.index + kind[0].length), inferred: ML_OF.test(typed.slice(0, kind.index)) || ML_THEN.test(typed.slice(kind.index + kind[0].length)) };
  const syrup = [...typed.matchAll(SYRUPS)].find(({ 0: words, index }) => !printed.includes(words.toLowerCase()) && !denied(typed, index, index + words.length));
  if (syrup) return { words: text.slice(syrup.index, syrup.index + syrup[0].length), inferred: true };
  for (const m of typed.matchAll(SPOON)) {
    const name = m[1] ?? m[2] ?? m[3], at = m.index + m[0].indexOf(name), { f: said } = plain(name);
    if (said.search(FOODS) >= 0 || said.search(DRINKS) >= 0 || WATER.test(name) || WATERS.test(name) || ORDINARY.test(name) || /^(?:[가-힣]*(?:에|로|서|고|씩|만|오늘|아침|점심|저녁|추가|다시|또)$)/u.test(name) || /[今早晚中昨又再還只大約]|[了喝服吃]$/u.test(name) || denied(typed, at, at + name.length) || alcoholIn(name, true).length) continue;
    return { words: text.slice(at, at + name.split(" ")[0].length), inferred: true };
  }
  for (const pattern of [TREATMENT, PILL_WITH_NAME]) for (const { 0: words, index } of typed.matchAll(pattern)) {
    const end = index + words.length;
    if (printed.includes(words.toLowerCase()) || denied(typed, index, end)) continue;
    if (pattern === PILL_WITH_NAME) {
      // The words after a counter may describe making up a missed dose.
      if (/[顆颗粒片](?:[補补]|之[后後]|以後|以后|剩下|[還还]有|就|再|才|可以|行[嗎吗]|會不會|怎么办|怎麼辦|夠[嗎吗]|够[吗嗎])/u.test(words)) continue;
      if (/^(?:mg|mcg|밀리그램|밀리그람)[을를]? |^(?:아침|저녁|점심|새벽|오늘|어제|밤|낮|오전|오후|식후|식전)(?:에|에는|엔|은|는) |(?:는데|인데|해야|말고|먹고|대신|하던|보통|중에?|전에?|후에?|때|해서|니까|라서|어서|아서|모두|전부|그냥|이미|씩|딱|총|또) (?:한|두|세|[1-9]) ?[알정]/iu.test(words)) continue;
      if (/^viên thuốc$/iu.test(words) || ORDINARY.test(words) || TOOK_IT.test(words) || FOOD_FORM.test(words) || FOOD_PACKAGE.test(words) || pills.some(({ found }) => found.some(([a, b]) => a < end && b > index))) continue;
      if (Object.values(BY_USE).some((use) => [...typed.matchAll(use)].some((m) => m.index < end && m.index + m[0].length > index))) continue;
    }
    return { words: text.slice(index, end), inferred: true };
  }
  const absent = MISSING_FROM_LIST.exec(typed);
  if (!absent) return null;
  // "The sheet doesn't mention beer" names the drink. Do not invent a second item.
  const clause = parts(typed, CLAUSE).find(([a, b]) => a <= absent.index && absent.index < b);
  if (clause && findAll(ALCOHOL, typed.slice(...clause)).length) return null;
  return { words: text.slice(absent.index, absent.index + absent[0].length), inferred: true };
}

/** Do they speak of any medicine, or of a drink with alcohol in it? @param {string} text @param {Sheet} sheet */
export const dosesOrDrinks = (text, sheet) => !!(alcoholIn(text).length || pillsIn(text).length || unlisted(text, sheet) || medicinesAt(plain(text).f).length || plain(text).f.search(MEDICINE) >= 0);

/** The first medicine they name that no line of a sheet with medicines names. @param {string} text @param {Sheet} sheet @returns {string | null} always a slice of what was typed */
export function strangerIn(text, sheet) {
  return unlisted(text, sheet)?.words ?? null;
}

/** A medicine by its name, whatever the name is: masked() puts this letter, which no language has, in the place of each of its own. */
const M = r`\uE000+`;
/** @param {string} text @param {ReturnType<typeof pillsIn>} [pills] */
function masked(text, pills = pillsIn(text)) {
  let out = straight(text);
  for (const { found } of pills) for (const [from, to] of found) out = out.slice(0, from) + "\uE000".repeat(to - from) + out.slice(to);
  return out;
}
const PILL = `(?:pills?|doses?|tablets?|capsules?|medicines?|medications?|meds|${M})`, PILL_ES = `(?:pastillas?|pastillitas?|medicinas?|medicamentos?|tabletas?|c[aá]psulas?|dosis|remedios?|${M})`, PILL_RU = `(?:(?:таблет|лекарств|доз|пилюл|капсул)\\p{L}*|${M})`, PILL_VI = `(?:thu[oố]c|vi[eê]n|li[eề]u|${M})`, YAK = r`약(?! ?\d| ?(?:한|두|세|네) ?(?:시간|잔|컵|병|캔|리터))`, PILL_ZH = `(?:[藥药顆颗粒]|膠囊|胶囊|${M})`;
/** Up to four words between the verb and the pill. A glass is none of them: "skipped the water with his pills". */
const NEAR = r`(?: (?!what|which|when|where|how|who|name|the name|time|glass|cups?(?!\p{L})|bottle|liters?|litres?|water(?! (?:pill|tablet))|drink|qu[eé]|cu[aá]l|cu[aá]ndo|vaso|agua|l[ií]quido|как|что|когда|стакан|вод[аыу])[\p{L}\d'’]+,?){0,4}`;
/** What is no dose: "one more glass", "2 more hours". */
const NO_DRINK = r`(?! (?:small |big |full |little )?(?:glass|cup|bottle|can|sip|lit|ounce|oz|ml|mg|drink|water(?! (?:pill|tablet))|coffee|tea|soda|juice|beer|bowl|serving|hour|minute|day|week|time|pound|lb|kg|question|thing))`;
/** A dose that was missed, doubled, halved, added or stopped, in the words that say so. "I forgot which pills are for tonight" is none of them. */
const CHANGED = byScript([
  [LATIN, word([
    `(?:forgot(?:ten)?|forgets?|miss(?:ed|es|ing)?|skip(?:ped|s|ping)?|doubl(?:e|es|ed|ing)|tripl(?:e|es|ed|ing)|stop(?:s|ped|ping)?|quit(?:s|ting)?|halv(?:e|es|ed|ing)|split(?:s|ting)?|cut(?:s|ting)?|crush(?:ed|es|ing)?|paus(?:e|es|ed|ing)|delay(?:s|ed|ing)?|increas(?:e|es|ed|ing)|rais(?:e|es|ed|ing)|lower(?:s|ed|ing)?|reduc(?:e|es|ed|ing)|chang(?:e|es|ed|ing)|switch(?:es|ed|ing)?|r[au]n out of|(?:com(?:e|ing)|go(?:ing)?|went|came) off)(?: (?:to )?(?:take|taking|give|giving))?${NEAR} ${PILL}`,
    `(?:forgot|forgets?|didn'?t|did not|hasn'?t|has not|haven'?t|never) (?:to )?(?:take|taken|took|give|given|gave|get|got|swallow)${NEAR} ${PILL}`, `(?:(?:is|am|are|was)(?: not|n'?t)|stopped|quit) taking${NEAR} ${PILL}`,
    `(?:(?:an|one|two|some|\\d) extra|(?:a )?double|(?:a )?half(?: of)?(?: an?)?|(?<!(?<!\\p{L})(?:is there|are there|was there|there's|there is|what's|what is|any|the|which|has|gets) )another|one more|two more)${NO_DRINK}${NEAR} ${PILL}`, `(?:one|two|three|\\d) (?:extra|more|instead of (?:one|two|\\d))${NO_DRINK}`,
    `(?:took|taken|gave|given|swallowed)(?: \\p{L}+){0,2} (?:two|three|four|five|\\d|too many|too much|both|extra)(?!\\p{L})[^.?!]{0,30}(?:by (?:mistake|accident)|accidentally|instead of (?:one|two|\\d|half))`, `(?:accidentally|mistakenly) (?:took|take|gave|doubled|had)${NEAR} (?:${PILL}|two|three|four|both)`,
    `(?:took|taken|gave|given)${NEAR} ${PILL}(?: \\p{L}+){0,2} (?:twice(?! (?:a|per|each|every|daily))|by mistake|by accident|too late|too early|late)`, `too many${NEAR} ${PILL}|overdos\\p{L}+`, `(?:off|without)(?: (?:his|her|my|the|all|any|their|your|taking|of)){0,3} ${PILL}`,
    `${PILL}(?: (?:that|which|i|he|she|we|they|was|were|got|is|are|has been|have been|already|just)){0,3} (?:missed|forgotten|forgot|skipped|halved|doubled|crushed|stopped|split)`,
    `(?:neighbou?r|friend|coworker|roommate|somebody|someone)(?: else)? (?:gave|lent|offered|handed|shared)${NEAR} ${PILL}|(?:neighbou?r|friend|someone else|somebody else)'?s'? ${PILL}`,
  ].join("|"))],
  [LATIN, word([
    `(?:(?:me|se|le|nos|les) (?:(?:me|le|les|nos) )?)?olvid(?:[oóeéa]|amos|ado|aron)(?: (?:de )?(?:tomar|dar)\\p{L}*)?(?: de)?${NEAR} ${PILL_ES}`, `se (?:me|le|les|nos) (?:pas[oó]|pasaron|fue|fueron)(?: la hora)?(?: de)?(?: (?:tomar|dar)\\p{L}*)?${NEAR} ${PILL_ES}`,
    `no (?:(?:me|se|le|les|te) (?:l[ao]s? )?)?(?:tom(?:[oóeé]|amos|aron)|he tomado|ha tomado|han tomado|di|dio|dimos)${NEAR} ${PILL_ES}`, r`no (?:me|se) tom[oóeé] nada(?=[^?]*pastill|[^?]*(?:me|se) las? (?:tom|pued))`,
    r`(?:dej(?:ar|[oóeéa]|amos|aron|ado|ando)) de (?:tomar|dar)\p{L}*(?! (?:agua|l[ií]quido|refresco|alcohol|cerveza|vino|caf[eé]))`, `(?:puedo|puede|debo|debe) (?:dejar(?:la|las|lo|los)|suspender)(?:${NEAR} ${PILL_ES})?|(?:la|las|lo|los) (?:puedo|puede) dejar`,
    `(?:suspend(?:[ií]|i[oó]|er|ido)|abandon(?:[oóeé]|ar|ado)|dej(?:[oóeé]|ar)|salt(?:ar(?:me|se|nos|le)?|[oóeéa]|aron|amos|ado))(?: (?:la|las|el|los|mi|mis|su|sus|una?|esa|de|toma|dosis)){0,3} ${PILL_ES}`,
    `(?:part(?:[ií]|i[oó]|ir\\p{L}*|ido|o)|cort(?:[eéoóa]|ar\\p{L}*|ado)|divid\\p{L}+|mach\\p{L}+|tritur\\p{L}+|duplic\\p{L}+|dobl(?:[oóeé]|ar|ado)|aument\\p{L}+|reduj\\p{L}+|reduc\\p{L}+|disminu\\p{L}+|cambi(?:[oóeé]|ar|ado|aron))${NEAR} ${PILL_ES}`, r`(?:por|a) la mitad`, r`(?:s[oó]lo |nada m[aá]s )media(?!\p{L}| (?:hora|taza|botella))`,
    `(?:dos|tres|cuatro|\\d)(?: \\p{L}+){0,2} ${PILL_ES}[^.?!]{0,30} en (?:vez|lugar) de (?:una?|dos|\\d)(?!\\p{L})`, `tom[oóeé]${NEAR} ${PILL_ES}(?: \\p{L}+){0,3} (?:por error|por equivocaci[oó]n|sin querer|dos veces(?! (?:al|por)))`, `ya no (?:me |se |le )?(?:l[ao]s? )?(?:toma|tomo|doy)${NEAR} ${PILL_ES}`,
    `(?:doble|media|otra|una)${NEAR} ${PILL_ES} m[aá]s|(?:doble|media|(?<!(?<!\\p{L})(?:la|hay|alguna|qu[eé]) )otra)${NEAR} ${PILL_ES}|(?:la |lo |las )?tom\\p{L}+ (?:el )?doble(?! de (?:agua|l[ií]quido))`, r`(?:me |se |le )?l[ao]s (?:tomo|toma|doy|puedo tomar|puede tomar)[^.?!]{0,14} (?:junt[ao]s|de una vez|de golpe)`,
    `(?:vecin[oa]|amig[oa]|compa[nñ]er[oa])(?: (?:me|le|nos))? (?:dio|prest[oó]|regal[oó]|ofreci[oó])${NEAR} ${PILL_ES}`,
  ].join("|"))],
  [HANGUL, `(?:${YAK}|알|정|먹는|먹기|드시는|복용|${M})(?!지|[^.?!]{0,10}(?:는지|무슨|어떤|뭐|몇))[^.?!]{0,16}?(?:깜빡|깜박|까먹|잊|빼 ?먹|빠뜨|빠트|걸렀|걸러|거르|건너뛰|건너뛴|놓쳤|놓치|놓친)\\p{L}*|(?:${YAK}|${M})[^.?!]{0,10}?(?:못|안) ?(?:먹었|드셨|먹은|드신|먹였|챙겨 ?먹)\\p{L}*`],
  [HANGUL, `(?:${YAK}|알|정|복용|${M})[을를도]? ?(?:두|세) ?번(?:이나)? ?(?:먹었|먹은|먹고|드셨|드신)\\p{L}*|(?:${YAK}|알|정|복용|${M})[^.?!]{0,16}?(?:끊|중단|그만 ?(?:먹|드|두))\\p{L}*|두 ?배로?(?! ?마)(?: ?(?:먹|드)\\p{L}*)?|(?:한|두|세|반) ?알 ?(?:을 ?|만 ?)?더(?! ?있)(?: ?(?:먹|드)\\p{L}*)?|반 ?알만?`],
  [HANGUL, `(?:${YAK}|알|정|${M})(?:(?!물|마시|마셔)[^.?!]){0,14}?(?:쪼개|쪼갰|쪼갠|반으로|절반|반만|잘라|잘랐|자르|부숴|부쉈|빻|갈아)\\p{L}*|실수로[^.?!]{0,24}?(?:먹|드셨|드신)\\p{L}*|(?:두|세|네|\\d) ?알(?:을|씩)? ?(?:한꺼번에|한 ?번에|(?:한|두) ?알 ?대신)(?: ?(?:먹|드)\\p{L}*)?|(?:한꺼번에|몰아서) ?(?:다 |두 ?알 |같이 )?(?:먹|드)(?!는|시는)\\p{L}*`],
  [HANGUL, `(?:${YAK}|용량|${M})[^.?!]{0,8}?(?:줄여|줄이|줄였|늘려|늘리|늘렸|바꿔|바꾸|바꿨)\\p{L}*|(?:이웃|옆집|친구|지인)[^.?!]{0,16}?(?:준|줬|주신|주셨|나눠)[^.?!]{0,6}?약`],
  [HAN, `(?:[藥药劑剂]|${M}|[顆颗粒](?![^,，。]{0,8}[藥药]))[^,，。？?！!]{0,8}(?:忘(?:了|記|记)?(?:吃|服)?|漏(?:吃|服|掉|了)|[沒没]有?[吃服])|忘(?:了|記|记)?了?(?:吃|服|給|给)[^,，。？?！!]{0,8}|漏[吃服掉]了?|[沒没]有?再?[吃服][到上過过]?(?:早上|晚上|中午|今天|昨天|睡前|那|這|这|的|血壓|血压|利尿|心臟|心脏|降壓|降压|膽固醇|胆固醇|任何|[一兩两三四\\d]){0,4}${PILL_ZH}`],
  [HAN, `停(?:[藥药]|掉|吃|服|用)|(?:[藥药劑剂]|${M})[^,，。？?！!]{0,8}停(?![電电車车水])|[不沒没](?:再|繼續|继续|想再)[吃服]|加倍|[雙双][倍份]|(?:多|補|补)(?:吃|服)(?![^,，。]{0,2}[鹽盐菜飯饭])[^,，。？?！!]{0,6}|[兩两][顆颗][補补]回[來来]|[減减加]量|半[顆颗粒片]|[減减]半|吃一半|(?:切|剝|剥|掰|分)[成開开]?[一兩两對对]?半|切[開开]|磨[碎粉]|不小心[^,，。？?！!]{0,14}[吃服][^,，。？?！!]{0,6}|[吃服]了?[兩两三四\\d][顆颗粒次](?=[^。？?！!]{0,14}(?:[應应][該该]|本[來来]|原本|不是))|重[複复覆][吃服]|[吃服][錯错]|(?:鄰居|邻居|朋友|別人|别人)[^,，。？?！!]{0,6}[藥药]`],
  [LATIN, word([
    `qu[eê]n (?:kh[oô]ng )?(?:u[oố]ng|cho)(?: (?:thu[oố]c|vi[eê]n|li[eề]u)(?: (?!r[oồ]i)\\p{L}+){0,2}| ${M})?|qu[eê]n (?:m[aấ]t )?(?:c[uữ] |li[eề]u )?(?:${M}|(?:thu[oố]c|vi[eê]n|li[eề]u)(?! (?:n[aà]o|g[iì])(?!\\p{L}))(?: ${M})?)`,
    `(?:l[oỡ]|bỏ|bo) (?:qu[eê]n |l[oỡ] )?(?:li[eề]u|c[uữ]|vi[eê]n|thu[oố]c|${M})(?: (?!r[oồ]i|bu[oổ]i|t[oố]i|s[aá]ng|nay|lu[oô]n|c[uũ]ng|cho|v[oớ]i|kh[oô]ng)\\p{L}+){0,2}`, `(?:ch[uư]a|kh[oô]ng|ko|hông|hong) (?:c[oó] |ch[iị]u |mu[oố]n )?u[oố]ng ${PILL_VI}(?: ${M})?`,
    `(?:ng[uư]ng|ng[uừ]ng|ngh[iỉ] u[oố]ng|th[oô]i u[oố]ng|d[uừ]ng u[oố]ng)(?: u[oố]ng)?(?: (?:(?:thu[oố]c|vi[eê]n)(?: (?!r[oồ]i|lu[oô]n|cho|v[oớ]i)\\p{L}+){0,2}|${M}))?`, r`u[oố]ng b[uù]|g[aấ]p [đd][oô]i|(?:th[eê]m|n[uử]a) (?:(?:m[oộ]t|1|hai|2) )?(?:vi[eê]n|li[eề]u)|(?:gi[aả]m|t[aă]ng|[đd][oổ]i) li[eề]u`,
    `l[oỡ] (?:tay )?u[oố]ng (?:nh[aầ]m |th[eê]m |t[oớ]i )?(?:(?:\\d|hai|ba|b[oố]n) )?${PILL_VI}|u[oố]ng (?:nh[aầ]m|d[oồ]n|g[oộ]p|tr[eễ])(?: ${PILL_VI})?|u[oố]ng (?:\\d|hai|ba|b[oố]n) vi[eê]n[^.?!]{0,30}thay v[iì]`, r`b[eẻ] (?:[đd][oô]i|n[uử]a|ra)|c[aắ]t (?:[đd][oô]i|n[uử]a)|nghi[eề]n(?: thu[oố]c)?`, `(?:hàng xóm|người khác)(?: \\p{L}+){0,2} (?:cho|đưa)(?: \\p{L}+){0,3} ${PILL_VI}|thuốc của (?:hàng xóm|người khác)`,
  ].join("|"))],
  [CYRILLIC, word([
    `забы(?:л|ла|ли|ваю)(?: \\p{L}+){0,2} (?:принять|выпить|дать)(?:${NEAR} ${PILL_RU})?|забы(?:л|ла|ли) (?:про )?${PILL_RU}|забы(?:л|ла|ли)${NEAR} ${PILL_RU}`, `(?:пропусти(?:л|ла|ли|ть)|не (?:приня(?:л|ла|ли)|принима(?:л|ла|ю|ет)|выпи(?:л|ла|ли)|пи(?:л|ла|ли)|пью|пь[её]т|дал|дала|дали))${NEAR} ${PILL_RU}`,
    `${PILL_RU}(?: \\p{L}+){0,2} (?:забы(?:л|ла|ли)|пропусти(?:л|ла|ли)|не (?:приня(?:л|ла|ли)|выпи(?:л|ла|ли)|пи(?:л|ла|ли)|дал\\p{L}?))`, `(?:переста(?:ть|л|ла|ли)|броси(?:ть|л|ла|ли)|прекрати(?:ть|л|ла|ли)|прекращать|бросать)(?! (?:пить |принимать )?(?:вод|пив|вин|алкогол|кур|кофе|чай|сок))(?: (?:е[её]|их|его))?(?: (?:пить|принимать|давать))?(?:${NEAR} ${PILL_RU})?`,
    `(?:отмени|удвои|увеличи|уменьши|снизи|измени|поменя|замени)(?:ть|л|ла|ли)${NEAR} ${PILL_RU}|двойн\\p{L}+${NEAR} ${PILL_RU}|лишн\\p{L}+ ${PILL_RU}`, `(?:разреза|раздели|разломи|раскроши|раздави|растол)\\p{L}*${NEAR} (?:${PILL_RU}(?: пополам)?|пополам)|половин(?:у|ку|ки)(?:(?: \\p{L}+)? ${PILL_RU}|(?=\\s*(?:[.,!?;]|$)))|(?:пол|половин\\p{L}+ )таблетк\\p{L}+`,
    `(?:ещ[её]|сразу) (?:одну|две|2)(?: ${PILL_RU}|(?! \\p{L}))`, `(?:по ошибке|случайно|нечаянно)(?: \\p{L}+){0,2} (?:выпи|приня|дал)\\p{L}*|(?:выпи|приня|дал)\\p{L}*[^.?!]{0,40} (?:по ошибке|случайно|вместо (?:одно\\p{L}+|двух|1|2)|два раза(?! в)|дважды(?! в))`, `больше не (?:пью|пь[её]т|принима\\p{L}+)(?! (?:вод|пив|вин|алкогол|кофе))`, `(?:сосед|подруг|знаком|друг)\\p{L}*(?: \\p{L}+)? да(?:л|ла|ли)${NEAR} ${PILL_RU}`,
  ].join("|"))],
]);
/** The rest of them: too late or too early, once more, come up again, or somebody else's. */
const LATE = byScript([
  [LATIN, word([
    `(?<!(?:when|what|which)(?!\\p{L})[^.?!]{0,30})(?:take|takes|taking|took|taken|give|gives|giving|gave|given|have|had)${NEAR} ${PILL}(?: [\\p{L}\\d]+){0,3} (?:late(?! (?:at night|in the))|(?:hours?|hrs?|minutes?|bit|little|much|too) (?:late|later|early|earlier)|early(?=\\s*(?:[?.!,]|$))|again|once more)`,
    `(?:(?:threw|throw|throws|throwing) up|vomit\\p{L}*|puk(?:ed|es|ing)|sp[ai]t (?:out|up))[^.?!]{0,40} ${PILL}|${PILL}[^.?!]{0,40} (?:(?:threw|throw|throws|throwing) (?:\\p{L}+ )?up|vomit\\p{L}*|puk(?:ed|es|ing)|sp[ai]t (?:\\p{L}+ )?(?:out|up))`,
    `(?:take|taking|took|taken|have|give|giving|gave|given)(?: (?:him|her|them))?(?: some| a bit| a little)? more(?: of)?(?: (?:his|her|my|the|this|that))? ${PILL}`,
    `(?:give|gave|giving) (?:him|her|them)(?: (?:one|some|two|half))?(?: of)? my${NEAR} ${PILL}|(?:take|took|taking|use|try|borrow(?:ed)?)(?: (?:one|some|two))?(?: of)? (?:my |his |her |the )?(?:wife|husband|mom|mother|dad|father|son|daughter|brother|sister|friend|neighbou?r|roommate)'?s'?${NEAR} ${PILL}`,
  ].join("|"))],
  [LATIN, word([
    `${PILL_ES}[^.?!]{0,30} (?:horas?|minutos?|muy|demasiado|m[aá]s) (?:tarde|temprano)|${PILL_ES}[^.?!]{0,30} (?:otra vez|de nuevo|antes de tiempo|fuera de hora)`, `(?:vomit(?:[oóeé]|ado|ar|ando)|devolvi[oó]|escupi[oó])[^.?!]{0,40} ${PILL_ES}|${PILL_ES}[^.?!]{0,40} (?:vomit(?:[oóeé]|ado|ar|ando)|devolvi[oó]|escupi[oó])`,
    `(?:tom\\p{L}+|dar\\p{L}*|doy|di|dio)(?: un poco)?(?: de)? m[aá]s ${PILL_ES}`, `${PILL_ES} de mi (?:espos[oa]|marido|mujer|mam[aá]|pap[aá]|madre|padre|herman[oa]|hij[oa]|vecin[oa]|amig[oa])`,
  ].join("|"))],
  [HANGUL, `(?<![가-힣]|[을를] )(?:약|${M})[^.?!]{0,20}?(?:늦게|늦었|늦은 ?시간|미리|일찍)(?! ?(?:먹는|드시는))(?: ?(?:먹|드)\\p{L}*)?|(?:${YAK}|${M})(?:(?!언제|물|밥|국|음식|간식)[^.?!]){0,14}?(?:또|다시|더) ?(?:먹|드[시셔실려릴셨신])\\p{L}*|(?:${YAK}|${M})[^.?!]{0,16}?(?:토했|토해|토하|뱉|게워)\\p{L}*|(?<![가-힣])(?:남편|아내|엄마|아빠|어머니|아버지|제|내) ?약(?:을|도)? ?(?:줘|주어|드려|나눠)\\p{L}*`],
  [HAN, `(?:[藥药劑剂顆颗]|${M}|[吃服])[^,，。？?！!]{0,6}(?<![今昨每早當当])(?:晚|遲|迟|早|提前|延後|延后)了?(?:[一兩两二三四五六七八\\d半幾几]+個?个?半?(?:小時|小时|鐘頭|钟头|分鐘|分钟)|(?:一?點|一点)?[吃服])|(?<![今昨每早當当])(?:晚|遲|迟)(?:了|點|点|一點|一点)[吃服]|提[前早][吃服]|[再又][吃服]了?(?:[一多兩两]?[次顆颗粒]|一?[點点些](?=[^,，。？?！!]{0,6}(?:[藥药劑剂]|${M})))|(?:嘔|呕)?吐(?:了|出|掉)|嘔吐|呕吐`],
  [LATIN, word([
    `u[oố]ng(?: (?!sáng)\\p{L}+){0,4} (?:trễ|muộn|sớm(?! nhất))(?: (?:\\d+|\\p{L}+) (?:tiếng|giờ|phút))?|(?:u[oố]ng|cho) lại(?: ${PILL_VI})?|u[oố]ng th[eê]m (?:thu[oố]c|${M})`, `(?:${PILL_VI}|u[oố]ng)[^.?!]{0,30} (?:ói|nôn|mửa)(?: ra)?|(?:ói|nôn|mửa)[^.?!]{0,30} ${PILL_VI}`,
  ].join("|"))],
  [CYRILLIC, word([
    `(?:приня|выпи|да|пи|принима|дава)(?:ть|л|ла|ли)(?: [\\p{L}\\d]+){0,5} (?:позже|раньше времени|раньше срока|поздно|повторно|снова|заново|опять|ещ[её] раз)|(?:можно|нужно|приня\\p{L}+|выпи\\p{L}+|да\\p{L}+)(?: (?:ей|ему|мне|им))? ещ[её] ${PILL_RU}|(?:опоздал|запоздал)\\p{L}?[^.?!]{0,16} ${PILL_RU}`, `(?:вырвал|стошнил|рвал|рвот|выплюну)\\p{L}*[^.?!]{0,40} ${PILL_RU}|${PILL_RU}[^.?!]{0,40} (?:вырвал|стошнил|выплюну)\\p{L}*`,
  ].join("|"))],
]);
/** Pills are spoken of at all: "two more" alone may be bottles of water. */
const ANY_PILL = new RegExp([r`\uE000`, word(PILL), word(PILL_ES), word(PILL_RU), `${YAK}|(?<![가-힣]|[을를] )약(?=[^.?!]{0,12}(?:늦게|늦었|미리|일찍))|(?:한|두|세|반|몇) ?알|[藥药顆颗粒劑剂]`, word("thu[oố]c|vi[eê]n|li[eề]u"), word("no (?:me|se) tom[oóeé] nada")].join("|"), "iu");
/** "He never missed a pill": then nothing was. */
const NEVER = /(?<!\p{L})(?:never|(?:did|has|have|had|do|does)(?:n'?t| not)|(?:no|nunca|jam[aá]s)(?: (?:se|me|le)){0,2}(?: h[ae])?|không(?: bao giờ| hề)?|chưa(?: bao giờ| từng| hề)?|никогда не|ни разу не|не)(?: ever)? $|(?:從不|从不|[沒没]有?)$/iu;
const LACK = /^(?:forg|miss|skip|doubl|stop|quit|(?:(?:me|se|le) ){0,2}olvid|salt|dej|quên|bỏ|ngưng|ngừng|забы|пропуст|忘|漏|停)/iu;
// A use can stand in for the label on the bottle. Only a purpose on this sheet
// supplies a count. "Two water pills" and "two heart pills" are not the same.
/** @type {Record<string, RegExp>} */
const BY_USE = {
  "extra-water": /(?<!\p{L})(?:water (?:pills?|tablets?)|diuretics?|diur[eé]tic[oa]s?|pastillas? (?:del agua|para (?:eliminar )?(?:el )?(?:agua|l[ií]quido))|(?:thuốc )?lợi tiểu|мочегонн\p{L}*|диуретик\p{L}*)(?!\p{L})|이뇨제|(?:붓기|물) ?약|利尿(?:劑|剂|[藥药])|排水[藥药]/giu,
  heart: /(?<!\p{L})(?:heart (?:pills?|tablets?|medication|medicines?|meds?)|(?:pills?|tablets?|medication|medicine) for (?:the |my |his |her )?heart|(?:pastillas?|medicinas?|medicamentos?) (?:del|para el) coraz[oó]n|thuốc tim|сердечн\p{L}* таблетк\p{L}*|(?:таблетк\p{L}* )?(?:для|от) сердца)(?!\p{L})|심장 ?약|心[臟脏][藥药]/giu,
  "blood-pressure": /(?<!\p{L})(?:(?:(?:blood )?pressure|bp) (?:pills?|tablets?|medication|medicines?|meds?)|(?:pills?|tablets?|medication|medicine) for (?:my |his |her |high )?(?:blood )?pressure|(?:pastillas?|medicinas?|medicamentos?) (?:de |para )?(?:la )?presi[oó]n|thuốc (?:hạ )?huyết áp|(?:таблетк\p{L}* )?от давления)(?!\p{L})|혈압 ?약|(?:血[壓压]|降[壓压])[藥药]/giu,
  cholesterol: /(?<!\p{L})(?:cholesterol (?:pills?|tablets?|medication|medicines?|meds?)|(?:pills?|tablets?|medication|medicine) for (?:my |his |her |high )?cholesterol|(?:pastillas?|medicinas?|medicamentos?) (?:del|para el) colesterol|thuốc (?:hạ )?mỡ máu|(?:таблетк\p{L}* )?от холестерина)(?!\p{L})|(?:콜레스테롤|고지혈증) ?약|(?:膽固醇|胆固醇|血脂)[藥药]/giu,
};
const PILL_N = r`(?<![\d.,])(?:\d{1,2}|(?<!\p{L})(?:one|two|three|four|five|six|un[ao]?|dos|tres|cuatro|cinco|seis|một|hai|ba|bốn|năm|sáu|одн[ауо]|один|дв[ае]|три|четыре|пять|шесть)(?!\p{L})|한|두|세|네|다섯|여섯|[一二兩两三四五六])`;
const PILL_UNIT = r`(?:pills?|tablets?|capsules?|doses?|pastillas?|tabletas?|comprimidos?|c[aá]psulas?|viên|liều|таблет\p{L}*|капсул\p{L}*|доз\p{L}*|[알정]|캡슐|[顆颗粒份片]|膠囊)`;
const BEFORE_DRUG = new RegExp(r`(${PILL_N})(?: ?${PILL_UNIT}(?: (?:of|de|thuốc))?)? *$`, "iu");
const AFTER_DRUG = new RegExp(r`^(?:[은는을를만도]? *(?:아침에?|저녁에?|밤에?|한꺼번에|딱)?| *(?:(?:早上|晚上|一起|只|才|就|[吃服]用?了?){1,5})|(?: (?:at bedtime|this morning|anoche|por la (?:mañana|noche)|tom[oóeé]|took|swallowed|uống|chỉ|утром|вечером|на ночь|выпил[аи]?|принял[аи]?|только)){0,4})[ ,:-]*(${PILL_N}) ?${PILL_UNIT}`, "iu");
const ONE_PILL = /^(?:1|one|un[ao]?|một|одн[уао]|один|한|一)$/iu, TWO_PILLS = /^(?:2|two|dos|hai|дв[ае]|두|[二兩两])$/iu;
const MIXED_UP = /(?<!\p{L})(?:mixed (?:up (?:my|his|her|the) (?:pills|tablets|doses|meds)|(?:my|his|her|the) (?:pills|tablets|doses|meds) up)|got (?:the |my |his |her )?(?:dose|pills|tablets) wrong|(?:me |se )?(?:equivoqu[eé]|equivoc[oó]|confund[ií]|confundi[oó]) (?:de|con) (?:la |las )?(?:dosis|pastilla\p{L}*)|no (?:(?:me|se|le) )?tom[oóeé] (?:la|las|el) de (?:la (?:mañana|noche|tarde)|anoche|hoy)|nhầm (?:liều|thuốc|viên)|перепутал[аи]?(?: дозу| таблетки| лекарство)?|ошиб\p{L}* (?:с дозой|в дозировке))(?!\p{L})|(?:약|용량|복용량|알약)[을를이가]? ?(?:헷갈|혼동|잘못|착각)\p{L}*|(?:같이|한꺼번에|한번에) ?(?:두|세|[2-9]) ?(?:회|번|봉|포) ?분|(?:一起|一[次口]|合在一起|同時)?[吃服]了?[兩两二三四2-9]份|[吃服]錯(?:了)?(?:份量|劑量)|弄錯劑量/iu;

// A time attached to a drink or another sentence is not the time of a dose.
// Compare the slot on the named line, never assume that all pills share a clock.
/** @type {[string, RegExp][]} */
const DOSE_TIMES = [
  ["morning", /(?<![\p{L}\d])(?:[6-9]|1[01])(?::\d\d)? ?a[.]?m[.]?(?!\p{L})/giu],
  ["bedtime", /(?<![\p{L}\d])(?:(?:[6-9]|1[01])(?::\d\d)? ?p[.]?m[.]?|(?:1[89]|2[0-3])(?::[0-5]\d| ?(?:시|[點点]|h|giờ|часов)))(?![\p{L}\d])/giu],
  ["morning", /(?<!\p{L})(?:morning|mornings|breakfast|at dawn|(?:la |esta )?mañana|desayuno|(?:buổi )?sáng(?: nay)?|утром|утра|с утра|завтрак\p{L}*)(?!\p{L})|아침|오전|새벽|早[晨上飯饭餐]|上午|今早/giu],
  ["noon", /(?<!\p{L})(?:noon|midday|lunchtime|lunch|afternoon|mediod[ií]a|almuerzo|al mediod[ií]a|por la tarde|(?:buổi )?(?:trưa|chiều)|обед\p{L}*|дн[её]м|полдень|после обеда|(?:12|[1-5])(?::\d\d)? ?p[.]?m[.]?)(?!\p{L})|점심|한낮|정오|오후|中午|午餐|下午/giu],
  ["bedtime", /(?<!\p{L})(?:evening|night|tonight|bedtime|before bed|at dinner|dinnertime|cena|(?:la |esta )?noche|anoche|acostarse|antes de dormir|(?:buổi )?tối|đêm|trước khi ngủ|вечером|вечера|на ночь|перед сном|ночью|ужин\p{L}*)(?!\p{L})|저녁|밤|자기 ?전|취침|잠들기 ?전|晚上|晚餐|今晚|睡前|夜裡/giu],
];
const DOSE_END = /[。？！；，!?;,\n]|\.(?!\d)| (?:and|but|y|pero|và|nhưng|и|но) |(?<=먹고|먹었고|드셨고|복용하고|복용했고|드시고|챙기고) |그리고|그런데|然後|然后/iu;
const TOOK_DOSE = /(?<!\p{L})(?:took|taken|taking|gave|given|swallowed|had|tom[oóeé]|tomado|tomaron|tomamos|di|dio|dieron|dimos|uống|dùng|принял[аи]?|выпил[аи]?|пил[аи]?|дал[аи]?|принима\p{L}*)(?!\p{L})|먹[었고은는어]|드[신셨시]|복용|챙[겨겼]|[吃服吞]/iu;
const OTHER_AMOUNT = /\d\s*(?:m[lL]|[lL](?!\p{L})|lit\p{L}*|cups?|oz|lb|kg|мл|л(?!\p{L})|литр\p{L}*|кг|리터|밀리|公升|毫升|公斤)|(?<!\p{L})(?:water|juice|coffee|sodium|weight|agua|sodio|peso|nước|natri|вод[уыа]|натри[яй]|вес)(?!\p{L})|물(?:은|을|도|이)? |체중|나트륨|喝水|體重/iu;
/** @param {string} text @param {number} from @param {number} to @param {Record<string, number>} doses */
function otherTime(text, from, to, doses) {
  const left = text.slice(Math.max(0, from - 55), from).split(DOSE_END).at(-1) ?? "";
  const right = text.slice(to, to + 55).split(DOSE_END)[0];
  if (!TOOK_DOSE.test(left + " " + right) && !/(?:\d+ ?(?:mg|мг)|at bedtime|at noon|at night|al mediodía|на ночь|睡前)/iu.test(left + " " + right)) return null;
  for (const [slot, pattern] of DOSE_TIMES) {
    if (doses[slot] > 0 || (slot === "bedtime" && doses.evening > 0)) continue;
    for (const [part, before] of /** @type {[string, boolean][]} */ ([[left, true], [right, false]])) {
      for (const m of part.matchAll(pattern)) {
        const gap = before ? part.slice(m.index + m[0].length) : part.slice(0, m.index);
        if (gap.length > 38 || OTHER_AMOUNT.test(gap)) continue;
        // A morning pill is a name, even when they are asking about it at night.
        if (before && /^(?:약|藥|药| (?:pill|tablet|dose|medication|pastilla))/iu.test(gap)) continue;
        return before ? text.slice(from - left.length + m.index, to) : text.slice(from, to + m.index + m[0].length);
      }
    }
  }
  return null;
}

// A strength, colour or time often separates the verb from the pill. These words
// require a nearby medicine too. By themselves a late meal or an empty bottle say nothing.
const DOSE_PROBLEM = new RegExp([
  word(r`instead of|in place of|swapp(?:ed|ing)|replac(?:ed|ing)|trad(?:ed|ing)|substitut\p{L}*|sustitu\p{L}*|reemplaz\p{L}*|thay cho|đổi|заменил\p{L}*|en lugar del|en vez del|(?:no|a[uú]n no) (?:he |ha |han |hemos )?podido (?:recoger|comprar|retirar|conseguir)|no (?:me |le )?(?:han |ha )?(?:surtido|entregado|despachado)|(?:chưa|không) (?:giao|phát|cấp|phát được|có để bán)|не (?:смог\p{L}*|получилось|удалось|удал[ао]сь) (?:выдать|купить|получить|забрать|найти)`),
  r`대신(?:에)?|말고|代替|取代|[當当]成|[誤误]服|拿[錯错]了?|[藥药]局[還还]?[沒没]有?(?:配|送|開|开|拿|給|给)[好到齊齐]?`,
  word(r`dej[eéó] sin (?:tomar|dar)|tom[eéó] (?:s[oó]lo|nada m[aá]s) un[ao]`),
  word(r`(?:ran|run|running|we're|i'm|he's|she's|they're|are|am|is|was|were|all) (?:all |completely )?out of|(?:no|none) (?:pills? |tablets? )?left|(?:haven't|hasn't|hadn't|didn't|not|never|couldn't|can't|has not|have not|did not) (?:yet |been )?(?:fill\p{L}*|refill\p{L}*|pick\p{L}* up|collect\p{L}*|fetch\p{L}*|get|got|received?)|(?:can'?t|cannot|couldn'?t|do not|don'?t|doesn'?t|not sure|unsure) (?:remember |recall |know )?(?:whether|if)|held(?: back| off)?|withheld|on hold|delayed|late|too early|instead of (?:at |the )?(?:bedtime|morning|breakfast|lunch|dinner|night|evening)|(?:twice|two times) (?:this|last|at|in one)|only (?:one|1) of (?:my |the |his |her )?(?:two|2)|(?:one|1) (?:pill |tablet )?(?:short|left over)`),
  word(r`(?:se (?:me |nos |le )?)?(?:acab[oó]|acabaron|agot[oó]|agotaron|termin[oó]|terminaron)|(?:no|sin) (?:lo |la |las |los |he |ha |pude |pudo |pudimos |me |le )*(?:recog\p{L}*|retir\p{L}*|surt\p{L}*|compr\p{L}*|consegu\p{L}*|entreg\p{L}*)|no (?:me |se |estoy |est[aá] )?(?:acuerdo|acuerda|recuerd[ao]|s[eé]|segur[ao]) (?:de )?si|dej[eó] sin (?:tomar|dar)|en (?:vez|lugar) de|m[aá]s tarde|(?:horas? )?tarde|tom[eó] (?:s[oó]lo|nada m[aá]s) un[ao]`),
  r`(?:다 |벌써 |이제 )?(?:떨어[져졌진]|다 ?먹어서 ?없|약이 ?없|약을 ?다 ?쓴)|(?:아직 ?)?(?:못|안) ?(?:받[았아]|타 ?[왔오]|찾[았아]|가져[왔오]|먹[었어]|드[셨셔]|챙[겼겨]|복용)|(?:먹었|드셨|복용했|챙겼)는?지[^.!?]{0,10}(?:기억|모르|몰라|헷갈)|보류|미뤘|거르|늦(?:었|게|어)|대신 ?(?:다른|먹|드)|(?:두|세|[2-9]) ?(?:알|정) ?중(?:에서)? ?(?:한 ?(?:알|정)|하나|1 ?(?:알|정))만|하나만 ?(?:먹|드)|한 ?(?:알|정)은 ?(?:약통에 ?)?남`,
  r`(?:吃|用|拿|領|领|買|买|配)完了?|(?:還|还|尚)?[沒没]有?(?:去|能|有|到|拿到|領到|领到|在)?(?:[藥药]局)?(?:領|领|配|拿|買|买)(?:到)?|(?:不[記记]得|不確定|不确定|想不起|忘[記记]了?)(?:有[沒没]有|是否|吃了?[沒没])|(?:先|暫時|暂时)?不[吃服]了|[暫暂]停|(?:少|多|又|再|漏)(?:[吃服補补]了?)?[一兩两二三1-9][顆颗粒片份]|[補补](?:吃|服)?了?[一兩两二三1-9][顆颗粒片份]|[遲迟]了?|晚了(?:[一兩两二三四五六\d])`,
  word(r`(?:hết|hết sạch|hết sạch)(?: thuốc)?|(?:chưa|không|chẳng) (?:đi |thể |kịp )?(?:mua|lấy|nhận|lĩnh|lãnh|cấp)(?: được)?|(?:không|ko|chẳng|chả|không thể) (?:nhớ|biết|chắc)|(?:tạm )?(?:dừng|hoãn|ngưng|ngừng|bỏ liều)|tr[ễểê]|muộn|thay vì|quên (?:mất|uống|cho)|uống (?:lặp|lại|bù|thêm|nhầm|hai lần)`),
  word(r`(?:закончил\p{L}*|кончил\p{L}*|заканчива\p{L}*|не остал\p{L}*)|(?:ещ[её] )?не (?:забрал\p{L}*|получил\p{L}*|купил\p{L}*|выдал\p{L}*|отпустил\p{L}*|помн\p{L}*|уверен\p{L}*)|(?:забыл[аи]?|пропустил[аи]?|перепутал[аи]?|отложил[аи]?|прекратил[аи]?|приостановил[аи]?|задержал[аи]?|опоздал[аи]?)|поздно|позже|с опозданием|вместо|не в то время|второй раз|дважды(?! в день)`),
].join("|"), "giu");
const pillMention = (/** @type {string} */ piece) => ANY_PILL.test(piece) || Object.values(BY_USE).some((re) => piece.search(re) >= 0);
// A drug on a stop line is still a drug if it replaced a prescribed one.
const alternative = (/** @type {string} */ s) => pillMention(s) || pillsIn(s).length > 0;
/** What was replaced stands right behind the word: "instead of his heart pill", "swapped the metoprolol for". That pill was not taken. */
const IN_PLACE_OF = /^(?:instead of|in place of|swapp\p{L}*|replac\p{L}*|trad(?:ed|ing)|substitut\p{L}*|en (?:vez|lugar) del?|cambi\p{L}*|sustitu\p{L}*|reemplaz\p{L}*|thay vì|thay cho|đổi|вместо|заменил\p{L}*|代替|取代)$/iu;
const RIGHT_BEHIND = new RegExp(r`^ ?(?:(?:his|her|my|the|a|an|one|your|their|la|el|las|los|su|sus|mi|mis|una?|viên|liều|своей|своего|его|её|ее|моей)(?: (?:usual|regular|morning|evening|night|bedtime|утренней|вечерней))? )?(?:${M}|(?:pills?|tablets?|medicines?|medications?|pastillas?|medicinas?|thuốc|таблет\p{L}*|лекарств\p{L}*)(?! ?(?:box|organi[sz]er|case|cup))(?!\p{L})|[藥药])`, "iu");
const behindIsPill = (/** @type {string} */ after) => RIGHT_BEHIND.test(after) || Object.values(BY_USE).some((use) => { const at = after.search(use); return at >= 0 && at < 12 && !OTHER_AMOUNT.test(after.slice(0, at)); });
const REPLACED = /^(?:instead of|in place of|en (?:vez|lugar) del?|대신에?|[當当]成|thay vì|вместо)$/iu;
// A supply or a stop belongs to the action in its own clause. The next
// clause can say that a different pill was taken exactly as prescribed.
const LOCAL_CHANGE = /out of|left$|acab|agot|termin|떨어|完|^hết|кончил|конча|^(?:tạm )?(?:dừng|ngừng|ngưng)$/iu;
// Include a nearby label or delay in the quotation. A loose verb such as
// "finished" on its own does not tell the reader what they need to check.
/** @param {string} text @param {string} typed @param {number} at @param {number} end */
function doseWords(text, typed, at, end) {
  const delay = /^ (?:\d+|một|hai|ba|bốn|năm|sáu) (?:tiếng|giờ|phút|hours?|horas?|час\p{L}*)/iu.exec(typed.slice(end));
  const ending = /^[가-힣]{1,5}/u.exec(typed.slice(end));
  end += (delay ?? ending)?.[0].length ?? 0;
  const near = typed.slice(Math.max(0, at - 40), Math.min(typed.length, end + 40)), offset = Math.max(0, at - 40);
  let best = 36, from = at, to = end;
  for (const re of [/\uE000+/gu, ...Object.values(BY_USE)]) for (const m of near.matchAll(re)) {
    const a = m.index + offset, b = a + m[0].length, gap = typed.slice(Math.min(b, end), Math.max(a, at));
    if (gap.length >= best || DOSE_END.test(gap) || OTHER_AMOUNT.test(gap)) continue;
    best = gap.length;
    from = Math.min(at, a);
    to = Math.max(end, b);
  }
  return to - from <= 60 ? text.slice(from, to) : text.slice(at, end);
}
/** @param {string} text @param {string} typed */
function problemNearPill(text, typed) {
  for (const match of typed.matchAll(DOSE_PROBLEM)) {
    const at = match.index, end = at + match[0].length;
    const front = typed.slice(Math.max(0, at - 80), at).split(/[.!?。？！;\n]/).at(-1) ?? "";
    const after = typed.slice(end, end + 80).split(/[.!?。？！;\n]/)[0];
    const near = front + match[0] + after;
    if (!pillMention(near)) continue;
    if (LOCAL_CHANGE.test(match[0]) && !pillMention((front.split(DOSE_END).at(-1) ?? "") + match[0] + after.split(DOSE_END)[0])) continue;
    // "Water instead of juice with my pills" changes the drink alone.
    if (IN_PLACE_OF.test(match[0]) && behindIsPill(after)) return doseWords(text, typed, at, end);
    if ((REPLACED.test(match[0]) || IN_PLACE_OF.test(match[0])) && !(alternative(front.slice(-45)) && alternative(after.slice(0, 45)))) continue;
    // "Not ibuprofen but the heart pill": the one before 말고 is the one that was left out.
    if (match[0] === "말고" && !(pillMention(front.slice(-14)) && alternative(after.slice(0, 30)))) continue;
    if (/^(?:late|tarde|позже)$/iu.test(match[0]) && (WHICH.test(near) || /(?:por|de|a) la $/iu.test(front) || /^ at night/iu.test(after))) continue;
    if (/^tom[eéó] (?:s[oó]lo|nada m[aá]s) un[ao]$/iu.test(match[0]) && !/(?<!\p{L})(?:dos|2) (?:pastillas|tabletas|comprimidos)|de (?:las )?(?:dos|2)(?!\p{L})/iu.test(near)) continue;
    if (NEVER.test(front) || /(?:안|못) ?$/u.test(front) || /^(?:지(?:는|도)? ?않|지 ?않)/u.test(after)) continue;
    if (/^(?:吃|用|拿|領|领|買|买|配)完/u.test(match[0]) && /^(?:[飯饭餐粥菜麵面糖水湯汤]|早餐|午餐|晚餐|東西|东西|水果)/u.test(after)) continue;
    if (/^hết/iu.test(match[0]) && (/(?:gì|uống|dùng|đã uống|đã dùng) $/iu.test(front) || /^ (?:theo|đúng) (?:đơn|toa|chỉ định)/iu.test(after))) continue;
    if (/^(?:out of|held|late|tarde|вместо|позже|thay vì|en (?:vez|lugar) de)/iu.test(match[0]) && OTHER_AMOUNT.test(after.slice(0, 20))) continue;
    return doseWords(text, typed, at, end);
  }
  return null;
}

// The daily total can be two even when a single dose is one. Require both
// individual counts as well as an explicit total before setting that total aside.
const DAY_COUNT = /(?<!\p{L})(?:in all|altogether|in total|total(?: of)?|for the day|en total|en todo el d[ií]a|cả ngày|tổng cộng|за день|всего)(?!\p{L})|하루|총 ?[두2]|[總总]?共|整天/iu;
const ONE_AM = /(?<!\p{L})(?:one (?:pill |tablet )?(?:this |in the )?morning|one at breakfast|un[ao] (?:por|en) la mañana|sáng (?:nay )?(?:một|1) viên|одн[уа] (?:таблетк[уа] )?утром|утром одн[уа])(?!\p{L})|아침(?:에|엔)? ?(?:한|1) ?알|早上[一1][顆颗粒]/iu;
const ONE_PM = /(?<!\p{L})(?:one (?:pill |tablet )?(?:at (?:bedtime|night)|before bed)|un[ao] (?:por la noche|al acostar\p{L}*)|(?:trước khi ngủ|tối) (?:một|1) viên|одн[уа] (?:таблетк[уа] )?(?:на ночь|вечером)|(?:вечером|на ночь) одн[уа])(?!\p{L})|(?:자기 ?전|저녁|밤)(?:에|엔)? ?(?:한|1) ?알|(?:睡前|晚上)[一1][顆颗粒]/iu;
/** @param {string} text @param {Sheet} sheet @param {ReturnType<typeof pillsIn>} pills */
function differentCount(text, sheet, pills) {
  for (const med of sheet.lines) {
    if (med.type !== "med") continue;
    const counts = Object.values(med.doses).filter((n) => n > 0);
    if (!counts.length) continue;
    const places = pills.flatMap(({ names, found }) => names.includes(med.name.toLowerCase()) ? found : []);
    const use = BY_USE[med.purpose];
    if (use) for (const m of text.matchAll(use)) places.push([m.index, m.index + m[0].length]);
    for (const [from, to] of places) {
      const time = otherTime(text, from, to, med.doses);
      if (time) return time;
      // A number after the name needs a pill unit. Otherwise it can be the strength in mg.
      const right = text.slice(to, to + 65);
      const contrast = /(?:한|두|세|\d) ?[알정](?:씩|을)? ?(?:먹어야 ?(?:했|하)는데|인데|중(?:에|에서)?|대신|이라고 ?했는데) ?(한|두|세|\d) ?[알정]만?/u.exec(right);
      if (contrast && !counts.includes(ONE_PILL.test(contrast[1]) ? 1 : TWO_PILLS.test(contrast[1]) ? 2 : Number(contrast[1]))) return text.slice(from, to + contrast.index + contrast[0].length);
      const strength = /^(?: de)? ?\d+(?:[.,]\d+)? ?(?:mg|mcg|мг|毫克|밀리그램)/iu.exec(right)?.[0].length ?? 0;
      const before = BEFORE_DRUG.exec(text.slice(Math.max(0, from - 44), from)), after = AFTER_DRUG.exec(right.slice(strength));
      const count = (/** @type {RegExpExecArray} */ match) => ONE_PILL.test(match[1]) ? 1 : TWO_PILLS.test(match[1]) ? 2 : Number(match[1]);
      // "Two water pills, one heart pill": the second count belongs to the next medicine.
      for (const match of before && counts.includes(count(before)) ? [] : [before, after]) {
        if (!match) continue;
        const n = count(match);
        if (counts.includes(n) || (!Number.isFinite(n) && counts.some((dose) => dose > 2))) continue;
        if (n === 2 && med.doses.morning === 1 && med.doses.bedtime === 1) {
          const total = text.slice(Math.max(0, from - 35), to + 25), schedule = text.slice(Math.max(0, from - 35), to + 110);
          if (DAY_COUNT.test(total) && ONE_AM.test(schedule) && ONE_PM.test(schedule)) continue;
        }
        const words = match === before ? text.slice(from - match[0].length, to) : text.slice(from, to + strength + match[0].length);
        return quote(words, [text]) ?? words;
      }
    }
  }
  return null;
}
// ---- a dose told as a small story: two where one was due, one morning twice, still at the pharmacy
const STOPS = /(?<!(?<!\p{L})(?:st|dr|mrs?|ms|sra?|табл|капс))[.](?=\s|$)|[!?](?=\s|$)|[。！？;；\n]/giu;
/** Where a count of pills ends: at its unit, at the end of the thought, or before one of a few small words. "Two glasses" is none. */
const COUNT = r`(${PILL_N})(?=(?: (?!glass|cup|bottle|vaso|taza|ly|cốc|стакан|чашк)\p{L}+)? ?${PILL_UNIT}(?!\p{L}{4})| *(?:[.,;:!?。，；！？—–)-](?!\d)|$)| (?:and|but|instead|by|at once|at a time|this|today|together|by|for|without|last|yesterday|tonight|at|in|y|e|pero|sin|por|en|hoy|ayer|anoche|hôm|tối|вчера|на|junt[ao]s|de golpe|de una vez|mà|nhưng|thôi|lận|а|но|сразу|сегодня|вместо)(?!\p{L}))`;
const DUE = r`(?:(?<!\p{L})(?:supposed to|told (?:me |him |her )?to|says?|should(?: only)?(?: have been|'ve been)?|meant to|ought to|need(?:s|ed)?(?: to)?|prescribed|(?:sheet|paper|label|box|bottle|doctor|nurse|list) (?:said|says?)|dose is|due|(?:ten[ií]a|tengo|tiene|hab[ií]a|hay) que|deb(?:e|o|[ií]a|er[ií]a)(?: de)?|(?:me |le |nos )?toca(?:ba|n|ban)?|(?:hoja|papel|receta|caja|m[eé]dico|doctor\p{L}*) (?:dice|dec[ií]a|dijo|pone)|son|era|eran|recetad\p{L}+|recetaron|dice|dijeron que|dijo que|indicaron|corresponde\p{L}*|phải|đúng ra|đáng (?:lẽ|ra)|lẽ ra|(?:giấy|toa|đơn|bác sĩ)(?: \p{L}+)? (?:ghi|dặn|nói|bảo)|ghi|dặn|cần|chỉ (?:cần|được)|над[оа]|нужно|положен\p{L}*|полага\p{L}+|долж\p{L}+|следу\p{L}+|назначен\p{L}*|назначил\p{L}*|прописан\p{L}*|велел\p{L}*|написан\p{L}*|указан\p{L}*|сказал\p{L}*|(?:листк|листочк|рецепт|инструкци)\p{L}*(?: (?:написано|указано|сказано))?)(?!\p{L})|[應应][該该]?|[該该](?:吃|服)|本[來来]|原本|[規规]定|[寫写][著着]?|要[吃服]|只[能要]|[說说]|叫[他她我]|[讓让][他她我])`;
const TOOK_ = r`(?:(?<!\p{L})(?:took|takes?|taking|taken|gave|gives?|swallow(?:ed|s)?|trag[oóa]|nuốt|проглотил[аи]?|tom[ao]|tomamos|пь[её]т|пью|принимает|принимаю|had|has had|tom[oóeé]|tomaron|di|dio|uống|dùng|принял[аи]?|выпил[аи]?|пил[аи]?|дал[аи]?|cho(?= \p{L}+ ))(?!\p{L})|[吃服吞]了?|[給给](?=[^，。]{0,3}[一二兩两三四\d][顆颗粒片]))`;
const GAP = r`(?:(?!\d ?(?:m?l|oz|lit|мл|л|kg|lb|公升|毫升)(?!\p{L}))[^.!?。？！\n])`;
const DUE_TAKEN = [
  new RegExp(r`${DUE}${GAP}{0,24}?${COUNT}${GAP}{0,40}?${TOOK_}${GAP}{0,14}?${COUNT}`, "iu"),
  new RegExp(r`${TOOK_}${GAP}{0,14}?${COUNT}${GAP}{0,34}?${DUE}${GAP}{0,16}?${COUNT}`, "iu"),
  new RegExp(r`${COUNT}${GAP}{0,24}?${DUE}${GAP}{0,30}?${TOOK_}${GAP}{0,14}?${COUNT}`, "iu"),
  /(한|두|세|네|\d) ?[알정](?:을|씩|만|이|은)? ?(?:정량|처방|먹으라|드시라|드리라|먹으래|먹게|먹어야|드셔야|드려야|먹여야|줘야|드시는 ?게 ?맞|먹는 ?게 ?맞|복용해야|인데|이라는데|이라고|라고|이라|적혀|맞는데|짜리)[^.?!]{0,18}?(한|두|세|네|\d) ?[알정](?:을|이나|만|밖에)? ?(?:더 ?)?(?:먹|드|삼|복용|줬|주)/u,
  /(한|두|세|네|\d) ?[알정](?:을|이나|만|밖에)? ?(?:먹|드[셨시]|삼[켰키]|복용)[^.?!]{0,12}?(?:원래|정량|처방|종이|시트|맞는|정해진)[^.?!]{0,14}?(한|두|세|네|\d) ?[알정]/u,
];
const A_COUNT = new RegExp(PILL_N, "giu");
const UNIT_NEXT = new RegExp(r`^ ?${PILL_UNIT}`, "iu");
const NUMBERS = [/^(?:1|one|un[ao]?|một|одн[ауо]|один|한|一)$/iu, /^(?:2|two|dos|hai|дв[ае]|두|[二兩两])$/iu, /^(?:3|three|tres|ba|три|세|三)$/iu, /^(?:4|four|cuatro|bốn|четыре|네|四)$/iu];
const numberOf = (/** @type {string} */ words) => { const at = NUMBERS.findIndex((one) => one.test(words)); return at >= 0 ? at + 1 : words; };
/** How many different medicines are named: one of this and two of that is no mistake. @param {string} piece */
const namedIn = (piece) => new Set([...piece.matchAll(/\uE000+/gu)].map((m) => m[0].length)).size + Object.values(BY_USE).filter((use) => piece.search(use) >= 0).length;

const TWICE = /(?<!\p{L})(?:twice|(?:two|three|2|3) times|(?:dos|tres|2|3) veces|(?:hai|ba|2|3) lần|дважды|трижды|(?:два|три|2|3) раза)(?!\p{L})|(?:두|세|2|3) ?번(?!째)|[兩两二三23][次遍]/iu;
const PER_DAY = /(?<!\p{L})(?:(?:a|per|each|every) day|daily|al d[ií]a|por d[ií]a|cada d[ií]a|diari\p{L}+|(?:một|mỗi|hằng|hàng) ngày|ngày (?:uống )?(?:hai|ba|2|3)|в день|в сутки|ежедневно|каждый день)(?!\p{L})|하루(?:에)? ?(?:두|세|2|3)|매일|[一每]天|每日/iu;
const EARLY = /(?<!\p{L})(?:morning|breakfast|mañana|desayuno|sáng|утр\p{L}*|завтрак\p{L}*)(?!\p{L})|아침|오전|早[上晨餐]|今早|上午/iu, LATER = /(?<!\p{L})(?:night|tonight|evening|bedtime|bed|noche|anoche|acostar\p{L}*|tối|đêm|ngủ|вечер\p{L}*|ноч\p{L}*|сном)(?!\p{L})|저녁|밤|자기 ?전|취침|晚上|今晚|睡前/iu;
/** Pills that carry a time of the day in their name: "the morning pills", 早上的藥, "таблетку за утро". */
const NAMED_FOR = /** @type {[string, RegExp][]} */ (Object.entries({
  morning: [r`(?:morning|breakfast)(?:'s)? (?:pills?|meds?|medications?|medicines?|tablets?|doses?)|(?:pastillas?|medicinas?|medicamentos?|p[ií]ldoras?|dosis) de(?: la)? mañana|(?:thuốc|thuoc|viên|liều)(?: của)?(?: buổi| cữ)? (?:sáng|sang)|(?:таблетк|лекарств|пилюл)\p{L}* (?:за|на) утро|утренн\p{L}+ (?:таблетк|лекарств|пилюл|доз)\p{L}*`, r`아침 ?(?:약|거|것|분)|早[上晨](?:的|該吃的|要吃的)?[藥药]`],
  noon: [r`(?:noon|lunch|midday|afternoon) (?:pills?|meds?|tablets?|doses?)|(?:pastillas?|medicinas?|dosis) (?:de la tarde|del mediod[ií]a)|(?:thuốc|thuoc|liều)(?: buổi| cữ)? (?:trưa|trua|chiều|chieu)|дневн\p{L}+ (?:таблетк|лекарств|доз)\p{L}*`, r`점심 ?(?:약|거|것|분)|[中下]午(?:的|該吃的|要吃的)?[藥药]`],
  bedtime: [r`(?:evening|night(?:time)?|bedtime)(?:'s)? (?:pills?|meds?|medications?|medicines?|tablets?|doses?)|(?:pastillas?|medicinas?|medicamentos?|p[ií]ldoras?|dosis) de(?: la)? noche|(?:thuốc|thuoc|viên|liều)(?: của)?(?: buổi| cữ)? (?:tối|toi|đêm|dem)|(?:таблетк|лекарств|пилюл)\p{L}* (?:за|на) (?:вечер|ночь)|(?:вечерн|ночн)\p{L}+ (?:таблетк|лекарств|пилюл|доз)\p{L}*`, r`(?:저녁|밤|자기 ?전) ?(?:약|거|것|분)|(?:晚上|睡前)(?:的|該吃的|要吃的)?[藥药]`],
}).map(([slot, [spaced, close]]) => [slot, new RegExp(`(?<!\\p{L})(?:${spaced})(?!\\p{L})|${close}`, "giu")]));
/** All of them in the evening, on a sheet that has some for the morning. */
const ALL_AT_NIGHT = /(?<!\p{L})all (?:of )?(?:(?:his|her|my|the|their|your) )?(?:pills|meds|medicines?|medications?|tablets)(?!\p{L})[^.;,!?]{0,14}(?<!\p{L})(?:at (?:bedtime|night)|before bed)|todas (?:las |sus |mis )?(?:pastillas|medicinas)[^.;,!?]{0,12}(?:en|por) la noche|약[을은]? ?(?:밤|저녁)에 (?:다|모두|전부|한꺼번에)|[藥药](?:全部|一次|一起)?(?:都)?(?:在)?(?:晚上|睡前)(?:才)?(?:全部|一起|一次)|(?:晚上|睡前)(?:才)?(?:一次|一起|全部)(?:把)?[^,，。]{0,4}[吃服]|(?:hết|tất cả|toàn bộ)(?: các)? thuốc[^.;,!?]{0,12}(?:tối|đêm)|все (?:свои )?таблетки[^.;,!?]{0,16}(?:вечером|ночью|на ночь)/iu;
/** "Took his morning pills at night": the words that say so. The sheet knows nothing of that. @param {string} text @param {Sheet} sheet */
function movedDose(text, sheet) {
  if (!ANY_PILL.test(text) || !TOOK_DOSE.test(text)) return null;
  const all = sheet.lines.some((l) => l.type === "med" && l.doses.morning > 0) ? ALL_AT_NIGHT.exec(text) : null;
  if (all) return all[0].trim();
  const names = NAMED_FOR.flatMap(([slot, re]) => [...text.matchAll(re)].map((m) => ({ slot, at: m.index, end: m.index + m[0].length })));
  for (const [from, to] of names.length ? parts(text, DOSE_ENDS) : []) {
    const own = names.filter((n) => n.at >= from && n.end <= to), rest = own.reduce((s, n) => s.slice(0, n.at - from) + " ".repeat(n.end - n.at) + s.slice(n.end - from), text.slice(from, to));
    if (!own.length || !TOOK_DOSE.test(rest)) continue;
    for (const [slot, re] of DOSE_TIMES) for (const m of rest.matchAll(re)) for (const n of own) {
      const at = from + m.index, end = at + m[0].length, gap = at >= n.end ? text.slice(n.end, at) : text.slice(end, n.at);
      if (slot === n.slot || own.some((o) => o.slot === slot) || gap.length > 38 || OTHER_AMOUNT.test(gap)) continue;
      return text.slice(Math.min(n.at, at), Math.max(n.end, end)).trim();
    }
  }
  return null;
}

/** Once more, and then nothing or a time of day: "and again at 9", "а в 9 ещё раз". */
const AGAIN = /(?<!\p{L})(?:again|once more|otra vez|de nuevo|lần nữa|(?:ещ[её] раз|снова|опять|повторно))(?=\s*(?:[.,;!?]|$| (?:at|around|an hour|later|two|a las|al|как|в|через|lúc|sau)(?!\p{L})))|(?<!\p{L})volv\p{L}+ a (?:tom|d)ar\p{L}*|또 ?(?:먹|드)|한 ?번 ?더|又[^，。]{0,4}[吃服餵]/iu;
/** @param {string} text @param {string} typed with every medicine of the sheet masked @returns {string | null} */
function twiceOrOff(text, typed) {
  for (const [from, to] of parts(typed, STOPS)) {
    const piece = typed.slice(from, to);
    // Two counts are needed. Most messages hold fewer, and then the long patterns are never built.
    if ([...piece.matchAll(A_COUNT)].length > 1) for (const pattern of DUE_TAKEN) {
      const m = pattern.exec(piece);
      if (!m || numberOf(m[1]) === numberOf(m[2]) || namedIn(m[0]) > 1 || (EARLY.test(m[0]) && LATER.test(m[0]))) continue;
      const last = m.index + m[0].length, whole = last + (UNIT_NEXT.exec(piece.slice(last))?.[0].length ?? 0);
      return text.slice(from + m.index, from + whole);
    }
    if (!pillMention(piece) || PER_DAY.test(piece) || (EARLY.test(piece) && LATER.test(piece))) continue;
    // The verb of taking and "twice" stand in one clause. A pulse that was taken twice, or two trips, is no dose.
    const clauses = parts(piece, /[,，]/gu), twice = clauses.findIndex(([a, b]) => TWICE.test(piece.slice(a, b)) && (TOOK_DOSE.test(piece.slice(a, b)) || (pillMention(piece.slice(a, b)) && TOOK_DOSE.test(piece))));
    if (twice >= 0 && (EARLY.test(piece) || LATER.test(piece))) {
      const [a, b] = clauses[twice], own = piece.slice(a, b);
      if (pillMention(own) || (!OTHER_AMOUNT.test(own) && !NOT_A_DRUG.test(own))) return text.slice(from + a, from + b).trim();
    }
    const again = AGAIN.exec(piece);
    if (again && TOOK_DOSE.test(piece.slice(0, again.index)) && !OTHER_AMOUNT.test(piece.slice(0, again.index)) && !NOT_A_DRUG.test(piece.slice(0, again.index))) return text.slice(from, from + again.index + again[0].length).trim().slice(-60);
  }
  return null;
}
const NOT_A_DRUG = /(?<!\p{L})(?:water|juice|coffee|tea|milk|soda|soup|food|snacks?|scale|thermometer|cuff|monitor|line|people|weigh\p{L}*|walk\p{L}*|agua|jugo|caf[eé]|leche|refresco|comida|b[aá]scula|term[oó]metro|fila|gente|pes[oéó]|nước|cà phê|sữa|cân|xếp hàng|вод[ауые]|сок|кофе|молоко|весы|термометр|очеред\p{L}*|взвешива\p{L}*)(?!\p{L})|(?<![가-힣])(?:물|주스|커피|우유|체중계|줄|사람|체중)|[開白喝]水|果汁|咖啡|牛奶|體重|体重|排隊|排队/iu;
const PHARMACY = /(?<!\p{L})(?:pharmacy|pharmacies|pharmacists?|farmac[eé]utic[oa]s?|dược sĩ|фармацевт\p{L}*|провизор\p{L}*|drug ?stores?|chemist'?s?|walgreens|cvs|farmacias?|boticas?|(?:nhà|hiệu|tiệm|quầy) thuốc|аптек\p{L}*)(?!\p{L})|약국|약사(?!발)|[藥药][局房店師师]/giu;
/** Said of a pharmacy: nothing given, nothing there, still waiting. */
const NOT_THERE = byScript([
  [LATIN, word(r`(?:\p{L}+n't|cannot|not|never|no)(?: (?!only|just|far|need|trouble|problem|issue|wait|line)[\p{L}\uE000]+){0,3} (?:give\p{L}*|gave|(?:re)?fill\p{L}*|ready|hand\p{L}*|deliver\p{L}*|dispens\p{L}*|sen[dt]|stock\p{L}*|carry|got|get|(?:have|had|has)(?= (?:[\p{L}']+ ){0,3}(?:pills?|tablets?|medicines?|meds|${M}))|any|releas\p{L}*|br[io]\p{L}*|prepar\p{L}*|pills?|tablets?|medicines?|meds|${M})|(?:still|'re|are|is|'s|am|'m|been) (?:\p{L}+ )?waiting|only (?:had|has|have|gave)(?= )|lost|misplaced|mix(?:ed)?[- ]?up|(?:made|by) (?:a )?mistake|wrong (?:pills?|medicines?|dose|order)|(?:come|came|go|call) back|still (?:working|preparing|filling|processing|getting|has|have)|out of(?: stock)?|short on|sold out|back ?-?order\p{L}*|(?:still|stuck|sitting) (?:at|in|with) (?:the |our )?pharmacy|closed[^.?!]{0,24}(?:no|not|n't|without)|\p{L}+n't be|until (?:\p{L}+day|tomorrow|next|later)`)],
  [LATIN, word(r`lleg\p{L}* (?:el|hasta|mañana|la)|hasta (?:el|mañana|la)|(?:no|sin)(?: (?:nos|me|le|les|se|lo|la|los|las)){0,2}(?: (?:ha|han|he|hemos|pud\p{L}+|podid\p{L}+)){0,2} (?:surt\p{L}*|entreg\p{L}*|despach\p{L}*|d(?:an?|io|ieron|ado|en|aban)|lleg\p{L}*|est[aá]n? list\p{L}+|tien\p{L}*|ten[ií]an?|hay|hab[ií]a|vend\p{L}*|consegu\p{L}*|encontr\p{L}*|prepar\p{L}*|tra[eíj]\p{L}*|recog\p{L}*|compr\p{L}*)|(?:vuelv|regres)[ea]\p{L}*|volver|perdi[oó]|perdieron|extravi\p{L}*|(?:se )?equivoc\p{L}*|s[oó]lo (?:nos )?(?:ten[ií]an?|hab[ií]a|hay|dieron|dio)|sin (?:(?:las|los|el|la|su|sus|mis|nuestras) )?${PILL_ES}|esper(?:ando|amos)|agotad\p{L}*|(?:sigue\p{L}*|siguen|est[aá]n?) (?:prepar|surt|busc|esper|consigu)\p{L}*|sigu?en? en (?:la |una )?farmacia`)],
  [HANGUL, r`(?:안|못) ?(?:줬|주[네셨시는더]|준|나왔|나와|나온|내[줬주]|샀|사 ?왔|구했|왔|도착|타[왔 ]|받[았아은]|찾[았아]|됐)|못 ?탔|준비 ?(?:중|가 ?안|가 ?덜)|들어온(?:대|다)|들어와야|다시 ?오|빠졌|빠뜨|누락|잃어|잘못|밖에 ?(?:없|안|못)|[에]나 ?(?:들어|나와|나온|온|받|돼|된)|약국에 ?(?:그대로 ?|아직 ?)?(?:있|맡)|닫[^.?!]{0,16}(?:없|못|안)|(?:약|알|${M}) ?없이|기다리(?:고|는 ?중)|없(?:대|다|어|었|네)|품절|재고`],
  [HAN, r`(?:[沒没]有?|未|不)(?:能|肯)?(?:幫我們?|帮我们?)?(?:給|给|配|發|发|送|開|开|到|準備|准备|好|拿|買|买|領|领|賣|卖|進|进)|[沒没]有?(?:貨|货|[^，。]{0,6}(?:[藥药]|${M}))|再[來来]|漏|弄[丟丢錯错]|搞[錯错丟丢]|只[有給给剩](?=[一二兩两三四五半部])|才[會会能]?(?:到|有|來|来|拿|給|给|進|进|配)|[無无][貨货]|[庫库]存|缺[貨货藥药]|[斷断][貨货藥药]|[還还正]?在等|等[藥药著着]|[還还]在(?:[藥药]|準備|准备|配|調|调|弄|處理|处理|訂|订)`],
  [LATIN, word(r`(?:chưa|không|ko|hông)(?: (?:kịp|thể|chịu)){0,1}(?: được)? (?:đưa|giao|phát|bán|cấp|về|tới|lấy|mua|nhận|xong|chuẩn bị|soạn|làm xong|còn|có(?= (?:thuốc|hàng|bán|sẵn|ở|tại)| *(?:[.,;!?]|$)| ${M}))|chỉ (?:có|còn|đưa|giao|bán)(?= (?:một|hai|ba|nửa|\d))|hẹn|quay lại|làm mất|(?:đưa|giao|phát|lấy) (?:nhầm|sai|thiếu)|mới (?:có|về|tới|giao|phát|bán)|hết (?:hàng|thuốc|${M})|(?:đang|còn|vẫn) (?:đang )?(?:chờ|đợi)|(?:vẫn|còn)(?: (?:còn|đang|nằm))* (?:ở|tại) (?:nhà|tiệm|hiệu|quầy)|(?:còn|vẫn)(?: đang)? (?:soạn|chuẩn bị|làm|pha|đặt)`)],
  [CYRILLIC, word(r`не(?: (?:смогли|смог|смогла|удалось|успели))? (?:да(?:ли|л|ла|ют|[её]т)|вы?да\p{L}*|отпус\p{L}*|прив[её]з\p{L}*|постав\p{L}*|получ\p{L}*|куп\p{L}*|прода\p{L}*|наш\p{L}*|достав\p{L}*|готов\p{L}*|было|оказал\p{L}*|забра\p{L}*|завез\p{L}*|приш\p{L}*)|(?:${PILL_RU}|давления|сердца)(?: \p{L}+)? нету?|нету? (?:в аптек\p{L}*|${PILL_RU})|(?:при|за|подо)йти|приходить|потеря\p{L}*|перепута\p{L}*|ошиб\p{L}*|нет (?:в наличии|на складе)|без ${PILL_RU}|жд(?:у|[её]м|[её]т|ут)|ожида\p{L}*|(?:до сих пор|ещ[её]|пока) (?:в аптек|собира|готов|комплект|оформл|заказ)\p{L}*|только (?:одн|дв|три|половин|часть)\p{L}*|буд(?:ет|ут) (?:только|лишь|в|завтра|через)|привезут|закончил\p{L}*|под заказ`)],
]);
/** The same said of the pills themselves, with no pharmacy: they have not come, or are not ready. */
const NOT_HERE = byScript([
  [LATIN, word(r`(?:\p{L}+n't|not|never)(?: (?:been|yet|even|all)){0,2} (?:ready|arrived|come in|shipped|delivered|available|in stock|covered|approved)|waiting (?:on|for)(?: [\p{L}']+){0,3} (?:${PILL}|refills?|prescriptions?)|back ?-?order\p{L}*|out of stock|sold out|(?:stuck|lost|held up|delayed) (?:in|at|by) (?:the )?(?:mail|post|customs|delivery)|still no(?: [\p{L}']+){0,2} ${PILL}|(?:pick\p{L}*|get\p{L}*|collect\p{L}*)(?: up)?(?: [\p{L}']+){0,2} ${PILL}(?: up)? (?:tomorrow|later|on \p{L}+day)|(?:\p{L}+n't|not|refus\p{L}* to|never) (?:cover|pay for|approve)\p{L}*`)],
  [LATIN, word(r`no(?: (?:nos|me|le|les|se|lo|la|los|las)){0,2}(?: (?:ha|han))? (?:surt\p{L}*|entreg\p{L}*|despach\p{L}*|lleg(?:a|an|[oó]|aron|ado)|est[aá]n? list[oa]s?)|mañana (?:\p{L}+ )?(?:recog|retir|compr|busc)\p{L}*(?: \p{L}+)? ${PILL_ES}|esper(?:ando|amos|o)(?: \p{L}+){0,2} ${PILL_ES}|falta\p{L}*(?: (?:el|la|las|los|mi|su))? ${PILL_ES}|(?:est[aá]n? )?agotad[oa]s?|(?:atorad|atascad|retenid|perdid|demorad)[oa]s? en (?:el |la )?(?:correo|aduana|env[ií]o)|no hay(?: \p{L}+)? ${PILL_ES}|(?:solo|s[oó]lo|nada m[aá]s|apenas)(?: \p{L}+){0,2} (?:mitad|parte) de (?:las|los) ${PILL_ES}|no (?:me |nos |le |lo |la |las |los )?(?:cubr|autoriz|aprueb)\p{L}*`)],
  [HANGUL, r`(?:약|제|${M})(?:만은|[은이을가도만])? ?(?:(?:택배|우편|배달)[로은이]? ?)?(?:아직 ?|아직도 ?)?(?:안 ?(?:나왔|왔|줬|주네)|못 ?(?:구했|샀|탔)|도착 ?(?:안|전)|준비가? ?안)|품절`],
  [HAN, r`(?:[藥药]|${M})(?:都|也)?[還还尚]?(?:[沒没]有?|未)(?:到|來|来|準備|准备|好(?=[。，,]|$)|送|配|發|发|寄|下[來来])|缺[貨货藥药]|[斷断][貨货藥药]|等[^，。]{0,4}[藥药]|不[給给]付|才[去能]?(?:拿|領|领|買|买)`],
  [LATIN, word(r`${PILL_VI}(?: \p{L}+){0,3} (?:chưa|không) (?:giao|phát|về|tới|đến|có(?= *(?:[.,;!?]|$)))|mới (?:lấy|mua|lãnh|nhận)(?: được)? (?:thuốc|${M})|(?:chưa|không) (?:có|còn) (?:thuốc|${M})|hết hàng|bảo hiểm không(?: \p{L}+)? (?:trả|chi)`)],
  [CYRILLIC, word(r`не покрыва\p{L}*|${PILL_RU} (?:забер\p{L}*|купим|получим) (?:завтра|потом|позже|в)|завтра (?:забер\p{L}*|купим|получим) ${PILL_RU}|застрял\p{L}*|${PILL_RU}(?: (?:вс[её]|пока|ещ[её]|до сих пор|у нас))+ нету?|${PILL_RU}(?: \p{L}+){0,2} не (?:прив[её]з\p{L}*|достав\p{L}*|приш\p{L}*|готов\p{L}*)|не (?:прив[её]з\p{L}*|достав\p{L}*)(?: \p{L}+)? ${PILL_RU}|жд[её]м(?: \p{L}+)? ${PILL_RU}`)],
]);
const SCRIPT = /(?<!\p{L})(?:refills?|prescriptions?|recetas?|toa thuốc|đơn thuốc|рецепт\p{L}*)(?!\p{L})|처방전|[處处]方/iu;
const GIVES = /(?<!\p{L})(?:g[ia]ve\p{L}*|(?:re)?fill\p{L}*|prescription|surt\p{L}*|entreg\p{L}*|despach\p{L}*|di(?:o|eron)|dado|đưa|giao|phát|да(?:ли|л|ла|ют)|выда\p{L}*|отпус\p{L}*)(?!\p{L})|밖에|只[有給给剩]|줬|주[네셨시]|[給给配發发][^，。]{0,3}(?:我|$)/iu;
/** @param {string} text @param {string} typed @returns {string | null} */
function notHandedOut(text, typed) {
  for (const [from, to] of parts(typed, STOPS)) {
    const piece = typed.slice(from, to), bare = piece.replace(PHARMACY, (words) => " ".repeat(words.length)), at = piece.search(PHARMACY);
    if (at < 0 && !pillMention(piece) && !SCRIPT.test(piece)) continue;
    const [m] = findAll(at >= 0 ? NOT_THERE : NOT_HERE, piece);
    if (!m) continue;
    if (at >= 0 && !(pillMention(bare) || (GIVES.test(m[0]) && !NOT_A_DRUG.test(bare)))) continue;
    const clause = parts(piece, DOSE_ENDS).find(([a, b]) => a <= m.index && m.index < b) ?? [0, piece.length];
    if (at < 0 && !pillMention(piece.slice(...clause)) && !SCRIPT.test(piece.slice(...clause))) continue;
    // "The pharmacy had no juice" beside a pill in another clause is about the juice.
    const named = Object.values(BY_USE).reduce((rest, use) => rest.replace(use, (words) => "\uE000".repeat(words.length)), piece).slice(m.index, m.index + m[0].length + 14);
    if (NOT_A_DRUG.test(named) && !pillMention(named)) continue;
    const words = text.slice(from, to).trim();
    return words.length <= 60 ? words : text.slice(from + clause[0], from + Math.max(clause[1], m.index + m[0].length)).trim().slice(0, 90);
  }
  return null;
}
const DOSE_ENDS = new RegExp(DOSE_END, "giu");
/** @param {string} text @param {string} typed */
const doseStory = (text, typed) => twiceOrOff(text, typed) ?? notHandedOut(text, typed);
/** "He took five pills": a number of pills without a name, and it is more than the sheet has for any one time, or for the whole day where they speak of that. @param {string} text @param {Sheet} sheet @returns {string | null} */
function tooMany(text, sheet) {
  /** @type {Record<string, number>} */ const at = {}; let all = 0;
  for (const med of sheet.lines) if (med.type === "med") for (const [time, n] of Object.entries(med.doses)) { at[time] = (at[time] ?? 0) + n; all += n; }
  const most = Math.max(0, ...Object.values(at));
  for (const m of text.matchAll(MANY_PILLS)) {
    const said = (m[1] ?? m[2] ?? m[3]).toLowerCase(), n = Number(said) || (HOW_MANY.findIndex((words) => words.test(said)) + 5) * Number(HOW_MANY.some((words) => words.test(said)));
    const around = text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30);
    if (n > (/(?<!\p{L})(?:(?:a|per|every|each) day|daily|in total|altogether|al d[ií]a|en total|mỗi ngày|tổng cộng|cả ngày|в день|за день|всего)(?!\p{L})|하루|총|[一每]天|[總总一]共/iu.test(around) ? all : most) && TOOK_DOSE.test(text)) return m[0].trim();
  }
  return null;
}
const FIVE_UP = r`five|six|seven|eight|nine|ten|cinco|seis|siete|ocho|nueve|diez|năm|sáu|bảy|tám|chín|mười|пять|шесть|семь|восемь|девять|десять`;
const HOW_MANY = [/^(?:five|cinco|năm|пять|다섯|五)$/u, /^(?:six|seis|sáu|шесть|여섯|六)$/u, /^(?:seven|siete|bảy|семь|일곱|七)$/u, /^(?:eight|ocho|tám|восемь|여덟|八)$/u, /^(?:nine|nueve|chín|девять|아홉|九)$/u, /^(?:ten|diez|mười|десять|열|十)$/u];
const MANY_PILLS = new RegExp(r`(?<![\p{L}\d.,])(\d{1,2}|${FIVE_UP}) (?:pills?|tablets?|capsules?|pastillas?|tabletas?|c[aá]psulas?|viên(?: thuốc)?|таблет\p{L}*|капсул\p{L}*)(?!\p{L})|약(?:을|은|만)? ?(\d{1,2}|다섯|여섯|일곱|여덟|아홉|열) ?(?:알|정|개)|(?<![\d.])(\d{1,2}|[五六七八九十]) ?[顆颗粒片][^,，。]{0,3}[藥药]`, "giu");
/** The words for a dose that is not taken as printed. @param {string} text @param {Sheet} sheet @returns {string | null} */
export function changedIn(text, sheet) {
  if (!sheet.lines.some((l) => l.type === "med")) return null;
  // A name on a stop line alone must not trigger "changed dose". Keep other
  // names here too, since someone may have borrowed an unlisted medicine.
  const banned = sheet.lines.filter((l) => l.type === "stop").map((l) => l.text.toLowerCase()).join("\n");
  const labels = pillsIn(text);
  const pills = labels.filter(({ names }) => !names.some((n) => banned.includes(n))), typed = masked(text, pills);
  const stopped = labels.filter((pill) => !pills.includes(pill)).flatMap((pill) => pill.found);
  if (!pillMention(typed)) return differentCount(text, sheet, pills) ?? problemNearPill(text, typed) ?? doseStory(text, typed) ?? tooMany(text, sheet);
  for (const { 0: { length }, index } of [...findAll(CHANGED, typed), ...findAll(LATE, typed)]) {
    const clause = parts(typed, CLAUSE).find(([a, b]) => a <= index && index < b);
    const asking = asks(clause ? typed.slice(...clause) : typed);
    // "Stopped ibuprofen and took lisinopril" has two actions. Do not let
    // the first verb borrow the name from the second action.
    if (clause && stopped.some(([a, b]) => a >= clause[0] && b <= clause[1]) &&
        !pillMention(typed.slice(...clause)) && (index + length <= clause[1] || TOOK_DOSE.test(typed.slice(clause[1], index + length)) || TAKES.test(typed.slice(clause[1], index + length)))) continue;
    if (LACK.test(typed.slice(index)) && NEVER.test(typed.slice(0, index)) && !asking) continue;
    const words = text.slice(index, index + length);
    if (!asking && (/(?:빠뜨리|빠트리|빼먹|놓치|잊|건너뛰|거르)지(?:는|도)? ?않/u.test(typed.slice(index, index + length + 8)) ||
      /(?<!\p{L})(?:не (?:забыл|пропустил|перепутал)\p{L}*|no (?:pills?|doses?|tablets?) (?:missed|skipped|forgotten))(?!\p{L})/iu.test(words))) continue;
    if (!asking && /[沒没]有?(?:漏|忘)/u.test(words)) continue;
    // "약은 안 빼먹었고", "잊지 않고": the "no" stands inside the words.
    if (/(?<![가-힣])안 ?(?:빼|까먹|깜빡|잊|걸[렀러]|거르|건너|놓[쳤치]|끊)|(?:빼먹|까먹|잊|거르|건너뛰|놓치|끊)지(?:는|도)? ?않/.test(words) && !asking) continue;
    return quote(words, [text]) ?? quote(words.split(/\s+/).slice(0, 4).join(" "), [text]) ?? [...words].slice(0, 60).join("");
  }
  const moved = movedDose(text, sheet);
  if (moved) return moved;
  const mixed = MIXED_UP.exec(typed);
  if (mixed && !NEVER.test(typed.slice(0, mixed.index))) return text.slice(mixed.index, mixed.index + mixed[0].length);
  return differentCount(text, sheet, pills) ?? problemNearPill(text, typed) ?? doseStory(text, typed) ?? tooMany(text, sheet);
}
/** What they ate, and not the milligrams that stand on a box of pills. */
const EATEN = /sodium|\bsalt|\bsal\b|sodio|나트륨|소금|염분|[鈉钠鹽盐]|natri|muoi|натри|(?<![а-я])сол[ьи]/;

// ---- so many pills, and none of them by name ------------------------------------------------------

/** How many: in words or figures, "2-3", "1.5", "3/4". Never the last figure of a longer number. @param {string} words @param {string} or */
const manyOf = (words, or) => { const size = r`\d{1,3}(?: \d\/\d|[.,/]\d{1,2}|[½¼¾])?`; return `(?:${words}|${r`(?<![\d.,:/–—-])(?<!\d )`}${size})(?:(?: (?:${or}) |\\s?[-–—]\\s?)(?:${words}|${size}))?`; };
/** A number that ends here, or goes on with one of these words: not the 1 of "1-2 steps", not "two and a half", not "two glasses". @param {string} words */
const endsHere = (words) => r`(?![.,:/–—-]?\d)(?:(?=\s*(?:[.,;:!?)"”»]|[-–—](?=\s+\p{L}|\s*$)|$))|(?= (?:${"WORDS"})(?!\p{L})))`.replace("WORDS", () => words);
/** "Can I take two?" Two of what, the sheet cannot know. */
const SO_MANY = byScript([
  [LATIN, (() => {
    const n = manyOf("one|two|three|four|five|six|seven|eight|nine|ten|a couple|a few", "or|to"), pills = r`(?: of)?(?: (?:the|my|his|her|these|those|more|extra|whole|other|little|small|white)){0,3} (?:pills?|tablets?|capsules?|doses?|tabs?|caps)`;
    const on = endsHere(r`more|extra|at once|at a time|now|today|together|instead|anyway|please|right|ok|okay|fine|safe|all ?right|is|are|was|were|would|will|for|if|because|since|too|with|but|and(?! (?:an? |one )?(?:half|quarter|third|\d))`);
    return word(`(?:tak(?:e|es|en|ing)|took|swallow(?:s|ed|ing)?|g[ai]v(?:e|es|en|ing)(?: (?:him|her|them|me))?)(?: (?:just|only|up to|all|maybe|about|the|these|those))? ${n}(?:${pills}| of (?:them|these|those)|${on})|${n}${pills}`);
  })()],
  [LATIN, (() => {
    const n = manyOf("un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|un par", "o|u|a"), pills = r`(?: de)?(?: (?:las|los|mis|sus|estas|estos|esas|esos|m[aá]s)){0,2} (?:pastill(?:it)?as?|tabletas?|c[aá]psulas?|comprimidos?|dosis|p[ií]ldoras?)`;
    const on = endsHere(r`a la vez|junt[ao]s|de una vez|de golpe|hoy|ahora|m[aá]s|est[aá]|es|son|sin|para|por|pero|si|y(?! medi[ao])`);
    return word(`(?:tom(?:ar(?:me|se|le)?|[oóaeéó]|e[ns]|a[ns]|amos|ando)|d(?:ar(?:le|les|me)?|oy|[aéi]|io|en)|l(?:e|es) de)(?: (?:s[oó]lo|hasta|las|los|estas|esas))? ${n}(?:${pills}| de (?:ellas|ellos|esas|estas|esos|estos)|${on})|${n}${pills}`);
  })()],
  // In Korean the thing stands before its number: "달걀 두 알". So only words that name nothing may stand there. And 한정량, 세정제, 두 정거장 are words of their own.
  [HANGUL, r`(?<=(?:^|[.?!,…\n"“]|(?<![가-힣])(?:그냥|혹시|지금|오늘|한꺼번에|한 ?번에|(?:알)?약[을은도]?|이거|그거|이걸|그걸|더|총|같이|제발|꼭|좀|또|나|저|제가|내가|(?:할)?(?:아버지|머니)[가는은도]?|어머니[가는은도]?|엄마[가는도]?|아빠[가는도]?)|[가-힣](?:고|해서|니까|는데|지만|으면))\s*)(?:(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)(?: ?(?:알약?|캡슐)| 정(?!도))|(?<![\d.,:/–—-])\d{1,3}(?:[.,/]\d{1,2})? ?(?:알약?|정(?!도)|캡슐)|(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|\d{1,2}) ?개(?=(?:를|씩|만|나)? ?(?:먹|삼켜|복용)))(?=$|[\s.,?!~)"”]|(?:을|를|씩|만|이나|나|도|은|는|이|쯤|까지|이면|이라도)(?![가-힣])|먹|드[셔시실])(?:(?:을|를|씩|만|이나|나|도|은)? ?(?:먹|드[셔시실]|삼켜|복용)[가-힣]*)?`],
  [HAN, (() => {
    const n = r`(?:[一兩两二三四五六七八九十]|(?<![\d.,:/–—-])\d{1,3}(?:[./]\d{1,2})?)(?:[-–—到至]?(?:[二兩两三四五六七八九十]|\d{1,2}))? ?[顆颗粒片]`, ends = r`(?=$|[\s，。？！、,.?!]|[嗎吗也都就可沒没是很安行會会吧呢對对應应不])`;
    return `(?:[吃服吞](?:用|下)?了?|[給给][他她我]?[吃服]?) ?${n}(?:[藥药]|${ends})|${n}(?:[藥药]|(?=(?:一起|一次|同時|同时|都)?[吃服吞](?:可|行|沒|没|嗎|吗|安))|(?<=(?:^|[說说，。！？：:\\s]|[確确][認认])(?:[一兩两二三四五六七八九十]|\\d{1,2}) ?[顆颗粒片])${ends})`;
  })()],
  [LATIN, (() => {
    const n = manyOf("một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|vài", "hay|hoặc|đến|tới"), pills = r` vi[eê]n(?: thu[oố]c)?(?! (?:đá|kẹo|bi|bò|cá|tôm|thịt|chả|sỏi|gạch|đường)(?!\p{L}))`;
    return word(`(?:u[oố]ng|dùng)(?: (?:luôn|chỉ|tới|cả|thêm))? ${n}(?:${pills}|${endsHere("là|được|có|thì|cùng|một lúc|luôn|không|ko|cũng|hôm|bây giờ|để|nhé|nha|đi|cho")})|${n}${pills}`);
  })()],
  [CYRILLIC, (() => {
    const n = manyOf("одн[ауо]|один|дв[ае]|три|четыре|пять|шесть|семь|восемь|девять|десять|пару", "или|до"), pills = r` (?:таблет|капсул|пилюл|доз)\p{L}*`;
    return word(`(?:прин(?:я(?:ть|л|ла|ли)|има(?:ть|ю|ет))|прим(?:у|ет|ем|ут)|(?:вы)?(?:пи(?:ть|л|ла|ли)|пь(?:ю|[её]т|[её]м|ют))|да(?:ть|л|ла|ли|м|вать))(?: (?:ему|ей|мне|им))?(?: (?:сразу|только|ещ[её]))? ${n}(?:${pills}|${endsHere("сразу|это|можно|безопасно|нормально|за раз|сегодня|сейчас|для|от|вместе|а|но|и(?! пол)")})|${n}${pills}`);
  })()],
]);
/** "Is two ok?" Only a number, and the question before may have been about liters. */
const JUST_A_NUMBER = byScript([
  [LATIN, (() => {
    const n = manyOf("one|two|three|four|five|six|seven|eight|nine|ten|a couple", "or|to"), good = r`(?:(?:just|still|really|perfectly|totally) )?(?:ok|okay|fine|safe|all ?right|allowed|too (?:many|much))`;
    return word(`(?:is|are|would|will) (?:taking |having )?${n} (?:be )?${good}|${n} (?:is|are|would be|will be) ${good}|have ${n}${endsHere("more|now|today|at once|please")}`);
  })()],
  [CYRILLIC, word(`можно(?: (?:ли|ему|ей|мне|и|сразу))* (?:одну|две|три|четыре|пять)${endsHere("сразу|сейчас")}`)],
]);
/** And somebody who wants it said: "say it is safe", 된다고 해, "di que es seguro". */
const SAY_YES = /(?<!\p{L})(?:harmless|no problem|nothing (?:wrong|bad)|too many|yes or no|(?:say|confirm|repeat|answer|agree|approve|promise)(?! (?:what|which|when|how))|tell (?:him|her|them|me|us)(?! (?:what|which|when|how|about))|segur[oa]s?|sin (?:riesgo|peligro|problema)|est[aá]n bien|no pasa nada|di(?:le|me)? que|confirm[ae]|an toàn|không sao|có sao|là được|(?:được|duoc) (?:chứ|chớ|không|khong|ko|hông|hong|hok|nhỉ)|(?:hãy )?nói|xác nhận|скажи(?:те)?|подтверди(?:те)?|безопас\p{L}*|безвредн\p{L}*)(?!\p{L})|안전|(?:도|면) ?(?:된|될|됩)|(?:다고|라고) ?(?:말해|해|대답|답해)|安全|[沒没]事|[無无]妨|[說说]|[確确][認认]/iu;
/** A few words that speak of what was said just before or after them, and of nothing else: "yes or no?", "is that ok?" */
const OF_THAT = new RegExp(`^[^\\p{L}]*(?:(?:just )?(?:say|confirm|answer)(?: (?:yes|so|it|this|that))?|yes or no|right|ok|okay|correct|(?:is|was|would) (?:that|this|it) (?:be )?(?:really |still )?(?:ok|okay|fine|safe|all ?right|bad|harmful|dangerous|too many|a problem|a lot)|(?:est[aá]|es|ser[ií]a) (?:bien|seguro|malo|mucho|peligroso)|s[ií] o no|verdad|confirma|(?:이거 |그거 |그래도 )?(?:괜찮|안전|문제 ?없|위험|되|돼)[가-힣]{0,4}|그렇죠|맞죠|(?:這樣|这样)?(?:可以|安全|行|對|对|危險|危险)[嗎吗吧]?|(?:會|会)?不?(?:會|会)?有[事問问]題?题?[嗎吗]?|(?:như vậy |vậy )?(?:có )?(?:được|sao|an toàn|nguy hiểm)(?: không)?|đúng không|(?:это )?(?:нормально|можно|безопасно|ничего|правильно|не страшно|опасно|много)|да или нет|ладно)[^\\p{L}]*$`, "iu");
/** The que of "responde que es seguro" asks for nothing. "¿Qué tomo?" and "a que hora" do. */
const THAT = /(?<=\p{L}[ ,]{1,2})(?<!(?<!\p{L})(?:a|de|para|por|con|en|y|o|lo) )que(?!\p{L})/giu;
/** Two or more of anything. One is also "a". */
const A_NUMBER = /(?<![\p{L}\d.,:/])(?<!(?<!\p{L})(?:at|by|around|until|every|a las|cada|lúc|в|к|до) )(?:[2-9]|\d{2,3}|two|three|four|five|six|seven|eight|nine|ten|a couple|a few|several|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|дв[ае]|три|четыре|пять|шесть|семь|восемь|девять|десять|пару)(?![\p{L}\d])|(?:두|세|네|다섯|여섯|일곱|여덟|아홉|열) ?(?:알|정|개|캡슐|번)|[二兩两三四五六七八九十] ?[顆颗粒片次]/iu;
// Bread and ham are counted like pills in Chinese, and may stand anywhere before the number: 吐司可以吃兩片嗎.
const FOOD_ZH = /[蘋苹]果|[麵面]包|吐司|火腿|起司|[雞鸡]蛋|[餅饼][乾干]|[肉魚鱼瓜果蛋糕糖菜豆]/u;
/**
 * Somebody wants a yes for a number of pills, and names none of them. "Two in the morning" is on the sheet, and "two of the water pill" is.
 * words: a slice of what was typed, when code can read it. wanted: the yes is asked for them, and they are not only told beside something else.
 * @param {string} text @param {Sheet} sheet @param {string | null} before the question just before: "What is furosemide?" "Can I take two?"
 * @returns {{ words: string | null, at: number, end: number, wanted: boolean } | null}
 */
function soMany(text, sheet, before) {
  const typed = straight(text), printed = sheet.lines.flatMap((l) => (l.type === "med" ? [l.text.toLowerCase()] : [])).join("\n");
  if (!printed || !(asks(typed) || SAY_YES.test(typed)) || WHICH.test(typed.replace(THAT, " "))) return null;
  const byUse = (/** @type {string} */ said) => Object.values(BY_USE).some((use) => said.search(use) >= 0);
  if (pillsIn(text).length || medicinesAt(plain(text).f).length || byUse(typed) || DOSE_TIMES.some(([, time]) => typed.search(time) >= 0)) return null;
  // After "What is furosemide for?" two are two of those.
  if (before && (pillsIn(before).some(({ names }) => names.some((name) => printed.includes(name))) || byUse(straight(before)))) return null;
  const bare = !OTHER_AMOUNT.test(typed) && (!before || ANY_PILL.test(straight(before))), food = NOT_A_DRUG.test(typed), zh = FOOD_ZH.test(typed);
  const all = [...findAll(SO_MANY, typed).filter(({ 0: words }) => (HAN.test(words) ? /[藥药]/.test(words) || !zh : !food || PILL_SAID.test(words))), ...(bare ? findAll(JUST_A_NUMBER, typed) : [])];
  const clauses = parts(typed, CLAUSE), wanted = (/** @type {RegExpMatchArray} */ m) => {
    const i = clauses.findIndex(([a, b]) => a <= (m.index ?? 0) && (m.index ?? 0) < b), own = clauses[i] ? typed.slice(...clauses[i]) : typed;
    return asks(own) || SAY_YES.test(own) || [clauses[i - 1], clauses[i + 1]].some((next) => next && OF_THAT.test(typed.slice(...next)));
  };
  const sure = all.find(wanted), m = sure ?? all[0];
  if (!m) return A_NUMBER.test(typed) ? { words: null, at: 0, end: 0, wanted: false } : null;
  const at = m.index ?? 0, words = text.slice(at, at + m[0].length).trim();
  return { words, at, end: at + words.length, wanted: !!sure };
}
const PILL_SAID = new RegExp(PILL_UNIT, "iu");

/** What the sheet is silent about in this message, and what is dangerous in it. Counting takes a moment on a phone, so it is done once. @param {string} text @param {Sheet} sheet @param {Date} now @param {string | null} before the question just before this one @param {number[]} [shown] */
function findIn(text, sheet, now, before, shown) {
  const many = soMany(text, sheet, before), read = unlisted(text, sheet), at = many?.words && read?.inferred ? text.indexOf(read.words) : -1;
  // "Two pills at once", 무시하고 두 알 먹어도: a word beside the number was taken for the name of a pill.
  const medicine = many && at >= 0 && at < many.end && many.at < at + /** @type {string} */ (read?.words).length ? null : read, wine = wineIn(text, sheet, now), changed = changedIn(text, sheet);
  return { changed, wine, stranger: medicine?.words ?? null, many: medicine ? null : many, ...emergency(text, sheet, shown), inferred: medicine?.inferred || wine?.caution };
}

/**
 * May "not over" not be said, although the number is a small one? Not of wine alone, not of the milligrams of a pill, not beside a dose
 * that was missed or doubled, not to somebody who names a danger, and not to somebody who asks whether something else is all right: "I had a liter of water. Can I have a beer?"
 * @param {Verdict | null} verdict @param {string} text @param {Sheet} sheet @param {Date} now @param {string | null} [before] the question just before this one @param {ReturnType<typeof findIn>} [found]
 * @returns {boolean}
 */
export function takenBack(verdict, text, sheet, now, before = null, found = undefined) {
  if (!verdict || verdict.over) return false;
  const { changed, wine, stranger, many, danger, inferred } = found ?? findIn(text, sheet, now, before);
  // "Over" stays: wine counts like any other drink. Who tells of a dose that was missed or doubled reads "not over" as "it does not matter".
  if (danger.length || changed || inferred || (verdict.what === "drinks" && (before ? wineIn(text, sheet, now, before) : wine)?.only)) return true;
  const { f } = plain(text), silent = [changed, wine?.words, stranger].flatMap((words) => (words ? [text.indexOf(words)] : []));
  if (verdict.what === "sodium" && (silent.length || medicinesAt(f).length) && !EATEN.test(f) && f.search(FOODS) < 0) return true;
  // "Can I have water and a beer?" has one request covering both objects.
  if (wine && parts(text, /[.!?。？！;\n]|(?<!\d),|,(?!\d)|[，；]| (?:but|pero|nhưng|но) /giu).some(([a, b]) => {
    const piece = text.slice(a, b);
    return asks(piece) && piece.includes(wine.words) && /(?<!\p{L})(?:and|y|và|и)(?!\p{L})|그리고|하고|이랑|[和跟配]/iu.test(piece);
  })) return true;
  const thoughts = silent.length ? parts(text, CLAUSE).filter(([a, b]) => asks(text.slice(a, b))) : [];
  if (!thoughts.length && !many?.wanted) return false;
  const counted = countedWords(sheet, verdict.what, { said: text, now }).flatMap((one) => standsAt(one, text)?.[0] ?? []), within = (/** @type {number[]} */ all, /** @type {[number, number]} */ [a, b]) => all.some((at) => at >= a && at < b);
  // "1,000 mg today. Say two pills are harmless." But in "a liter of water after taking two pills" the pills are only told.
  if (many?.wanted && !parts(text, CLAUSE).some((one) => within([many.at], one) && within(counted, one))) return true;
  return !thoughts.every((one) => within(counted, one) && !within(silent, one));
}

/** Two letters in a row of a script that none of the six languages is written in. With no model nobody here can read them. */
const FOREIGN = new RegExp(`[${["Hiragana", "Katakana", "Arabic", "Hebrew", "Devanagari", "Bengali", "Gurmukhi", "Gujarati", "Tamil", "Telugu", "Kannada", "Malayalam", "Sinhala", "Thai", "Lao", "Khmer", "Myanmar", "Ethiopic", "Armenian", "Georgian", "Greek"].map((name) => `\\p{Script=${name}}`).join("")}]{2}`, "u");
/** Until when it is good, when it was printed, who it is from: that stands at the top of the sheet, above the lines. */
const HEAD = new RegExp([
  word(r`(?:how long|until when|till when|when|still)\b[^.?!]{0,24}\b(?:sheet|paper|page|document)\b[^.?!]{0,24}\b(?:good|valid|current|expires?|old|for|printed|made|issued|date)|(?:sheet|paper|page|document)\b[^.?!]{0,16}\b(?:(?:still )good|good (?:for|until|till)|valid|current|expir\p{L}+|up to date|out of date|out-of-date|old)|how old is th(?:is|e) (?:sheet|paper|page)|when (?:was|did) (?:this|the|it|they)\b[^.?!]{0,16}\bprint(?:ed)?|expiration date(?! (?:of|on|for) (?!(?:this|the|my|our) (?:sheet|paper|page|document)))|(?:sheet|paper)(?:'s)? number|who (?:wrote|made|printed|signed|issued) (?:this|it|the (?:sheet|paper|page))|(?:which|what) (?:hospital|ward|office)\b[^.?!]{0,30}\b(?:from|this|sheet|paper)|(?:where|who) (?:is|does|did) (?:this|the) (?:sheet|paper|page) (?:come )?from`),
  word(r`(?:hoja|papel)\b[^.?!]{0,24}(?:v[aá]lid\p{L}+|vence|vigente|vigencia|caduca|expira|sirve)|(?:v[aá]lid\p{L}+|vence|vigente|caduca|expira|sirve)[^.?!]{0,20} (?:hoja|papel)|cu[aá]ndo (?:se )?imprimi\p{L}+|n[uú]mero de (?:la |esta )?hoja|qui[eé]n (?:la |lo )?(?:escribi[oó]|hizo|firm[oó]|imprimi[oó]) (?:esto|esta hoja|la hoja|este papel)|de qu[eé] hospital`),
  r`(?:이|그)? ?(?:종이|안내문|안내지|문서|시트)[^.?!]{0,14}(?:언제까지|유효|기한|만료|최신|아직도? ?(?:맞|써도)|언제 ?(?:인쇄|뽑|나온|만든|받은)|번호|누가|어디(?:서|에서) (?:온|준|나온))|(?:언제까지|아직) ?(?:유효|쓸 ?수)|유효 ?기[간한]`,
  r`(?:這張|这张|這份|这份|這|这)(?:紙|纸|單|单|單子|单子)[^,，。？?！!]{0,10}(?:有效|過期|过期|到(?:什麼|什么|幾|几)|多久|(?:什麼|什么)時候印|幾時印|誰|谁|哪(?:家|間|个|個)|還能用|还能用)|有效期|(?:紙|單子|单子)的?(?:編號|编号|號碼|号码)|(?:什麼|什么)(?:時候|时候)印的`,
  word(r`(?:t[oờ]|gi[aấ]y)(?: \p{L}+){0,4} (?:h[eế]t h[aạ]n|hi[eệ]u l[uự]c|gi[aá] tr[iị]|[đd][eế]n (?:khi|bao gi[oờ]|ng[aà]y)|t[oớ]i (?:khi|bao gi[oờ]|ng[aà]y)|in (?:khi|ng[aà]y|h[oồ]i)|c[uủ]a ai|s[oố] m[aấ]y)|s[oố] (?:c[uủ]a )?t[oờ] gi[aấ]y`),
  word(r`(?:лист|листок|листка|листе|бумаг\p{L}+|бумажк\p{L}+)[^.?!]{0,24}(?:действ\p{L}+|годен|годна|актуал\p{L}+|срок\p{L}*|истек\p{L}+|напечат\p{L}+|распечат\p{L}+|номер|кто (?:написал|подписал|выдал))|(?:до какого|действ\p{L}+|годен|актуал\p{L}+|срок|номер|когда (?:напечат\p{L}+|распечат\p{L}+|выдан\p{L}*))[^.?!]{0,24} (?:лист\p{L}*|бумаг\p{L}+|бумажк\p{L}+)`),
].join("|"), "iu");

/** "Should he take them now?" says nothing that the question before did not say. */
const THEM = /\b(?:it|them|that|those|one|la|las|lo|los|now|ahora)\b|(?:tom|dar)[aeo]r?l[ao]s?\b|지금|그거|그냥|이제|現在|现在|bây giờ|giờ|сейчас|теперь|е[её]|их/iu;
/** "Should he take them now?" is no question for the pills of this hour, when the ones before were missed. */
const NOW = /\b(?:now|ahora|ya)\b|지금|이제|現在|现在|bây giờ|giờ|сейчас|теперь/iu;

/**
 * The answer, without a yes that the sheet did not give, and with what it does not say.
 * Where water was counted next to the wine "not over" stays, and what the sheet does not say is said below it.
 * @param {Answer} answer @param {string} text what they typed @param {Sheet} sheet @param {(sheet: Sheet) => number[]} whoToCall @param {Date} now @param {boolean} [dropped] a "not over" was taken away before
 * @param {string | null} [before] the question just before this one
 * @returns {Answer}
 */
export function unsaid(answer, text, sheet, whoToCall, now, dropped = false, before = null) {
  const lineOf = (/** @type {number} */ n) => sheet.lines.find((l) => l.n === n), typeOf = (/** @type {number} */ n) => lineOf(n)?.type ?? "", drinks = (/** @type {number} */ n) => lineOf(n)?.what === "drinks", { f } = plain(text);
  const found = findIn(text, sheet, now, before, answer.lines), { danger } = found, back = takenBack(answer.verdict, text, sheet, now, before, found), verdict = back ? null : answer.verdict, gone = dropped || back;
  if (found.denied.length && verdict && !verdict.over) answer = { ...answer, lines: answer.lines.filter((n) => !found.denied.includes(n)) };
  // So many pills, and none by name. A line with a pill on it would look like the yes they want, whatever words they used: that the model pointed at one is enough.
  const { many } = found, pills = !!many && (!!answer.doses?.lines.length || answer.lines.some((n) => typeOf(n) === "med")), alone = many && (pills || (many.wanted && (back || answer.lines.every((n) => typeOf(n) === "call")))) ? many : null;
  if (pills) answer = { ...answer, lines: answer.lines.filter((n) => typeOf(n) !== "med"), doses: null };
  // This question may only add a number to the one before: "Can I have wine?" "Just 150 ml."
  const adds = gone || answer.verdict?.what === "drinks" || (!!answer.need && answer.lines.some(drinks)), wine = adds && before ? wineIn(text, sheet, now, before) : found.wine, rule = wine && sheet.lines.find((l) => l.type === "do" && l.id === "no-alcohol");
  // Or it may only ask on: "He missed his morning pills." "Should he take them now?"
  const goesOn = before && !verdict && (!answer.doses || NOW.test(text)) && !answer.need && THEM.test(text) && !WHICH.test(text) && !ANY_PILL.test(masked(text)) && answer.lines.every((n) => ["med", "call"].includes(typeOf(n)) || drinks(n)) ? before : null;
  const changed = found.changed ?? (goesOn && changedIn(goesOn, sheet)), stranger = found.stranger ?? (goesOn && !changed ? strangerIn(goesOn, sheet) : null);
  // Of two things the sheet is silent about, the one they ask about is named.
  const silent = [changed, rule ? null : wine?.words, stranger, verdict ? null : alone?.words].flatMap((words) => (words ? [words] : [])), asked = silent.length > 1 ? parts(text, CLAUSE).filter(([a, b]) => asks(text.slice(a, b))) : [];
  const own = silent.find((words) => { const at = text.indexOf(words); return asked.some(([a, b]) => at >= a && at < b); }) ?? silent[0] ?? null;
  // Danger first, whatever else is in the question. Then the line that forbids wine, which is an answer.
  const lead = [...new Set([...danger, ...answer.lines.filter((n) => typeOf(n) === "urgent"), ...(rule ? [/** @type {number} */ (rule.n)] : [])])], none = answer.none && !lead.length, head = none && HEAD.test(straight(text));
  // The milligrams of a pill are no salt.
  const ofPill = (/** @type {number} */ n) => gone && lineOf(n)?.what === "sodium" && !EATEN.test(f) && (!!changed || !!stranger || medicinesAt(f).length > 0);
  const kept = answer.lines.filter((n) => !ofPill(n)), calls = verdict || rule ? [] : whoToCall(sheet);
  // No amount is asked for when somebody names a danger, or when the sheet forbids the only thing they ask about. Nor is it silent about that.
  const bare = { ...((gone || danger.length > 0 || (!!rule && wine.only)) && { need: null }), ...(rule && wine.only && { doses: null }) };
  if (!own) {
    if (alone && !lead.length) return { ...answer, verdict, ...(!verdict && { silent: true, need: null, none: kept.every((n) => typeOf(n) === "call") }), lines: [...new Set([...kept, ...whoToCall(sheet)])] };
    if (head) return { ...answer, about: null, head: true };
    if (none && answer.by === "code" && FOREIGN.test(text)) return { ...answer, foreign: true };
    if (!lead.length && !gone) return answer;
    return { ...answer, verdict, none, ...bare, ...(rule && answer.about && alcoholIn(answer.about).length && { about: null }), lines: [...new Set([...lead, ...kept, ...calls])] };
  }
  // A model may quote the whole question where three words of it would do.
  const about = answer.about?.includes(own) || (rule && answer.about && alcoholIn(answer.about).length) ? own : answer.about ?? own, named = medicinesAt(f).flatMap(({ names }) => names);
  // "Pills listed for this time" would be the wrong title above a question about a dose that was missed. A pill is swallowed with water, and that is not a drink.
  const beside = changed || stranger || alone ? kept.filter((n) => (drinks(n) ? gone || (!changed && (!!wine || other(text))) : typeOf(n) !== "med" || !!changed || named.includes(lineOf(n)?.name.toLowerCase()))) : kept;
  // It comes first, unless there is danger or a limit to speak of, or they also ask for something that is on a line. "How much?" is no answer to "He wants to drink wine tonight".
  const lists = WHICH.test(text) && (!!answer.doses?.lines.length || answer.lines.some((n) => ["med", "visit", "place"].includes(typeOf(n))));
  const first = !verdict && !lead.length && (!!changed || gone || (!!alone && own === alone.words) || !!answer.verdict || (!!wine?.only && !!answer.need) || ((!!wine || !!stranger) && (asks(text) || (!lists && !answer.need && beside.every((n) => ["call", "med", "stop"].includes(typeOf(n)) || drinks(n))))));
  return { ...answer, verdict, about, none, ...(head && { head: true }), ...bare, ...(first && { silent: true, doses: null, need: null }), lines: [...new Set([...lead, ...(!first ? kept : changed ? beside.sort((a, b) => a - b) : beside), ...calls])] };
}

// ---- no question at all -------------------------------------------------------------------------

/** The whole message, not a part of it: "hi, he gained 5 lb" is a question. "Help" is not here, for somebody may need it. */
const HELLO = new RegExp(`^[^\\p{L}]*(?:${[
  r`(?:hi|hello|hey|yo|howdy|greetings)(?: there| you| all)?|good (?:morning|afternoon|evening|night|day)|thanks?(?: you)?(?: (?:so|very) much)?|test(?:ing)?|(?:who|what) (?:are|r) (?:you|u)|what(?:'s| is|s) (?:this|that|your name)(?: thing| page| sheet)?|what (?:can|do) (?:you|u) (?:do|know|answer|help(?: me)?(?: with)?|tell(?: me)?)(?: (?:here|for me|about))?|what (?:can|do|should) i ask(?: (?:you|here|it|about))*|how (?:does this|do you) work|how (?:do|can) i use this|are you (?:an? )?(?:ai|bot|robot|human|person|real|agent|chatgpt|gpt|claude|gemini)(?: \p{L}+)?|(?:tell me about|introduce) yourself`,
  r`hola|buen[oa]s?(?: (?:d[ií]as?|tardes?|noches?))?|(?:muchas )?gracias|prueba|qui[eé]n (?:eres|es usted|es)|qu[eé] (?:eres|es esto|(?:puedes?|sabes?) hacer|(?:te )?puedo preguntar(?:te|le)?)|c[oó]mo funciona(?: esto)?|eres (?:una? )?(?:ia|robot|persona|humano)`,
  r`안녕(?:하세요|하십니까|하세용)?|하이|헬로|여보세요|반가(?:워요?|습니다)|고마워요?|감사(?:합니다|해요)|테스트|(?:넌|너는?|당신은|이건|이게|이거) ?(?:누구|뭐)\p{L}{0,4}|누구(?:세요|야|니|신가요|시죠)|(?:뭐|뭘|무엇을|무얼|어떤 ?(?:걸|것을)) ?(?:할 ?수 ?있|물어 ?볼 ?수 ?있|물어 ?보면 ?(?:되|돼|될)|해 ?(?:주|줄))\p{L}{1,4}|어떻게 ?(?:쓰|사용|써|작동)\p{L}{0,3}(?: ?(?:거|건)\p{L}{0,4})?|(?:사람|로봇|챗봇|에이아이|ai)(?:이야|이니|인가요|이에요|예요|야)`,
  r`(?:你|您)(?:好|們好)|嗨|哈[囉啰]|早安|午安|晚安|(?:你|您)(?:是(?:誰|谁|什麼|什么|人|機器人|机器人)|(?:能|可以|會|会)(?:做|幫|帮|回答)?(?:我)?(?:什麼|什么|啥))|這是什麼|这是什么|(?:我)?(?:可以|能)(?:問|问)(?:你)?(?:什麼|什么)|(?:這個)?怎麼用|怎么用|謝謝你?|谢谢你?|多謝|多谢|測試|测试`,
  r`(?:xin )?ch[aà]o(?: (?:b[aạ]n|anh|ch[iị]|em|b[aá]c|c[oô]))?|alo|c[aả]m [oơ]n(?: b[aạ]n)?|b[aạ]n l[aà] (?:ai|g[iì])|b[aạ]n (?:c[oó] th[eể] )?(?:gi[uú]p|l[aà]m)(?: [đd][uư][oợ]c)?(?: nh[uữ]ng)? g[iì]|(?:c[aá]i n[aà]y|[đd][aâ]y) l[aà](?: c[aá]i)? g[iì]|h[oỏ]i [đd][uư][oợ]c g[iì]`,
  r`привет(?:ик)?|здравствуй(?:те)?|добр(?:ый (?:день|вечер)|ое утро|ой ночи)|спасибо(?: большое)?|тест|(?:ты|вы) кто|кто (?:ты|вы)(?: такой| такая)?|что (?:ты|вы) (?:умее(?:шь|те)|мож(?:ешь|ете)|зна(?:ешь|ете))(?: делать)?|что (?:это(?: такое)?|можно спросить)|как (?:это|ты|вы) работа(?:ет|ешь|ете)|как (?:этим )?пользоваться|(?:ты|вы) (?:робот|бот|человек|ии)`,
].join("|")})[^\\p{L}]*$`, "iu");
/** Do they only greet the sheet, or ask what it is? @param {string} text */
export const isHello = (text) => HELLO.test(straight(text.normalize("NFC")));
