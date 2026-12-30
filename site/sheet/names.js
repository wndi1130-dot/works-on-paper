// Names that hold a number and count nothing: 7UP, three-bean soup, tres leches, 四神湯, 두유, ba rọi.
// "두유 190ml" is one carton of soy milk and not two of 190. A number inside of such a name is none.
// Folded text: no accents, е for ё, traditional characters.

const NUMBER = "(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|\\d{1,2})";

/** Words that say how much: with one of them in it, what stands in quotation marks is no name. */
const MEASURED = "[^»”\"」]*?(?:lit(?:er|re|ro)|cup|glass|bottle|ounce|\\boz\\b|\\bm[gl]\\b|hour|minute|\\bday|week|month|pound|kilo|feet|foot|degree|vaso|taza|botella|onza|hora|minuto|\\bdia|semana|libra|pies|grado|times|veces|리터|밀리|잔|컵|병|시간|분|일|주|파운드|킬로|도|升|毫|公|杯|瓶|小時|分|天|週|磅|度|tieng|gio|phut|ngay|tuan|\\bly\\b|chai|\\bdo\\b|литр|стакан|чаш|круж|бутыл|час|минут|день|дн[яе]|недел|фунт|кило|градус|фут|метр|раз|\\bbowl|\\bcans?\\b|\\bmugs?\\b|\\bpacks?\\b|serving|\\bplates?\\b|slice|\\bpiece|\\bbox|\\bbags?\\b|carton|\\bjugs?\\b|helping|portion|\\bplatos?\\b|tazon|\\blatas?\\b|paquete|porcion|\\bjarras?\\b|\\bcajas?\\b|\\bbolsas?\\b|rebanada|pedazo|그릇|캔|봉지|팩|접시|공기|조각|모금|통|개|碗|罐|包|盒|份|片|塊|壺|個|\\b(?:bat|chen|lon|goi|hop|phan|mieng|binh)\\b|тарел|миск|банк|пачк|порци|кус[ок]|коробк|штук)";
/** A number alone in quotation marks is said with a raised voice. It is no name. */
const ALONE = "\\s*(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|한|두|세|네|하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉|열|[一二兩两三四五六七八九十]+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi|один|одна|одну|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять)\\s*";
/** @type {RegExp[]} English, Spanish, Korean, Chinese, Vietnamese, Russian */
const NAMES = [
  new RegExp(String.raw`(?<![a-z\d.])(?:(?:7|seven)[- ]?up\b|(?:7|seven)[- ]eleven\b|(?:four|4) (?:loko|roses|seasons)\b|three olives|ten ren|(?:three|3)[- ]cup chicken|triple sec|50 ?[/-] ?50\b|five alive|heinz 57|57 sauce|${NUMBER}[- ]hour energy|(?:three|3) musketeers|100 grand|five guys|six flags|${NUMBER}[- ](?:bean|layer|cheese|grain|spice|alarm|seed|nut|berry|meat|herb|way|star|treasure|corner)(?= (?:[a-z]+ )?(?:ravioli|tortellini|duck|coffee|soup|salad|chil[il]i|stew|dip|cake|pizza|mac|sauce|lasagna|bread|toast|bagel|cereal|mix|blend|powder|pork|chicken|beef|tea|smoothie|dish|burrito|taco|melt)\b)|${NUMBER}[- ](?:egg|patty|dish|bite)(?= [a-z])|twice[- ](?:baked|cooked|fried)|(?:double|triple|quadruple)[- ]?(?:shots?|double|cheese|cheeseburgers?|bacon|burgers?|hamburgers?|decker|stack|patty|chocolate|fudge|berry|smoked|fried|cooked|strained|toasted|quarter pounders?|whoppers?|espressos?)\b|\d{1,2} ?(?:%|percent) (?:less|lower|reduced) (?:sodium|salt|sugar|fat)\b|100 ?(?:%|percent) (?=[a-z]))`, "g"),
  /(?<![a-z\d.])(?:(?:7|siete)[- ]?up\b|siete (?:mares|caldos|sopas|granos|semillas|potencias|hierbas)\b|(?:tres|3) (?:leches|marias|carnes)\b|(?:dos|tres|cuatro|cinco|[2-5]) (?:quesos|especias|cereales|granos|chiles)\b|mil (?:islas|hojas)\b|milhojas\b|siete azahares\b|(?:dos|tres) equis\b|cuatro rosas\b|dos por uno\b|(?:hamburguesas?|espresso|expreso|cafe|carne|queso|burger) dobles?\b|dobles? (?:crema|carne|queso|hamburguesas?|expreso|espresso)\b|100 ?% (?=natural|jugo|de |puro|arabica|integral)|\d{1,2} ?% (?:menos|reducid[oa] en) (?:de )?(?:sodio|sal|grasa|azucar)\b)/g,
  /(?<![가-힣\d])(?:두 ?번 (?=우[린려]|볶|구운|튀)|삼채|세븐(?:업|일레븐)|(?:17|십칠|16|십육)차|두(?:유|부|통(?! ?(?:이나|정도|쯤|을|를|은|도|만|째)? ?(?:다 |전부 |싹 )?(?:마[시셨]|먹|비[우웠]|드[시셨]|들이|해치))|근(?=거|대)|드러기|릅|리안|루치기|반장|고 |면 |었|셨|지 )|스무디|(?:둘|셋|넷)이서|사위|구내|네네|네(?= ?\d)|네(?:요|용|여)(?![가-힣])|네(?:스티|스퀵|스카페|이버)|네모(?=나|난|진| )|반(?:찬|드시|대(?! ?접)|면(?!만)|갑|응|바지|복|려|장|납|죽|숙|말|팔|품|도체|창고|지하|신욕)|육회|비타 ?500|육개장|\d+번가|세작|세(?:트|상|계|게 |수|척|제|탁|균|로 |면대|워|일(?! ?동안))|석류|넉넉|열(?:무|빙어|심|대야)|100 ?% ?(?=[가-힣]))/g,
  /(?:七喜|小七|7-11|五十[嵐岚]|50[嵐岚]|(?:二十|廿|24)四?味|二十四味|(?:二十一|21)世[紀纪]|十八(?=[銅铜豆])|石二[鍋锅]|一[條条]根|每朝|八(?:仙|珍|[寶宝](?!杯|瓶|碗))|四(?:[神物果](?=[湯汤])|喜|季豆|季春|川)|三(?:仙|[寶宝](?=[湯汤飯饭])|明治|文[魚鱼]|杯(?:[雞鸡]|中卷|小卷|杏鮑|杏鲍|豆腐|[魷鱿]|松阪)|層肉|层肉|色蛋|合一)|二(?:合一|[鍋锅]頭)|五(?:花(?=[肉茶])|香|更[腸肠]|[穀谷]|仁|味)|六(?:合粉|堡|神)|七味|九(?:層|层|品)|十(?:全|[穀谷]|[錦锦])|百(?:香果?|[頁页]|果|事可|元便|葉|叶|合)|千(?:層|层|島|岛)|[萬万](?:巒|丹)|一(?:番搾|[蘭兰]拉|[風风]堂|品[鍋锅]|夜干|口酥)|零(?:卡|食|嘴|脂|糖|熱量|热量|錢|钱|件|售|負擔|负担)|0 ?(?:卡|糖|脂)|[一二三四五六七八九]分(?=糖|甜|冰|[飽饱]|熟|滿)|半(?=糖|冰|熟|筋|天然|成品|甜|[雞鸡])|筋半肉|[雙双](?=倍[濃浓]|[層层]|皮)|(?:100 ?%|百分(?:之)?百)(?=\S*(?:汁|奶|茶)))/g,
  /(?<![a-z\d.])(?:(?:7|bay)[- ]?up\b|bia (?:333|ba ba ba)\b|ba (?:ma|ngoai|noi)\b|che ba ba\b|ba (?:mau(?! (?:nha|cua))|roi|chi(?! em)|khia|te)\b|(?:hai|ba|2|3) lop\b|(?:ba|hai|2|3) ?(?:trong|in) ?(?:mot|1)\b|(?:ba|3) mien\b|mi (?:hai|2) (?:con )?tom\b|(?:ba|bay|nam|\d{1,2}) phan duong\b|\d{1,3} ?% duong\b|pho (?:tai )?chin\b|hai san\b|sau rieng\b|(?:bo|ca|de) (?:bay|7) mon\b|(?:bay|7) mon (?=bo|ca|de)|pizza (?:bon|4) mua\b|(?:nam|ngu|5) (?:vi huong|loai hat)\b|(?:canh|lau|sup|chao|xao) nam(?= ?(?:$|[.,;?!]|(?:co|\d|kho|xao|rom|huong)))|nam (?:xao|kho|rom|huong|dong co|kim cham|bao ngu|meo|nuong|chien)\b|com tam\b|tam (?=(?:bi|suon) )|(?:trung|nuoc|dua|rac|cham|giam|bot) muoi(?! (?:ly|chen|lan|phut|gio|ngay|tieng|goi|mieng|vien|lat|cai|chai|lon|hop|bat|to|coc))|muoi (?=loang|bien|tieu|vung|me|tom|ot|hat|hong)|(?:chuoi|xoai|du du|mit|trai cay|ca chua|sau rieng) chin(?! (?:muoi|tram|ngan|lang|chen|ly|bat|mieng|to|phan|trai|cai|qua))|100 ?%)/g,
  /(?<![а-я\d.])(?:ессентук[а-я]*[- ]?(?:№ ?|номер )?(?:4|17|20|четыре|семнадцать|двадцать)|(?:сем[иь]|пят[иь]|девят[иь]|восьми|восемь|7|5|8|9) (?:трав|злаков|овощей|круп)|(?:три|3) в (?:одном|1)|тысяч[аи] островов|на (?:два|один) укус|(?:четыре|4|три|3|пять|5) сыра|(?:четырех|трех|пяти) сыров|двойн[а-я]+ (?=чизб|гамб|бург|эспр|кофе|сыр)|тройн[а-я]+ (?=ух|чизб|бург|эспр)|сорок пятк[а-я]*|100 ?% (?=[а-я]))/g,
  // A number in quotation marks, with nothing it counts: «Три корки», "Seven Crown".
  new RegExp(String.raw`(?:«(?!${MEASURED}[^»]*»|${ALONE}»)[^»\d]{2,24}»|“(?!${MEASURED}[^”]*”|${ALONE}”)[^”\d.?!]{2,24}”|"(?!${MEASURED}[^"]*"|${ALONE}")[^"\d.?!]{2,24}"(?![a-z])|「(?!${MEASURED}[^」]*」|${ALONE}」)[^」\d]{2,12}」)`, "g"),
];
/** With its tones Vietnamese says it plainly: "ba rọi" is pork, "ba rồi" is three of them by now. */
const TONED = /ba (?:rọi|chỉ|khía|màu|tê|má|ngoại|nội)|bà ba|lớp|trong|miền|tôm|đường|chín|(?:bảy|7) món|(?:bốn|4) mùa|loại hạt|vị hương|bảy ?up|hải sản|sầu riêng|nấm|tấm|muối|^[ -~]*$/;

/** @type {{ f: string, at: [number, number][] }[]} the last few texts: every number in them asks */
const seen = [];
/** Where straight quotation marks open and close. They look the same on both sides, so the first goes with the second and the third with the fourth. One right behind a number, with none open, is an inch. @param {string} f @returns {[number, number][]} */
function pairs(f) {
  const all = /** @type {[number, number][]} */ ([]);
  let open = -1;
  for (let i = f.indexOf('"'); i >= 0; i = f.indexOf('"', i + 1)) if (open >= 0) { all.push([open, i + 1]); open = -1; } else if (!/\d/.test(f[i - 1] ?? "")) open = i;
  return all;
}
const SAYS_HOW_MUCH = new RegExp(`\\d|^${MEASURED}|^${ALONE}$`);
/** Quotation marks around an amount are only a raised voice, or somebody's own words: I ate "three bowls". Without them it reads like any other. @param {string} raw @param {(text: string) => string} fold */
export function unquoted(raw, fold) {
  const drop = [...pairs(raw), ...[...raw.matchAll(/“[^”]{1,80}”|«[^»]{1,80}»|「[^」]{1,60}」|『[^』]{1,60}』/g)].map((m) => /** @type {[number, number]} */ ([m.index, m.index + m[0].length]))].filter(([from, to]) => SAYS_HOW_MUCH.test(fold(raw.slice(from + 1, to - 1)))).flatMap(([from, to]) => [from, to - 1]);
  return drop.length ? raw.split("").filter((_, i) => !drop.includes(i)).join("") : raw;
}
/** Where such names stand. @param {string} f folded @param {string} raw the same with its accents @returns {[number, number][]} */
export function namesIn(f, raw) {
  const known = seen.find((s) => s.f === f);
  if (known) return known.at;
  const straight = pairs(f), at = NAMES.flatMap((names, i) => [...f.matchAll(names)].filter((m) => (i !== 4 || TONED.test(raw.slice(m.index, m.index + m[0].length))) && (m[0][0] !== '"' || straight.some(([from]) => from === m.index))).map((m) => /** @type {[number, number]} */ ([m.index, m.index + m[0].length])));
  seen.unshift({ f, at }); seen.length = Math.min(seen.length, 6);
  return at;
}
/** Does a name reach over this place? @param {string} f @param {string} raw @param {number} at */
export const inName = (f, raw, at) => namesIn(f, raw).some(([from, to]) => at >= from && at < to);
