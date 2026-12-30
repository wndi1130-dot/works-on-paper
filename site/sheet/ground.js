// What a line takes for granted, and what people tell in passing that takes it away. The number is right, and it is not the one that counts:
//   - water that was boiled, and tap water that went in afterwards
//   - a power cut that had begun before anybody was awake, was not the only one, or left the freezer standing still
//   - a room at 78 degrees, and the insulin on its windowsill
//   - two scales, a hand on the sink, a coat on the day before
//   - so much a serving, and the whole bag; so many cups, and what a cup
//   - what somebody says who does not remember
// gaps.js asks this before "not over" is said. It works with no model at all, so it must work here. Folded text: no accents, е for ё, traditional
// characters. Each list goes English, Spanish, Korean, Chinese, Russian; Vietnamese without its accents has a list of its own.

import { wordsBefore } from "./units.js";

/** @typedef {{ at: number, text: string, unit?: string | null, aside?: unknown }} Told */
/** @param {string[]} parts @param {string} vi @returns {[RegExp, RegExp]} */
const six = (parts, vi) => [new RegExp(parts.join("|")), new RegExp(vi)];
const r = String.raw;

/** Asked, wanted, told not to: it has not happened. In the clause before the words. */
const ONLY_ASKED = /(?:\b(?:can|could|should|may|shall|must|do|if) (?:i|we|she|he|they|you)\b|\b(?:never|not|without|nobody|don'?t|didn'?t|won'?t|instead of|or do i|is it (?:ok|okay|safe|bad) to|safe to)\b|n't\b|\b(?:puedo|podemos|debo|nunca|sin|nadie|en vez de|se puede|no(?: (?:me|le|la|lo|se|nos|les))?(?= ))|可以|能不能|(?<![а-я])(?:не|можно|нельзя|никогда|никто|если)(?![а-я])|\b(?:dung(?! (?:vin|len|tren|can|o|day|tua|nam))|co nen|co duoc|neu)\b)[^.?!。？！]{0,14}$|\b(?:khong|chua|chang)\b[^.?!。？！]{0,5}$|(?<![가-힣])(?:안|못|말고|절대) ?$|[不沒別未](?:要|能|可以?|用|曾|有|再|去)?[^,?!，。？！\s]{0,3}$/;
/** And after them: 섞어도 돼요? 加自來水可以嗎? */
const ASKED_AFTER = /^[^.?!。？！]{0,16}(?:도 ?(?:되|돼|괜찮)|면 ?(?:안|되|돼)|지 ?(?:않|마|말|못)|可以嗎|行嗎|好嗎|\bduoc khong\b|можно(?![а-я]))/;

// ---- boiled water -------------------------------------------------------------------------------

const BOILED = /\bboil|\brolling\b|\bherv|\bhirv|끓|팔팔|[煮滾沸]|燒開|\b(?:dun|nau|soi|sui)\b|кип[яие]|вскип/;
/** Water that was not boiled went in, or is what they drink. */
const UNBOILED = six([
  r`\b(?:add(?:ed|s|ing)?|mix(?:ed|es|ing)?|pour(?:ed|s|ing)?|splash(?:ed)?|dilut\w+|cool(?:ed|ing|s)?|topp?(?:ed|ing)?|threw|put|dropp?(?:ed)?|fill(?:ed)?|stretch(?:ed)?|thinn?(?:ed)?|cut)\b[^.?!]{0,44}\b(?:(?:tap|faucet|sink|hose|well|unboiled|raw|cold) water|(?:from|at|under|out of) the (?:bathroom |kitchen )?(?:tap|faucet|sink|hose|well|spigot|pump|bathtub)|(?:some|a little|a bit|a splash|half|more) (?:cold|tap)\b|ice(?: cubes?)?\b(?! (?:water|bath|chest|pack))|straight (?:tap|faucet))`,
  r`\b(?:drinks?|drank|drinking|rins\w+|swallow\w*|gulp\w*|sips?|sipped|brush\w*)\b[^.?!]{0,34}\b(?:(?:from|at|out of|under) the (?:tap|faucet|sink|hose|well)|(?:tap|faucet|unboiled) water|straight from the (?:tap|faucet|sink))`,
  r`\b(?:agreg\w+|anad\w+|ech\w+|mezcl\w+|rebaj\w+|(?:le |les )?pus\w+|enfri\w+|complet\w+|rellen\w+|entibi\w+)\b[^.?!]{0,44}\b(?:(?:de la |del |de )(?:llave|grifo|chorro|canilla|manguera|pila|pozo)|agua (?:fria|cruda|sin hervir)|hielos?|cubitos)\b|\b(?:tom\w+|beb\w+|enjuag\w+)\b[^.?!]{0,30}\b(?:(?:directo )?(?:de la llave|del grifo|del chorro|de la canilla)|agua (?:cruda|sin hervir))\b`,
  r`(?:수돗물|찬 ?물|냉수|안 ?끓인 ?물|얼음|지하수|우물물)(?:을|를|로|도|이랑|하고)? ?(?:[가-힣]+ ?){0,3}(?:섞|탔|타서|타 ?(?:줬|마|먹)|부었|부어|부으|넣|더 ?붓|채웠|채워|식혔|식혀|받아 ?(?:마|먹|섞))|(?:수도꼭지|수돗물|수도)[^.?!]{0,14}(?:마셨|마셔|마시|드셨|드시|먹었|먹여|헹|입 ?대)`,
  r`(?:加|兌|摻|混|倒|添|沖|補|丟)[了進入些點上]{0,3}[^,?!，。？！熱]{0,8}(?:自來水|冷水|生水|涼水|冰塊|水龍頭|井水)|(?:自來水|冷水|生水|涼水|冰塊|井水)[^,?!，。？！]{0,4}(?:加[了進入下]|兌|摻|混|倒[了進入下]|調)|(?:開|用|直接|接)[^,?!，。？！]{0,4}水龍頭[^?!。？！]{0,10}(?:[喝加接兌]|漱)|(?:喝|漱口|配藥|吞藥|刷牙)[^,?!，。？！]{0,8}(?:自來水|生水|水龍頭)|水龍頭[^,?!，。？！]{0,8}(?:喝|配藥|吞|漱)`,
  r`(?<![а-я])(?:долил|долив|добав|разбав|развел|разводил|подлил|плесн|плеск|влил|остуд|остуж|налил|смеша|бросил|кинул)[а-я]*[^.?!]{0,44}(?:из-под крана|из крана|из колодца|холодн[а-я]+(?: вод)?|сыр(?:ой|ую|ая)|водопроводн|некипячен|льд|лед(?![а-я]))|(?<![а-я])(?:пьет|пью|пьем|пьют|пил[аи]?|выпил[аи]?|запива|запил|полощ|полоска|попил)[а-я]*[^.?!]{0,34}(?:из-под крана|из крана|сыр(?:ой|ую)|некипячен|водопроводн)`,
], r`\b(?:pha|cho|do|them|cham|hoa|doi|bo|tha|rot)\b[^.?!]{0,30}\b(?:nuoc (?:voi|lanh|may|song|gieng|mua)|vien da|cuc da|da vien|nuoc da|may cuc da|it da)\b|\b(?:uong|suc mieng|danh rang|hung|uong thuoc)\b[^.?!]{0,24}\b(?:nuoc (?:voi|may|song|la)|(?:tu|o|ngay|tai) voi)\b`);
/** The clock ran from the cold pot on, or nothing bubbled. */
const NOT_YET = six([
  r`\b(?:(?:as )?soon as|the (?:moment|second|minute)|right when|from when|since|when|counting from(?: when)?|starting (?:from )?when) (?:i|we|she|he) (?:put|set|placed|turned|lit|started|switched)\b[^.?!]{0,40}\b(?:stove|burner|heat|cold|flame|gas|fire|pot|kettle|it on)\b|\b(?:no|without|before any|not many|only (?:small|tiny|a few)|just (?:small|tiny|a few)) (?:big |real )?bubbles\b|\b(?:just|only|barely) (?:steam\w*|simmer\w*|warm\w*)\b|\b(?:never|didn'?t|wasn'?t|hadn'?t|not) (?:\w+ ){0,2}(?:bubbl\w*|a rolling boil|really boil\w*|actually boil\w*|boil\w* hard)\b`,
  r`\b(?:desde que|en cuanto|apenas|cuando) (?:la |lo |le )?(?:puse|prendi|encendi|pusimos|coloque)\b|\b(?:sin|no (?:hacia|habia|salian|echaba|tenia)|todavia no) (?:\w+ )?burbujas\b|\bburbujas no\b|\b(?:puro|nomas|solo|ya le salia|echar) vapor(?:cito)?\b|\b(?:no (?:alcanzo a|llego a)|sin) hervir\b`,
  r`(?:기포|거품|방울)(?:이|은|는|도)? ?(?:[가-힣]+ ?){0,2}(?:없|안 ?(?:났|나|올|생)|아직)|김만 ?(?:났|나|올)|(?:불 ?(?:을 ?)?(?:켜|켠|올리|올린)|(?:불|렌지|레인지|버너)에 ?(?:올리|올린|올려|얹))[가-힣]* ?(?:때|순간|자마자|고 ?나서|부터|뒤)[^.?!]{0,12}(?:부터|타이머|재|쟀|셌|시작|맞)|찬물 ?(?:부터|때부터|올리)`,
  r`(?:還?沒|未|不見|沒看到)[^,?!，。？！]{0,4}(?:冒泡|起泡|大泡|泡泡)|(?:開火|點火|放上爐|上爐|放到爐|冷水)[^,?!，。？！]{0,8}(?:就)?(?:開始|起|就)(?:算|計時|按|數)|(?:從|自)[^,?!，。？！]{0,6}(?:開火|點火|上爐|冷水)|一?放(?:到|上)[^,?!，。？！]{0,8}(?:就|我就)[^,?!，。？！]{0,6}(?:計時|按|算)|只(?:有|是)?(?:冒煙|冒熱氣|熱氣|蒸氣)`,
  r`без пузыр|пузыр[а-я]*[^.?!]{0,10}(?:не было|нет|не видно|не пошли)|(?<![а-я])не (?:закипел|закипа|бурлил|бурлила|вскипел)[а-я]*|(?:с момента|с тех пор|как только|сразу,? как|когда) (?:я )?(?:поставил|включил|зажгл|зажег)[а-я]*|от (?:момента )?(?:включения|постановки)|закипел[аио]? (?:он |она |оно |только |лишь )*(?:в (?:самом )?конце|потом|позже)|(?:только|один|лишь) (?:пар|парок)(?![а-я])`,
], r`\bchua (?:thay )?(?:sui|soi|co bot|noi bot|sui bot)\b|\bkhong (?:thay )?(?:sui|co) bot\b|\b(?:tu luc|tu khi|ngay khi|vua|luc) (?:moi )?(?:bat bep|bac len|bac bep|dat len|mo bep|nhom)\b|\bmoi (?:boc hoi|bay hoi|am am|nong thoi)\b`);
/** That it did boil: "a full rolling boil", 팔팔. */
const DID_BOIL = /\brolling boil\b|\bfull boil\b|팔팔|부글|보글|大滾|滾了|冒大泡|\bsui bot\b|\bsoi sung suc\b|бурлил|ключом/;

// ---- the power ----------------------------------------------------------------------------------

/** Off when they woke, off when they came home: it had begun before. */
const ALREADY_OFF = six([
  r`\b(?:woke|wake|got up|gotten up|got (?:home|back|in)|came (?:home|back|in)|get home|come home|arriv\w+|return\w+|walked in|got off work)\b[^.?!]{0,60}\b(?:already (?:out|off|dark|gone|without|no power)|(?:power|lights?|electricity|everything|house|it) (?:was|were) (?:already )?(?:out|off|dark|gone)|no (?:power|lights?|electricity)|without power)\b`,
  r`\b(?:llegu?\w+|desper\w+|regres\w+|levant\w+|volvi\w*)\b[^.?!]{0,60}\b(?:ya (?:estaba\w*|no habia|se habia|andaba\w*|estabamos|sin)\b[^.?!]{0,16}|no habia (?:luz|corriente|electricidad)|(?:todo )?(?:oscuro|apagado))`,
  r`(?:일어나|깨어|깼|깨니|눈 ?[떴뜨]|집에 ?(?:오|왔|와)|들어오|귀가|퇴근|돌아오|돌아왔|와 ?보)[^.?!]{0,24}(?:이미|벌써|보니까?|더니)[^.?!]{0,12}(?:정전|나가 ?있|꺼져|끊겨|전기가 ?없|불이 ?(?:없|안)|깜깜)`,
  r`(?:起床|醒來|睡醒|起來|回家|到家|回到家|回來|下班|進門)[^?!。？！]{0,16}(?:已經|就|早就|發現)[^,?!，。？！]{0,5}(?:停電|沒電|斷電|跳電|黑|沒有電)`,
  r`(?<![а-я])(?:проснул|встал|пришел|пришла|пришли|вернул|приехал|зашл|зашел)[а-я]*[^.?!]{0,44}(?:уже (?:не было|нет|без|темно|отключ|выключ)|(?:света|электричества) (?:уже )?не(?:т|\s?было)|темно)`,
], r`\b(?:ngu day|thuc day|tinh day|day thi|ve nha|ve toi|ve den|di lam ve|ve thi)\b[^.?!]{0,40}\b(?:da (?:mat|cup|khong co|het) dien|(?:mat|cup) dien (?:roi|tu truoc|san)|khong co dien|toi om|toi thui)\b`);
/** When it began is told all the same. */
const BEGAN_AT = /\b(?:went|gone|cut|shut) (?:out|off) (?:at|around|about|by|just after|right (?:at|after|before)) ?\d|\b(?:since|from|between)(?: about| around)? \d|\bde \d{1,2}[^.?!]{0,12} a \d|\bentre las?\b|\d ?시[^.?!]{0,8}에서|從[^,，。]{0,8}到|\btu \d|\bstarted at\b|\b(?:neighbou?r|app|company|utility|website|text|clock)\b[^.?!]{0,30}\b(?:says?|said|shows?|told|stopped)\b|\bse (?:fue|corto) (?:la luz )?a las?\b|\bdesde las?\b|\d ?시[^.?!]{0,6}(?:에 ?나갔|부터|에 ?정전)|[\d點点][^,，。]{0,4}(?:停的|開始停|就停)|\b(?:mat|cup) dien (?:luc|tu)\b|(?:отключили|погас|пропал)[а-я]* в \d|(?<![а-я])с \d/;
/** That is how long it had been when somebody last looked. It is longer by now. */
const LAST_LOOKED = six([
  r`\bwhen i last (?:looked|checked|saw)\b|\blast (?:time )?i (?:looked|checked|knew|saw)\b|\bas of (?:when i|the last time)\b`, r`\bla ultima vez que (?:mire|vi|revise|cheque|supe)\b|\bcuando (?:mire|revise|vi) por ultima vez\b`,
  r`마지막(?:으로|에) ?(?:봤|본|확인|보니|볼)`, r`(?:上次|最後(?:一次)?|剛才最後)(?:看|確認|查)`, r`когда (?:я )?(?:в )?последний раз (?:смотрел|глядел|проверял)|последний раз,? когда (?:я )?(?:смотрел|глядел|проверял)`,
], r`\blan cuoi (?:em |toi |con |chau |tui )?(?:xem|nhin|coi|kiem tra)\b`);
/** It was not the only one today. */
const NOT_THE_ONLY = six([
  r`\b(?:on and off|off and on|in and out|back and forth|flicker\w*|coming and going|comes and goes) (?:all (?:day|morning|afternoon|night)|the whole|since)\b|\ball (?:day|morning|afternoon) (?:long )?(?:on and off|off and on|it(?:'s| has| kept) )|\b(?:second|third|fourth|2nd|3rd|4th) (?:time|outage|one|cut|blackout) (?:today|this (?:morning|afternoon|week)|since)\b|\b(?:also|too|already) (?:went|was|gone) (?:out|off)(?: \w+){0,3} (?:this morning|earlier|last night|before)\b|\b(?:this morning|earlier(?: today)?|last night) (?:it (?:went|was) (?:out|off) )?(?:too|as well|also)\b|\b(?:earlier|this morning|last night) (?:there was|we had) (?:another|a (?:long|longer|big))\b|\bkeeps? (?:going (?:out|off)|cutting|tripping)\b`,
  r`\b(?:va y viene|se va y (?:viene|vuelve)|se (?:ha ido|fue|va|iba) (?:varias|dos|tres|cuatro|muchas) veces|a cada rato se va|todo el dia (?:se|ha)|entre que se va|(?:segunda|tercera|cuarta) vez (?:hoy|que))\b|\b(?:en la manana|temprano|anoche|antes) tambien (?:se|hubo|estuv)|\btambien (?:se fue|hubo) (?:en la manana|temprano|anoche|antes)\b`,
  r`(?:오전|아침|아까|새벽|점심때?|낮|어젯밤|간밤|그 ?전)에?도(?:(?!오늘|는데|지만|고 )[^.?!]){0,14}(?:나갔|나가|정전|끊|꺼졌)|(?:하루 ?종일|온종일|계속|자꾸)[^.?!]{0,8}(?:나갔다|들어왔다|들락날락|왔다 ?갔다|끊겼다)|(?:두|세|네|\d) ?번(?:째|이나)?[^.?!]{0,8}(?:나갔|정전|끊)|잠깐 ?들어(?:왔다가|와서)[^.?!]{0,24}또`,
  r`(?:一整天|整天|一直|今天一直|今天都)(?:都)?(?:在)?(?:跳電|停電|斷斷續續|停停)|(?:早上|上午|中午|昨晚|剛才|之前|凌晨)(?:也|跟|和|還有|就)[^?!。？！]{0,10}(?:停|跳|斷)了?|(?:第[二三四]次|好幾次|[兩三四]次)[^,?!，。？！]{0,4}(?:停|跳|斷)|(?:停|跳|斷)了?(?:好幾|[兩三四幾])次|時[有停][時]?[無來有]`,
  r`(?:утром|ночью|раньше|до этого|днем) тоже[^.?!]{0,16}(?:отключ|выключ|не было|пропада|выруб)|(?:весь день|целый день|с утра)[^.?!]{0,14}(?:то |скач|мига|дерга|отключа)|(?:второй|третий|четвертый) раз за (?:день|сегодня|сутки)|(?:несколько|два|три|пару) раза? (?:отключ|выключ|выруб|пропада)|то (?:есть|дадут|включат|появится),? то (?:нет|отключ|пропад)`,
], r`\b(?:chap chon|cup len cup xuong|co roi mat|mat roi co|luc co luc (?:khong|mat))\b|\b(?:sang nay|toi qua|dem qua|hoi (?:sang|trua)|truoc do|ban nay) cung (?:bi )?(?:mat|cup)\b|\b(?:cup|mat) (?:dien )?(?:may|hai|ba|nhieu|2|3) lan\b|\blan thu (?:hai|ba|2|3) (?:trong ngay|hom nay)\b`);
/** How long each of them was is told: "twice, 20 minutes each". */
const EACH_TIME = /\beach\b|\bapiece\b|\bcada (?:una|vez)\b|(?:분|시간)씩|씩 ?(?:두|세|네|\d)|[每各][次回]?[^,，。]{0,3}(?:[\d二兩三半幾]|一(?=[個小分]))|\bmoi lan\b|кажд[а-я]+(?: раз)?|(?<![а-я])по \d/;
/** The power is back, and the cold is not. */
const STANDS_STILL = six([
  r`\b(?:freezer|fridge|refrigerator|icebox|compressor)\b[^.?!,]{0,20}\b(?:(?:is|was)(?:n'?t| not) (?:running|humming|cooling|cold|working|on)|(?:did|has|have|does|wo)(?:n'?t| not) (?:\w+ )?(?:come back on|come on|start\w*|kick\w* (?:in|on)|turn\w* (?:back )?on|run|cool)|never (?:came back on|started|kicked)|(?:is|still|been) (?:quiet|silent|dead|warm))\b`,
  r`\b(?:refri\w*|nevera|heladera|congelador|motor)\b[^.?!]{0,24}\b(?:no (?:prende|prendio|arranca|arranco|enfria|funciona|suena|jala|hace ruido)|sigue (?:apagad[oa]|callad[oa]|sin)|callad[oa]|(?:en )?silencio)\b`,
  r`(?:냉장고|냉동고|냉동실|냉동칸)(?:는|은|가|이|만|도)? ?(?:[가-힣]+ ?){0,2}(?:조용|안 ?(?:돌|켜|시원|차|울)|멈춰|꺼져 ?있|먹통|소리가 ?(?:안|없))|(?:윙|웅|모터) ?소리가? ?(?:안|없)`,
  r`(?:冰箱|冷凍庫|冷凍櫃|壓縮機|馬達)[^,?!，。？！]{0,10}(?:沒(?:有)?(?:聲音|在轉|運轉|啟動|動靜|在動|轉|冷)|不(?:轉|冷|動|涼)|安靜|很靜|還是沒)`,
  r`(?:холодильник|морозил|компрессор)[а-я]*[^.?!]{0,30}(?:молчит|не (?:гудит|гудел|работает|включил|включается|холодит|морозит|запустил)|тихо|тишина)`,
], r`\b(?:tu lanh|tu dong|ngan da|may nen)\b[^.?!]{0,24}\b(?:khong (?:chay|lanh|keu|len|no may|hoat dong)|im (?:re|lim|thin|ru)|van tat|chua chay)\b`);

// ---- where the insulin lies ---------------------------------------------------------------------

/** It may be hotter there than where the thermometer hangs. */
const HOT_PLACE = six([
  r`\b(?:window ?sill|window ledge|by the window|in the window|glove ?box|glove compartment|dashboard|trunk|mailbox|attic|sunroom|greenhouse|(?:in|inside) (?:the |my |our |his |her )?(?:\w+ )?(?:car|truck|van|suv|garage|shed|sun|rv|camper)|on (?:top of )?the (?:stove|fridge|refrigerator|radiator|porch|water heater|tv|microwave)|(?:next to|beside|near|above|over) the (?:stove|oven|heater|radiator|toaster|dryer|furnace|fireplace)|direct sun\w*|(?:gets?|getting|catches|catching) (?:\w+ ){0,3}sun\w*|sun (?:hits|comes|beats|shines|pours)|roasting|like an oven|(?:an|a) (?:oven|sauna|furnace))\b`,
  r`\b(?:guantera|cajuela|maletero|tablero|alfeizar|atico|azotea|(?:en|dentro de|adentro de) (?:la |el |mi |su |nuestr[oa] )?(?:van|carro|coche|auto|troca|camioneta|cochera|garaje|ventana|porche|patio)|(?:junto a|cerca de|arriba de|encima de|sobre) (?:la |el |mi )?(?:ventana|estufa|horno|refri\w*|calentador|microondas)|(?:le |les |la |me )?(?:da|pega|entra|cae) (?:mucho |todo |todito )?el sol|al sol|un horno)\b`,
  r`창가|창틀|창문 ?(?:옆|앞|쪽|턱|밑)|햇[볕빛]|(?<![가-힣])볕|해가 ?(?:들|잘)|차 ?(?:안|트렁크|속)|차에 ?(?:뒀|두|놔|놓|있)|트렁크|글로브|베란다|다락|옥상|옥탑|찜통|찜질|서향|가스레인지 ?(?:옆|위)|난로 ?옆|보일러실|냉장고 ?위|밥솥 ?옆`,
  r`窗[邊台臺戶前沿]|陽台|西曬|[被會很]曬|曬得|太陽(?:照|曬|直)|車子?[上裡內]|後車廂|後車箱|行李箱|手套箱|置物箱|頂樓|閣樓|鐵皮|(?:爐子?|瓦斯爐|烤箱|冰箱|電鍋|熱水器)(?:旁|上|邊)|悶熱|蒸籠|烤箱一樣|滿身汗`,
  r`подоконник|(?:у|на|возле|около) окн[аео]|солнц|солнышк|багажник|бардачк|бардачок|(?:в|внутри) (?:моей |нашей )?(?:машин|авто|гараж|теплиц|парилк)[а-я]*|на (?:балкон|чердак|веранд|плит|холодильник)[а-я]*|у (?:плиты|батареи|духовки|обогревателя)|как в (?:бане|печке|духовке|парилке)`,
], r`\b(?:(?:canh|gan|ngay|tren|be|thanh|bac) cua so|cop xe|trong (?:xe|cop|oto|o to)|ngoai xe|xe hoi|ban cong|gac (?:mai|xep|lung)|san thuong|mai ton|(?:canh|gan|tren) (?:bep|lo|tu lanh|lo vi song)|nang (?:chieu|roi|hat|gat|vo|roi)|co nang|dai nang|phoi nang|nhu (?:cai )?lo|nong ham ham|hop dung do)\b`);
/** Far from it, or never there: "not in the sun", 햇빛 안 드는. Before the words and behind them. */
const NOT_THERE = [/(?:\b(?:not|never|away from|out of|far from|no|nowhere near|sin|lejos de|fuera d\w*|nunca|tranh|khong|xa)\b|n't\b|[不沒避]|(?<![а-я])(?:не|подальше от|вдали от)(?![а-я]))[^.?!,。，]{0,12}$/, /^[^.?!,。，]{0,5}(?:안 ?(?:들|드는|비|닿|맞)|없|못|피해|피하|不到|\bkhong\b)/];
/** The number is of that very place: "it is 78 in there". */
const IN_THERE = /\b(?:in|inside) (?:the |its |that )?(?:same |insulin(?:'s)? )?(?:box|case|bag|pouch|drawer|carton)\b|\b(?:dentro|adentro|en) (?:de )?la (?:misma |mism[ií]sima )?(?:caj\w+|bols\w+)|(?:통|상자|갑|가방|케이스|서랍) ?안에|(?:盒子?|袋子?|抽屜)[裡內]|\btrong (?:cung )?(?:hop|tui)\b|(?<![а-я])в (?:той же |одной )?(?:коробк|сумочк|пакет)[а-я]*|\b(?:(?:in|inside|up|out|over|right) (?:there|it)|right (?:next to|beside|by) it|there it(?:'s| is| was)|same (?:spot|place|room|drawer))\b|\b(?:ahi|alli|alla|ahi mismo|junto a ella|en ese lugar)\b|거기|그 ?(?:안|곳|자리|옆)|바로 ?옆에|那[裡邊兒]|裡面|旁邊(?:量|放)|(?<![а-я])(?:там|внутри|рядом с ним|прямо там)(?![а-я])|\b(?:o do|trong do|cho do|ngay do|ngay canh)\b/;

// ---- the scale ----------------------------------------------------------------------------------

/** Two scales, or one that was not left alone. */
const OTHER_SCALE = six([
  r`\b(?:hospital|ward|clinic|doctor|gym|pharmacy|drugstore|nurse|neighbou?r|daughter|son|sister|mom|mother)(?:'?s)?(?: \w+)? scales?\b|\b(?:weighed|weigh|scale|weight)\b[^.?!]{0,34}\b(?:at|in|from) (?:the |my |our |his |her )?(?:hospital|clinic|ward|gym|pharmacy|drugstore|doctor'?s?(?: office)?|discharge)\b|\b(?:at|in) the (?:hospital|clinic|ward|gym|pharmacy|doctor'?s(?: office)?)\b[^.?!]{0,24}\b(?:weigh\w*|scale|i was \d|it (?:said|was) \d)|\b(?:lean\w*|holding on|held on|hanging on|hung on|grabb\w*|gripp\w*|hand on|one foot|carpet|rug)\b|\b(?:two |2 )?different scales?\b|\bthan (?:my|the|our|her|his) old (?:one|scale)\b|\b(?:different|another) (?:number|reading)s? (?:each|every) time\b|\bnever (?:says|shows|gives) the same\b`,
  r`\b(?:bascula|pesa|balanza) (?:del |de la |de mi |en el |en la )(?:hospital|clinica|farmacia|consultorio|piso|gimnasio|doctor\w*|vecin[oa]|hij[oa]|herman[oa])\b|\b(?:me |lo |la |le )?pes(?:aron|e|amos|o)\b[^.?!]{0,16}\ben (?:el |la )?(?:hospital|clinica|farmacia|consultorio|gimnasio|piso)\b|\b(?:agarrad|apoyad|recargad|sostenid|detenid)[oa]s?\b|\b(?:alfombra|tapete)\b|\bcada vez (?:que \w+ )?(?:marca|da|sale|dice) (?:otr[oa]|distint|diferente|algo)`,
  r`(?:병원|병동|보건소|헬스장|약국|목욕탕|찜질방|의원|한의원)(?:에서|의|에)? ?(?:[가-힣]+ ?){0,3}(?:잰|쟀|재고|잴|저울|체중계|달았)|(?:붙잡|붙들|부축|기대|짚고|잡고) ?(?:[가-힣]+ ?){0,3}|(?:카펫|장판|러그) ?위|(?:잴|올라갈) ?때마다 ?(?:숫자가 ?)?(?:달라|다르|다른|바뀌)`,
  r`(?:醫院|病房|診所|藥局|健身房|出院)[^,?!，。？！\d]{0,8}(?:量|秤|磅)|(?:量|秤|(?<![\d一二兩三四五六七八九十半幾] ?)磅)[^,?!，。？！]{0,4}(?:醫院|病房|診所|藥局|健身房)|[扶撐靠抓][著在住]|(?:地毯|地墊)上|(?:[她他]們?|女兒|兒子|朋友|鄰居|人家|親戚)家?的(?:體重[機計]|磅秤|秤)`,
  r`(?:в|на) (?:больниц|клиник|аптек|палат|отделени|поликлиник|спортзал|фитнес)[а-я]*[^.?!]{0,24}(?:вес|взвеш)|(?<![а-я])(?:вес|взвеш)[а-я]*[^.?!]{0,24}(?:в|на) (?:больниц|клиник|аптек|палат|отделени|поликлиник|выписк)[а-я]*|(?<![а-я])(?:держал|держит|держась|опирал|опираясь|облокот)[а-я]*|на ковр|с характером|(?:кажд|втор|трет|друг)[а-я]+ раз[^.?!]{0,16}(?:друг|разн|ин)[а-я]*`,
], r`\bcan (?:o |ben |trong |tai |cua |nho |ngoai )(?:\S+ )?(?:benh vien|vien|phong kham|hieu thuoc|nha thuoc|tiem thuoc|phong gym)\b|\b(?:vien|benh vien|phong kham|nha thuoc|hieu thuoc)\b[^.?!]{0,18}\bcan\b|\b(?:vin|tua|bam vao|nam tay|do tay|chong tay)\b|\bmoi lan (?:can )?(?:ra )?mot (?:khac|so|kieu)\b`);
/** The same one each time. */
const SAME_SCALE = /\bsame (?:scale|one|spot|time|clothes|floor)\b|\bboth times\b|\band today again\b|\band again today\b|\by hoy otra vez\b|\blas dos veces\b|두 ?번 ?다|兩次都|\bca hai lan\b|оба раза|\bmism[oa] (?:bascula|pesa|balanza|hora|ropa)\b|같은 ?(?:저울|체중계|시간|옷|걸)|同一?[個台]|一樣的|\bcung (?:mot )?(?:cai )?can\b|(?:т(?:е|ех) же|одни и те же|одних и тех же) вес/;

// ---- what they had ------------------------------------------------------------------------------

/** So much a serving, and they had all of it. */
const A_SERVING = /\b(?:per|a|one|each|every|1) (?:serving|portion)\b|\bserving size\b|\bpor (?:por[cs]ion|racion|persona)\b|\b(?:una|cada|1) (?:porcion|racion)\b|(?:1|일|한) ?(?:회|번) ?(?:제공|분)|1 ?인분|한 ?사람 ?분|[每一1][份人]份?(?![飯餐])|\b(?:mot|moi|1) (?:khau phan|phan an|suat)\b|(?:на|в|одн[аойу]+|кажд[а-я]+|1) порци/;
const ALL_OF_IT = /\b(?:whole|entire) (?:\w+ )?(?:can|bag|box|pack\w*|thing|bowl|pot|jar|tray|pizza|carton|tub|loaf|tin)\b|\ball of it\b|\bpolished\b|\bfinished (?:off )?the (?:whole |entire )?(?:can|bag|box|pack\w*|bowl|pot|jar|tray|pizza|carton|tub|tin|rest|lot|thing)\b|\bfinished (?:it|them) (?:all|off)\b|\bfamily[- ]size\b|\bking[- ]size\b|\bpart(?:y|y-)[- ]?size\b|\blicked\b|\bemptied\b|\b(?:tod[oa]|enter[oa]|complet[oa]) (?:la |el )?(?:bolsa|lata|caja|paquete|bote|sobre|olla)\b|\bme l[oa] (?:tome|comi|acabe|termine) (?:tod[oa]|todit[oa]|enterit[oa])\b|\b(?:la|el) (?:bolsa|lata|caja|paquete|bote|sobre) (?:enter[oa]|complet[oa]|tod[oa])\b|\bme l[oa] (?:acabe|termine|comi) (?:tod[oa]|enter[oa])\b|\b(?:tamano|envase|paquete|bolsa|lata|botella|pizza) familiar\b|(?:한|큰) ?(?:봉지|통|캔|팩|판|박스)(?:를|을)? ?(?:다|통째|전부|싹)|다 ?(?:먹어 ?)?(?:치웠|비웠|해치)|통째|整[包罐盒碗鍋袋瓶個]|(?:全部|通通)?(?:吃光|吃完|喝光|喝完|嗑完|幹掉)|家庭號|\b(?:het|nguyen|ca|tron) (?:ca )?(?:bich|goi|hop|lon|to|noi|tui|bao|chai)\b|\bhet sach\b|вс[юе] (?:пачк|банк|упаковк|коробк|кастрюл)|цел(?:ую|ый|ое|иком)|полностью|до (?:дна|крошки|конца)|семейн/;
/** Salt that nobody weighed. */
const SALTED = six([
  r`\b(?:he|she|they|husband|wife|mom|dad|son|daughter|sister|brother|somebody|someone) (?:also |then |had |just )?(?:salted|seasoned)\b|\b(?:salted|seasoned) (?:it |them |everything |the \w+ )?(?:by eye|to taste|myself|some more|again|a (?:bit|little)|at the table)\b|\b(?:added|add|adds|put|shook|sprinkled|threw|poured|dumped|dashed|splashed)\b[^.?!]{0,24}\b(?:salt|soy sauce|fish sauce|bouillon|seasoning|msg)\b|\bsalt shaker\b|\b(?:switched|switching|changed) to (?:soy|fish|oyster) sauce\b|\buses? (?:soy|fish|oyster) sauce\b`,
  r`\b(?:le |les )?(?:eche|echo|echa|puse|puso|pone|agregue|agrego|avente)\b[^.?!]{0,20}\b(?:sal|salsa (?:de soya|soya|inglesa|maggi)|consome|cubito|sazonador)\b|\bsal(?:e|o|ado)? (?:al gusto|a ojo|al tanteo)\b|\b(?:al tanteo|a ojo)\b|\bsaler[oa]\b`,
  r`간(?:은|을|도)? ?(?:대충|눈대중|적당히|알아서|맞췄|맞춰|봤|했|했고|셌)|(?:소금|간장|액젓|된장|고추장|다시다|미원|새우젓|쌈장)(?:을|를|은|도|으로|로)? ?(?:[가-힣]+ ?){0,2}(?:쳤|뿌렸|뿌려|넣었|넣어|넣고|찍어|찍었|더 ?(?:넣|쳤)|둘렀|풀었)|눈대중`,
  r`(?:加|撒|灑|放|淋|沾|蘸|倒|改用|用)[了些點上]{0,3}[^,?!，。？！]{0,4}(?:醬油|蠔油|豆瓣醬|魚露|味噌|鹽巴|味精|雞粉|豆豉|沙茶醬|辣醬)|(?:醬油|蠔油|魚露)[^,?!，。？！]{0,4}(?:加|倒|淋|沾|提味|調味)|(?:加|撒|灑|放)了[點些]*鹽(?![酥水])|憑感覺|隨手`,
  r`(?<![а-я])(?:солил|посолил|досолил|подсолил|присолил)[а-я]*[^.?!]{0,16}(?:на глаз|по вкусу|сам|еще|чуть|немного|от души)?|(?:добав|налил|полил|плесн|бросил|кинул)[а-я]*[^.?!]{0,20}(?:соев|соли(?![а-я])|кубик|приправ)|соев[а-я]* соус[а-я]*[^.?!,]{0,14}(?:добав|налил|полил|плесн|облил|заправ|макал|обмакив)|(?<![а-я])на глаз(?![а-я])`,
], r`\b(?:nem|cham|ruoi|them|cho|rac|chan|xit)\b[^.?!,]{0,14}\b(?:muoi|nuoc mam|nuoc tuong|xi dau|hat nem|bot (?:canh|ngot|nem)|mam (?:tom|nem|ruoc)|maggi)\b|\b(?:uoc chung|nem nem|vua mieng)\b`);
/** It is in the number. */
const WITH_IT = /\binclud\w*|\bcounting the\b|\bwith the (?:salt|sauce|soy)\b|\bincluy\w*|\bcontando\b|포함|합쳐|까지 ?(?:다|해서|합)|包括|包含|連[^,，。]{0,6}都|算進|\b(?:tinh ca|ke ca|gom ca|bao gom)\b|включая|вместе с|с учетом|учитыва/;
/** Who says so does not remember: a number like that is a hope. */
const FORGETS = /\b(?:dementia|alzheimer'?s?|(?:short[- ]term )?memory (?:problems?|issues?|loss|is (?:going|gone|bad))|(?<!\bi(?:'m| am|m| get| was) (?:\w+ )?)(?:gets|is|been|very|a bit|a little) (?:confused|forgetful)|forgets (?:things|everything|a lot|what))\b|\b(?:demencia|alzheimer|se le (?:olvidan?|van?) (?:las cosas|todo|la onda)|(?:anda|esta) (?:muy |medio |algo )?(?:perdid[oa]|confundid[oa]|olvidadiz[oa]))\b|치매|알츠하이머|기억(?:력)?(?:이|을)? ?(?:없|안|못|나빠|떨어|오락가락|흐)|정신이 ?(?:없|오락가락|흐)|失智|痴呆|癡呆|老人癡|老番顛|阿茲海默|記性(?:不好|很?差|變差)|\b(?:lu lan|bi lan|(?<!(?:\d|mot|hai|ba|bon|nam|sau|may|nhieu) )lan roi|lan (?:nang|nhe)|mat tri nho|hay quen|quen truoc quen sau|sa sut tri tue|alzheimer)\b|деменци|альцгеймер|склероз|забывчив|(?:плохо|ничего не) помнит|путает(?:ся)?(?![а-я])/;
const SAYS_SO = /\b(?:says?|said|swears?|swore|tells?|told|claims?|insists?|according to|asked (?:him|her))\b|\b(?:dice|dijo|jura|asegura|segun|me cuenta|platica)\b|[가-힣](?:대요|래요|다고|라고|시는데|대(?![가-힣]))|말씀|말로는|說|講|\b(?:bao|noi|ke|bieu)\b|(?<![а-я])(?:говорит|сказал|уверя|клян|утвержда|твердит)[а-я]*/;
/** A cup that is no cup: 240 mL is a small one. */
const BIG_CUP = /\b(?:giant|huge|gigantic|enormous|massive|jumbo|oversized|king-?size)\b[^.?!]{0,18}\b(?:cup|mug|glass|tumbler|thermos|bottle|soda|drink|one)s?\b|\b(?:cup|mug|glass|tumbler|thermos)(?:es|s)?\b(?:(?!\bnot\b|n't|\bno\b)[^.?!]){0,14}\b(?:giant|huge|gigantic|enormous|massive|jumbo|oversized)\b|\b(?:gas station|big gulp|super ?size|bucket|as big as)\b|\b(?:big|large|tall|full-size)(?: \w+)? (?:cup|mug|glass|tumbler)s?\b|\b(?:his|her|my|the|their) (?:cup|mug|glass)(?: \w+)? (?:is|holds) (?!not\b|never\b|no\b)(?:\w+ )?(?:big|large|huge|giant)\b|\bholds (?:\w+ )?like\b|\btumblers?\b|\bpint glass\b|\b(?:vasote|tazon|tazota|jarrote|(?:vaso|taza|tarro)s? (?:muy )?(?:grande|enorme|gigante)|(?:enorme|gigante))s?\b|(?:큰|왕|대형|커다란|엄청 ?큰) ?(?:컵|잔|머그|텀블러|사발|대접)|대접으로|텀블러|사발|大(?:杯|碗|馬克杯|號|水杯)|鋼杯|保溫[杯瓶壺]|特大|超大|啤酒杯|\b(?:ly|coc|ca|to|tach) (?:bu|bu chang|to|lon|khong lo|dai|cao)\b|\bca (?:nhua|inox)\b|(?:больш|огромн|здоровенн|гигантск)[а-я]+ (?:круж|стакан|чаш|бокал)|пол-?литров[а-я]+ (?:круж|стакан|чаш|бокал)|бадь|(?:круж|стакан|чаш)к?[аи]?[^.?!]{0,16}(?:огромн|здоровенн|больш(?:ая|ой|ие|ущ))/;

/** Longer or shorter than another stretch, and no number for it: "then twice as long at my aunt's". */
const AS_LONG_AS = six([
  r`\b(?:twice|two times|double|three times|triple|half|just|about|almost) (?:as long|that long|the time|that time|that)\b(?! as (?:last|the last|yesterday))|\bhalf (?:of )?(?:that|the) (?:time|long|stretch)\b|\b(?:the same|as long|that long|as much time) again\b|\b(?:a|the) third of (?:that|the) time\b`,
  r`\b(?:el doble|la mitad|el triple|un tercio)(?: de (?:ese |este |el |ese mismo |lo |tiempo|dias|largo|horas)[a-z]*| (?:mas )?(?:largo|tiempo|que))?\b|\b(?:otro tanto|lo mismo otra vez|igual de tiempo)\b`,
  r`(?:두|세|2|3) ?배(?:나|는|로|만큼|쯤|정도|더)? ?(?:더 ?)?(?:길|오래|있|놔|뒀|걸)|(?:그|저) ?(?:절반|반)(?:만큼|쯤|정도)|절반(?:만큼|쯤|정도)? ?(?:더|있|놔|뒀)|(?:그|똑같이) ?만큼 ?(?:더|또)|곱절`,
  r`(?:兩|三|2|3|一)倍(?:久|長|的?(?:時間|天數|時數))|[一]?半的?(?:時間|天數|時數|日子)|(?:時間|天數)的?(?:一半|兩倍)|加倍|(?:同樣|一樣)(?:久|長|的時間)(?:又|再)?`,
  r`(?:вдвое|втрое|в (?:два|три|2|3) раза?|раза в (?:два|три)) (?:дольше|больше|меньше|короче)|половину (?:этого|того) (?:времени|срока)|столько же(?! (?:как|сколько))|вполовину`,
], r`\b(?:gap (?:doi|ba|hai|ruoi)|(?:lau|dai) (?:gap|bang)|bang (?:nua|mot nua)|nua (?:thoi gian|so ngay|so gio|quang)|mot nua (?:thoi gian|so ngay)|lau (?:nhu|bang) (?:vay|the) nua)\b`);
/** The days before the first one that they counted: "until then it was in my bag". */
const BEFORE_THAT = six([
  r`\b(?:before that|until then|up to then|before then|prior to that)\b[^.?!]{0,60}\b(?:drawer|bag|purse|counter|shelf|table|nightstand|cabinet|car|closet|pocket|out)\b`, r`\b(?:antes de eso|hasta entonces|antes estaba|antes la tenia)\b[^.?!]{0,60}\b(?:cajon|bolsa|mesa|repisa|buro|gabinete|carro|fuera|afuera)\b`,
  r`(?:그 ?전에는?|그때까지는?|쓰기 ?전에는?|그 ?이전에는?)[^.?!]{0,40}(?:서랍|가방|탁자|식탁|선반|장롱|차에|밖에)`, r`(?:之前|在那之前|還沒打之前|開始用之前)[^?!。？！]{0,24}(?:抽屜|包包|袋子?|桌上|櫃子|架子|車上|外面)`, r`(?:до этого|до тех пор|раньше|перед этим)[^.?!]{0,50}(?:ящик|сумк|стол|полк|тумбочк|шкаф|машин)`,
], r`\b(?:truoc (?:do|bua do|ngay do|khi (?:chich|dung|xai))|hoi truoc)\b[^.?!]{0,50}\b(?:gio|tui|ngan keo|hoc tu|ban|ke|tu ao|ngoai|xe)\b`);

// ---- who else was there, and how old the number is ----------------------------------------------

/** Somebody else gave them something as well, and nobody has asked how much. */
const NOT_ASKED = six([
  r`\bforgot to ask\b(?! (?:for|me)\b)|\b(?:haven'?t|have not|hasn'?t|didn'?t|did not|never|not) (?:yet )?asked?\b(?! (?:for|me|about)\b)|\b(?:she|he|they|sister|brother|daughter|son|aide|neighbou?r|mom|dad|phone)\b[^.?!,]{0,12}\b(?:(?:isn'?t|won'?t|doesn'?t|didn'?t|not) (?:answer\w*|pick\w* up|reply\w*|respond\w*|text\w* back)|hasn'?t (?:answered|replied|texted|called))\b|\bno answer\b|\b(?:can'?t|couldn'?t) (?:reach|get hold of)\b`,
  r`\bno (?:le|les) (?:he )?pregunt\w+|\bse me (?:olvido|paso) preguntar\w*|\bno (?:me |nos )?(?:contesta\w*|responde\w*)\b|\bme falta preguntar\w*`,
  r`(?:안|못) ?(?:물어 ?(?:봤|보|본)|물었|여쭤 ?(?:봤|보|본)|여쭸)|(?:물어보|여쭤보)[가-힣]{0,2} ?(?:깜빡|까먹|잊|못|않)|(?:전화|카톡|문자|연락)[^.?!]{0,6}(?:안 ?(?:받|되|돼|와|왔|봐)|답이? ?없|안 ?돼)`,
  r`(?:還?沒有?|未|忘了|忘記|冇)問(?!題)|(?:電話|訊息|簡訊|LINE|line)[^,?!，。？！]{0,6}(?:沒接|不接|沒回|未覆|不回|打不通|未讀)|聯絡不上`,
  r`(?<![а-я])не (?:спросил|спрашивал|дозвон|отвечает|перезвон|успел[аи]? спросить|берет трубку)[а-я]*|забыл[аи]? спросить|(?:трубку|телефон)[а-я]* не (?:берет|подним)[а-я]*`,
], r`\b(?:quen (?:khong )?hoi|(?:chua|khong|ko) (?:kip |co )?hoi)\b|\b(?:goi|nhan tin|dien thoai)\b[^.?!,]{0,14}\b(?:khong|ko|chua) (?:bat|nghe|tra loi|rep|thay)\b`);
/** But the ones who may be asked what is allowed are no such person. */
const THE_WARD = /\b(?:doctor|dr|nurses?|ward|clinic|hospital|pharmac\w+|medic[oa]s?|doctor[a]?|enfermer\w+|clinica|farmac\w+|hotline)\b|의사|간호|병원|병동|약사|약국|상담|醫|護士|護理|藥師|藥局|\b(?:bac si|y ta|benh vien|duoc si|khoa)\b|(?<![а-я])(?:врач|медсестр|больниц|клиник|аптек|фельдшер)/;

/** The number is from another day, or nobody has touched the note since. */
const OLD_NOTE = six([
  r`\b(?:wrote|written|counted|noted|jotted|is) (?:it |that |this |them )?(?:down )?(?:from )?(?:yesterday|last (?:night|week)|the other day|(?:a few|some|two|three) days ago|a (?:while|week) ago)\b(?!'s)|\b(?:yesterday'?s|last week'?s|an? old) (?:number|note|count|total|paper|figure)\b|\bhaven'?t (?:updated|changed|touched|corrected) (?:it|the (?:note|paper|number))\b`,
  r`\b(?:(?:lo|la) )?(?:escribi|anote|apunte|sume|conte)\w* (?:ayer|anoche|antier|la semana pasada|hace (?:dias|rato|una semana|tiempo))\b|\b(?:es|era|son) (?:de|del|la de|lo de) (?:ayer|anoche|la semana pasada)\b|\b(?:nota|papel|cuenta) (?:viej[oa]|de ayer|de la semana pasada)\b`,
  r`(?:어제|그저께|엊그제|지난주에?|며칠 ?전에?|예전에|옛날에|한참 ?전에) ?(?:[가-힣]+ ?)?(?:적어|써|기록해|계산해) ?(?:둔|놓은|놨|뒀|논)|(?:어제|그저께|지난주) ?(?:거|것|숫자|기록|메모)(?:예요|에요|이에요|인데|라서|야)|(?:그 ?뒤로|그 ?후로|이후로)(?:는)? ?(?:안|못) ?(?:고쳤|고치|바꿨|적었)`,
  r`(?:昨天|前天|上禮拜|上週|上星期|好幾天前|很久以前)[^,?!，。？！\d]{0,3}(?:寫|記|算|抄)(?:的|下來?|好)|(?:是|還是)(?:昨天|前天|上禮拜|上週)的(?=[,?!，。？！]|$)|(?:之後|後來|一直)都?沒有?(?:改|更新|再寫)`,
  r`(?:писал|записал|написал|посчитал|считал)[аи]? (?:еще )?(?:вчера|позавчера|на прошлой неделе|неделю назад|давно)|(?:это )?(?:вчерашн|старая|старый|старые) ?[а-я]* (?:запис|цифр|листок|бумажк|подсчет)[а-я]*`,
], r`\b(?:ghi|viet|tinh|cong) (?:lai |xuong )?(?:tu )?(?:hom qua|hom kia|tuan truoc|may hom truoc|bua truoc)\b|\b(?:so|giay|to giay) (?:cua |cu )?(?:hom qua|tuan truoc|cu)\b`);
/** For days on the counter only this much: the note itself is old, and says a number of days that has grown. */
const HUNG_LONG = six([
  r`\b(?:note|paper|card|label|sticker|sign)\b[^.?!]{0,40}\b(?:(?:has been|been|was|is) (?:hanging|up|there|old)|(?:from|since|before) (?:last|the (?:storm|hurricane)|a while)|haven'?t (?:updated|changed|touched))\b|\b(?:since then|after that) (?:nobody|no one|i never|he never|she never|never) (?:changed|updated|touched|fixed)\b`,
  r`\b(?:nota|papel|papelito|hoja|etiqueta|letrero)\b[^.?!]{0,40}\b(?:lleva (?:rato|tiempo|dias|semanas|ahi)|(?:es|era|esta) (?:viej[oa]|de antes)|antes de(?:l| la) (?:tormenta|huracan)|no (?:lo|la) (?:he |ha |hemos )?(?:cambi|actuali|correg|toc)\w+)`,
  r`(?:메모|쪽지|종이|스티커|라벨)[^.?!]{0,24}(?:오래 ?전|한참 ?전|예전|붙인 ?지|붙어 ?있은|태풍 ?전|그 ?뒤로|그대로)|(?:그 ?뒤로|그 ?후로|이후로)(?:는)? ?(?:안|못) ?(?:고쳤|고치|바꿨|적었)`,
  r`(?:紙條?|便條|字條|標籤|貼紙)[^?!。？！]{0,14}(?:貼|掛|放|寫)了?(?:很久|好久|一陣子|好幾|好一段)|(?:颱風|停電)(?:之?前|以前)就?(?:寫|貼)|(?:之後|後來|一直)都?沒有?(?:改|更新|動)過?`,
  r`(?:лист|бумаж|запис|наклейк|стикер)[а-я]*[^.?!]{0,30}(?:висит|приклеен|лежит|написан)[а-я]* (?:уже )?(?:давно|с прошл|до )|с тех пор (?:никто )?не (?:прав|менял|обновл|исправл|трогал)[а-я]*|(?:еще )?до (?:урагана|шторма|отключения) (?:писал|написал|записал)[а-я]*`,
], r`\b(?:to giay|giay|mieng giay|nhan)\b[^.?!]{0,30}\b(?:dan (?:lau|tu)|lau (?:roi|lam)|tu (?:truoc|hoi)|cu roi)\b|\b(?:tu do|sau do) (?:den gio )?(?:khong|chua|ko) (?:ai )?(?:sua|ghi lai|doi|cap nhat)\b`);

// ---- how it was counted -------------------------------------------------------------------------

/** Only a part of the day was counted. */
const PART_OF_DAY = six([
  r`\b(?:only|just) (?:started |began )(?:counting|to count|keeping track|measuring|writing)\b|\b(?:only|just) (?:counted|measured|wrote down|count|measure) (?:from|since|after|the|my|what i had (?:at|for))\b|\bstarted (?:counting|keeping track|measuring|writing it down) (?:at|after|from|around|since)\b|\b(?:that'?s|thats|is|was) (?:just|only) (?:my |the |from )?(?:breakfast|lunch|dinner|one meal|the (?:morning|afternoon))\b`,
  r`\b(?:empece|empezamos|comence) a (?:contar|medir|apuntar|anotar)\b|\b(?:solo|nomas|nada mas) (?:conte|medi|apunte|anote|cuento) (?:desde|lo de|el|la|lo que)\b|\b(?:es|son) (?:solo|nomas|nada mas) (?:de|del|el|la) (?:desayuno|almuerzo|comida|cena|manana|tarde)\b`,
  r`(?:아침|점심|저녁|오전|오후|낮)(?:에 ?먹은)? ?(?:거|것|꺼|건)?만 ?(?:[가-힣]+ ?)?(?:계산|셌|세어|세 ?본|잰|쟀|적었|적은|친 ?거|쳤|치면)|부터 ?(?:세기|재기|적기) ?시작|(?:아침|점심|저녁) ?(?:것|거|꺼)만(?:이에요|예요|이야| 해서)`,
  r`(?:只|才)(?:有)?(?:算|量|記|計)(?:了|到)?(?:早上|上午|中午|下午|晚上|早餐|午餐|晚餐)|(?:早上|中午|下午|晚上)才(?:開始)?(?:算|量|記)|(?:這|那)?只是(?:早餐|午餐|晚餐|早上|上午|中午)(?:的|而已)`,
  r`(?:начал|начала|стал|стала) (?:считать|записывать|мерить) (?:только )?(?:с|после|в)|(?:считал|считала|считаю|мерила|записала) только (?:с|после|завтрак|обед|ужин|утро)|это только (?:завтрак|обед|ужин|утро|за утро)`,
], r`\b(?:chi|moi) (?:co )?(?:tinh|dem|ghi|do) (?:co |tu |bua |buoi )*(?:sang|trua|chieu|toi)\b|\b(?:moi )?bat dau (?:dem|tinh|ghi|do) (?:tu|luc)\b|\bmoi (?:la |co )?(?:bua|buoi) (?:sang|trua)\b`);
/** Nobody measured: by eye, by feel, off a cup without marks, without a look at the label. "I guess it was 1.5" is no more than a way to say about. */
const BY_FEEL = six([
  r`\b(?:he|she|they|son|daughter|husband|wife|aide|brother|sister)(?: just| only)? guess(?:ed|es)\b|\bjust guessing\b|\beyeball(?:ed|ing|s)?\b|\bby (?:feel|eye|squeezing)\b|\b(?:didn'?t|did not|never|don'?t|dont|didnt|doesn'?t|dont) (?:actually |really |even )?(?:use (?:the|a) scale|look at the (?:label|scale|package)|measure (?:it|them|anything))\b|\bno (?:lines|marks|markings) on\b|\bunmarked\b`,
  r`\b(?:al tanteo|a ojo(?: de buen cubero)?|a puro calculo|ni (?:vio|vi|miro|mire|leyo|lei) la etiqueta|no (?:tiene|trae) (?:rayitas|marcas|medidas)|sin (?:rayitas|marcas|medidas)|(?:cargandola|cargandolo|al cargarl[oa]))\b`,
  r`(?:안아|들어|업어) ?(?:보고|보니|봤)|눈금이? ?없|(?:저울|체중계|자|온도계|계량컵)(?:도|는|이|가)? ?(?:안 ?(?:썼|쓰)|없이)|손으로 ?(?:만져|대)|눈으로만|맛(?:을|만)? ?보고|(?:짜지|싱겁)[^.?!]{0,10}대충`,
  r`(?:用)?(?:眼睛|目測|手)(?:估|摸|看看|感覺)|憑感覺|沒(?:有)?(?:刻度|看標示|看標籤|看包裝)|沒(?:有)?(?:真的|實際)(?:去)?(?:量|秤|磅)|抱(?:起來|著)[^,?!，。？！]{0,4}(?:覺得|感覺)|(?:碗|杯子?)[^,?!，。？！]{0,4}(?:是)?(?:幾|多少) ?(?:cc|毫升|ml)[^,?!，。？！]{0,8}(?:沒|不)`,
  r`(?:налив|мери|взве|прикин|определ|наливал)[а-я]* (?:[а-я]+ )?на глаз(?![а-я])|на глаз(?![а-я]),? (?:говор|сказа|примерно|где-то)|без делений|от балды|на (?:ощупь|руках)|этикетк[а-я]* не (?:смотр|чит)[а-я]*|не (?:смотр|чит)[а-я]* (?:на )?этикетк`,
], r`\b(?:doan (?:dai|mo|chung|dau)|khong (?:co )?vach|lay tay (?:so|ro)|so (?:tay|thu)|(?:dau|khong|chua) (?:co )?(?:do|can|coi nhan) (?:dau|that|gi|het)|bong (?:len )?thay|uoc bang mat|muong (?:nay|do|nha)[^.?!,]{0,8} (?:bu|to|lon) hon)\b`);
/** Read by somebody who could not see it. */
const NO_GLASSES = six([
  r`\bwithout (?:his|her|my|their) (?:reading )?glasses\b|\b(?:couldn'?t|can'?t|cant) (?:really |quite )?(?:see|read|make out) (?:it|the (?:numbers?|dial|scale|label|line))\b`, r`\bsin (?:mis |sus |los |las )?(?:lentes|anteojos|gafas)\b|\bno (?:alcanz\w+ a ver|(?:veo|ve|veia|vio) (?:bien|muy bien))\b`,
  r`안경(?:을|도|이)? ?(?:안|없|못|벗)|(?:숫자|글씨|눈금)[가이도]? ?(?:잘 ?)?(?:안 ?보|흐릿|못 ?(?:보|봤))|눈이 ?(?:침침|어두워)`, r`沒(?:有)?(?:戴|帶)(?:老花)?眼鏡|(?:數字|刻度|字)[^,?!，。？！]{0,4}(?:看不(?:太)?清|模糊)`, r`без очков|(?:плохо|не|толком не) (?:вид(?:ит|но|ел|ела)|разгляд[а-я]*|рассмотр[а-я]*)(?! (?:смысл|причин|проблем))`,
], r`\b(?:khong|hong|chua|quen|ko) (?:deo|mang) kinh\b|\b(?:coi|nhin|thay) (?:hong|khong|ko|chang) ro\b`);
/** It is what somebody else had, or weighs. Read beside the number. */
const NOT_THEIRS = six([
  r`\b(?:is|was|are|that'?s|thats|it'?s) (?:for |from )?(?:my |his |her |our )?(?:husband|wife|mom|mother|dad|father|sister|brother|son|daughter|neighbou?r|roommate|grand\w+)'?s\b(?! (?:scale|cup|mug|house|birthday|here|gone|asleep|home))|\b(?:that'?s|it'?s|is|was) (?:not|n't) (?:mine|hers|his|for me)\b`,
  r`\b(?:es|era|son|fue|eran) (?:lo )?(?:del?|de la|de) (?:(?:plato|vaso|taza) de )?(?:mi|su|la|el) (?:herman|espos|marid|mama|papa|hij|cunad|suegr|vecin|prim|abuel)\w+\b|\b(?:eso|ese|esa)[^.?!,]{0,14} (?:es|fue) lo que (?:tomo|comio|bebio|peso) mi\b`,
  r`(?:남편|아내|엄마|어머니|아버지|아빠|딸|아들|동생|언니|누나|형)(?: ?거| ?꺼| ?것) ?(?:예요|에요|이에요|로 ?(?:계산|잰|센)|인데|이고)|(?:남편|아내|엄마|어머니|아버지|아빠)(?:는|은) ?(?:아직 ?)?(?:안|못) ?(?:쟀|재|셌|적)|저 ?말고|(?:어머니|아버지|엄마) ?말고`,
  r`(?:是|算)(?:我|他|她)?(?:先生|老公|老婆|太太|媽媽?|爸爸?|姊姊?|妹妹?|哥哥?|弟弟?|兒子|女兒|隔壁)的(?![^,?!，。？！]{0,3}(?:體重|秤|筆|杯|家))|不是[他她](?:喔|啦|的|本人)|是我(?:量|喝|吃|站)的`,
  r`(?:^|[ ,.—-])(?:это )?(?:я|муж|сестра|дочь), а? ?не (?:мама|папа|он|она|бабушка|дедушка)(?![а-я])|это (?:мужа|мамы|сестры|папы|брата|дочки|дочери|сына)(?![а-я])|(?:мама|папа|бабушка|дедушка) (?:сам[аи]? )?(?:на весы )?не (?:встает|взвешива)[а-я]*`,
], r`\b(?:la|cua) (?:phan )?(?:cua )?(?:chong|vo|chi|ba|bo|con|anh|ma|me) (?:toi|tui|em|con)\b(?= ?(?:[,.]|$|chu|khong phai))|\bkhong phai (?:cua )?(?:toi|tui|me|ma|ba|ong|bo) (?:dau|can|uong|an)?\b`);
/** So the number before it was of somebody else. */
const I_AM_IT = six([r`i'?m the (?:patient|one with)|(?:mom|mother|dad|father)'?s the (?:patient|one with)`, r`(?:el|la) paciente (?:soy yo|es (?:mi|el|la))|l[oa] del corazon`, r`제가 ?환자|환자는 ?(?:저|어머니|아버지|엄마|아빠)`, r`我才是病人|病人是(?:我|媽|爸)`, r`пациент(?:ка)? (?:это |- ?)?(?:я|мама|папа)(?![а-я])|больн(?:ая|ой) (?:это |- ?)?(?:я|мама|папа)(?![а-я])`], r`(?:toi|tui|ma|ba|me|bo) moi la (?:nguoi )?benh`);
/** It was another day's weight. */
const OLD_READING = six([
  r`(?:that|it|this) (?:was|is|'s) (?:from )?(?:last (?:week|month|time)|(?:a|two|three|a few) (?:weeks?|months?|days) ago|the other day|(?:mon|tues|wednes|thurs|fri|satur|sun)day'?s)|at (?:my|the|her|his) last (?:visit|check-?up|appointment)`, r`(?:eso|esa|ese|lo) (?:fue|es de|peso) (?:de )?(?:la semana pasada|el mes pasado|hace|la ultima cita)`, r`(?:그거|그게|이거|이게|그건|그 ?숫자)[는은]? ?(?:지난주|지난달|저번|며칠 ?전|그저께|엊그제)[^.?!]{0,8}(?:잰|쟀|거)|(?:지난달|지난번|저번) ?(?:병원|외래|진료)[^.?!]{0,8}(?:잰|쟀)`,
  r`上(?:個|次)?(?:月|禮拜|週|回)?[^,?!，。？！]{0,6}(?:回診|門診)[^,?!，。？！]{0,4}量的|(?:是|那是)上(?:個)?(?:月|禮拜|週|次)[^,?!，。？！]{0,4}(?:量)?的`, r`это (?:было )?(?:на прошлой неделе|неделю назад|в прошлом месяце|месяц назад|давно)|на (?:последнем|прошлом) приеме`,
], r`(?:do|cai do|so do) (?:la )?(?:can )?(?:tuan truoc|thang truoc|hoi truoc|lan truoc)|lan kham truoc`);
/** Of how long it was out: nobody looked at a clock. */
const GUESSED_IT = six([r`i (?:just |kind of |sort of )?guessed|just a guess|(?:my |the )?(?:phone|clock|watch) (?:had )?died`, r`(?:adivine|calcule nomas|al tanteo)|no (?:traia|tenia) reloj`, r`(?:감으로|어림으로|짐작으로)|(?:폰|핸드폰|휴대폰|전화기)[이가]? ?(?:꺼|나가|방전)`, r`憑感覺|(?:手機|時鐘|鐘)[^,?!，。？！]{0,4}(?:沒電|停了)`, r`наугад|на глаз(?![а-я])|телефон (?:сел|разрядился)`], r`(?:doan (?:chung|dai|mo)|het pin)`);
/** One of the openings was left out. */
const NOT_ALL_OF_THEM = six([
  r`(?:didn'?t|never|forgot to|haven'?t|did not) (?:w+ )?(?:measure|check|think)w*[^.?!]{0,24}(?:vents?|doors?|windows?|side|back|house)`, r`no (?:medi|medimos|midio|pense en|revise)[^.?!]{0,20}(?:rejilla|puerta|ventana|casa)`, r`(?:환기구|환풍구|문|창문|집)[^.?!]{0,8}(?:안|못) ?(?:쟀|재|잰)`,
  r`(?:排氣管|通風口|門|窗戶?|房子)[^,?!，。？！]{0,8}(?:沒(?:有)?(?:量|想到|特別)|忘了量)|沒(?:有)?(?:量|想到)[^,?!，。？！]{0,8}(?:門|窗|通風|排氣)`, r`(?:до|про|от) (?:двер|окн|окон|вентиляц|дома)[а-я]*[^.?!]{0,14}не (?:мерил|подумал|измер)[а-я]*`,
], r`(?:chua|khong|quen) (?:do|nghi toi|de y)[^.?!]{0,18}(?:cua|lo thong|nha)`);
/** What was measured is not what they drank. */
const PASSED = /\b(?:urin\w+|pee[ds]?|peeing|output|orin\w+|la pipi)\b|소변|오줌|(?<!利)尿(?!劑|藥|針)|\bdi (?:tieu|dai)\b|\bnuoc tieu\b|\btieu (?:ra|duoc) (?:khoang )?\d|(?<![а-я])(?:моч[аиуе]|помочил|вышло мочи)[а-я]*/;
/** Water pills change what the scale can show. */
const WATER_PILL = six([
  r`\b(?:extra|another|double[ds]?|second|more|stronger|new)\b[^.?!,]{0,16}\b(?:water pills?|diuretics?|lasix|furosemide)\b|\b(?:stopped|skipped|quit|took away|ran out of|forgot|missed|after)\b[^.?!,]{0,20}\b(?:water pills?|diuretics?|lasix|furosemide)\b`,
  r`\b(?:quit|dej|olvid|acab|salt|suspend)\w*[^.?!,]{0,20}\b(?:diuretic\w*|pastillas? (?:del agua|para orinar))|\b(?:otra|doble|extra|despues de)[^.?!,]{0,16}\b(?:diuretic\w*|pastillas? (?:del agua|para orinar))`,
  r`이뇨제[^.?!]{0,10}(?:먹고 ?나서|먹은 ?(?:뒤|후|다음)|끊|안 ?먹|못 ?먹|두 ?알|더 ?먹|한 ?알 ?더|빼먹|바꿨)|(?:먹고 ?나서|추가로|더) ?이뇨제`,
  r`(?:多吃|加吃|停|忘|沒吃|少吃|吃完|打)[^,?!，。？！]{0,6}利尿|利尿[劑藥針][^,?!，。？！]{0,8}(?:之?後|才量|停|忘|沒吃|加|多)`,
  r`(?:после|лишн|перестал|забыл|пропустил|отменил|бросил|укол|еще од)[^.?!,]{0,26}(?:мочегонн|лазикс|фуросемид)[а-я]*|(?:мочегонн|лазикс|фуросемид)[а-я]*[^.?!,]{0,14}(?:перестал|забыл|пропустил|отменил|бросил|закончил)[а-я]*`,
], r`\b(?:them|bo|quen|ngung|sau khi|het)\b[^.?!,]{0,24}\bloi tieu\b|\bloi tieu\b[^.?!,]{0,16}\b(?:them|roi moi|ngung|quen|het)\b`);
/** Ate what somebody else had left, too. */
const THEIR_SHARE = six([
  r`\b(?:ate|finished|had|drank) (?:up )?(?:the rest of |half of )?(?:his|her|their|my (?:\w+)'s|the kids?'?) (?:portion|share|half|plate|leftovers|rest|too)\b`, r`\bme (?:com[ií]|acabe|termine|tome) (?:tambien )?(?:lo|la|el|las sobras) (?:de|que dejo|que dejaron) (?:mi|el|la|los)\b`, r`(?:아들|딸|애|아이|손주|남편|아내)[가-힣]{0,2} ?(?:남긴|먹다 ?남은|몫|거|것)(?:까지|도|을|를)? ?(?:제가 ?|내가 ?|다 ?|마저 ?)?(?:먹|마)`,
  r`(?:他|她|小孩|孫子|兒子|女兒|先生)(?:的)?(?:那份|剩的|剩下的|吃不完)[^,?!，。？！]{0,8}(?:我|也|吃|喝)`, r`(?:доел|допил|съел|выпил)[аи]? (?:и |еще )?(?:за (?:ним|ней|внук|сын|муж|дочк)|(?:его|ее|их) (?:порци|половин|остат))[а-я]*`,
], r`\b(?:an|uong) (?:luon |het |not )(?:ca )?(?:phan|cua) (?:no|con|chau|chong|ong|ba|thang nho)\b|\b(?:an|uong) (?:luon )?phan (?:no|chau|con) nua\b`);
/** Somebody kept filling the cup. */
const KEPT_FILLING = six([
  r`\b(?:kept|keeps?|keep) (?:on )?(?:re-?filling|filling|topping|pouring|giving (?:him|her|me|us))\b|\b(?:was|were) (?:only|just) here (?:in the morning|until|till|for)\b|\bonly (?:stayed|came by|was here|saw)\b`, r`\b(?:siguio|seguia|estuvo|anduvo|sigue) (?:llenando|sirviendo|dando|rellenando|echando)\w*\b|\b(?:nomas|solo|solamente) (?:estuvo|estaba|vino) (?:aqui |aca )?(?:en la manana|un rato|hasta)\b`,
  r`(?:혼자|몰래|따로) ?(?:[가-힣]+ ?)?(?:따라 ?(?:마|드)|꺼내 ?(?:마|드)|드신|드셨|마신|마셨)|아무도 ?(?:못|안) ?(?:챘|봤|셌|본)|(?:아침|오전|낮|오후)에만 ?(?:있|계|왔|봐)|계속 ?(?:따라|채워|부어) ?(?:줬|주)`,
  r`(?:一直|又一直|不停)(?:幫|給)?(?:他|她|我|媽|爸)?(?:倒|加|續)(?:水|茶|滿)?|偷偷?喝|自己(?:去|跑去)?(?:倒|裝)|只(?:有)?(?:早上|上午|下午|中午)(?:在|來|有來)`, r`(?:подлива|долива)[а-я]*|(?:заходил|приходил)[а-я]* и[^.?!,]{0,12}(?:поил|наливал)[а-я]*|был[аи]? (?:тут |здесь |у нас )?только (?:утром|до|днем)`,
], r`\b(?:cu|van|lai|hoai) (?:cham|rot|do) (?:them )?(?:hoai|nuoc|cho)\b|\blen (?:uong|rot)\b|\bchi (?:o|co|ghe|qua) (?:day |nha )?(?:co )?(?:buoi sang|luc sang|mot chut|toi trua)\b`);

// ---- when it was measured -----------------------------------------------------------------------

/** The timer that is no timer. */
const BAD_CLOCK = six([
  r`\b(?:timer|clock|watch|stopwatch)\b[^.?!,]{0,20}\b(?:runs? (?:slow|fast|behind)|(?:is|was) (?:slow|fast|off|broken|wrong))\b|\b(?:wasn'?t|weren'?t|not) (?:really |even )?(?:watching|looking|paying attention)\b`, r`\b(?:reloj|cronometro|temporizador)\b[^.?!,]{0,18}\b(?:se atrasa|se adelanta|atrasad\w+|descompuest\w+|no sirve)\b|\bno (?:estaba|estuvo) (?:viendo|poniendo atencion|mirando)\b`,
  r`(?:타이머|시계)[가는도]?[^.?!]{0,8}(?:느리|느려|빠르|빨라|고장|안 ?맞)|안 ?보고 ?(?:있|딴)|딴 ?짓`, r`(?:計時器|(?<![分點秒刻])鐘(?!頭)|錶|手錶)[^,?!，。？！]{0,8}(?:慢|快(?:了|很)|壞|不準)|沒(?:有)?(?:在)?(?:看著|注意|盯)`, r`(?:таймер[а-я]*|(?<!\d )(?<!(?:три|четыре|два) )часы(?![а-я]))[^.?!]{0,46}(?:отста|спеш|врет|врут|слома)[а-я]*|не (?:смотрел|следил)[аи]? (?:на|за) (?:чайник|часы|кастрюл|плит|вод)[а-я]*`,
], r`\b(?:dong ho|hen gio)\b[^.?!,]{0,14}\b(?:cham|nhanh|hu|sai)\b|\bkhong (?:de y|canh|ngo toi)\b`);
/** It did not boil in one go, or not as long as it should have. */
const BROKEN_OFF = six([
  r`\b(?:turned|shut|switched|took) (?:it |the \w+ )?(?:off|down)\b[^.?!]{0,60}\b(?:back on|on again|put it back|again)\b|\b(?:turned|shut|switched) (?:it |the \w+ )?off (?:early|too (?:soon|early)|before)\b`, r`\bapag\w+\b[^.?!]{0,50}\b(?:otra vez|de nuevo|la volvi)\b|\bapag\w+ (?:antes|temprano|muy pronto)\b`, r`중간에[^.?!]{0,14}(?:껐|꺼|내렸)|(?:껐|꺼졌)다가?[^.?!]{0,14}(?:다시|또) ?(?:켰|켜|올)|(?:일찍|먼저|벌써) ?껐`,
  r`(?:中間|中途)[^?!。？！]{0,12}(?:關火|關掉|熄火|關小)|關火[^?!。？！]{0,12}(?:再|又)(?:開火|煮|開)|(?:提早|太早|提前)關`, r`(?:посередине|на середине|в середине|на полпути)[^.?!]{0,14}(?:выключ|сня|убав)[а-я]*|(?:рано|раньше времени) (?:выключ|сня)[а-я]*|выключ[а-я]*[^.?!]{0,30}(?:снова|опять|потом) (?:включ|постав)[а-я]*`,
], r`\b(?:giua chung|nua chung)\b[^.?!]{0,14}\btat\b|\btat (?:bep |lua )?(?:som|truoc)\b|\btat[^.?!]{0,20}\b(?:mo|bat|bac) lai\b`);
/** The ice came out of the tap. */
const TAP_ICE = six([
  r`\bice\b[^.?!]{0,40}\b(?:tap|faucet|sink)\b|\b(?:tap|faucet|sink)\b[^.?!]{0,30}\bice\b`, r`\bhielos?\b[^.?!]{0,44}\b(?:de la llave|del grifo|del chorro)\b|\b(?:de la llave|del grifo)\b[^.?!]{0,30}\bhielos?\b`, r`얼음[^.?!]{0,16}(?:수돗물|안 ?끓)|수돗물[^.?!]{0,14}얼음`, r`冰塊[^?!。？！]{0,14}(?:自來水|生水|沒煮)|(?:自來水|生水)[^?!。？！]{0,8}冰塊`, r`(?:лед|льд)[а-я]*[^.?!]{0,30}(?:из-под крана|из крана|некипячен|сырой)[а-я]*`,
], r`\b(?:nuoc da|da vien|cuc da)\b[^.?!]{0,30}\b(?:nuoc (?:voi|may|song)|tu voi)\b`);
/** Moved after it was measured, and not farther off. */
const MOVED_SINCE = six([
  r`\b(?:dragged|moved|pulled|pushed|rolled|wheeled|scooted) (?:it|the generator) (?:over|closer|back|to|by|near|next|up|in|under|around|a (?:bit|little))\b`, r`\b(?:la|lo) (?:movi|movio|movieron|movimos|arrastr\w+|acerc\w+|jal\w+|corri\w*|recorri\w*)\b(?![^.?!]{0,14}(?:mas lejos|lejos))`, r`(?:당겨|옮겨|끌어|밀어|들여) ?(?:놨|놓|뒀|왔|버렸)`,
  r`(?:搬|移|推|拉|拖|挪)(?:近|過來|到|進|回)了?`, r`(?<![а-я])(?:передвин|подвин|перетащ|придвин|подтащ|переставил|перенес)[а-я]*`,
], r`\b(?:keo|doi|day|nhich|xe dich|dem)\b[^.?!,]{0,12}\b(?:vo|vao|lai gan|gan|sat|qua)\b`);
const AND_AFTER = /\b(?:then|after(?:wards)?|later|since)\b|\b(?:luego|despues|ya despues)\b|근데|그 ?(?:뒤|후|다음)|나중에|후에|後來|之後|然後|結果|(?<![а-я])(?:потом|после|затем|а теперь)(?![а-я])|\b(?:sau do|roi|xong)\b/;
/** To the fence, and not to the house. */
const TO_FENCE = six([
  r`\b(?:to|from) (?:the|my|our) (?:back |front |side )?(?:fence|gate|road|street|sidewalk|curb|tree|shed|property line)\b`, r`\b(?:de|desde|a|hasta) (?:la |el |mi )?(?:barda|cerca|reja|porton|calle|banqueta|arbol)\b`, r`(?:담장?|울타리|대문|펜스|길|도로|나무)(?:에서|부터|까지)`, r`(?:從|離|到)[^,?!，。？！\d]{0,2}(?:圍籬|圍牆|籬笆|大門口|馬路|路邊|樹)`, r`(?:от|до) (?:забора|калитки|ворот|дороги|улицы|дерева|сарая)`,
], r`\b(?:tu|toi|den|cach) (?:cai )?(?:hang rao|cong rao|cong|rao|duong|goc cay)\b`);
const TO_HOUSE = /\b(?:house|window|door|vent|casa|ventana|puerta|nha|cua so|cua)\b|집|창문?|문(?:에서|까지)|房子|窗|門(?!口)|屋|(?<![а-я])(?:дом|окн|окон|двер)/;
/** A door or a window that stands right beside it. */
const STANDS_BY = /\b(?:door|window|vent|ac unit)s?\b[^.?!]{0,24}\b(?:right (?:there|next|by|beside)|(?<!nothing )(?<!none )(?:is|are) (?:closer|nearer)|by the generator)\b|\bpegad[oa] a (?:la |mi )?(?:pared|casa)\b|\b(?:puerta|ventana)\b[^.?!]{0,16}\b(?:mas cerca|ahi junto|ahi mero)\b|(?:문|창문|환기구)[^.?!\d]{0,10}(?:더 ?가까|바로 ?(?:옆|앞))|(?:門|窗戶?)[^,?!，。？！\d]{0,6}(?:更近|就在旁)|(?:двер|окн)[а-я]*[^.?!\d]{0,16}(?:ближе|прямо рядом|рядом с генератором)|\b(?:cua|cua so)\b[^.?!\d]{0,14}\b(?:gan hon|ngay (?:do|ben|canh))\b/;
/** Out again after it had come back, and no number for that. */
const OUT_ONCE_MORE = six([
  r`\b(?:went|was) (?:back )?(?:out|off|down|dark) again\b|(?<!\b(?:when|whenever|if|before|until|till|in case|the next time) (?:(?:it|the (?:power|lights?|electricity)) )?(?:(?:goes|is|gets) )?(?:back )?)\b(?:goes|gone|going|is|it'?s|power'?s?) (?:back )?(?:out|off|down|dark) again\b|(?<!\b(?:when|whenever|if|before|until|till|in case|the next time) (?:(?:it|the (?:power|lights?|electricity)) )?(?:(?:goes|is|gets) )?(?:back )?)\bout again\b|\b(?:this morning|earlier|at noon|last night)\b[^.?!]{0,60}\bthen\b[^.?!]{0,60}\b(?:still (?:off|out|dark)|(?:off|out) now)\b`, r`\b(?:se (?:nos )?(?:volvio a ir|fue (?:la (?:luz|corriente|electricidad) )?(?:(?:como |unas |por )?\S+ (?:horas?|minutos) )?(?:otra vez|de nuevo))|otra vez (?:se fue|sin luz|no hay)|de nuevo sin luz)\b`, r`또 ?(?:나갔|나가|정전|끊|꺼졌|안 ?들어)|다시 ?(?:나갔|끊겼|꺼졌|정전)`,
  r`(?:又|再)(?:停(?:電|掉|了)|跳(?:電|掉)|斷(?:電|掉)|沒電)`, r`(?:опять|снова|еще раз) (?:вырубил|отключил|выключил|погас|пропал|отрубил)[а-я]*`,
], r`\blai (?:bi )?(?:mat|cup)(?: dien)?\b|\b(?:mat|cup) (?:dien )?(?:lai|nua|tiep)\b`);
/** Where they work, and not where the fridge stands. In the clause of the number. */
const ELSEWHERE_OUT = /\b(?:at (?:work|the office|my (?:sister|brother|mom|friend|daughter|son)'?s)|my (?:sister|brother|mom|friend|daughter|son|cousin)'?s (?:place|house))\b|\ben (?:el trabajo|la oficina|casa de mi)\b|\b(?:next door|the neighbou?rs?)\b|\b(?:la vecina|el vecino|al lado)\b|(?:회사|직장|가게|학교|옆집|앞집|윗집|아랫집|이웃집?|(?:언니|누나|형|오빠|동생|딸|아들|친구|부모님)네)(?:는|에서|에선|에는|이|도)?|(?:鄰居|隔壁|對面)|(?:соседк?|подруг)[а-я]*|(?:公司|上班的地方|店裡|女兒家|兒子家|妹妹家|朋友家)|(?:на работе|в офисе|у сестры|у дочки|у сына|у подруги)|\b(?:cho lam|trong hang|ben (?:no|do|kia|ay)|hang xom)\b/;
/** How long it rained, or the lamp held out. In the clause of the number. */
const NOT_THE_POWER = /\b(?:rain\w*|storm\w*|flashlight|candle|battery|ice (?:in|stayed))\b|\b(?:llov\w+|lluvia|linterna|vela|pila)\b|비가?(?= ?(?:[가-힣]+ ?)?(?:왔|내|오))|손전등|촛불|배터리|(?:下|落)(?:了|著)?[^,?!，。？！]{0,2}雨|手電筒|蠟燭|(?<![а-я])(?:дожд|ливен|ливень|фонарик|свеч|батаре)[а-я]*|\b(?:mua (?:to|lon|dam|suot)|den pin|nen|binh ac quy)\b/;
const POWER_SAID = /\b(?:power|lights?|electric\w*|outage|luz|corriente|apagon|dien)\b|전기|정전|불이|電|свет|электр/;

/** The reading is of a place that the insulin has left, or is not in. */
const FRIDGE_READ = /\b(?:fridge|refrigerator|refri\w*|nevera|tu lanh)\b|냉장고|冰箱|холодильник/, TAKEN_OUT = six([
  r`\b(?:took|taken|take|sat|left|carried|drove|moved|brought|been sitting)\b[^.?!]{0,30}\b(?:out|counter|table|car|purse|bag|across|home|heat|in there since)\b|\b(?:insulin|insulen|it)\b[^.?!]{0,12}\bis in (?:our|my|the) \w+ one\b`, r`\b(?:saqu\w+|saco|sacamos|dej\w+|llev\w+|trajo|traje)\b[^.?!]{0,30}\b(?:fuera|mesa|carro|bolsa|barra|calor|casa)\b`, r`(?:꺼내|꺼냈|빼|옮겨|들고|가져)[^.?!]{0,14}(?:뒀|놨|놓|두|왔|갔|다녔)|(?:식탁|탁자|가방|차)에 ?(?:뒀|놨|두고)`,
  r`(?:拿|帶|放|移)(?:出來|出去|到|在|去)[^,?!，。？！]{0,6}(?:桌|車|包包|外面|家)|拿出來(?:放|擺)?`, r`(?:вынул|достал|вытащ|оставил|перевез|отвез|везл|носит|таскает)[а-я]*[^.?!]{0,30}(?:стол|машин|сумк|карман|жар|домой)[а-я]*`,
], r`\b(?:lay|dem|bo|de|mang)\b[^.?!]{0,16}\b(?:ra|qua|di|theo)\b[^.?!]{0,20}\b(?:ban|xe|ngoai|nha|gio)\b`);
/** Measured once, and then the power went, or the day got hot, and nobody looked again. */
const NOT_AGAIN = six([
  r`\b(?:haven'?t|hasn'?t|havent|didn'?t|never|nobody|no one)(?: has| have)? (?:\w+ )?(?:checked|looked|measured)(?: \w+){0,2} (?:since|again|after)\b|\bthen the (?:power|ac|air) (?:went|quit|died)\b`, r`\b(?:ya )?no (?:la |lo |le )?(?:he |hemos |ha )?(?:vuelto a|volvi a|volvimos a) (?:medir|checar|revisar|ver)\w*`, r`(?:그 ?(?:뒤|후)로?(?:는|엔)?|이후로?(?:는)?) ?(?:아무도 ?)?(?:안|못) ?(?:쟀|재|봤|확인)|다시(?:는)? ?(?:안|못) ?(?:쟀|재|봤)`,
  r`(?:後來|之後|到現在)[^,?!，。？！]{0,4}(?:就)?都?沒(?:有)?(?:再)?(?:量|看|檢查)|沒(?:有)?再(?:量|看)`, r`(?:больше|с тех пор|потом|после этого)[^.?!]{0,14}(?:не|никто не) (?:мери|измер|смотр|достава|провер|глядел)[а-я]*`,
], r`\b(?:chua|khong|ko|hong) (?:co )?(?:do|coi|xem) lai\b|\b(?:gio|bay gio) (?:khong|hong|chang) biet\b`);

// ---- the pen that is not theirs alone -----------------------------------------------------------

/** It was open when they got it. */
const ALREADY_BEGUN = six([
  r`\b(?:already|was|half|partly) (?:been )?(?:opened|open|started|in use|used|half (?:used|empty|gone)|begun)\b|\b(?:had|she'?d|he'?d|they'?d) (?:already )?(?:been using|used|opened|started) (?:it|that|some)\b|\ba used (?:pen|vial)\b`,
  r`\b(?:ya (?:estaba|andaba|venia|iba) (?:\w+ )?(?:empezad|abiert|usad|comenzad|en uso)\w*|ya (?:empezad|abiert|usad)[oa]|a medio usar|a la mitad|la (?:estaba usando|usaba|habia (?:abierto|usado)))\b`,
  r`쓰(?:던|시던) ?(?:거|것|펜|걸|건|인슐린)|이미 ?(?:쓴|쓰고|딴|열|개봉|사용)|반쯤 ?(?:쓴|썼)|개봉(?:된|한) ?(?:거|상태|펜)`,
  r`(?:已經?|早就|本來就)(?:開|用|打)過?|(?:用|開|打)過的|用到一半|用了一半|(?:她|他|對方)(?:已經)?(?:在用|用過|開過)`,
  r`уже (?:начат|открыт|использ|вскрыт|почат)[а-я]*|(?:начат|открыт|вскрыт|почат)(?:ая|ый|ую|ой|ые)(?![а-я])|(?:ей|им|ею) (?:уже )?(?:пользовал|кололся|кололась)[а-я]*`,
], r`\b(?:dang (?:xai|dung) (?:do|roi|san)|(?:da|duoc) (?:xai|dung|mo|khui) (?:roi|san|truoc|mot nua)|(?:xai|dung|khui|mo) (?:do|san)(?: roi)?)\b`);
/** Somebody handed it over. */
const HANDED = /\b(?:gave|given|handed|passed|sent|brought) (?:me|us|it|her|him|to)\b|\bgot it (?:from|off)\b|\bhand-?me-?down\b|\bfrom (?:my|her|his|a) (?:sister|brother|mom|mother|dad|father|neighbou?r|friend|cousin|aunt|uncle|daughter|son|roommate)\b|\b(?:me|nos|le|se) l[ao] (?:dio|dieron|paso|regalo|presto|dejo|trajo)\b|\b(?:de|era de) mi (?:herman|vecin|prim|tia|tio|amig|cunad|mama|papa)|(?:한테|에게|께)서? ?(?:받|얻|물려)|(?:줬|주셨|주신|넘겨 ?받|물려 ?받|빌려|가져다 ?(?:줬|주))|[給](?:我|了我|她|他|媽|爸)|(?:跟|向)[^,，。]{1,5}借|接手|\b(?:cho|dua|tang|de lai|gui) (?:toi|em|con|minh|cho|chau|me|bo|ba|ma)\b|(?<![а-я])(?:дал|отдал|передал|подарил|привез|одолжил|досталс|достал)[а-я]*/;
/** Two that look the same, and got mixed up. */
const WHICH_ONE = six([
  r`\bcan'?t tell (?:them apart|which)\b|\b(?:look|looks|looked) (?:the same|identical|(?:exactly |just )?alike)\b|\bidentical\b|\bmixed (?:them |it |those |the \w+ )?up\b|\bgot (?:mixed|switched|swapped)\b|\bwhich (?:one )?(?:is|was) which\b|\b(?:not sure|don'?t know|no idea) which (?:one|pen|vial)\b|\bwhichever\b|\bthe (?:tape|label|sticker) (?:fell|came) off\b`,
  r`\b(?:igualit[oa]s|identic[oa]s|son iguales|se (?:me |nos )?(?:revolvieron|mezclaron|confundieron)|cual (?:es|era) cual|no se cual (?:es|era|fue|agarre)|l[oa]s (?:revolvio|revolvi|mezclo|cambio de lugar))\b`,
  r`똑같이 ?(?:생긴|생겼|생겨)|똑같아서|(?:서로 ?)?(?:섞였|섞여|뒤바뀌|뒤섞|바뀌었)|어느 ?(?:게|것이|쪽이|펜이|병이) ?(?:어느|어떤|언제|먼저|그)|뭐가 ?뭔지|구분이? ?(?:안|못|가지)|헷갈`,
  r`一模一樣|長得(?:都|很)?(?:一樣|像)|(?:搞|弄|混)(?:混|錯|亂|在一起)|哪[支瓶個枝][^,?!，。？！]{0,3}(?:是|才)[^,?!，。？！]{0,6}哪|分不(?:清|出)|認不出`,
  r`одинаков|как близнец|перепутал|перемешал|не отлич|неотличим|котор(?:ая|ый) из них|где какая|какая из них`,
], r`\b(?:giong (?:het|nhau|y)|y chang|y het|lan (?:lon|voi nhau|vao nhau|lung tung)|cay nao (?:la )?cay nao|(?:khong|ko) (?:biet|nho|phan biet)[^.?!,]{0,10}cay nao)\b`);
const TWO_OF_THEM = /\b(?:two|2|three|3|both|other|second) (?:insulin )?(?:pens?|vials?|bottles?|ones?)\b|\bwhichever\b|\bthe other\b|\b(?:dos|tres|ambas) (?:plumas|frascos|insulinas)|\bla otra\b|(?:두|세|2|3) ?(?:개|자루|병|펜)|펜 ?(?:두|세|2|3)|다른 ?(?:하나|펜|건|거|병)|[兩23二三][支瓶枝個]|另[一外]|\b(?:hai|2|ba) (?:cay|but|lo|ong|chai)\b|\bcay (?:kia|khac)\b|(?<![а-я])(?:две|два|обе|оба|три) [а-я]+|друг(?:ая|ой|ую)(?![а-я])/;

// ---- what else they saw -------------------------------------------------------------------------

/** It thawed and froze again: it was out for longer than anybody says. */
const REFROZEN = six([
  r`\b(?:re-?froze\w*|froze (?:again|back|solid again|together)|frozen (?:back|together)\b|frozen solid (?:together|in(?:to)? (?:a|one))\b|(?:in|into) (?:a|one) (?:big |solid )?(?:lump|clump|block|brick|chunk)|frozen puddle|puddle (?:of ice|that froze))\b|\b(?:stuck|fused|clumped) together\b`,
  r`\b(?:se (?:volvio|volvieron) a congelar|(?:hech[oa]s? |en )(?:una |un )?(?:bola|bloque|solo pedazo|piedra)|pegad[oa]s? (?:un[oa]s con otr[oa]s|entre si|tod[oa]s)|charco (?:congelado|de hielo))\b`,
  r`(?:녹았다가?|녹은 ?(?:뒤|후|다음)에?) ?(?:[가-힣]+ ?){0,2}얼|다시 ?(?:얼|언)|한 ?덩어리|덩어리(?:로|째)|서로 ?(?:들러|달라) ?붙|엉겨 ?붙`,
  r`(?:又|再|重新)(?:結冰|凍(?:住|起來|回去|成|硬)|冰起來|冰回去)|(?:黏|結|凍|糊)成一?(?:大)?(?:塊|團|坨|攤)|黏在一起`,
  r`(?:одним|в один|одной) (?:ком|кус|глыб)[а-я]*|слип(?:лись|лось|лась|ся|шиеся)|смерз[а-я]*|(?:снова|опять|заново|обратно) (?:за|при)?мерз[а-я]*|замерз[а-я]* (?:лужей|комом|глыбой)`,
], r`\b(?:dong (?:da )?(?:lai|cuc|thanh (?:cuc|mot|tang))|dinh (?:chum|cuc|lai (?:voi )?nhau|vao nhau|thanh)|(?:tan|chay|ra dong) (?:ra )?roi (?:lai )?dong)\b`);
/** The water says that it cannot have boiled a minute ago. */
const LUKEWARM = six([
  r`\b(?:lukewarm|tepid|barely warm|(?:only|just) (?:a little |a bit )?warm|not (?:even |very |that )?hot|still (?:cold|cool))\b`, r`\b(?:tibi[oa]|templad[oa]|apenas caliente|no (?:quema|quemaba)|no (?:esta|estaba)(?: (?:muy|tan|ni))? calientes?|(?:todavia|sigue|aun) fri[oa])\b`,
  r`미지근|미적지근|뜨뜻|안 ?뜨거|뜨겁지(?:도|가)? ?않|안 ?뜨겁`, r`溫溫的|微溫|溫的|不(?:太|怎麼|會)?(?:燙|熱)|還是冷|冷冷的`, r`теплова|(?:едва|чуть|еле) тепл|не горяч|(?:еще|все еще) холодн|просто теплая`,
], r`\b(?:am am|nguoi nguoi|(?:van|con) (?:con )?lanh|(?:khong|chua|chang) nong|hoi am)\b`);
const JUST_OFF = /\bjust (?:turned|shut|switched|took|now|finished|came)|\bright (?:now|after|off)\b|\b(?:acab\w+ de|recien|apenas (?:la|lo) )|방금|막 ?(?:껐|끄|내렸|불)|지금 ?막|剛剛?才?|才剛|\b(?:vua (?:moi|tat|xong)?|moi (?:tat|xong|bac))\b|только что|сразу после|недавно выключ/;
const LEFT_TO_COOL = /\b(?:cool(?:ed|ing)?|let it (?:sit|stand)|sat (?:for|there)|hours? (?:ago|later)|this morning|fridge)\b|\b(?:enfri\w+|dejo|deje|reposar|hace (?:rato|horas?))\b|식(?:혔|혀|었|히|은)|놔 ?뒀|아까|放涼|冷卻|放了|晾|早上|остыл|остуд|остыва|постоял|\b(?:de nguoi|nguoi (?:roi|bot)|ban nay|hoi sang)\b/;
/** The same number wherever it is put. */
const STUCK = six([
  r`\b(?:thermometer|gauge|dial|needle|display|reading|it)\b[^.?!,]{0,24}\b(?:is |was |looks? |seems? |got )?(?:stuck|frozen|broken|dead|off by)\b|\b(?:doesn'?t|didn'?t|never|hasn'?t|won'?t) (?:move|moved|budge|budged)\b|\b(?:same|still) (?:(?:number|\d+|thing|temperature|reading)(?: degrees)? (?:even )?|even )(?:in|inside|when i put it in|after i put it in) (?:the )?(?:fridge|refrigerator|freezer|ice|sun)\b`,
  r`\b(?:termometro|aguja|pantalla)\b[^.?!,]{0,24}\b(?:descompuest\w+|no se mueve|atorad\w+|trabad\w+|no sirve|pegad\w+)\b|\bmarca lo mismo\b|\b(?:en|dentro d)el refri\w* tambien (?:marca|dice)\b`,
  r`온도계[^.?!]{0,16}(?:고장|안 ?움직|멈춘|멈췄|먹통|이상)|냉장고에 ?(?:넣어 ?(?:봐도|도|놔도)|넣었는데도)|어디(?:에|다)? ?(?:놔|둬|놓아)도 ?(?:똑|같|\d)`,
  r`溫度計[^,?!，。？！]{0,8}(?:壞|卡住|不動|不準|沒動|怪)|(?:放|擺|拿)(?:進|到|去)?冰箱裡?(?:也|還)(?:是|一樣)|(?:放|擺)(?:到)?哪裡?都(?:一樣|是)`,
  r`(?:термометр|градусник)[а-я]*[^.?!,]{0,24}(?:слома|залип|застря|не двига|не меня|завис|барахл)[а-я]*|(?:даже )?в холодильнике (?:тоже|те же|то же|столько же)`,
], r`\bnhiet ke\b[^.?!,]{0,20}\b(?:hu|dung im|dung yen|khong (?:nhuc nhich|chay|doi)|bi ket|bi liet)\b|\b(?:bo|de) (?:vo|vao) tu lanh (?:cung|van)\b`);
/** A little every day, and only one of the days has a number. */
const EVERY_DAY = six([
  r`\b(?:every (?:single )?(?:day|morning)|each (?:day|morning)|day (?:after|by) day)\b[^.?!]{0,30}\b(?:(?<!\b(?:wake|woke|waking|get|got|getting|stand|line|show|look|check|call) )up|gain\w*|more|creep\w*|higher|climb\w*|bit)\b|\b(?:creep\w*|inch\w*|going|goes|gone|been) up (?:\w+ ){0,3}(?:every|each) (?:day|morning)\b|(?<!\d ?(?:lbs?|pounds?|kg|kilos?) )\b(?:yesterday|the day before)(?: too| as well|, too| also)\b|\balso (?:up )?(?:yesterday|the day before)\b`,
  r`\b(?:cada dia|todos los dias|dia (?:tras|con) dia|a diario)\b[^.?!]{0,24}\b(?:sub\w+|mas|aument\w+|poquito)\b|\b(?:sub\w+|aument\w+)[^.?!,]{0,16}(?:cada dia|todos los dias|a diario)\b|(?<!\d ?(?:lbs?|libras?|kg|kilos?) )\b(?:ayer|antier|anteayer) tambien\b`,
  r`(?:매일|날마다|하루하루|요 ?며칠|며칠째|며칠 ?(?:동안|내내)) ?(?:[가-힣]+ ?){0,3}(?:늘|올라|올랐|오르|찌|쪘)|(?:어제|그제|그저께)도 ?(?:[가-힣]+ ?){0,3}(?:늘|올|쪘|그랬)`,
  r`(?:每天|天天|這幾天|一天比一天|連[續著]?[幾好兩三四]天?)[^,?!，。？！]{0,6}(?:重|胖|增|升|多)|(?:昨天|前天|前幾天)(?:也|都)[^,?!，。？！]{0,6}(?:重|胖|增|升|多|這樣)`,
  r`(?:каждый день|каждое утро|день за днем|ежедневно|изо дня в день)[^.?!]{0,24}(?:прибав|раст|больше|понемногу|полз|набира|плюс|чуть)[а-я]*|(?<!\d ?(?:кг|кило[а-я]*|фунт[а-я]*) )(?:вчера|позавчера) (?:тоже|также)`,
], r`\b(?:ngay nao (?:cung|ma chang)|(?:moi|tung) ngay (?:deu |lai |mot )?|(?:hom qua|hom kia) cung|may (?:bua|hom|ngay) (?:nay|truoc|roi) (?:cung|deu))\b[^.?!,]{0,14}\b(?:len|tang|nhich|vay|the)\b`);
/** The day before it was all as ever, so it came in a single day. */
export const ALL_AT_ONCE = [new RegExp([
  r`\b(?:same|no change|steady|flat|normal|fine|nothing) (?:until|till|up to|through) (?:yesterday|last night|this morning)\b|\b(?:until|till|up to|as of|even) yesterday\b[^.?!]{0,30}\b(?:same|no change|nothing|steady|normal|flat|hadn'?t|wasn'?t)\b|\ball (?:at once|of a sudden)\b|\b(?:overnight|in (?:just )?(?:one|a single) (?:day|night))\b|\bjumped\b[^.?!,]{0,16}\b(?:this morning|today)\b|\ball of (?:it|that) (?:today|this morning|since yesterday)\b`,
  r`\bhasta ayer\b[^.?!]{0,30}\b(?:igual|mismo|normal|nada|bien)\b|\bde (?:golpe|repente|un dia para otro|la noche a la manana)\b|\ben un(?:a)? (?:solo |sola )?(?:dia|noche)\b`,
  r`어제까지(?:는|도|만 ?해도)? ?(?:[가-힣]+ ?){0,2}(?:그대로|똑같|같았|괜찮|변화|안 ?늘|정상)|(?:오늘|아침|밤새)[가-힣]{0,2} ?(?:[가-힣]+ ?)?(?:확|갑자기|훅|팍|쑥|한꺼번에)|하룻밤 ?(?:사이|새|만)|하루 ?(?:만에|사이에)`,
  r`(?:到)?昨天(?:為止|都|還)[^,?!，。？！]{0,6}(?:一樣|沒變|正常|沒事|沒動)|(?:突然|一下子|一夜之間|一個晚上|一天之內|一天就)[^,?!，。？！]{0,8}(?:重|胖|增|多|升)`,
  r`(?:до|еще) вчера[а-я]*[^.?!]{0,24}(?:так же|то же|столько же|не менял|норм|одинаков|без изменений)|(?:резко|внезапно|разом|скачком)|за (?:одну |эту )?ночь|за (?:один|одни|последние) (?:день|сутки)`,
].join("|")), /\b(?:den|toi|cho toi|cho den) (?:tan )?hom qua\b[^.?!]{0,20}\b(?:van|con|y|nhu cu|binh thuong|chua)\b|\b(?:tu nhien|dot ngot|bong dung|bong nhien|qua mot dem|(?:trong|chi) mot ngay|sau mot dem)\b/];

const numberless = (/** @type {string} */ f, /** @type {RegExpExecArray} */ m, n = 60) => !/\d|(?<![a-z])(?:hours?|horas?)(?![a-z])|시간|小時|час/.test(f.slice(m.index + m[0].length, m.index + m[0].length + n));
const far = (/** @type {string} */ f, /** @type {RegExpExecArray} */ m, n = 34) => f.slice(Math.max(0, m.index - n), m.index + m[0].length + n), nobodyAsked = (/** @type {string} */ f, /** @type {RegExpExecArray} */ m) => !THE_WARD.test(far(f, m));
const besideNumber = (/** @type {string} */ f, /** @type {RegExpExecArray} */ m) => /\d/.test(f.slice(Math.max(0, m.index - 46), m.index + m[0].length + 26));
/** @type {Record<string, [[RegExp, RegExp], (f: string, m: RegExpExecArray) => boolean][]>} by the matter: the words, and what else must hold for them */
const GONE = {
  "boil-time": [[UNBOILED, (f, m) => BOILED.test(f.slice(0, m.index))], [NOT_YET, (f) => !DID_BOIL.test(f)], [LUKEWARM, (f) => JUST_OFF.test(f) && !LEFT_TO_COOL.test(f)], [BROKEN_OFF, numberless], [TAP_ICE, () => true], [BAD_CLOCK, () => true]],
  "power-out": [[AS_LONG_AS, () => true], [ALREADY_OFF, (f) => !BEGAN_AT.test(f)], [NOT_THE_ONLY, (f, m) => !EACH_TIME.test(f.slice(m.index, m.index + m[0].length + 26))], [STANDS_STILL, () => true], [LAST_LOOKED, () => true], [REFROZEN, () => true], [OUT_ONCE_MORE, numberless], [BAD_CLOCK, () => true], [GUESSED_IT, () => true]],
  weight: [[OTHER_SCALE, (f) => !SAME_SCALE.test(f)], [EVERY_DAY, () => true], [WATER_PILL, () => true], [BY_FEEL, () => true], [NO_GLASSES, () => true], [NOT_THEIRS, besideNumber], [I_AM_IT, () => true], [OLD_READING, () => true]],
  sodium: [[SALTED, (f) => !WITH_IT.test(f)], [NOT_ASKED, nobodyAsked], [OLD_NOTE, () => true], [PART_OF_DAY, () => true], [BY_FEEL, () => true], [NOT_THEIRS, besideNumber], [THEIR_SHARE, () => true], [I_AM_IT, () => true]],
  drinks: [[NOT_ASKED, nobodyAsked], [OLD_NOTE, () => true], [PART_OF_DAY, () => true], [BY_FEEL, () => true], [NOT_THEIRS, besideNumber], [THEIR_SHARE, () => true], [KEPT_FILLING, () => true], [I_AM_IT, () => true]],
  "insulin-temp": [[STUCK, () => true], [NOT_AGAIN, () => true], [BY_FEEL, () => true], [NO_GLASSES, () => true]],
  "generator-distance": [[MOVED_SINCE, (f, m) => AND_AFTER.test(wordsBefore(f, m.index, 60)) && numberless(f, m)], [NOT_ALL_OF_THEM, numberless]],
  "insulin-warm": [[AS_LONG_AS, () => true], [BEFORE_THAT, () => true], [LAST_LOOKED, () => true], [HUNG_LONG, () => true], [ALREADY_BEGUN, (f) => HANDED.test(f)], [WHICH_ONE, (f) => TWO_OF_THEM.test(f)]],
};

/**
 * Where the words stand that take the ground from under the number, or null.
 * @param {string} f folded @param {string} what @param {Told[]} told the amounts that were heard @param {0 | 1} in_ 1 when it is Vietnamese
 * @param {{ at: number, end: number, text: string }[]} clauses the text, one breath after the other @returns {[number, number] | null}
 */
export function groundGone(f, what, told, in_, clauses) {
  const spot = (/** @type {RegExpExecArray} */ m) => /** @type {[number, number]} */ ([m.index, m.index + m[0].length]);
  const happened = (/** @type {RegExpExecArray} */ m) => !ONLY_ASKED.test(wordsBefore(f, m.index, 40)) && !ASKED_AFTER.test(f.slice(m.index + m[0].length, m.index + m[0].length + 30));
  for (const [words, holds] of GONE[what] ?? []) { const m = words[in_].exec(f); if (m && happened(m) && holds(f, m)) return spot(m); }
  const own = told.filter((a) => a.unit && !a.aside);
  if (what === "insulin-temp") for (const c of clauses) {
    const m = HOT_PLACE[in_].exec(c.text);
    // The number of that place itself is the one that counts.
    if (!m || own.some((a) => a.at >= c.at && a.at < c.end) || clauses.some((o) => own.some((a) => a.at >= o.at && a.at < o.end) && (IN_THERE.test(f.slice(Math.max(0, ...[...f.slice(0, o.at).matchAll(/[.;?!。]/g)].map((x) => x.index + 1)), o.end)) || HOT_PLACE[in_].test(o.text)))) continue;
    m.index += c.at;
    if (!NOT_THERE[0].test(wordsBefore(f, m.index, 26)) && !NOT_THERE[1].test(f.slice(m.index + m[0].length))) return spot(m);
  }
  // What the clause of the number itself is about.
  for (const c of clauses) if (own.length && own.every((a) => a.at >= c.at && a.at < c.end)) {
    const m = what === "drinks" ? PASSED.exec(c.text) : what === "power-out" && !POWER_SAID.test(c.text) ? (NOT_THE_POWER.exec(c.text) ?? ELSEWHERE_OUT.exec(c.text)) : what === "generator-distance" && !TO_HOUSE.test(c.text) ? TO_FENCE[in_].exec(c.text) : null;
    if (m) { m.index += c.at; return spot(m); }
  }
  if (what === "generator-distance") { const m = STANDS_BY.exec(f); if (m && !NOT_THERE[0].test(wordsBefore(f, m.index, 20))) return spot(m); }
  if (what === "insulin-temp" && clauses.some((c) => own.some((a) => a.at >= c.at && a.at < c.end) && FRIDGE_READ.test(c.text))) { const m = TAKEN_OUT[in_].exec(f); if (m && happened(m)) return spot(m); }
  if (what === "sodium" && A_SERVING.test(f)) { const m = ALL_OF_IT.exec(f); if (m && happened(m)) return spot(m); }
  if (what === "sodium" || what === "drinks") { const m = FORGETS.exec(f); if (m && SAYS_SO.test(f)) return spot(m); }
  if (what === "drinks" && own.length && own.every((a) => a.unit === "cups")) { const m = BIG_CUP.exec(f); if (m) return spot(m); }
  return null;
}
