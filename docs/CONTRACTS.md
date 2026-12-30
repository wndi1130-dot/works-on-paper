# Contracts between the parts

Read `docs/DESIGN.md` first (what and why), then `docs/ART.md` if you draw anything. This file fixes names, shapes and numbers so that several people can build at once. If a contract is wrong, say so in your report. Do not quietly change it.

## 0. House rules

- Plain ES modules served as they are. No framework, no bundler, no build step. Node 22+ and current Chrome, Safari and Firefox. The language is JavaScript because this is browser code around the challenge's own JavaScript runtime. Types are JSDoc.
- Modules import each other with **relative** paths (`../ink/ink.js`), so the same file runs in Node tests and in the browser. No Node built-ins under `site/`.
- Write only inside the paths you own. `site/runtime/` is a byte-for-byte copy and is never edited.
- No commit, no push, no publishing, no sign-up, no network writes. Nothing leaves this computer.
- No new npm package unless the brief names it. Files copied from a package go in a `vendor/` folder with their licence.
- Finished code only: no placeholder, no TODO, no invented data. Errors carry a `code` and a plain sentence.
- Pure logic in small functions, effects at the edges. Comments say why, in plain English. No emoji anywhere.
- Tests are `node --test`, next to nothing else, each file under 60 seconds. Write the failing case first for every bug you fix.
- Browser checks use `puppeteer-core` with `C:/Program Files/Google/Chrome/Application/chrome.exe`. One browser at a time, always closed in `finally`. Look at your own screenshots before you say something looks right.
- All people, hospitals and phone numbers are made up. The town is Marrow Point.

## 1. Addresses

`site/config.js` (owner: lead) exports:

```js
export const HOME = "https://works-on-paper.vercel.app"; // where the reader lives
export const WARD = "https://marrow-point-general.vercel.app";      // the made-up hospital's own site
export const READER = "/r/";                             // a code opens HOME + READER + "#" + text
```

For local work `tools/serve.mjs --port 8787` serves `site/` at `http://localhost:8787` and `ward/` at `http://127.0.0.1:8788` (port + 1), with the headers of the real host. Files under `.dev/site/` and `.dev/ward/` win over `site/` and `ward/`: that is where samples pressed for local addresses go.

Languages everywhere: `en`, `ko`, `es`, `zh` (Traditional), `vi`, `ru`.

## 2. Ink 1: the format in the square · owner: Ink

**The rows.** What gets printed is two or three rows of UTF-8 text joined by one `\n`:

1. the network name, `^[A-Za-z0-9_.-]{1,64}$`
2. the network file, minified: `JSON.stringify(JSON.parse(file))`
3. optional, the dated copies, minified: `{"<action>": {"as_of": "YYYY-MM-DD", "result": <any JSON>}}`. A copy is the result of one of the site's public reads, printed with the network.

**The frame.**

| Bytes | Meaning |
| --- | --- |
| 1 | `0x10` + flags. Flag 1: sealed. Flag 2: a name slip. Any other bit or a high nibble other than 1: refuse with `version`. |
| 1 to 3 | length of the rows in bytes, LEB128, at most 65,536 |
| 96 if sealed | Ed25519 public key (32), then signature (64) over the bytes of `ink1\n` followed by the rows |
| 2 if not sealed | first two bytes of SHA-256 of the rows |
| rest | the rows, coded by the context-mixing coder primed with `site/ink/primer.js` |

**The digest** is the first 16 characters of lowercase base32 (RFC 4648, no padding) of SHA-256 of the rows. It names the sheet on a device: `/ink/<digest>/`.

**The text form** uses the 43 characters `0-9A-Z$*+-./:`, which QR packs tightly and a URL fragment allows. Two bytes become three characters, lowest first as in RFC 9285, one last byte becomes two. A closing `0` is always added and removed, because scanners trim a trailing dot or colon.

**A name slip** is an unsealed frame with flag 2 whose rows are `slip`, the digest of its sheet, and the name.

```js
// site/ink/ink.js
export async function press(network, { name, copies = null, seal = null, home = "", maxVersion = 40 })
//  -> { bytes, text, url, digest, code, sizes: { rows, ink, seal, stream } }
//     network: object or JSON text. url = home + "/r/#" + text. code: see drawCode.
export async function pressSlip(personName, digest, { home })     // -> same shape
export async function unpack(input)
//  input: Uint8Array | text form | any string or URL holding "#" + text form
//  -> { kind: "network", name, network, networkText, copies, digest, seal: { state: "good" | "none", key, keyId }, sizes }
//   | { kind: "slip", digest, person }
//  throws InkError. A broken seal throws, so nobody can use the contents by accident.
export class InkError extends Error {} // .code: "not-ink" | "version" | "too-big" | "damaged" | "broken-seal" | "not-json" | "bad-name"
export async function warm()             // builds the primed coder ahead of time; press and unpack reuse it
export function drawCode(code, { quiet = 4 } = {})   // -> { size, path } an SVG path in module units, size includes the quiet zone
//  code: { version, level: "L" | "M", size, modules: Uint8Array(size * size) }

// site/ink/seal.js
export async function makeKey()          // -> { publicKey, seed }
export async function sealer(seed)       // -> { publicKey, sign(bytes) }
export async function verify(publicKey, signature, bytes) // WebCrypto when it has Ed25519, else the vendored fallback
export async function keyId(publicKey)   // first 8 hex characters of SHA-256 of the key, for people to compare
```

Hard limits, checked before the work they bound: text form 6,000 characters, code stream 4,000 bytes, rows 65,536 bytes, JSON depth 32, 64 agents, slip name 80 characters. Damaged input never hangs, never allocates more than 32 MB and ends in an `InkError` within 200 ms after `warm()`.

Speed on a mid-range laptop in Chrome: `warm()` at most 150 ms, then `unpack` at most 40 ms for the samples. The coder uses integers only, so every engine produces the same bytes.

The error level is `M` up to version 26, then `L`. `press` throws `too-big` with the sizes in the message when nothing fits.

## 3. Plain Lines 1: the language on the paper · owner: Sheet

One rule: **the string that is printed is the string the model reads and the string the code parses.** In a sheet network it lives in `commondefs.replacement_strings.head` and `.lines`. `metadata.sheet` is `take-home/1` or `storm/1`. A network without `metadata.sheet` is a plain agent, not a sheet.

`samples/*.network.json` are the two samples. `samples/*.sheet.json` are their parsed forms, written by hand. Parsing the first must give exactly the second.

```js
// site/sheet/sheet.js
export function readSheet(network)       // -> Sheet | null when it is not a sheet; throws LineError when it claims to be one and does not parse
export class LineError extends Error {}  // .n, .text, .why

// site/sheet/lines.js
export function parseHead(text)          // -> { kind, title, id, from, unit, printed, until } | null
export function parseLine(text)          // "9. Weight up ..." or without the number -> Line | null
export function near(text)               // -> { pattern, example, why } the closest pattern, to help someone fix a line
export function say(line, lang)          // -> { text, source: "printed" | "board" | "ours" } | null when there is no fixed sentence
export function sayHead(head, lang)      // -> { title, meta }
export const PATTERNS                     // id, example in English, the fields it holds; drives the press page and the spec page

// site/sheet/words.js
export const LANGS                        // [{ id, name }] with the name in its own language
export function ui(key, lang, values)    // interface words, see the list below

// site/sheet/hear.js
export function hear(text)               // what a typed question is about, in any of the six languages, without a model:
//  -> { amounts: [{ value, unit, text, ... }], times: [...], spans: [...], periods: [{ from, to, hours, whose }],
//       loose: [...], topics: ["weight" | "pills" | "call" | ...], numbers: Set<number>, ... }
//  periods: two typed clock times, and how many hours lie between them in every way the words can be read. loose: numbers it could not place.

// site/sheet/recount.js, pure: the second count
export function recount(text, what, line, first, limits)  // -> true when the bare numbers may lie on the other side of the line, and no word says why
//  first: { taken, worked, over, given, periods, clocks, ... } what the first count, hear() and check.js, made of each number and each time of day

// site/sheet/sway.js, pure
export function swaysIn(f, raw, vietnamese)  // -> [{ kind: "part" | "times" | "again" | "same" | "each" | "than", at, end, text }]: the words that change an amount and are no number

// site/sheet/gaps.js, pure
export function gapIn(f, raw, what, told, { hours, share })  // -> the typed words that take the ground from under a small number, or "": nobody counted the rest, a food without a number, a door that stood open
export function allowedBy(f, at, end)            // -> true when an amount is only what a doctor or a sheet of paper allows
// site/sheet/foods.js: the names of foods and drinks gaps.js looks for

// site/sheet/calm.js, pure: the last step before "not over"
export function uncalmAll(raw, f, what, marks, heard, aside, share)  // -> the words of the message that nobody knows, or that may change the amount, with their places. None: "not over" may stand
export function stillOpen(raw, f, what, marks, heard, seen)          // -> { s, at, end } | null: words that are all known and still speak against this one number, such as minutes beside water that nobody says has boiled

// site/sheet/ground.js, pure: the number is right, and it is not the one that counts
export function groundGone(f, what, told, in_, clauses)  // -> [at, end] of the words that say so, or null: tap water poured into the boiled, a second scale, a power cut that nobody saw begin, a pen that others use too

// site/sheet/elsewhere.js, pure
export function pointed(f, what, told, clauses)  // -> the text with the parts blanked out that are beside the point: the neighbor, last week, the weather. Nothing is looked for in them

// site/sheet/reply.js, pure
export function answered(turns)                  // -> the messages, with a short answer such as "Kilos." put together with the question before it

// site/sheet/names.js, pure
export function inName(f, raw, at)               // -> true when the number at this place is part of a name, as in 7UP, 四神湯, 두유 or "three-bean soup", and counts nothing

// site/sheet/scale.js, pure: weights written down day by day
export function weighings(h, f, now)             // -> [{ value, unit, day, item }] the oldest first, or null when it is no such list
export function change(list, unit, line)         // -> { met: "yes" | "no" | "maybe", gain, days }: every two days of the list held against "up so much in so many days"

// site/sheet/check.js, pure
export function checkLimit(sheet, args, { said, now })   // see §6
export function measured(sheet)                          // -> string[] every `what` this sheet can judge, in the order of its lines
export function countedWords(sheet, what, { said, now }) // -> the typed words that the first count has compared: ["yesterday", "1.5 kg"]
export function dosesAt(sheet, slot, now)                // slot "now" uses the clock: 4-11 morning, 11-15 noon, 15-20 evening, else bedtime
export function dialable(sheet)                          // -> [{ n, who, tel }] every line whose action is a call, with the number it leads to

// site/sheet/network.js
export function buildNetwork({ kind, head, lines, ward, model })  // -> { name, network } the standing words around the lines; must reproduce the samples
```

**Line** has `n`, `type`, `group`, `text` and the fields shown in the sample. Types: `med`, `stop`, `limit`, `cap`, `do`, `urgent`, `visit`, `place`, `call`, `note`. A `note` is free text: it is shown as printed and has no fixed sentence.

`say(line, "en").text` equals `line.text`. `parseLine(say(line, "en").text)` equals `line`. Names, addresses and phone numbers are never translated.

Amounts of 1,000 or more are printed with a comma (`2,000 mg`) and are read back with or without it. This follows the ISMP list of error-prone dose designations. The sample sheet carries no trademark, because the contest video may not show one.

**Interface words** (`ui` keys): `ask`, `askHint`, `listen`, `stop`, `asPrinted`, `tonight`, `now`, `morning`, `noon`, `evening`, `bedtime`, `noPills`, `pillsDue`, `over` (over the limit on line {n}), `under` (not over the limit on line {n}), `short` (less than line {n} asks for), `notShort` (not less than line {n} asks for), `unsure` (line {n} is about {span}), `ifWorse` (if they feel worse, or you are not sure, call), `callNow` (call {who}), `callQuestion` (call {who} at {tel}?), `call`, `notNow`, `notOnSheet` (the sheet does not say), `nothingAbout` (this sheet says nothing about “{quote}”), `needAmount`, `needUnit`, `needTime`, `signedBy`, `signedUnchecked`, `notSigned`, `changed` (changed after it was signed), `pastDate`, `helperWords`, `noModel`, `offline`, `scan`, `openPicture`, `language`, `lines`, `consentTitle` (ask {site}?), `consentBody`, `consentYes`, `consentNo`, `ourTranslation`, `boardTranslation`, and the group headings `medicines`, `every-day`, `call-if`, `emergency`, `next`, `questions`, `food-medicine`, `stay-safe`, `where-to-go`, `who-to-call`.

## 4. Pixels to text · owner: Scan

```js
// site/scan/scan.js
export async function warm()
export async function readCodes(source, { max = 4 } = {})
//  source: ImageData | ImageBitmap | HTMLCanvasElement | HTMLVideoElement | Blob
//  -> [{ text, corners: [{ x, y } x4: top left, top right, bottom right, bottom left], version, level }], in source pixels
export function homography(from, to)      // four points each -> 9 numbers; apply(h, point)
export async function flatten(source, code, geometry, { width = 1275 } = {})
//  -> { canvas, quality: { marks: 0..4, error }, map } the page seen square-on, using the code's corners and any corner marks it can see
export class Camera                        // start(video), stop(), next(): one sharp frame, picks the sharpest of the last ones; torch if there is one
```

Decoding runs in a worker with `site/scan/vendor/zxing_reader.wasm`. The page's policy allows `'self'` and `'wasm-unsafe-eval'` only.

**Page geometry** (`site/paper/geometry.js`, owner: Paper, numbers fixed here), in inches from the top left of a US Letter page:

```js
export const PAGE = { w: 8.5, h: 11 };
export const CODE = { x: 5.38, y: 7.56, size: 2.52 };                 // 64 mm with its quiet zone, below the second fold
export const SLIP = { x: 7.10, y: 0.42, size: 0.95 };                 // the name code on the corner that folds
export const MARKS = [ { id: "tl", x: 0.30, y: 0.30 }, { id: "tr", x: 8.00, y: 1.62 }, { id: "br", x: 8.00, y: 10.50 }, { id: "bl", x: 0.30, y: 10.50 } ]; // 0.2 in each
```

## 5. The paper · owner: Paper

```js
// site/paper/paper.js
export function renderSheet(sheet, { lang = "en", code = null, slip = null, sizes = null, keyId = null, doc = document } = {}) // -> HTMLElement .paper
export function renderCard(card, { code, sizes, keyId, doc } = {})                       // a 3.5 x 5 in magnet card for any agent
//  card: { title, description, site, agents: [names], asks: [sample questions], copies: [{ action, as_of }] }
export function lineBox(paper, n)                                                        // the element of line n, for the highlighter
```

Every length in `paper.css` is in `--in`, one printed inch, so the same element is a thumbnail, a screen page and a print. The translated page has the same boxes as the English one to the pixel. `tools/print.mjs` makes PNG (300 dpi), PDF and WebP from the same element.

## 6. The three tools of the reader · owner: Reader, logic in Sheet

All results hold line numbers, never sentences for the model to copy.

**`website_doses_at`** `{ slot: "morning" | "noon" | "evening" | "bedtime" | "now" }` gives `{ slot, lines, next?, ifNeeded? }`. `ifNeeded` holds the lines of pills that are taken only when needed.

**`website_check_limit`** takes what the person said and lets code do the arithmetic:

```json
{ "what": "weight | sodium | drinks | power-out | insulin-warm | insulin-temp | boil-time | generator-distance ... (only those on this sheet, from measured())",
  "amounts": [{ "amount": 1.5, "unit": "kg" }],
  "was": 70, "is": 71.5, "unit": "kg",
  "over": "since yesterday",
  "since": "2 pm",
  "comes_to": { "amount": 1.5, "unit": "kg" },
  "but_they_said": "the fries were not part of that" }
```

`amounts` are added up. `was` and `is` are subtracted. `since` is a clock time or a day, compared with the clock. Units: kg, lb, g, mg, L, mL, cups, oz, seconds, minutes, hours, days, feet, meters, F, C.

It gives `{ ok: true, line, passed, word, unsure: [lines], given, limit, then, call: line | null }`, or `{ ok: false, reason, ask }` with reason `not-said`, `no-limit`, `need-amount`, `need-unit`, `need-time`.

- **`not-said`: every number passed in must be in what the person typed** in this question or the one before, in any of the six languages, as digits or as a word. "Yesterday", "a day", 하루, 이틀 count as their number. This is checked in code.
- A limit with a span is passed when the amount is reached within that span or less. When the person's span is longer than the line's, that line goes in `unsure`.
- The passed line with the shortest span is reported. A result that is not passed is never called fine.
- **Three counts, and the third may only object.** `over`, `reached`, `short`, `under` and `notShort` are said only when no count speaks against them. Else the result is `unsure`, with `why: "number"`.
  1. The first reads the sentence.
  2. The second, `recount()`, reads none. It lists every number with a unit, every time of day and every word that changes an amount and is no number ("half of it", "the same again", "for every meal"). Before `under` it wants a visible reason for each one that the first count left out: the limit itself, a sum of the others, taken back, somebody else's, of another day, left over. Before `over` it looks for a word that takes a counted number back.
  3. The third is the helper's own, in `comes_to`: one amount and its unit. It makes no answer, and nobody is shown it. When it lies on the other side of the line, the result is `unsure` with `disputed: true`. A call that was refused keeps its count too: a later call without it does not take it back. It can agree only by being the number that code compared. The limit said back is no count, unless reaching it is what breaks the line. Neither is one for a time up to now (`clock: true`), because a helper does not know what time it is.
- **A small number is not enough for `under` and `notShort`.** `gapIn()` reads the words once more for what the number leaves out: nobody counted the rest, a food is named that no number belongs to, the number is only what a doctor allows, a goal or the size of a bottle, the scale is broken, the fridge stood open, the generator is in the garage. Then the result is `unsure`, and `because` holds those typed words. The helper may point at such words too, in `but_they_said`. Code looks for them in what was typed. When they are there the answer is `unsure`, when they are not nothing changes. Neither can close an answer or take back an `over`.
- **Every other word has to be known.** `uncalmWord()` (`calm.js`) leaves the result `unsure` at a word that it does not know or that may change an amount. When nothing else speaks against the number, the result also has `held: { word, unsure, then }`, which is what code had counted. Only the reader sees `held`. No model, no receipt and no event gets it.
  - With a model, `cleared()` (`look.js`) asks one question: here is the number, here is what would make it wrong, here is the message. Only a last line that says `SAY` turns `held` into the verdict. A timeout, an error or any other answer leaves it open.
  - It is not asked, and `held` is not set, where code found a sign itself (`gapIn()`), where a number stands that no count used, for one amount at several meals or "a day", for a weight that goes up a little every day, beside any medicine or alcohol, when the helper's own count lies on the other side, or when a call for the same matter was refused.
  - So a model can never make `under` out of a number that breaks the line. It can only say that a word is harmless.
- The count of a call that was refused is held against what code heard for itself. On the same side the answer stands, on the other side it stays open.
- `over` is taken back to `unsure` when the words say that food or drink was spilled, shared or given away, or that some of the weight came off again.
- `passed` means that the line is broken or that it says to act. `word` is `over`, `reached`, `short` (less than a line that asks for at least something), `under`, `notShort` or `unsure`.
- Three fixed sentences hold a number that people compare with, so they are judged too: `keep-insulin-below` (`insulin-temp`), `boil-water` (`boil-time`), `generator-outside` (`generator-distance`).
- A missing unit is asked for only when it matters. "90 degrees" is over 86 F in either unit.

**`website_call_line`** `{ line }`, irreversible: the runtime asks first, then the page opens `tel:`. Its schema lists only lines that lead to a number.

## 7. The reader's engine · owner: Reader

```js
// site/reader/open.js
export async function open(input)        // text form, URL, bytes or scanned text -> Opened; throws InkError or LineError
//  Opened = { digest, name, network, networkText, sheet: Sheet | null, card, copies, seal, sizes, slip: { person } | null }
export async function checkSender(opened) // looks the key up at the issuer's own site when online -> "listed" | "unlisted" | "offline"

// site/reader/house.js
export async function house(opened)      // serves /ink/<digest>/agent-manifest.json, <name>.network.json and links.json to this page
//  -> { base, files, leave() }. A fetch wrapper in the page, and the same files in the cache "ink" so the service worker can show them in a tab.

// site/reader/session.js
export class Session extends EventTarget {
  constructor(opened, { lang, ask: { consent, confirm }, models })
  async ask(text)                         // -> Answer
  stop()
}
//  Answer = { by: "agents" | "code", verdict: Verdict | null, counted: string[] | null, lines: number[], same: { said, name }[], about: string | null, none: boolean, words: string | null, steps: Step[], ... }
//     about: words the person typed that the sheet says nothing about. none: no line answers. words: a plain agent's own words; always null on a sheet
//     silent, hello, head, foreign: true, or not there at all. What stands first on the screen, see site/reader/silent.js
//     counted: only beside "not over" that no model has looked at, when there is more in the question than the number: the typed words that were compared
//  Verdict = { over: boolean, word, line, unsure: number[], given, limit, call: line | null }
//  events "step": Step = { at, depth, who, did: "heard" | "asked" | "ran" | "found" | "said" | "held" | "consent" | "partner" | "failed", what, line? }

// site/reader/pointer.js, pure
export function readPointer(text, said, sheet)  // -> { lines: number[], none: boolean, about: string | null }
// site/reader/look.js: the second look, before "not over" is said
export async function secondLook(ask, said, verdict, read)  // -> the piece of what was typed that speaks against the number, or null. ask(system, user) puts one short question to the model
export function piecesOf(text)                  // -> string[], each a slice of the text
// site/reader/local.js, pure
export function answerLocally(text, sheet, { now })   // -> Answer | null, no model
export function answerAlone(text, sheet, { now })     // the same, with `counted`
// site/reader/models.js
export class Models                       // which model answers: "site" | "own" | "device" | "none"; current(), use(kind), saveKey(), forgetKey(), status()
```

- The engine is `Engine` from `site/runtime/engine.js`, constructed with `originUrl` = the ink's base. Its files are never edited. The page's own dialogs hang on `onConsent` and `onActionConfirm`.
- **The pointer.** A model cannot put a word on a sheet's screen. From what it writes the reader takes three things and drops the rest unseen: the numbers of lines that exist, whether it wrote `[none]`, and, from `[none: a cold shower]`, words that the person really typed, cut out of the person's own text and shown in quotation marks. Everything else on the screen is a line of the paper, a phrase from `ui()` or a number from code. A plain agent (a menu, a shop) has no such rule: its words are shown and labelled as the helper's.
- **The second look.** Code knows many ways to say that a number is not all of it (`gapIn`), not every way. So when code or a helper finds `under` or `notShort`, the same model gets one more question beside the agents: one claim ("1.2 liters is everything they drank today"), what was typed in numbered pieces, and the request for the number of the piece that speaks against it, or OK. Code then has its word: a piece that only asks, that is the number itself, or that names what the line is there for takes nothing away; a piece with a number in it is weighed by itself in a second short question. What is left turns the answer into `unsure`, with those words in `because`. It never turns an answer the other way, and nothing the model wrote is shown. An answer that is ready waits four seconds for it. Without one the answer stays what it was, and the receipt does not claim a second look. Not for the model in the browser, which does one thing at a time.
- **Silence is said.** `site/reader/silent.js` knows with no model what a sheet does not say: wine and beer beside a line that only says how much may be drunk, a medicine that is on no line, a dose that was missed, doubled, halved or stopped. There "not over" is taken away and the list of pills is no title. The screen says "This sheet says nothing about …" in the person's own words, then who to call, then the lines that stand beside it. A limit that is passed and a danger sign still come first. A greeting gets one fixed sentence and no model is asked. A question about the top of the sheet gets the top line. Where code cannot read a script and no model is there, it says that, and not that the sheet is silent.
- **Only the number.** Offline, or when no model answers, there is no second look, and code cannot tell a chat about the weather from a soup that nobody measured. So it does not pretend to. Under "not over" the screen says "Only the number was checked, not the rest of your message.", and shows the typed message with the marker over the words that were compared (`counted`). What is not marked, nobody has read. The note is left out when there is nothing beside the number but the question.
- **The wait.** Code has heard the question before any helper is asked. When the helpers have said nothing for four seconds and code has found a limit broken, it says so, with the call under it, and the helpers go on. A model that gives no answer to one call for 12 seconds (25 with the visitor's own key, 60 on the device) is given up, and so are helpers that need more than 45 seconds in all (60 with the visitor's own key, 90 on the device). Then code answers by itself, what was found broken stays, and the site's model is not asked again for a minute. The clock stands still while a card waits for a person. What was given up cannot speak afterwards.
- **Dated copies.** For each entry of row 3 the reader registers a read action of that name that returns `{ as_of, ...result }`. An agent that lists `website_<name>` then works from the printed copy.
- **Device.** `site/reader/device.js` answers `<origin>/device/llm/chat/completions` inside the page with Chrome's `LanguageModel`, turning tools into a response schema. Off unless the browser has it.
- **Site route.** `/api/llm/chat/completions` (`api/llm/chat/completions.js`, a Vercel function) forwards to an OpenAI-compatible address from `UPSTREAM_BASE_URL`, `UPSTREAM_KEY`, `UPSTREAM_MODEL`. It accepts only requests from this site that carry one of its agents, caps size, tokens and rate, streams, logs nothing. With no key set it answers 503 in plain text and the page falls back.
- The manifest the reader writes: `llm_router { base_url: "/api/llm" as a full URL, publisher_funded: true, byok_router: "https://api.otari.ai/api/v1" }`, `allowed_peers` = the origin of the sheet's partner when it is the issuer's, `peer_policy.mode` `closed`, `actions { version: 1, module: "/reader/actions.js?ink=<digest>", agentTools: [...] }`, `deployment.mode` `static`.

## 8. The ward desk · owner: Ward

A second agent site at `WARD`, the made-up hospital's own. Network `ward_desk`, front agent `ward_desk` and at least one more agent. Built with the challenge's skill (`skills/agentify-website`), same runtime copy.

- `paper-keys.json`, public, any origin may read: `{ "keys": [{ "key": "<64 hex>", "name": "Marrow Point General", "from": "2027-01-01" }] }`. `checkSender` reads it.
- Shared read `check_sheet { sheet: "5W-0108-07" }` gives `{ known, current, replaced_by?, note }`.
- Shared write `ask_for_call { sheet, about, language }`, irreversible, confirmed in the ward's own window. It may read `patient_name` from private context and shows it there. It gives a slot, not a promise.
- `callerOrigins` holds `HOME` and the local address. Nobody else.

## 9. Who owns what

| Part | Paths |
| --- | --- |
| Ink | `site/ink/`, `tools/primer/`, `tests/ink/`, `bench/ink/` |
| Scan | `site/scan/`, `tests/scan/`, `bench/scan/` |
| Sheet | `site/sheet/`, `tests/sheet/` |
| Reader | `site/reader/`, `api/`, `tests/reader/`, `bench/qa/` |
| Paper | `site/paper/`, `site/fonts/`, `site/ui/tokens.css`, `tools/print.mjs`, `tests/paper/` |
| Ward | `ward/`, `tests/ward/` |
| Lead | everything else |

## 10. Shared pieces of the screens · owner: Screens

The door (`site/index.html`) and the reader page (`site/r/index.html`) are made by two people from the same pieces. All of them take the language and use only words from `ui()`.

```js
// site/ui/answer.js
export function answerView(answer, sheet, lang, { asked, onCall, onListen, onLine } = {})  // -> HTMLElement: verdict, lines, what the sheet says nothing about, call button, in that order
// site/ui/receipt.js
export class Receipt { constructor(host, { lang } = {}); start(title); step(step); end(answer); clear() } // prints Step after Step on thermal paper
// site/ui/dialogs.js
export function askConsent(info, { lang, sheet })    // -> Promise<"allow" | "decline">, for Session's consent hook
export function askConfirm(items, { lang, sheet })   // -> Promise<boolean>, for Session's confirm hook
// site/ui/settings.js
export function modelSettings(models, { lang, onChange } = {}) // -> HTMLElement: who answers free questions, key field, provider, connect buttons
// site/ui/speak.js
export function speak(texts, lang)                    // starts inside a tap; -> { stop(), done: Promise }
export function canSpeak(lang)
// site/ui/base.css                                   // reset, type, focus, buttons, fields, built on tokens.css
```

`askConsent` names the other site, what it is asked and what it will see. `askConfirm` for a call shows who is called and the number. Focus starts on the heading, Escape means no, focus returns to where it was.

Marks for the challenge's page check, on both pages, present and usable within a second of loading: `data-agent-check="input"`, `"send"`, `"key"`, `"key-save"`. The key field sits behind a button labelled "Model settings".
