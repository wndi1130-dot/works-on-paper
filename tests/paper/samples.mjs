// The three things these tests print, with real codes. The key is made for the test and thrown away.
import { readFile } from "node:fs/promises";
import { press, pressSlip, unpack } from "../../site/ink/ink.js";
import { makeKey, sealer } from "../../site/ink/seal.js";
import { readSheet } from "../../site/sheet/sheet.js";
import { layOut } from "../../tools/print.mjs";

export const LANGS = ["en", "ko", "es", "zh", "vi", "ru"];
export const PERSON = "Han-jun Park";
const HOME = "https://works-on-paper.vercel.app";
const json = async (name) => JSON.parse(await readFile(new URL(`../../samples/${name}.json`, import.meta.url), "utf8"));

export async function samples() {
  const seal = await sealer((await makeKey()).seed);
  const sheet = async (name, person) => {
    const network = await json(`${name}.network`);
    const ink = await press(network, { name, seal, home: HOME });
    const { keyId } = (await unpack(ink.url)).seal;
    const slip = person ? { person, code: (await pressSlip(person, ink.digest, { home: HOME })).code } : null;
    return layOut({ sheet: readSheet(network), ink, slip, keyId });
  };
  const network = await json("little_oven_pizza.network"), copies = await json("little_oven_pizza.copies");
  const ink = await press(network, { name: "little_oven_pizza", copies, home: HOME });
  return { takeHome: await sheet("take_home_sheet", PERSON), storm: await sheet("storm_sheet"), pizza: await layOut({ network, copies, ink }) };
}
export const inLang = (job, lang) => ({ ...job, options: { ...job.options, lang } });
