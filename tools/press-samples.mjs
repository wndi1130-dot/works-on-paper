// Presses the three things on the fridge door and writes everything the site needs from them.
//   node tools/press-samples.mjs                                     for the published addresses, into site/samples/
//   node tools/press-samples.mjs --home http://localhost:8787 --ward http://127.0.0.1:8788 --out .dev/site
//   --no-pictures   only the codes, without starting a browser
//   --redraw        only the pictures, from the codes that samples.json already holds: no key is read, no address changes
//
// The two issuers sign with keys kept in .keys/, which is never published. Missing keys are made.
// The restaurant's magnet is not signed: it is somebody else's public network, pressed as it is.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { makeCode } from "../site/ink/code.js";
import { press, pressSlip, unpack } from "../site/ink/ink.js";
import { fromText } from "../site/ink/text.js";
import { hex, keyId, makeKey, sealer } from "../site/ink/seal.js";
import { readSheet } from "../site/sheet/sheet.js";
import { asksOf, firstTicks, printed } from "../site/any/asks.js";
import * as places from "../site/config.js";

const ROOT = resolve(fileURLToPath(new URL("../", import.meta.url)));
const option = (name, fallback) => { const at = process.argv.indexOf(`--${name}`); return at > 0 ? process.argv[at + 1] : fallback; };
const home = option("home", places.HOME), ward = option("ward", places.WARD);
const siteDir = resolve(ROOT, option("out", "site")), out = join(siteDir, "samples");
const PATIENT = "Han-jun Park";

const redraw = process.argv.includes("--redraw");

const json = async (file) => JSON.parse(await readFile(join(ROOT, file), "utf8"));
const save = async (file, value) => { await mkdir(dirname(file), { recursive: true }); await writeFile(file, typeof value === "string" || value instanceof Uint8Array ? value : JSON.stringify(value, null, 2) + "\n"); };

/** The issuer's signing key, made once and kept outside everything that is published. */
async function issuer(name) {
  const file = join(ROOT, ".keys", `${name}.seed`);
  if (!existsSync(file)) await save(file, hex((await makeKey()).seed) + "\n");
  const seed = Uint8Array.from((await readFile(file, "utf8")).trim().match(/../g), (pair) => parseInt(pair, 16));
  return sealer(seed);
}

/** The network with this build's address for the ward desk. */
function readdress(network) {
  return JSON.parse(JSON.stringify(network).replaceAll(places.WARD, ward));
}

const takeHome = readdress(await json("samples/take_home_sheet.network.json"));
const storm = readdress(await json("samples/storm_sheet.network.json"));
const pizza = await json("samples/little_oven_pizza.network.json");
const menu = await json("samples/little_oven_pizza.copies.json");
// The copy in which somebody changed one pill: new words, the old signature. A reader must refuse it.
const changedNetwork = JSON.parse(JSON.stringify(takeHome).replace("take 2 pills in the morning", "take 3 pills in the morning"));

/** Signs and presses all of it and writes what the site needs. */
async function pressAll() {
  const hospital = await issuer("marrow-point-general"), city = await issuer("marrow-point-emergency-office");

  const pressed = {
    take_home_sheet: await press(takeHome, { name: "take_home_sheet", seal: hospital, home }),
    storm_sheet: await press(storm, { name: "storm_sheet", seal: city, home }),
    little_oven_pizza: await press(pizza, { name: "little_oven_pizza", copies: menu, home }),
  };
  const slip = await pressSlip(PATIENT, pressed.take_home_sheet.digest, { home });

  const oldSignature = pressed.take_home_sheet.bytes.slice(3 + 32, 3 + 96);
  const changed = await press(changedNetwork, { name: "take_home_sheet", home, seal: { publicKey: hospital.publicKey, sign: async () => oldSignature } });
  await unpack(changed.bytes).then(() => { throw new Error("The changed copy was accepted. The seal is not doing its work."); }, (error) => { if (error.code !== "broken-seal") throw error; });

  const facts = {};
  for (const [name, ink] of Object.entries(pressed)) {
    const opened = await unpack(ink.url);
    if (opened.kind !== "network" || opened.name !== name) throw new Error(`${name} did not come back as itself.`);
    facts[name] = { digest: ink.digest, url: ink.url, sizes: ink.sizes, characters: ink.text.length, version: ink.code.version, level: ink.code.level, keyId: opened.seal.keyId };
    console.log(`${name.padEnd(18)} rows ${String(ink.sizes.rows).padStart(5)}  ink ${String(ink.sizes.ink).padStart(4)} (seal ${ink.sizes.seal})  ${ink.url.length} characters  version ${ink.code.version}-${ink.code.level}  ${opened.seal.keyId ?? "not signed"}`);
  }
  facts.take_home_sheet.slip = { url: slip.url, person: PATIENT, version: slip.code.version };
  facts.changed = { url: changed.url, digest: changed.digest };
  await save(join(out, "samples.json"), facts);

  // The same networks as ordinary files, for any agent site that calls this one, and the manifest that names them.
  await save(join(siteDir, "agent-manifest.json"), readdress(await json("samples/agent-manifest.json")));
  await save(join(siteDir, "take_home_sheet.network.json"), takeHome);
  await save(join(siteDir, "storm_sheet.network.json"), storm);
  await save(join(ROOT, ".keys", "public.json"), { hospital: { key: hex(hospital.publicKey), id: await keyId(hospital.publicKey) }, city: { key: hex(city.publicKey), id: await keyId(city.publicKey) } });

  // The hospital lists its key at its own site. That list is what turns "signed" into "signed by Marrow Point General".
  if (siteDir === join(ROOT, "site")) await save(join(ROOT, "ward", "paper-keys.json"), { keys: [{ key: hex(hospital.publicKey), name: "Marrow Point General", from: "2027-01-01" }] });
  return { pressed, slip, changed, facts };
}

/** What was pressed before, read back from its addresses. The changed copy does not open, so only its square is drawn. */
async function pressedBefore() {
  const facts = JSON.parse(await readFile(join(out, "samples.json"), "utf8")), code = (/** @type {string} */ url) => makeCode(url.slice(0, url.indexOf("#") + 1), url.slice(url.indexOf("#") + 1), 40);
  const pressed = Object.fromEntries(["take_home_sheet", "storm_sheet", "little_oven_pizza"].map((name) => [name, { url: facts[name].url, sizes: facts[name].sizes, digest: facts[name].digest, code: code(facts[name].url) }]));
  for (const [name, { url, code: { version } }] of Object.entries(pressed)) {
    if (version !== facts[name].version) throw new Error(`${name}: version ${version} instead of ${facts[name].version}.`);
    if (JSON.stringify((await unpack(url)).network) !== JSON.stringify({ take_home_sheet: takeHome, storm_sheet: storm, little_oven_pizza: pizza }[name])) throw new Error(`${name}: samples/ has changed since it was pressed. Press it again.`);
  }
  return { pressed, facts, slip: { code: code(facts.take_home_sheet.slip.url) }, changed: { url: facts.changed.url, sizes: { ink: fromText(facts.changed.url.slice(facts.changed.url.indexOf("#") + 1)).length }, code: code(facts.changed.url) } };
}

const { pressed, slip, changed, facts } = redraw ? await pressedBefore() : await pressAll();

// The magnet shows the questions that the page /any/ would tick: those that paper can answer. A bed for the night is another site's.
const atHome = [...new Set(pizza.tools.flatMap((agent) => agent.tools ?? []))].filter((tool) => tool.startsWith("website_") && !(tool.slice(8) in menu)).map((tool) => tool.slice(8));
const asks = asksOf(pizza, pizza.metadata.sample_queries, atHome);

if (!process.argv.includes("--no-pictures")) {
  const { print } = await import("./print.mjs");
  await print([
    { sheet: readSheet(takeHome), ink: pressed.take_home_sheet, slip: { person: PATIENT, code: slip.code }, keyId: facts.take_home_sheet.keyId, file: join(out, "take_home_sheet"), pdf: true },
    { sheet: readSheet(changedNetwork), ink: changed, slip: { person: PATIENT, code: slip.code }, keyId: facts.take_home_sheet.keyId, file: join(out, "take_home_sheet.changed") },
    { sheet: readSheet(storm), ink: pressed.storm_sheet, keyId: facts.storm_sheet.keyId, file: join(out, "storm_sheet"), pdf: true },
    { network: pizza, copies: menu, asks: printed(asks, firstTicks(asks)), ink: pressed.little_oven_pizza, file: join(out, "little_oven_pizza"), pdf: true },
  ]);
}
