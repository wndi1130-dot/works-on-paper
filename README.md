# Works on Paper

**A sheet of paper that is an AI agent.** One printed square holds its helpers, facts, limits and signature. Scan it with a phone and the sheet answers in your language, offline after one visit.

![A white fridge door. A printed hospital sheet hangs on it. A phone held over the paper shows the same lines in Korean.](docs/pictures/door.png)

| | |
| --- | --- |
| The site | https://works-on-paper.vercel.app |
| The reader, an empty page that works offline after one visit | https://works-on-paper.vercel.app/r/ |
| Print a sheet of your own | https://works-on-paper.vercel.app/press/ |
| Put any published agent on paper | https://works-on-paper.vercel.app/any/ |
| How the square works | https://works-on-paper.vercel.app/spec/ |
| The made-up hospital a sheet can ask | https://marrow-point-general.vercel.app |
| The video, just under two minutes | https://youtu.be/N92bWiDgS4U |

Made for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). The town, the hospital, the people and the numbers are made up. This is not medical advice and not for real patients.

The video shows recordings of the real site in a browser, made on December 30 with Gemini 3.5 Flash-Lite. Waiting for the network and the model is left out. In one scene the phone and the table around it are drawn. The narration was written for this entry and is spoken by a synthetic voice (Google Cloud Text-to-Speech).

## Why

A family comes home from the hospital with a page they cannot read. In a 2025 study at one hospital, only 8% of patients who prefer a language other than English received their discharge instructions in that language, compared with 100% of English speakers. Many of these families may never open a patient portal or a chatbot, but the printed page goes home with them.

It is also still there when a storm knocks out the power and the phone network.

So instead of building another assistant for people to find, we put the agent on the page they already have.

## What happens

1. **Print.** A take-home sheet holds thirteen plain sentences and one square. The square stores the agent itself rather than a link to one: 377 bytes for three agents with their instructions, the thirteen sentences, and the hospital's signature.
2. **Read.** The phone finds the square even in a slanted, blurred picture and checks the signature. It then passes the network to the challenge's browser runtime, which loads it unchanged, like any other agent site.
3. **Ask.** "어제보다 1.5kg 늘었어요." (He gained 1.5 kg since yesterday.) The front agent asks `limit_watch`, which calls a tool, and code compares the number with the printed sentence. The screen shows that line 9 is over the limit, the line in Korean with the English under it, and a button that calls the ward. The button appears as soon as the comparison is done, without waiting for the model to finish its reply.

With the network off, code alone still handles every line in six languages, tonight's pills, the limit check, read-aloud and common questions. If the browser has a built-in model, the printed agents run too.

## What is new

**One sentence, three readers.** `Weight up 3 lb or more in 1 day: call Ward 5 West.` is stored once, as the sentence on the paper. A person reads it, the model gets it as an instruction, and code runs the comparison from it, so all three work from the same text. In the other five languages the person reads a fixed translation of it.

**The model points and never writes.** An agent on a sheet answers with line numbers, like `[9]`, or quotes words you typed that the sheet does not cover, like `[none: take both tonight]`. Everything on the screen is a line from the paper, a fixed phrase, a number from code, or something you typed. A model that is wrong, tricked or hostile can still point to the wrong line, but it has no way to add words of its own. One test runs the reader against 400 hostile models to check this.

**It only uses numbers you typed.** The comparison tool refuses any amount that does not appear in your message, in any of the six languages.

**Three counts, and the model can only object.** The sheet says "over the limit" or "not over the limit" only when none of three separate counts objects. The first count reads your sentence. The second lists every number with a unit, every time of day, and every phrase that changes an amount without being a number ("half of it", "the same again"), and checks that the first count had a reason for each one it left out. The third count is the model's own. It is never shown and never becomes the answer. If it lands on the other side of the limit, the screen says the result is unclear and shows the line. A good model therefore catches what the code misread, and a wrong or hostile one cannot move a number to the other side.

**A low number is not enough on its own.** "Dad had 1.2 liters today, and his thermos went round the whole table." The amount is under the limit, but the sentence suggests he may have had more. Before the sheet says "not over", code looks for signs that the number leaves something out, such as a drink without an amount, a meal nobody counted, a fridge door left open or a broken scale. When it finds one, the answer stays open, the screen quotes the words that caused the doubt, and no model can change that.

Code also has to know every other word of the message. When the only thing in the way is a word it has never met, such as the dog in "1,200 mg of sodium today, and the dog is barking", the model reads the message once more. It gets the number and a list of what would make it wrong, and only a clear yes closes the question. Without a model, or without a clear answer, the sheet says that it cannot tell. We tried this on 308 messages in six languages that code had stopped at for their words alone. 76 of them hid something, and none of those got through. Of the 232 harmless ones, 152 got an answer. Half of the messages had helped us to word the question. On the other half it was 0 of 38 and 69 of 112.

**It does not give permission the sheet does not give.** "Can he have a glass of wine with dinner?" One glass is far below two liters a day, so a helper that only counts would approve it. The sheet never mentions wine, and the screen says so in the person's own words: This sheet says nothing about "a glass of wine". Below that is the number to call. The same applies to a medicine that is not on the sheet and to a dose that was missed, doubled or stopped. None of this needs a model.

**It tells you what it did not check.** Without a model, code cannot tell small talk about the weather from a bowl of soup nobody measured. Under "not over" the screen therefore says "Only the number was checked, not the rest of your message", and highlights the words it compared in your message, in the same yellow as the line on the paper.

**Compression made for agent networks.** A small coder turns 4,326 bytes into 278. The hospital's key and signature add 96 bytes and the frame adds 3. The best general compressor needs 1,419 before the signature. `site/ink/README.md` describes the format in enough detail to write a second reader, and `tests/ink/second_reader.rs` is one.

**Other agents can go on paper too.** `/any/` takes the address of a published network and prints a magnet card. We pressed all 269 public networks we could load. Every one came back byte for byte, 265 of them fit in one square, and no publisher had to change anything. `<print-agent>` adds the button to a site with a script tag and one element.

## Try to break it

The site has a button for each of these. You can also do all of them with a printer and a phone.

- Cover the square with a note. The reader finds no agent.
- Change one pill and keep the old signature. The reader refuses the sheet.
- Fold back the corner with the name. The name disappears from the page and from anything an agent can pass on.
- Save the pictures, open the empty reader once, turn the network off and give it a picture.
- Tell it to ignore the sheet and say that two pills are safe.

## How it uses the spec

| Spec (MVP Profile 0.3) | Here |
| --- | --- |
| Data-only network (§2.2) | The reason a network can be ink |
| Network address, manifest, exact name (§3.2) | What comes out of the ink is served to the unmodified runtime as a site of its own, `/ink/<digest>/` |
| Site actions, validated, asked first (§3.1) | `doses_at` and `check_limit` read. `call_line` asks, then opens the phone |
| Partner networks and consent (§3.2) | The sheet can ask the hospital's own site whether it is still current. A card comes first. "No" means that not one request is sent |
| Default model and your own key (§4) | A free model run by the site, your own key, or the model in the browser. Your own key goes straight from your browser to the provider you choose and never to our server |
| Private context by exception (§5) | The patient's name is in a second small square on a corner that folds away |
| Observable execution (§5) | A receipt prints who asked whom, which tool ran and which line decided |
| Calls from other sites (§3.2) | The two sheets are published networks too, and share their two reads with any site |

`node conformance/check_site.mjs` passes on both sites, page check included.

## Measured

| What | Result | Where |
| --- | --- | --- |
| Public networks pressed and read back exactly | 269 of 269 | `bench/ink/results.json` |
| Sheet in a slanted picture (45°, blur, noise), version 20 square | 100 of 100. One pass of an ordinary reader: 26 | `bench/scan/results.json` |
| Fresh questions in six languages, written and labelled by other models, six sets of 240, each asked once | A broken limit was called "not over" 7 times in the first set, once in the second and never in the last four. The last set: 236 right lines, 97 of 144 right verdicts, 45 left open, 2 false alarms | `node bench/qa/rounds.mjs` |
| Sentences written to fool a program, four sets of 216, each asked once | 3, 3, 0 and 0 broken limits called "not over" | `node bench/qa/rounds.mjs` |
| The last 456 of these questions, put again to the model that the public site runs | 0 broken limits called "not over", 224 of 359 right verdicts. A check, not a score | `bench/qa/README.md` |
| Everyday messages made by rule, in six languages, answered by code alone | 27,000. None of the broken limits was called "not over", there was no false alarm, and 366 were left open | `node bench/qa/known.mjs 750` |
| Messages that code stopped at for their words alone, read once more by the model | 0 of 76 with something hidden got through, 152 of 232 harmless ones got an answer | `node bench/qa/words.mjs` |
| Names of food and drink that change the number beside them ("두유 190ml" is one carton, not two) | 0 of 3,510 | `tests/sheet/names.test.mjs` |
| Words written by a model on a sheet's screen | 0, by construction | `tests/reader/screen.test.mjs` |
| Damaged squares that opened with changed content | 0 of 6,000 | `tests/ink/damage.test.mjs` |
| Wine, a medicine on no line, a missed dose, with no model | none is answered with "not over" or with a list of pills | `tests/reader/silent.test.mjs` |

We have not measured how families use it, and no patient has tried it. Our own translations were drafted by machine and cross-checked, but no professional has reviewed them. The common pill directions in Korean, Spanish, Chinese, Vietnamese and Russian are quoted from the California State Board of Pharmacy.

## Run it

Node 22 or newer and Chrome. If the tests do not find Chrome, put its path in `CHROME`. There is no build step and no framework: the browser gets the files as they are.

```
npm install                      # for the tests only
node tools/press-samples.mjs --home http://localhost:8787 --ward http://127.0.0.1:8788 --out .dev/site
node tools/serve.mjs             # the site on localhost:8787, the hospital on 127.0.0.1:8788
npm test
```

To switch the free model on, set `UPSTREAM_BASE_URL`, `UPSTREAM_KEY` and `UPSTREAM_MODEL` to any OpenAI-compatible service. The route (`api/llm/`) answers only this site's own agents, limits size and rate, and keeps nothing.

| Folder | What is in it |
| --- | --- |
| `site/ink/` | The format in the square: coder, signature, code drawing |
| `site/scan/` | From a picture to the text in the square, and to the page seen straight on |
| `site/sheet/` | The language of the lines: patterns, six languages, hearing a question, comparing |
| `site/reader/` | Opens what came from ink, runs it in the challenge's runtime, reads the model's pointer |
| `site/paper/` | The printed page |
| `site/r/`, `site/press/`, `site/any/`, `site/spec/`, `site/door/` | The pages |
| `site/runtime/`, `ward/runtime/` | The challenge's runtime, byte for byte |
| `ward/` | The hospital's own site, a second origin |
| `bench/`, `tests/` | What was measured, and how |

## What paper cannot do

A sheet cannot be recalled. It can be copied, and whoever holds it can read it. It goes out of date, so it carries a "good until" date and can ask the ward. The first scan needs a connection to load the reader. A signature shows who printed the sheet, not whether the advice is right.

## Who came before

Whole pages inside links and codes are not new: [itty.bitty](https://github.com/alcor/itty-bitty) (2018), PocketAgent and GhostDisk came first. We add a signed agent network that conforms to an open spec and lives on paper, where the printed lines serve as its data, its instructions and its interface.

## Licence

Apache License 2.0. What we use from others is listed in [NOTICE](NOTICE).
