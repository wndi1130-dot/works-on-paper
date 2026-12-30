// What a message says beside the point: the neighbour's power cut, the outage that is only announced for Thursday, how much sugar was in it, what the
// husband drinks whose heart is well, the pen that is still shut. Such a part says nothing about the number, and nothing is missing in it. It is
// blanked before the words are read for what the number leaves out, and every other word stays in its place. A part with a number that was
// counted is never blanked. Folded text: no accents, е for ё, traditional characters, , ? ! for ，？！.

import { DRINKS, FOODS } from "./foods.js";

const r = String.raw;
const any = (/** @type {string[]} */ ...parts) => new RegExp(parts.join("|"));

/** A power cut that is to come: "it may go out again tomorrow", 又會停, "в четверг опять отключат". */
const OUT_AGAIN = any(
  r`\b(?:may|might|could|will|gonna|going to|about to|expect\w*|warn\w*|planned|scheduled)\b[^.,;?!]{0,30}\b(?:go(?:es)? (?:out|off)|happen again|cut (?:it|us|the power)|shut (?:it|us) off|lose (?:it|power)|another (?:one|outage|cut)|again)\b|\b(?:again|another (?:outage|cut|one)) (?:tomorrow|tonight|on (?:mon|tues|wednes|thurs|fri|satur|sun)day|next week)\b`,
  r`\b(?:puede|pueda|podria|va|van|vaya|iba)n? (?:a )?(?:volver a |otra vez )?(?:pasar|irse|ir|cortar\w*|quitar\w*|suceder|haber)\b(?! a (?:la|el|mi|casa))|\bmanana (?:la |nos la )?(?:cortan|quitan|vuelven a)\b|\bvolver a (?:irse|pasar|cortar\w*|suceder)\b|\bsi (?:(?:la luz|la corriente) )?(?:se |nos la |la )?(?:va|vaya|fuera|corta|cortan|quitan|vuelven? a \w+)\b[^.,;?!\d]{0,20}\b(?:otra vez|de nuevo|manana)\b|\bsi (?:se )?(?:vuelve|vuelven) a (?:ir\w*|cortar\w*|pasar|suceder)\b`,
  r`(?:또|다시|내일|모레)[^.,;?!\d]{0,12}(?:나갈|끊길|끊을|정전될|정전이 ?될|정전된다|정전한다|나간다|끊는다|끊긴다|그럴|나가면|끊기면|끊어지면|꺼지면|정전되면|정전이 ?되면|정전이면|이러면|그러면)`,
  r`(?:明天|後天|之後|晚點|晚一點|下週|[週周][一二三四五六日]|可能|恐怕|說)[^,.;?!，。？！\d]{0,8}(?:會|要|再)[^,.;?!，。？！\d]{0,4}(?:停|斷|跳)電?|(?:還|又)會(?:再)?(?:停|斷|跳)|(?:如果|萬一|要是)[^,.;?!，。？！\d]{0,8}(?:又|再)?(?:停|斷|跳)`,
  r`(?:опять|снова|еще раз|завтра|в (?:понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье))[^.,;?!\d]{0,24}(?:отключат|выключат|вырубят|отрубят|пропадет|погаснет|не будет)|(?:отключат|выключат|вырубят)[^.,;?!\d]{0,16}(?:опять|снова|завтра|еще раз)`,
  r`\b(?:ngay mai|mai|chut nua|tuan sau)\b[^.,;?!\d]{0,20}\b(?:cup|mat)\b|\bse (?:lai |con )?(?:cup|mat)\b|\b(?:co )?(?:cup|mat) (?:dien )?nua (?:khong|hong|ko|hok)\b|\b(?:toi nay|lat nua)\b[^.,;?!\d]{0,24}\b(?:cup|mat)\b`,
);
/** The people next door, across the road, and the friend who lives elsewhere. */
export const NEAR_BY = any(
  r`\b(?:neighbou?r\w*|next door|across the (?:road|street|hall|way)|down the (?:road|street|hall)|(?:people|folks|family|guy|lady|couple) (?:upstairs|downstairs)|folks over|the people (?:at|in|behind))\b`,
  r`\b(?:vecin[oa]s?|(?:casa|los|la|el) de (?:al lado|enfrente)|(?:los|la|el) de (?:arriba|abajo)|comadre|compadre)\b`,
  r`이웃|(?:옆|앞|뒷|윗|아랫|건넛|맞은편|건너편) ?집|(?:위층|아래층) ?(?:집|사람|아저씨|아주머니|할머니)|건너편`, r`鄰居|隔壁|對面|對門|樓[上下](?:的?(?:人|鄰居|阿姨|先生|太太))|後面那家|前面那家`,
  r`сосед[а-я]*|напротив|через дорогу`, r`\b(?:hang xom|nha (?:ben (?:canh|kia|duong)|doi dien|ke ben|phia sau))\b`,
);
const THEIR_OWN = any(
  r`^\W*(?:(?:and|but|so|also) )?(?:the |my |our )?(?:neighbou?r\w*|(?:people|folks|family|guy|lady|couple|house) (?:next door|upstairs|downstairs|across \S+ \S+))\b[^.?!]{0,30}\b(?:put|puts|has|have|had|keeps?|kept|runs?|ran|set|sets|got|uses?|parked)\b[^.?!]{0,30}\b(?:his|hers?|theirs?|one)\b`,
  r`^\W*(?:(?:y|pero|tambien) )?(?:el|la|los|las|mi|mis|nuestr[oa]s?) (?:vecin[oa]s?|de (?:al lado|enfrente|arriba|abajo))\b[^.?!]{0,30}\b(?:puso|pusieron|tienen?|tenian?|dejo|dejaron|usan?|prenden?)\b[^.?!]{0,30}\b(?:suy[oa]s?|sus?|un[oa]?)\b`,
  r`^\W*(?:이웃|(?:옆|앞|뒷|윗|아랫|건넛|맞은편|건너편) ?집)[^.?!]{0,16}(?:자기|걔네|그 ?집|지네)[^.?!]{0,24}(?:뒀|둔|놨|놓|돌리|돌려|쓰|있)`, r`^\W*(?:鄰居|隔壁|對面|樓[上下])[^.?!]{0,10}(?:他|她|自己|他們)[^.?!]{0,10}(?:放|擺|用|開)`,
  r`^[^а-я]*(?:а |и |но )?(?:сосед|соседка|соседи)(?![а-я])[^.?!]{0,30}(?:сво[йеюяи]|у себя)[^.?!]{0,30}`, r`^\W*(?:hang xom|nha (?:ben (?:canh|kia|duong)|doi dien|ke ben))\b[^.?!]{0,30}\b(?:cua (?:ho|nguoi ta|ong|ba|anh|chi)|may (?:ho|cua ho))\b`,
);
/** And nothing of one's own in it. */
const OF_OURS = /\b(?:my|our|ours|mine|me|us|we|i)\b(?! (?:neighbou?r|next))|\b(?:mi|mis|nuestr[oa]s?|nos)\b(?! vecin)|우리|저희|(?<![가-힣])(?:내|제|저)(?:는|가|꺼|거)?(?![가-힣])|我|(?<![а-я])(?:наш|мой|мое|моя|нас|нам|меня|мне)[а-я]*|\b(?:toi|tui|minh|nha em|nha con)\b/;
/** Only thought of, and not done: "my son wanted to put it on the porch". */
const ONLY_WANTED = any(
  r`\b(?:wanted to|was going to|were going to|thought (?:about|of)|had planned|almost (?:put|moved|dragged)|nearly (?:put|moved))\b`, r`\b(?:queria\w*|iba a|iban a|pensab\w+|penso en|quiso|por poco)\b`,
  r`(?:하려(?:고|다|던)|놓으려|옮기려|두려|넣으려|들이려)[가-힣]{0,3}|원래는? ?[^.,?!]{0,10}려`, r`(?:本來|原本|原先)[^,.;?!，。？！]{0,8}[想要打]|差點`,
  r`(?<![а-я])(?:хотел|собирал|думал|планировал|чуть не)[а-я]*`, r`\b(?:dinh|tinh|suyt)\b`,
);
/** Something else that is in food. */
const OTHER_STUFF = any(
  r`\b(?:sugar(?![- ]free)|calories?|carbs?|protein(?! (?:shake|bar|drink|powder|smoothie))|cholesterol|fat(?![- ]free)|potassium)\b`, r`(?<!\b(?:sin|baj[oa] en|batido de|con) )\b(?:azucar|calorias|carbohidratos|proteina|colesterol|grasa|potasio)\b`, r`(?<!무)설탕(?! ?(?:넣|탄|없|뺀|들))|당분|당류|칼로리|탄수화물|단백질(?! ?(?:쉐이크|셰이크|음료|바|파우더))|콜레스테롤|(?<![저무])지방|칼륨`,
  r`(?<![無低少加微半])糖分?(?![醋水])|卡路里|熱量|碳水|蛋白質|膽固醇|脂肪|鉀`, r`(?<![а-я])(?<!(?:без|с) )(?:сахар|калори|углевод|белк|холестерин|жир|кали[йя])[а-я]*`, r`\b(?:duong(?! (?:pho|di|day))|calo|chat dam|chat beo|kali)\b`,
);
const SALT_OR_DRINK = /\b(?:sodium|salt\w*|water|drank|drink\w*|sodio|sal|agua|natri|muoi|nuoc|uong)\b|나트륨|소금|염분|물|마[셨시신]|鈉|鹽|水|喝|飲|натри|(?<![а-я])сол[ьи]|вод[аыу]|пил/;
/** What is not eaten yet. */
const TO_BE = any(r`\btomorrow\b|\bnext (?:week|sunday|weekend)\b`, r`(?<!\b(?:la|esta|por la|de la|en la|a la|cada|una) )\bmanana\b`, r`내일|모레|다음 ?주`, r`明天|後天|下週|下禮拜`, r`(?<![а-я])(?:завтра|послезавтра)(?![а-я])`, r`\b(?:ngay mai|tuan sau)\b`);
const YESTERDAY = /\byesterday\b|\blast night\b|\bayer\b|\banoche\b|어제|어젯밤|昨[天晚日]|\b(?:hom|sang|trua|chieu|toi|dem) qua\b|(?<![а-я])вчера/, TODAY = /\btoday\b|\bnow\b|\bthis (?:morning|afternoon|evening)\b|\bhoy\b|\bahora\b|오늘|지금|今[天早晚日]|現在|\b(?:hom|sang|trua|chieu|toi) nay\b|(?<![а-я])(?:сегодня|сейчас)/;
/** A number that was written down yesterday is no such thing. */
const WRITTEN = /\b(?:wr[io]t\w*|noted|jotted|anot\w+|apunt\w+|escrib\w+|ghi|viet)\b|적어|적은|써 ?[두둔놓놨]|기록|메모|[寫記抄]|(?<![а-я])(?:писал|запис|написа|посчит)/;
/** Somebody of the house whose heart is well, and nobody has to count for them. */
const IS_WELL = any(
  r`\b(?:he|she|his|her|heart|husband|wife|son|daughter|brother|sister|roommate|kids)(?:'s)?\b[^.?!]{0,16}\b(?:is|are)? ?(?:healthy|fine as|perfectly (?:fine|healthy)|(?:has )?no (?:heart (?:trouble|problems?|condition)|limit)|doesn'?t (?:have|need) (?:a |any |to )?(?:heart|limit|count|watch))\b|\b(?:he|she)'?s not the (?:(?:heart )?patient|one with)\b|\b(?:husband|wife|he|she|son|daughter|brother|sister|roommate|kids?) (?:has|have|eats|drinks|cooks|makes|keeps) (?:his|her|their) own\b`,
  r`\b(?:no (?:tiene|padece) (?:nada )?(?:del corazon|limite)|esta (?:sano|sana)|corazon (?:sano|bueno)|no es (?:el|la) paciente|(?:tiene|usa|come) (?:lo suyo|su propi[oa]))\b`, r`심장이? ?(?:멀쩡|튼튼|괜찮|좋)|(?:병|제한|심장병)이? ?없|건강하|(?:남편|아내|집사람|그이|영감|아들|딸|동생)[가-힣]{0,2} ?(?:건 |거는? )?따로|환자가? ?아니`,
  r`[沒冇無]有?(?:心臟病|心臟問題|限制)|心臟(?:很好|沒問題|沒事)|不用(?:算|計|限)|唔使(?:計|算)|身體好|[他她](?:自己|另外|分開)(?:弄|吃|算|煮)|不是病人`, r`(?<![а-я])(?:здоров(?![ьа]е)[а-я]*|сердце (?:здоров|в порядке)|ему (?:можно|не надо)|ей (?:можно|не надо)|у (?:него|нее) свое|(?:он|она|муж|жена|сын|дочь) ест свое|не (?:пациент|больн)[а-я]*)`,
  r`\b(?:(?:khong|dau|chang) (?:co |bi )?benh tim|co benh tim dau|(?:ong|ba|anh|chi|no|chong|vo|con (?:trai|gai)) (?:ay |xa |toi |tui |em )?(?:thi |van )?khoe|khong (?:phai )?(?:kieng|dem|gioi han)|(?:ong|chong|vo|con|anh|chi) (?:xa |ay )?(?:an|uong|co (?:lo|cay|phan)) rieng|khong phai benh nhan)\b`,
);
const FAMILY = any(
  r`\b(?:husband|wife|he|she|his|hers?|son|daughter|brother|sister|roommate|kids?)\b`, r`\b(?:marido|esposo|esposa|mujer|el(?= (?:no|si|ya|come|toma|bebe|tiene|esta|es|se|le|tambien|siempre|nunca|puede|anda|dice|comio|tomo|bebio)\b)|ella|hij[oa]|herman[oa])\b`, r`남편|아내|집사람|그이|그 ?사람|영감|아들|딸|동생`,
  r`老公|老婆|先生|太太|阿媽|阿爸|媽媽|爸爸|兒子|女兒|[他她佢]`, r`(?<![а-я])(?:муж|жена|жене|он|она|его|ее|сын|доч|брат|сестр)[а-я]*(?![а-я])`, r`\b(?:ong xa|ba xa|chong|vo|anh ay|chi ay|con trai|con gai|ong|ba)\b`,
);
/** Another time, that is over and done with. */
export const LAST_TIME = any(r`\b(?:last time|the last one|the one before)\b`, r`\b(?:la otra vez|la vez pasada|la ultima vez)\b`, r`지난번|저번|예전 ?(?:거|것|건)`, r`上次|上一[支瓶個]|之前那[支瓶個]`, r`(?:в )?прошл(?:ый раз|ую|ая)`, r`\b(?:lan truoc|cay truoc|lo truoc|hoi truoc)\b`);
/** A pen or a vial that nobody uses yet. */
const STILL_SHUT = any(
  r`\b(?:unopened|still sealed|(?:not|haven'?t|never) (?:been )?opened|(?:a |the )?(?:new|spare|extra) (?:one|pen|vial|box)s?|still in the (?:fridge|refrigerator))\b`, r`\b(?:sin abrir|cerrad[oa]s?|(?:la |las |una )?nuev[oa]s?|(?:sigue|siguen|todavia) en el refri\w*|de repuesto)\b`,
  r`(?:아직 ?)?안 ?(?:꺼낸|뜯은|쓴|연|딴)|새 ?(?:거|것|걸|펜|병)|미개봉|(?:냉장고 ?안에|냉장고에) ?(?:아직|있는|둔|남은)`, r`(?:還|都)?[沒未](?:開|拆)(?:過)?的?|新的(?:那?[支瓶盒])?|還在冰箱|備用`,
  r`(?<![а-я])(?:нераспечатан|запечатан|неоткрыт|запасн|нов(?:ая|ый|ые|ую|ой)|не (?:открыт|начат|вскрыт))[а-я]*|(?:лежит|лежат|стоит) (?:еще )?в холодильнике`, r`\b(?:lo moi|cay moi|hop moi|chua (?:mo|khui|xai|dung)|(?:con|van) (?:nam )?trong tu lanh|du phong)\b`,
);
/** What a medicine costs, and when there is a new one. */
const TO_BUY = /\b(?:charg(?:e|es|ed)(?= (?:me|us|for|extra)\b)|costs?|price|pay(?! attention)|receipt|insurance|copay|cobr\w+|cuesta|precio|recibo|(?:el|mi|del|al|su) seguro|pagar)\b|영수증|(?:약|인슐린|주사) ?값|값이 ?(?:얼마|비싸|올|싸)|가격|비용|보험|얼마(?:나)? ?(?:받|내|할|하|드)|收據|多少錢|價錢|保險|貴|чек(?![а-я])|цен[аыу]|(?:сколько|дорого) стоит|стоит (?:\d|дорого|дешев)|стоить|заплат|страховк|\b(?:hoa don|gia (?:bao nhieu|tien)|bao hiem|tra tien|ton (?:bao|may))\b/;

const blanked = (/** @type {string} */ f, /** @type {number} */ from, /** @type {number} */ to) => f.slice(0, from) + f.slice(from, to).replace(/[^\n]/g, " ") + f.slice(to);
const SENTENCES = /(?:[^.?!;。？！；\n]|\.(?=\d))+/g, NUMBER = /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|hours?|dos|tres|cuatro|cinco|horas?)\b|시간|小時|鐘頭|час(?:а|ов)?(?![а-я])|\b(?:tieng|gio)\b/;

/** Nobody counted it, wrote it down or put it in. */
const NOT_COUNTED = /(?:n't|\b(?:not|never|no|nunca|sin|forgot|olvid\w*|khong|chua|quen)\b|안|못|까먹|잊|[沒不忘]|(?<![а-я])(?:не|ни|забы[а-я]*)(?![а-я]))[^.?!]{0,18}(?:count|includ|\badd|writ|wrote|measur|\bcont|inclu|anot|\bsum|\bmid|\bmedi[rd]|세|셌|셈|셀|넣|포함|적|쟀|재|算|記|量|加|\b(?:tinh|dem|ghi|do|cong)\b|счита|учит|учт|включ|запис|мер)|(?:count|inclu|cont|tinh|dem|счита|учит)[a-zа-я]* ?(?:n't|\bnot\b|\bno\b)/;
/** What must be heard, whoever it is told of: a place that kills or spoils, a smell, a thing that is broken. */
const DANGER = any(
  r`\b(?:garages?|carport|inside|indoors|basement|windows?|doors?|doorway|vents?|exhaust|fumes|smoke|smell\w*|porch|balcony|alarm|hot|heat|sun\w*|car|trunk|stove|heater|froze\w*|frozen|ice|broke\w*|wrong|cracked|leak\w*|warm|soft|melt\w*|thaw\w*|spoil\w*|sour)\b`,
  r`\b(?:garaje|cochera|adentro|dentro|sotano|ventanas?|puertas?|humo|huele\w*|olor|porche|balcon|alarma|calor|caliente|sol|carro|coche|cajuela|estufa|congel\w*|hielo|rot[oa]|descompuest\w*|mal|tibi[oa]|derrit\w*|agri[oa]|echo a perder)\b`,
  r`차고|주차장|실내|집 ?안|지하|창문|창가|현관|문 ?(?:앞|옆)|배기|환기|연기|냄새|매연|베란다|경보|뜨거|뜨끈|더운|덥|햇[빛볕]|차 ?안|차에|트렁크|난로|가스레인지|얼었|얼음|고장|깨[졌진]|틀[렸린]|새는|미지근|녹[았은]|상했|쉰|쉬었`,
  r`車庫|室內|屋[裡內]|家裡|地下室|窗|門|排氣|通風|廢氣|煙|味|陽台|警報|冰(?!箱)|[熱凍壞錯酸臭]|太陽|車|爐|漏|融|軟`,
  r`гараж|внутри|(?<!от )дома(?![а-я])|подвал|окн|окон|двер|выхлоп|дым|запах|пахн|воня|крыльц|балкон|веранд|жар|солнц|машин|багажник|плит|батаре|замерз|замороз|лед|льд|сломан|вр[её]т|теплы|растая|прокис|испорт`,
  r`\b(?:ga ra|nha xe|trong nha|tang ham|cua so|cua (?:chinh|truoc|sau|ra vao|nha)|khoi|mui|hien nha|ban cong|bao dong|nong|nang|xe|cop|bep|lo (?:suoi|nuong|vi song|gas|ga|than)|dong da|da lanh|hu|hong|sai|(?:bi|mui|da) chua|chua (?:roi|loet)|thiu|chay nuoc|tan)\b`,
);
/** Somebody else is the patient, and this one tells of them: then "she" is the one it is about. */
/** What they do not know, or did not write down: somebody else's or not, it is not set aside with what came before it. */
const UNSAID = /(?:n't|\b(?:not|never|no|can't|dont)\b)[^.?!,;]{0,12}\b(?:know|sure|remember|recall|idea|track|count\w*|writ\w*|wrote|check\w*)\b|\bforg[eo]t|\bno (?:se|sabemos|recuerdo|me acuerdo|estoy segur[oa]|anote)\b|\bolvid|모르|몰라|기억 ?(?:이|은|도)? ?안|기억 ?안|확실(?:하지|치|하진) ?않|안 ?적|까먹|잊어|잊었|不(?:知道|確定|記得|清楚)|忘|沒(?:記|寫|注意)|\b(?:khong|chua|chang) (?:\S+ )?(?:biet|nho|chac|ghi|ro)\b|\bquen\b|(?<![а-я])не (?:знаю|помню|уверен|записал|следил)|забыл/;
const THEY_ARE_THE_ONE = any(
  r`\b(?:mom|mum|mommy|mama|dad|daddy|papa|mother|father|grand(?:ma|pa|mother|father)|nana|aunt|uncle|patient)\b`, r`\b(?:mami|papi|madre|padre|abuel[oa]|suegr[oa]|ti[oa]|paciente)\b`, r`엄마|아빠|어머니|아버지|할머니|할아버지|장모|장인|시어머니|시아버지|이모|고모|삼촌|환자`,
  r`媽|爸|母親|父親|奶奶|爺爺|外[公婆]|阿[公嬤]|婆婆|公公|岳[父母]|病人`, r`(?<![а-я])(?:мам[аыуе]|пап[аыуе]|мать|отец|бабушк|дедушк|свекров|тещ|тест[ья]|тет[яи]|дяд)[а-я]*`, r`\b(?:me|cha|benh nhan|(?:ong|ba) (?:noi|ngoai|cu)|(?:ma|bo|ong|ba|co|di|chu|bac) (?:toi|tui|em|minh|con|chau|chong|vo|a|oi))\b`,
);

/** Where one breath ends, for what is only announced. */
const BREATH = /[,;:]| (?:and|but|so|because|or|though|although|while|y|pero|porque|asi que|o|aunque|и|а|но|потому что|так что|или|va|nhung|ma|vi|nen|con|hoac) |(?<=[가-힣](?:고|는데|은데|인데|한데|던데|텐데|지만|서|니까|라서|다가)) |(?=因為|所以|而且|但是?|不過|可是|還有|然後)/g;
/** How long that would last: it goes with it. */
const HOW_LONG = /\b(?:how long|until when|till when|for how|when|what time)\b|\b(?:cuanto|hasta cuando|a que hora|cuando)\b|얼마나|언제|몇 ?시|多久|幾點|什麼時候|何時|(?<![а-я])(?:на сколько|насколько|сколько|до скольк|когда|во сколько)|\b(?:bao lau|den khi nao|may gio|khi nao|bao gio)\b/;
/**
 * The outages that are only announced, out of the way, and with them how long they would last: "на сколько, не говорят". Nothing else of the sentence.
 * @param {string} f folded @returns {string}
 */
export function announced(f) {
  for (const { 0: s, index } of [...f.matchAll(SENTENCES)]) {
    const m = OUT_AGAIN.exec(s);
    // "It could be warm or go out again": that word is about the food, and stays.
    if (!m || DANGER.test(m[0])) continue;
    const cuts = [...s.matchAll(BREATH)].map((c) => ({ at: c.index, end: c.index + c[0].length })), last = m.index + m[0].length;
    let end = cuts.find((c) => c.at >= last)?.at ?? s.length;
    for (let cut = cuts.find((c) => c.at >= end); cut; ) {
      const next = cuts.find((c) => c.at > /** @type {{ end: number }} */ (cut).end)?.at ?? s.length, words = s.slice(cut.end, next);
      // "For how long, they don't say": the second half of that has no word of its own.
      if (NUMBER.test(words) || DANGER.test(words) || !(HOW_LONG.test(words) || (HOW_LONG.test(s.slice(last, cut.at + 1)) || HOW_LONG.test(s.slice(end > last ? last : 0, end))) && words.trim().split(" ").length <= 4)) break;
      end = next;
      cut = cuts.find((c) => c.at >= end);
    }
    const from = cuts.findLast((c) => c.end <= m.index)?.end ?? 0, must = (/** @type {string} */ words) => DANGER.test(words) || NUMBER.test(words);
    f = blanked(f, index + (must(s.slice(from, m.index)) ? m.index : from), index + (must(s.slice(last, end)) ? last : end));
  }
  return f;
}

/**
 * The message without what is told beside the point. @param {string} f folded @param {string} what
 * @param {{ at: number, aside?: unknown }[]} told the amounts that were heard @param {{ at: number, end: number, text: string }[]} clauses one breath after the other
 * @returns {string} as long as before, with blanks where such a part stood
 */
export function pointed(f, what, told, clauses) {
  const eaten = what === "drinks" || what === "sodium", holds = (/** @type {{ at: number, end: number }} */ c) => told.some((a) => a.at >= c.at && a.at < c.end), sentence = (/** @type {{ at: number, end: number }} */ c) => { const m = [...f.matchAll(SENTENCES)].find((s) => s.index <= c.at && s.index + s[0].length >= c.end); return m ? { at: m.index, end: m.index + m[0].length, text: m[0] } : { ...c, text: "" }; };
  const others = eaten && IS_WELL.test(f) && !clauses.some((c) => holds(c) && [FAMILY, THEY_ARE_THE_ONE].some((re) => re.test(f.slice(sentence(c).at, c.end)))), today = clauses.some((c) => holds(c) && !YESTERDAY.test(sentence(c).text));
  const names = (/** @type {string} */ t) => t.search(FOODS) >= 0 || t.search(DRINKS) >= 0;
  /** A breath that must be heard. */
  const heard = (/** @type {string} */ t) => (eaten ? NOT_COUNTED.test(t) && names(t) : DANGER.test(t));
  let out = what === "power-out" ? announced(f) : f;
  for (const [i, c] of clauses.entries()) {
    if (holds(c)) continue;
    const t = c.text, all = sentence(c);
    /** 2: what follows in the sentence belongs to it, as long as that tells no number and nothing that must be heard. */
    let gone = 0;
    if (eaten && today && YESTERDAY.test(t) && !TODAY.test(t) && !WRITTEN.test(t)) gone = 1;
    else if (eaten) gone = heard(t) ? 0 : OTHER_STUFF.test(t) && !SALT_OR_DRINK.test(t) ? 1 : TO_BE.test(t) && !TODAY.test(all.text) && !NOT_COUNTED.test(t) ? 2 : others && (!SALTY_SELF.test(t) || NOT_COUNTING_THEM.test(t)) && (FAMILY.test(t) || (IS_WELL.test(all.text) && FAMILY.test(f.slice(all.at, c.at)))) ? 1 : 0;
    else if (what === "generator-distance" && THEIR_OWN.test(t) && !OF_OURS.test(t)) gone = 1;
    else if (heard(t)) gone = 0;
    else if (what === "insulin-warm") gone = STILL_SHUT.test(t) ? 2 : TO_BUY.test(t) ? 1 : 0;
    else if (what === "insulin-temp") gone = LAST_TIME.test(t) ? 2 : TO_BUY.test(t) ? 1 : 0;
    else if (what === "generator-distance") gone = NEAR_BY.test(t) ? 2 : ONLY_WANTED.test(t) ? 1 : 0;
    if (!gone) continue;
    out = blanked(out, c.at, c.end);
    if (gone === 2) for (const o of clauses.slice(i + 1)) { if (o.end > all.end || holds(o) || heard(o.text) || UNSAID.test(o.text) || (eaten && names(o.text))) break; out = blanked(out, o.at, o.end); }
  }
  return out;
}
/** "I don't count hers." */
const NOT_COUNTING_THEM = /\bi (?:don'?t|didn'?t) count (?:his|hers|him|her|theirs)\b|\bno (?:lo|la|le) cuento (?:a (?:el|ella)|lo (?:de|suyo))|(?:그이|남편|딸|아들|동생)[가-힣]* ?(?:건|거는?|것은) ?안 ?(?:세|셌|쳤)|我?(?:不|沒)(?:算|計)[他她]|(?<![а-я])я (?:его|ее|их) не (?:счита|посчита)|\b(?:khong|chua) tinh (?:phan )?(?:cua )?(?:ong|ba|chong|vo|con) (?:ay|do|toi)?/;
/** But what is said of oneself stays. */
const SALTY_SELF = /\b(?:i|i'?ve|my own|yo|me|toi|minh|em)\b(?! (?:guess|think))|(?<![가-힣])(?:나|내|저|제)(?:는|가|도|만)|我|(?<![а-я])(?:я|мне|мой|моя)(?![а-я])/;

// ==== what was told without a number ================================================================================
// What was told without a number, and still is one: water that never came to a boil boiled for no time at all, and a generator in the kitchen stands no step away from the house.
// Everything here makes an answer stricter or leaves it open. All patterns are for folded text: lower case, no accents, traditional characters.

/** The place of the first match that holds. @param {RegExp} words @param {string} f @param {(at: number, end: number) => boolean} fits @returns {{ at: number, end: number } | null} */
function first(words, f, fits) {
  for (const m of f.matchAll(words)) { const at = m.index + (/^[\s,]*/.exec(m[0])?.[0].length ?? 0), end = m.index + m[0].trimEnd().length; if (fits(at, end)) return { at, end }; }
  return null;
}
/** The sentence around a place. @param {string} f @param {number} at @param {number} end @returns {[string, string, string]} what is before it, what is behind it, and the mark at its end */
function sentence(f, at, end) {
  const front = /[^.?!;。？！]*$/.exec(f.slice(0, at))?.[0] ?? "", back = /^(?:[^.?!;。？！]|\.(?=\d))*/.exec(f.slice(end))?.[0] ?? "";
  return [front, back, f[end + back.length] ?? ""];
}

// ---- boiling -----------------------------------------------------------------------------------------------------

const NEVER_BOILED = new RegExp([
  String.raw`\bnever (?:(?:actually|really|even|quite|once|fully|properly) )*(?:boiled|bubbled|(?:came|got|went|made it) (?:up )?to (?:a |the )?(?:full |rolling )?boil(?:ing)?|reached (?:a |the )?(?:full |rolling )?boil(?:ing)?|started (?:to boil|boiling))`,
  String.raw`\bdid(?:n't| not) (?:(?:actually|really|ever|even|quite) )*boil(?= ?(?:[,.;!?]|$)| (?:yet|at all|but|and|so|though|because|now)\b)`,
  String.raw`\b(?:did(?:n't| not)|has(?:n't| not)|had(?:n't| not)) (?:(?:actually|really|ever|even|quite) )*(?:come|came|get|got|gotten|make it|reach|reached) (?:up )?(?:to )?(?:a |the )?(?:full |rolling )?boil(?:ing)?(?: point)?\b`,
  String.raw`\b(?:was|were)(?:n't| not| never) (?:(?:actually|really|even|quite) )*boiling\b`,
  String.raw`\b(?:nunca|jamas|no|ni) (?:me |se |la |lo )?(?:llego|alcanzo|rompio|solto|empezo) (?:(?:nunca|siquiera|ni|bien) )*(?:a |el |al )?(?:hervir|hervor|punto de ebullicion)\b`,
  String.raw`\b(?:nunca|jamas) (?:la |lo )?hirvio\b|\bno (?:la |lo )?hirvio\b(?! (?:un|el|\d|dos|tres|bastante|mucho|lo suficiente|todo))|\bsin (?:que )?(?:llegar a |llegara a )hervir\b`,
  String.raw`끓(?:인|은) ?(?:게|것이|건|거) ?(?:는 ?)?아니|(?:전혀|아예|한 ?번도) ?(?:안|못) ?끓|끓지 ?(?:는 ?|도 ?|를 ?)?(?:않았|못했|않은 ?(?:채|상태|물)|않고 ?(?:데|미지|따뜻))|끓기 ?(?:직)?전에 ?(?:불을? ?)?(?:껐|꺼|멈|내렸|뺐)|(?<![가-힣]|팔팔 ?|\d ?분(?:도|간| ?동안)? ?|만큼(?:도|은)? ?)(?:안|못) ?끓(?:었|였)(?!던)`,
  String.raw`(?:從來|一直|根本|都|還|始終|完全)?(?<!有)(?:沒有?|冇|還未)(?:真的|真正|完全)?(?:(?:煮|燒)?(?:到)?(?:滾|沸騰|沸)|(?:煮|燒)開)(?!水|[了過]?\d)(?:過|起來)?`,
  String.raw`\b(?:chua|khong) (?:(?:bao gio|he|kip|that su|thuc su|duoc|co|lan nao|den) )*(?:soi|sui)\b(?! (?:du|lau|\d|mot|dung))`,
  String.raw`(?<![а-я])до кипени[яе] (?:[а-я]+ ){0,3}не (?:дошл|довел|довод|дотян|дожда)[а-я]*|(?<![а-я])не (?:дошл[аои]|дошел|довел[аи]?|довела) до кипени[яе]|(?<![а-я])(?:так и )?не (?:за|вс)кип(?:ел|ела|ело|ала|ятил[аи]?)(?![а-я])`,
].join("|"), "g");
/** Not told of this water: a condition, a wish, or a moment before it boiled. */
const NOT_TOLD = /(?:\b(?:if|until|till|before|when|once|unless|make sure|what happens)\b|\b(?:si|hasta que|antes de que|cuando|mientras)\b|(?:만약|혹시)|如果|要是|萬一|等到|\b(?:neu|den khi|truoc khi|khi nao|cho den)\b|(?<![а-я])(?:если|пока|когда|чтобы))[^,]{0,30}$/;
const ONLY_IF = /^[가-힣]{0,2}(?:면|으면)(?![가-힣])/;
/** It did boil after that. */
const THEN_BOILED = /(?:\b(?:then|later|after(?:wards| that)?|so i|again|finally|now)\b|\b(?:despues|luego|entonces|al final|por fin|otra vez)\b|그래서|그 ?다음|나중|다시|결국|後來|然後|再|最後|才|\b(?:sau do|roi|cuoi cung|lai)\b|(?<![а-я])(?:потом|затем|снова|наконец|после))[^.?!。？！]{0,30}(?:\bboil|\bherv|\bhirv|끓|滾|沸|煮|\bsoi\b|\bdun\b|кип)/;

/** "Do I need to boil it again?" is no water that boiled. */
const STILL_TO_DO = /끓(?:여야|일까|여도)|(?:要|需要|應該|该|該)[^,，。?？]{0,3}(?:再|重)|\b(?:need to|should|do i|do we|have to|must)\b|\b(?:debo|deberia|tengo que|hay que|necesito)\b|(?<![а-я])(?:надо|нужно|должн)|\b(?:co can|can phai|co phai|co nen|phai)\b/;
/** @param {string} f @param {number} end */
const boiledThen = (f, end) => { const rest = f.slice(end), m = THEN_BOILED.exec(rest); return !!m && !STILL_TO_DO.test(rest.slice(Math.max(0, m.index - 12), m.index + m[0].length + 4)); };
/** Where somebody says that the water never came to a boil. @param {string} f @returns {{ at: number, end: number } | null} */
export const neverBoiled = (f) => first(NEVER_BOILED, f, (at, end) => {
  const [front, back] = sentence(f, at, end);
  return !NOT_TOLD.test(front) && !ONLY_IF.test(back) && !boiledThen(f, end);
});

// ---- a generator in the house ------------------------------------------------------------------------------------

const INDOORS = new RegExp([
  String.raw`(?<!\bdoors? )\b(?:in(?:side)?(?: of)?|into) (?:the |my |our |an? )?(?:attached |open |closed )?(?:garage|basement|cellar|kitchen|living room|laundry room|hallway|bedroom|house)\b|\bindoors\b`,
  String.raw`\b(?:(?:a|para) )?(?:dentro|adentro) de(?:l| la| mi| el| nuestra)? ?(?:cochera|garaje|casa|cocina|sotano|sala)\b|\ben (?:la |el |mi |nuestra )?(?:cochera|garaje|sotano|cocina|sala|casa)\b`,
  String.raw`(?:차고|거실|지하실|부엌|주방|현관|집 ?안|실내)(?: ?안)?(?:에다가?|에서|에)`,
  String.raw`(?:車庫|屋|室|家|客廳|廚房|地下室)(?:裡面?|內|中)|(?:放|擺|搬|推)(?:到|在|進)?(?:了)?(?:車庫|室內|屋內|客廳|廚房|地下室)`,
  String.raw`\b(?:trong|vao) (?:nha xe|nha bep|nha|ga[- ]?ra|bep|tang ham|phong khach)\b`,
  String.raw`(?<![а-я]|двер[а-я]{1,3} )(?:в|внутри) (?:гараж[еа]?|дом[еа]|подвале?|комнате?|прихожей|помещении)(?![а-я])|(?<![а-я])на кухн[еию](?![а-я])`,
].join("|"), "g");
/** Asked, denied, planned, or said of another thing or another house. */
const NOT_PUT = /(?:\b(?:can (?:i|we|it|you)|could|should|may (?:i|we)|might|if|not|never|out of|instead of|before|wants?|going to|away from)\b|n't\b|\b(?:puedo|puede|podemos|podria|debo|si|no (?:la|lo|esta|se|tengo|puse)|nunca|sin|voy a|quier(?:o|en?)|queremos|queria|fuera|en vez)\b|(?:可以|能不能|能|如果|不要?|沒(?!電)有?|別|想|要不要)|\b(?:co the|co duoc|nen|neu|khong|dung|muon|dinh)\b|(?<![а-я])(?:можно|если|нужно|не|хо(?:чу|чет|тим|тят|тел[аи]?)|надо|нельзя|вместо)(?![а-я]))[^,]{0,34}$/;
const NOT_PUT_AFTER = /^(?:[^.?!,]{0,14}(?:도 ?(?:되|돼|괜찮)|면 ?(?:안 ?)?(?:되|돼|괜찮)|지 ?(?:는 ?|도 ?)?(?:않|마|말|못)|[가-힣]?ㄹ ?까|을까|놓을|둘까)|\S* ?말고|가? ?아니)/;
/** "차고에 뒀는데 문 열면 되나요?": it stands there already, and the question is about the door. */
const PUT_THERE = /^ ?(?:(?:틀어|켜) ?)?(?:[뒀놨](?!으면|다면)|놓았(?!으면|다면)|켰(?!으면|다면)|돌[렸리]고? ?(?:있)?는데)/;
/** "In the garage, may I?" It is only asked, unless the machine runs there now. */
const MAY_IT = /^[^.?!]{0,24}(?:\b(?:can|may|could|should) (?:i|we|it)\b|\b(?:se puede|puedo|podemos|podria)\b|可以|能不能|能[^,，。?!]{0,6}嗎|行嗎|\b(?:co )?duoc (?:khong|hong|ko)\b|(?<![а-я])(?:можно|разреша))/;
const RUNS_NOW = /\b(?:is|it's|been|was|have|we've|i've|running|ran)\b|\b(?:esta|estaba|tengo|tenemos|puse|pusimos|prendi|encendi|prendido|encendido|corriendo)\b|고 ?있|놨|놓았|뒀|돌렸|켰|[着著了]|現在|正在|已經|\b(?:dang|da|roi)\b|(?<![а-я])(?:работа|стоит|стоял|постав[и]л|включил|запустил|уже|сейчас)/;
/** It stands outside, or it is not the generator that stands there. */
const OUT_THERE = /\boutside\b|\boutdoors\b|\bafuera\b|\bpatio\b|\bbackyard\b|\byard\b|바깥|밖|마당|외부|베란다|外面|室外|戶外|屋外|院子|陽台|\bngoai\b|\bsan (?:sau|truoc)\b|снаружи|на улиц|во двор|\bfreezer\b|\bfridge\b|\bcar\b|\btruck\b|\bcongelador\b|\bnevera\b|\brefri|\bcarro\b|\bcoche\b|냉장고|냉동|冰箱|冷凍|冰櫃|\btu (?:lanh|dong)\b|\bxe hoi\b|холодильник|морозил|машин/;
const FROM_THERE = /\bfrom (?:the )?(?:outside|outdoors|yard|backyard|patio)\b|\bde(?:sde)? (?:afuera|el patio)\b|\bdel patio\b|(?:밖|마당|바깥)에서|[從从由](?:外面|室外|戶外|院子)|\btu (?:ngoai|san)\b(?: san| troi)?|(?<![а-я])со? (?:улицы|двора)/g;
/** The machine that runs, when nobody names it: "ran it in the garage with the door open". */
const RAN_IT = /\b(?:ran|run|running|start(?:ed)?) it\b[^.?!]{0,50}\b(?:door|window)s?\b|\b(?:l[oa]) (?:puse|prendi|encendi|tengo|deje|meti)\b[^.?!]{0,60}\b(?:puerta|ventana)s?\b[^.?!]{0,14}\babiert/;

/** Where somebody says that the generator is, or was, in the house. @param {string} f @param {boolean} named whether they named the generator @param {boolean} [measured] whether a distance was given too @returns {{ at: number, end: number } | null} */
export function indoors(f, named, measured = false) {
  if (!(named || RAN_IT.test(f))) return null;
  return first(INDOORS, f, (at, end) => {
    const [front, back] = sentence(f, at, end);
    // "No power, so ..." and "raining outside, so ..." describe the reason.
    // The subject of the placement must still be the machine, not the freezer.
    const clause = front.split(/[,，]|\bso\b|所以|\bnen\b/).at(-1) ?? "";
    // Where it came from is not where it stands, and 5000 W is no distance.
    const now = clause.replace(FROM_THERE, " ").replace(/\d[\d,.]* ?(?:k?w|watts?|hp|와트|킬로와트|瓦|вт|квт)(?![a-zа-я])/g, " "), direct = MACHINE.test(clause) && !OUT_THERE.test(now) && !/\d/.test(now);
    if ((measured || OUT_THERE.test(f)) && !direct) return false;
    if (/\ben (?:la |mi |nuestra )?casa\b/.test(f.slice(at, end)) && !direct) return false;
    // “The door is open” gives no evidence that the generator is already running.
    const placement = front + back.split(/[,，、]/)[0];
    return !NOT_PUT.test(direct ? clause : front) && !(NOT_PUT_AFTER.test(back) && !PUT_THERE.test(back)) && !(MAY_IT.test(back) && !RUNS_NOW.test(placement));
  });
}

// ---- how far, and where it was moved to --------------------------------------------------------------------------

const PLACE = String.raw`(?:(?:back|front|side|nearest|closest|kitchen|bedroom|dryer) )?(?:windows?|doors?|house|vents?|home)\b`;
/** So far from a window, a door or a vent, and the machine is not named. Only one thing on such a sheet is kept away from them. */
const APART = new RegExp([
  String.raw`\d ?(?:feet|foot|ft|meters?|metres?|m|yards?) (?:(?:away|back|out|or so) )?from (?:the |my |our |a |any )?${PLACE}`,
  // The first number is gone when the machine was moved, and the place still stands there.
  String.raw`\bfrom (?:the |my |our |a |any )?${PLACE}[^.?!\d]{0,40}\b(?:moved|pushed|dragged|pulled|now)\b[^.?!\d]{0,20}\d[\d.]* ?(?:feet|ft|meters?|m|yards?)\b`,
  String.raw`\b(?:de|desde) (?:la |las |mi |una |el )?(?:ventanas?|puertas?|casa)\b[^.?!\d]{0,40}\b(?:movi|puse|empuje|ahora|aleje|acerque)\b[^.?!\d]{0,20}\d[\d.]* ?(?:pies|metros?|m)\b`,
  String.raw`(?:окн|двер|дом)[а-я]*[^.?!\d]{0,30}(?:теперь|сейчас|передвину|придвину|отодвину)[^.?!\d]{0,20}\d[\d.]* ?(?:фут|метр|м)|(?:придвину|передвину|отодвину)[а-я]*[^.?!\d]{0,20}(?:окн|двер|дом)[а-я]*[^.?!\d]{0,20}\d[\d.]* ?(?:фут|метр|м)`,
  String.raw`\b(?:a|de|son) (?:unos |como )?\d[\d.]* ?(?:pies|metros?|m|yardas?) (?:(?:exactos|justos|mas o menos) )?(?:de|desde) (?:la |las |mi |una |el )?(?:(?:primera|unica) )?(?:ventanas?|puertas?|casa|rejilla|ventila)\b`,
  String.raw`(?:창문|창|현관문|뒷문|문|집|환기구|환풍구)(?:에서|이랑|하고|까지)[^.?!,]{0,10}\d[\d.]* ?(?:피트|미터|m|ft)`,
  String.raw`[離距](?:[^,，。.?!？！\d]{0,3})(?:窗戶?|(?:前|後|大)?門口?|房子|家|屋子?|通風口|排氣孔)(?:[^,，。.?!？！\d]{0,6}|,? ?[^,，。.?!？！\d]{0,4}[移搬推拉挪][^,，。.?!？！\d]{0,4})\d[\d.]* ?(?:英?[尺呎]|公尺|米|m|ft)`,
  String.raw`\bcach (?:[a-z]+ ){0,2}(?:nha|cua so|cua|lo thong gio)\b[^.?!,\d]{0,12}\d[\d.]* ?(?:feet|ft|m|met)\b|\d[\d.]* ?(?:feet|ft|m|met) (?:tinh )?(?:tu|cach) (?:cua so|cua|nha)\b`,
  String.raw`\d[\d.]* ?(?:футах|футов|фута|метрах|метров|метра|м) от (?:[а-я]+ )?(?:окн|двер|дом|вентил)|(?:футах|футов|метрах|метров)[^.?!]{0,30} к (?:[а-я]+ )?(?:окн|двер|дом)[^.?!]{0,20}\d`,
].join("|"));
/** What else stands so far from a window. */
const NOT_THE_MACHINE = /\b(?:car|truck|tree|bed|chair|couch|sofa|tv|heater|grill|bbq|fire|pool|dog|fence|flood|water|desk|walk(?:ed|er)?|fall|fell|wheelchair)\b|\b(?:carro|coche|arbol|cama|silla|sofa|parrilla|asador|fuego|perro|agua|camin\w+|cai)\b|자동차|나무|침대|의자|소파|난로|그릴|강아지|물이|걸어|車子|汽車|樹|床|椅|沙發|暖爐|烤肉|狗|水|走|\b(?:xe|cay|giuong|ghe|bep|cho|nuoc|di bo)\b|машин|дерев|кроват|стул|диван|мангал|костер|собак|вод[аыу]|прош/;
/** It is a car or a bed that stands there. @param {string} f */
export const otherThing = (f) => /\b(?:car|truck|bed|couch|sofa|tree)s?\b[^.?!]{0,24}\d|\b(?:carro|coche|cama|arbol)\b[^.?!]{0,24}\d|(?:자동차|침대|소파|나무)[^.?!]{0,24}\d|(?:車子|汽車|床|沙發|樹)[^。.?!]{0,16}\d|\b(?:xe hoi|giuong|cay)\b[^.?!]{0,24}\d|(?:машин|кроват|диван|дерев)[^.?!]{0,24}\d/.test(f);
/** @param {string} f */
export const awayFrom = (f) => APART.test(f) && !NOT_THE_MACHINE.test(f);

const MOVE = String.raw`(?:mov(?:ed|ing)|push(?:ed)?|dragg?(?:ed)?|pull(?:ed)?|roll(?:ed)?|shift(?:ed)?|put it|brought)`;
/** Between two distances: the machine went from the one to the other. What was moved by so much more is another thing. */
const MOVED_TO = new RegExp([
  String.raw`\b${MOVE}\b[^.?!;]{0,30}\bto(?: about| around)? $|\b(?:now|today)(?:,? (?:it'?s|it is|its|at|about|is|sits|stands|only|up))* $`,
  String.raw`\b(?:movi|movio|movimos|puse|pase|empuje|jale|recorri|aleje|acerque)\b[^.?!;]{0,30}\b(?:a|hasta)(?: unos| como)? $|\bahora(?: ya)?(?: (?:esta|queda|quedo|son))?(?: a)?(?: unos| como)? $`,
  String.raw`(?:지금은?|이제는?|현재) ?(?:약 ?|한 ?)?$|(?:옮|밀|당)[가-힣]{0,3} ?(?:지금은? ?|이제 ?)?$`,
  String.raw`(?:移|搬|推|拉|挪|改)[^,，。\d]{0,4}(?:到|至|成)[^,，。\d]{0,8}$|(?:現在|目前|如今)[^,，。\d]{0,6}$`,
  String.raw`\b(?:day|doi|dich|chuyen|keo|dem|nhich)\b[^.?!;\d]{0,24}\b(?:thanh|den|toi|con)(?: khoang)? $|\b(?:gio|bay gio|hien)(?: (?:thi|chi|con|la|cach|khoang|day ra xa))* $`,
  String.raw`(?<![а-я])(?:теперь|сейчас)(?: [а-я]+){0,3} $|(?:передвину|придвину|отодвину|перестави|перенес|сдвину|перетащи)[а-я]*[^.?!;\d]{0,24}(?<![а-я])(?:до|в|теперь)(?: [а-я]+)? $`,
].join("|"));
const MOVED_AFTER = /^ ?(?:거리)?(?:으로|로|에)(?:다가?)? ?(?:옮|밀|당)|^ ?(?:거리)?(?:에|로) ?(?:있|돼)/;
const BY_MORE = /\b(?:another|more|further|farther|closer by|by|mas|otros|adicional)\b|더|추가|再|又|多|\b(?:them|nua)\b|(?<![а-я])(?:еще|на)(?![а-я])/;
/** It was going to be moved, or it could be. Then it still stands where it stood. */
const NOT_MOVED = /\b(?:would|might|thinking|wanted|if|should|could|can|will|going to|plan|want|supposed|meant to|didn't|haven't|hasn't|not yet|tomorrow)\b|\b(?:si|puedo|podria|pienso|pensaba|pensando|hay que|queria|voy a|va a|iba a|quiero|deberia|debo|no (?:la|lo) (?:he|moví|movi)|todavia no|manana)\b|려고|려는|예정|계획|만약|면 |아직|못 ?옮|안 ?옮|옮길|옮기(?:면|자|고 ?싶)|까 ?(?:해|하|요|싶|생각|\?)|내일|要移|要搬|考慮|想|打算|說好|準備|應該|如果|還沒|沒(?:有)?(?:動|移|搬)|能不能|可以|明天|\b(?:se|dinh|tinh|muon|neu|chua|nen|mai)\b|(?<![а-я])(?:бы(?![а-я])|если|собира|дума[а-я]+ |хо[тч]|планир|надо|нужно|можно|не (?:передвин|отодвин|перенес)|пока не|завтра|перестав(?:лю|им))/;
/** Somebody else's machine. */
const ANOTHERS = /neighbo|\btheirs?\b|\bhis\b|\bhers?\b|next door|vecin|\bsuyo|이웃|옆집|앞집|윗집|鄰居|隔壁|他們|人家|hang xom|ben canh|сосед|(?<![а-я])(?:их|его|свой)(?![а-я])/;
/** Where it stood before. */
const AT_FIRST = /\b(?:was|used to|originally|at first|first|before)\b|\b(?:estaba|antes|al principio|originalmente)\b|처음|원래|전에는|있던|였는데|있었|本來|原本|原來|一開始|之前|\b(?:luc dau|ban dau|truoc)\b|(?<![а-я])(?:стоял|был|сначала|раньше|изначально)/, DRAGGED = /\b(?:moved|pushed|dragged|pulled|rolled|shifted|brought)\b|\b(?:movi|movio|movimos|empuje|jale|recorri|aleje|acerque|pase)\b|옮|밀었|당겼|[移搬推拉挪]|\b(?:day|doi|dich|chuyen|keo|nhich)\b|передвину|придвину|отодвину|перестави|перенес|сдвину|перетащи/;
/** Whether a distance was only the one before the machine was moved. @param {string} between folded text from the first number to the second @param {string} after what stands behind the second */
const movedTo = (between, after) => between.length < 70 && (MOVED_TO.test(between) || MOVED_AFTER.test(after)) && !BY_MORE.test(between) && !BY_MORE.test(after.slice(0, 12));

const DISTANCE = /(?<![\d.])\d+(?:\.\d+)? ?(?:feet|foot|ft|met(?:er|re)?s?|metros?|yards?|yardas?|pies|m|футах|футов|фута|метрах|метров|метра|м|피트|미터|英?[呎尺]|公尺|米)(?![a-zа-я])/g;
/** The second destination is for another object, or the move was undone.
 * @param {string} f original folded text */
export function previousPlace(f) {
  const distances = [...f.matchAll(DISTANCE)];
  if (distances.length !== 2 || !MACHINE.test(f)) return false;
  const [a, b] = distances, between = f.slice(a.index + a[0].length, b.index), after = f.slice(b.index + b[0].length);
  const carried = /\b(?:mov(?:ed|ing)|pushed|rolled|dragged|pulled|took|put|brought) (?:the |our |a |my )?(?:car|truck|grill|chair|fuel can|gas can|cord|table|bike|barbecue)\b|\b(?:movi|movimos|lleve|puse|empuje) (?:el |la |mi )?(?:carro|coche|auto|parrilla|mesa|cable)\b|(?:자동차|차|기름통|연료통|그릴|화로|의자|책상|전선)(?:는|가|를|은|이|을) ?$|(?:車子?|汽車|汽油桶|烤架|烤爐|椅子|桌子|電線)[^,，。;]{0,5}[移搬拉推挪]|\b(?:doi|day|chuyen|dem|keo) (?:cai )?(?:xe|lo nuong|binh xang|ghe|ban)\b|(?:передвин|убра|отодвин|перестав|перенес)[а-я]* (?:машин|грил|мангал|канистр|стол|стул|провод)/;
  const undone = /\b(?:put|moved|brought|took|rolled|pushed|carried|pulled) (?:it |the generator )?back\b|\b(?:returned|went back) (?:it )?to (?:its |the )?(?:old|original|first) (?:place|spot)|\b(?:volvimos a poner|devolv[io]|regresamos|puse de nuevo)\b|다시 ?(?:제자리|원래|처음)|도로 ?(?:가져|옮|뒀|놨)|(?:搬|移|放|推|挪)回(?:去|來|原)|\b(?:dua|doi|dem|chuyen|keo) (?:no )?(?:ve|lai) (?:cho|vi tri) cu\b|вернул[аи]? (?:его )?(?:назад|обратно)|поставил[аи]? (?:его )?обратно/;
  return carried.test(between) || (undone.test(after) && !IN_DOUBT.test(after) && !NOT_MOVED.test(after));
}
/** The generator, by its names. */
const MACHINE = /generator|\bplanta de luz|generador|발전기|發電機|may (?:phat|no)|генератор/;

// The two measurements must have the same reference point. The second can leave it
// implicit, as in "from the door, then we moved it to 26 feet". Require a completed
// action between them, not just a change of tense or a word like "now".
const REFERENCE = new RegExp([
  String.raw`\b(?:(?:front|back|side|bedroom|kitchen|nearest|other|another) )?(?:doors?|windows?|vents?|house|home|garage)\b`,
  String.raw`\b(?:puertas?|ventanas?|casa|rejilla|garaje)(?: (?:delantera|trasera|principal))?\b`,
  String.raw`(?:현관문|뒷문|앞문|창문|창|문|집|환기구|환풍구)|窗戶?|[前後大]?門|房子|屋子?|通風口|排氣孔`,
  String.raw`\bcua (?:so|ra vao)\b|\b(?:nha|cua|lo thong gio)\b|(?<![а-я])(?:окн|двер|дом|вентил)[а-я]*`,
].join("|"), "g");
const DONE = /^(?:(?:and |then |and then )?(?:(?:we|i|he|she) )?(?:moved|pushed|pulled|rolled|dragged|shifted) (?:it |the generator )?to|(?:luego )?(?:l[oa] )?(?:movi|movimos|empuje|aleje|acerque) (?:a|hasta)|(?:後來|現在|然後)?(?:我|我們)?(?:把它)?[移搬推拉挪]了?(?:到|至)|(?:gio |bay gio )?(?:(?:toi|chung toi) )?(?:doi|day|dich|chuyen|keo) (?:ra )?(?:thanh|den|toi)|(?:я |мы )?(?:передвинул|переставил|отодвинул|перенес)[аи]? (?:до|в))$/;
const IN_DOUBT = /\b(?:never|not|no|imagined|dreamed|dreamt|pretended|joked|tried|trying|try|planned|planning|wish|failed|couldn't|didn't|nunca|intente|intento|quise|quiso|khong|thu|chua)\b|실패|않|안 ?(?:옮|밀)|못|시도|試|不|未|沒|(?<![а-я])(?:не|никогда|пытал[а-я]*|хотел[а-я]*)(?![а-я])/;
/** @param {string} f @param {{ at: number, end: number }[]} distances */
export function confirmedMove(f, distances) {
  if (distances.length !== 2 || NOT_MOVED.test(f) || IN_DOUBT.test(f) || ANOTHERS.test(f)) return false;
  const [a, b] = distances, refs = [...f.matchAll(REFERENCE)];
  if (!refs.length || refs.length > 2 || refs.some((r) => r[0] !== refs[0][0])) return false;
  const gap = f.slice(a.end, b.at).replace(REFERENCE, "").replace(/^ *(?:(?:away )?from|de|desde|от) (?:the |la |el |a |my |mi )?/, "").replace(/^[\s,;.，。]+|[\s,;]+$/g, "");
  const tail = f.slice(b.end).replace(REFERENCE, "").trim();
  if (/^(?:에서|에)? ?(?:있었는데|였는데|떨어져 있다가)?[, ]*(?:지금은? ?|이제는? ?)?(?:에서)?$/.test(gap)
    && /^(?:으로|로) ?(?:옮겼|밀었|당겼)(?:어요|습니다|다|음)?[.!]?$/.test(tail)) return true;
  return DONE.test(gap) && /^(?:(?:away )?(?:from|de|desde)(?: (?:the|la|el|a|my|mi))? ?|了)?[.。!！]*$/.test(tail);
}

/** "It was at 25 feet, then we moved it to 12": only where it stands now is left. @param {string} raw @param {string} f the same text folded, letter for letter */
export function afterMoving(raw, f) {
  if (!(MACHINE.test(f) || awayFrom(f))) return raw;
  const all = [...f.matchAll(DISTANCE)].map((m) => ({ at: m.index, end: m.index + m[0].length })), size = (/** @type {{ at: number, end: number }} */ a) => { const t = f.slice(a.at, a.end); return parseFloat(t) * (/f|pie|피트|呎|尺$|фут/.test(t) && !/公尺/.test(t) ? 1 : /yard/.test(t) ? 3 : 3.28); };
  // The nearer one is always the safe one to keep. The farther one only when they say that it was moved there.
  // Keeping both numbers lets the distance check see the nearer one.
  if (previousPlace(f)) return raw;
  const old = all.filter((a, i) => { const b = all[i + 1]; if (!b) return false; const gap = f.slice(a.end, b.at), after = f.slice(b.end, b.end + 14); return movedTo(gap, after) && (size(b) < size(a) || (!NOT_MOVED.test(f) && !ANOTHERS.test(f) && !otherThing(gap) && (DRAGGED.test(gap + after) || AT_FIRST.test(f.slice(0, b.at))))); });
  let out = raw; for (const a of old.reverse()) out = out.slice(0, a.at) + out.slice(a.end);
  return out;
}

// ---- insulin that nobody named -----------------------------------------------------------------------------------

/** One of something lay for days in a warm room, and somebody read the thermometer: a pen or a vial, and no meal. */
export const LEFT_FOR_DAYS = /\b(?:one|a|the|my) (?:pen|vial|cartridge)\b|\b(?:un|una|la|mi) (?:pluma|ampolla|frasco)\b|펜|바이알|[一1兩2]支|支筆|\b(?:but|lo) (?:tiem|thuoc)\b|(?<![а-я])(?:ручк|флакон|ампул|картридж)/;
