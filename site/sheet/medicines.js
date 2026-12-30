// Brand names people type and the medicine inside, so a question about a brand finds the line that names the medicine.
// United States brands. A brand with two medicines lists both, and a "+" at the end says that there is more in the box than we list.
// Nothing here says what a medicine does or who may take it.

const LATIN = `advil ibuprofen, motrin ibuprofen, nurofen ibuprofen, aleve naproxen, naprosyn naproxen, anaprox naproxen, bayer aspirin, ecotrin aspirin, bufferin aspirin, excedrin acetaminophen+aspirin,
tylenol acetaminophen, paracetamol acetaminophen, panadol acetaminophen, efferalgan acetaminophen, nyquil acetaminophen+, dayquil acetaminophen+, theraflu acetaminophen+, percocet oxycodone+acetaminophen, vicodin hydrocodone+acetaminophen, norco hydrocodone+acetaminophen, oxycontin oxycodone, ultram tramadol,
celebrex celecoxib, mobic meloxicam, voltaren diclofenac, toradol ketorolac, lasix furosemide, bumex bumetanide, aldactone spironolactone, lopressor metoprolol, toprol metoprolol, coreg carvedilol, zestril lisinopril, prinivil lisinopril, cozaar losartan, diovan valsartan, entresto sacubitril+valsartan, norvasc amlodipine,
lipitor atorvastatin, crestor rosuvastatin, zocor simvastatin, pravachol pravastatin, coumadin warfarin, eliquis apixaban, xarelto rivaroxaban, plavix clopidogrel, glucophage metformin, jardiance empagliflozin, farxiga dapagliflozin, januvia sitagliptin, ozempic semaglutide, lantus insulin, humalog insulin, novolog insulin,
prilosec omeprazole, nexium esomeprazole, pepcid famotidine, protonix pantoprazole, synthroid levothyroxine, ventolin albuterol, proventil albuterol, singulair montelukast, benadryl diphenhydramine, zyrtec cetirizine, claritin loratadine, allegra fexofenadine, mucinex guaifenesin, sudafed pseudoephedrine,
neurontin gabapentin, zoloft sertraline, prozac fluoxetine, lexapro escitalopram, xanax alprazolam, ambien zolpidem, amoxil amoxicillin, augmentin amoxicillin+clavulanate, zithromax azithromycin, keflex cephalexin, cipro ciprofloxacin, colace docusate, zofran ondansetron, imodium loperamide`;

const OTHER = `인슐린 胰島素 胰岛素 инсулин=insulin, 이부프로펜 애드빌 모트린 布洛芬 ибупрофен нурофен адвил мотрин=ibuprofen, 나프록센 알리브 萘普生 напроксен алеве=naproxen, 아스피린 阿司匹林 阿斯匹靈 阿士匹靈 аспирин=aspirin,
타이레놀 아세트아미노펜 파라세타몰 泰諾 泰诺 普拿疼 乙醯胺酚 對乙醯氨基酚 对乙酰氨基酚 撲熱息痛 扑热息痛 тайленол парацетамол панадол ацетаминофен=acetaminophen,
푸로세미드 퓨로세미드 라식스 呋塞米 速尿 來適泄 фуросемид лазикс=furosemide, 메토프롤롤 美托洛爾 美托洛尔 метопролол=metoprolol, 리시노프릴 賴諾普利 赖诺普利 лизиноприл=lisinopril, 아토르바스타틴 리피토 阿托伐他汀 立普妥 аторвастатин липитор=atorvastatin,
와파린 華法林 华法林 варфарин=warfarin, 메트포르민 二甲雙胍 二甲双胍 метформин=metformin, 오메프라졸 奧美拉唑 奥美拉唑 омепразол=omeprazole, 암로디핀 氨氯地平 амлодипин=amlodipine`;

/** @type {Map<string, string[]>} */
const NAMES = new Map(LATIN.split(/,\s+/).map((entry) => { const [brand, inside] = entry.split(" "); return [brand, inside.split("+").filter(Boolean)]; }));
export const BRANDS = new Map(NAMES);
/** Boxes with more in them than the medicines we list for them. */
export const MORE_INSIDE = new Set(LATIN.split(/,\s+/).filter((entry) => entry.endsWith("+")).map((entry) => entry.split(" ")[0]));
for (const [brand, inside] of BRANDS) if (brand.includes("ph")) NAMES.set(brand.replace(/ph/g, "f"), inside); // glucofage
// The medicines themselves, also in Spanish: furosemida, ibuprofeno, acetaminofén.
for (const name of new Set([...NAMES.values()].flat())) for (const end of ["", "o", "a", "e"]) NAMES.set(name.replace(/e$/, "") + end, [name]).set(name.replace(/e$/, "").replace(/ph/g, "f") + end, [name]);
for (const name of [...new Set([...NAMES.values()].flat())]) NAMES.set(name, [name]);
/** @type {[string, string][]} */
const SCRIPTS = OTHER.split(/,\s+/).flatMap((entry) => { const [words, name] = entry.split("="); return words.split(" ").map((word) => /** @type {[string, string]} */ ([word, name])); });

/** How many letters are wrong, missing or extra; more than `most` is most + 1. @param {string} a @param {string} b @param {number} most */
function slips(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    if (Math.min(...next) > most) return most + 1;
    row = next;
  }
  return row[b.length];
}
const close = (/** @type {string} */ a, /** @type {string} */ b) => slips(a, b, 1) <= 1;
/** Names long enough to be known when they are spelled by ear, as single letters: 푸 is ㅍ and ㅜ. A syllable holds two or three letters, so more of them may slip. */
const BY_EAR = SCRIPTS.map(([word, name]) => ({ word, name, letters: word.normalize("NFD") })).filter(({ word, letters }) => /[가-힣а-я]/.test(word) && letters.length > 7);

/** The medicines named in a text, each with its place. @param {string} folded lower case, without accents @returns {{ at: number, end: number, names: string[] }[]} */
export function medicinesAt(folded) {
  const found = SCRIPTS.flatMap(([word, name]) => { const at = folded.indexOf(word); return at < 0 ? [] : [{ at, end: at + word.length, names: [name] }]; });
  for (const { 0: typed, index: at } of folded.matchAll(/[a-z]{5,}|[가-힣]{3,}|[а-я]{7,}/g)) {
    if (/[a-z]/.test(typed)) {
      const word = NAMES.has(typed) ? typed : typed.replace(/ph/g, "f");
      const names = NAMES.get(word) ?? (word.length > 6 ? [...NAMES].find(([name]) => name[0] === word[0] && close(name, word))?.[1] : undefined);
      if (names) found.push({ at, end: at + typed.length, names });
    } else if (!found.some((one) => one.at < at + typed.length && one.end > at)) {
      // What follows the name is grammar: 푸로세마이드를, метапролола.
      const korean = /[가-힣]/.test(typed);
      const ear = BY_EAR.find(({ word, letters }) => korean === /[가-힣]/.test(word) && [-1, 0, 1, 2].some((more) => {
        const length = word.length + more, heard = typed.slice(0, length).normalize("NFD"), most = Math.floor(Math.max(letters.length, heard.length) / (korean ? 4 : 6));
        return length <= typed.length && slips(letters, heard, most) <= most;
      }));
      if (ear) found.push({ at, end: at + Math.min(typed.length, ear.word.length + 1), names: [ear.name] });
    }
  }
  return found;
}

/** The medicines named in a text, by their generic names. @param {string} folded lower case, without accents @returns {string[]} */
export const medicinesIn = (folded) => [...new Set(medicinesAt(folded).flatMap(({ names }) => names))];

const plain = (/** @type {string} */ word) => word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * What a person called a medicine, next to its generic name, when the two do not look alike: Advil and ibuprofen,
 * 애드빌 and ibuprofen. The line on the paper has only the second.
 * @param {string} text as typed @returns {{ said: string, name: string }[]}
 */
export function otherNames(text) {
  const out = SCRIPTS.flatMap(([word, name]) => { const at = text.toLowerCase().indexOf(word); return at < 0 ? [] : [{ said: text.slice(at, at + word.length), name }]; });
  for (const said of text.match(/[\p{Script=Latin}\p{M}]{5,}/gu) ?? []) {
    const word = plain(said);
    // "ibuprofeno" and "ibuprofin" are ibuprofen to anyone who reads the line. A box with two medicines is both of them together.
    const inside = medicinesIn(word);
    if (inside.length && !inside.some((name) => word.startsWith(name.slice(0, 5)) || close(name, word))) out.push({ said, name: [...inside, ...(MORE_INSIDE.has(word) ? ["…"] : [])].join(" + ") });
  }
  return out.filter(({ name }, i) => out.findIndex((one) => one.name === name) === i);
}
