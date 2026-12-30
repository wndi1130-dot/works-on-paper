# Works on Paper: design

**In one sentence.** A sheet of paper that is an AI agent: its helpers, its facts, its limits and its signature are printed in one square, and the challenge's own runtime runs it from the picture of the page.

**In one image.** A hand takes a sheet off a fridge door. "This is the agent."

Second edition, 23 December 2026, after two hard reviews. What changed is in §12.

## 1. Reasoned backwards from the day it wins

1. *A judge can retell it in one breath.* "They printed an agent on a hospital sheet, turned the Wi-Fi off, and it still answered."
2. *They did not have to believe us.* They downloaded two pictures of paper, opened an empty reader, cut the network and it ran. They put a sticky note on the square and it stopped. They changed one pill and it refused.
3. *They saw agents, not a clever leaflet.* A receipt printed who did what: which agent heard the question, which one it asked, which tool ran, which printed line decided.
4. *It could not have been an ordinary app.* The network file came out of ink, and the unmodified runtime loaded it as it loads any site.
5. *It is for someone.* See §2.
6. *Others can use it tomorrow.* Published networks go on paper with the same library. We pressed all 269 we could load, the challenge's own example included, and 265 fit in one square.

Anything that serves none of these six is out.

## 2. Who it is for

**A family with a discharge sheet they cannot read.**
- In a 2025 study at one hospital, 8% of patients who prefer a language other than English got discharge instructions in it, against 100% of English speakers (BMC Health Services Research, PMC11844009, n = 100 each).
- 40 to 80% of medical information is forgotten at once, and almost half of what is remembered is wrong (Kessels 2003, PMC539473).
- At one allergy clinic with 1,418 young patients, 52.3% of those whose first language is not English had turned on the patient portal, against 81.8% of the others (adjusted odds ratio 0.43, 95% CI 0.29 to 0.62; PLOS One 2026, 10.1371/journal.pone.0346248).
- Machine translation of critical text must be reviewed by a qualified human translator (45 CFR 92.201(c)(3)).

**A kitchen with no power and no signal.**
- After Hurricane Maria more than 95% of cell sites in Puerto Rico were out (FCC, 2018). A chatbot was no use. The paper on the fridge was.

Paper can reach both. It is printed anyway, it needs no account, and it is still there when the network is not. No patient has tried this sheet yet.

## 3. The gap and the moat

**Gap (counted 23 December 2026).** The challenge lists 273 agent sites. All 273 meet a person on a web page. None is on an object, none uses a camera, and about four work offline.

**Moat.**
1. **One sentence, three readers.** The line printed on the paper, the line the model reads and the line the code runs are the same string: `Weight up 3 lb or more in 1 day: call Ward 5 West.` A person reads it. Code parses it and does the arithmetic. The agent cites it by number. All three work from the same text.
2. **The model cannot write to you. It can only point.** It names printed lines by number, and it can quote words you typed. Every word and number on a sheet's screen is the paper's, a fixed phrase, code's arithmetic or your own. A model that is wrong, tricked or hostile can point at the wrong line, but it cannot add words of its own.
3. **Review the phrase book once, not every sheet.** Lines are built from fixed sentence patterns, so each has one form in six languages. Our translations are machine drafts today, and one professional review would cover every sheet. The common pill directions use the wording the California State Board of Pharmacy publishes.
4. **A small coder that makes it fit.** The take-home network with three agents and thirteen lines is 4,326 bytes of text. The coder makes that 278 bytes. With the frame it is 281, and with the hospital's key and seal 377. The best general compressor needs 1,419.
5. **It works with what exists.** No publisher changes a byte.

**What we do not claim.** Whole pages inside links and codes are not new: itty.bitty (2018), PocketAgent and GhostDisk came first and are credited. A paper sheet is not secret, cannot be recalled and can be copied. New here: a signed, conforming agent network on paper whose printed lines are its data, its prompt and its interface at once.

## 4. The three things on the door

| | What it is | What it proves |
| --- | --- | --- |
| **Going home** | A discharge sheet from Marrow Point General. Agents `sheet_guide`, `dose_clock`, `limit_watch`. | The main story. Six languages, pills by time of day, limits, a call, the ward desk. |
| **Storm sheet** | From the Marrow Point Emergency Office. Agents `storm_guide`, `outage_watch`. | Different agents, different facts, same reader. The case where offline matters most. |
| **Little Oven Pizza** | A fridge magnet. The challenge's own example network, not one byte changed, with its menu printed as a dated copy. | Other agents go on paper too. Reads travel as a dated copy, writes need the home site. |

Marrow Point is the made-up town of the challenge's examples. All people, hospitals and numbers are made up and say so.

## 5. What happens

**On the door (desktop).** The phone slides over the square on the first sheet and reads it: real pixels of the real print file, through the real decoder. It then shows the same sheet in Korean, in place, wherever you drag it. Tap a sticky note or type. The receipt prints each step as the agents work. The line that decided gets a stroke of highlighter on the paper.

**On a phone.** Scan the square with the ordinary camera, or open the reader and point it. The reader finds the sheet, takes one sharp frame, flattens it and lays the translation on the photograph of *your* paper. Below it are large lines, one question box and read-aloud.

**Order of work, each step without the next:**

| Needs | What works |
| --- | --- |
| Nothing (no network, no AI) | Every line in six languages, tonight's pills, the limit check, read-aloud, common questions |
| A model on the device (Chrome's built-in one) | The printed agents, free questions, still with no network |
| The site's own free model, or your own key | The same on phones without a built-in model |
| The network, after you agree on a card | Ask the ward desk: is this sheet still current, please call me back |

**Break it yourself.** Cover the square. Change a pill. Turn off the Wi-Fi. Hold a different sheet. Each has a button on the door and a way to do it for real.

## 6. How an answer is made

1. The front agent reads the question. It has the printed lines in its own instructions.
2. It hands off to `dose_clock` or `limit_watch`, which call a tool. Tools are code.
3. **Amounts must be yours.** A tool refuses an amount that is not in what the person typed. A model cannot turn 1.5 into 15.
4. Code states the verdict as soon as the tool returns: "Over the limit on line 9. Call Ward 5 West."
5. The lines are shown in the reader's language from the phrase book, with the printed English under them.
6. When no line answers, the agent quotes what you asked about: "This sheet says nothing about “take both tonight”." Then comes the line that says who to call. The quotation is cut from your own text, never from the model's.

What code cannot check: whether the helper pointed at the most useful line. That is measured in `bench/qa` and reported as it is.

## 7. How it uses the spec

| Spec | Here |
| --- | --- |
| §2.2 data-only network | The reason it can be ink |
| §3.2 network URL, manifest, exact name | The ink is served to the unmodified runtime as a site at `/ink/<digest>/` |
| §3.1 site actions, validation, ask first | `website_doses_at`, `website_check_limit` read. `website_call_line` asks first, then opens the dialer |
| §3.2 partner network, consent | The ward desk, a second origin, only after a card that shows what would go there: the question, the sheet's number and the name on the corner |
| §4 default inference, own key | Site-funded, own-key and on-device routes behind the same address |
| §5 private context by exception | The name is in its own code on a corner. Fold the corner and it is absent |
| §5 observable execution | The receipt |
| §7 integrity, local inference, accessibility | Signature, built-in model, six languages and read-aloud |

The page conforms with no paper at all: `agent-manifest.json`, network files, runtime and chat are there for any caller.

## 8. Security

- Ink is untrusted input. Fixed limits before unpacking, schema after, no HTML from ink.
- The reader writes the manifest. A sheet cannot name an action module, a model address or a tool of its own. Its only possible partner is the site its issuer signs for.
- Four states, in words: "Signed by Marrow Point General", "Signed, sender not checked yet", "Not signed", "Changed after it was signed" (refused).
- What the scan opens has its data after `#`, which browsers do not send to servers. The reader removes it from the address bar at once.
- Strict content policy, no third-party script, no analytics, no storage of what a sheet says unless the visitor keeps it.
- The free model route takes only this site's networks, caps size and rate, and stores nothing.

## 9. Said on the page: what paper cannot do

It cannot be recalled. It can be copied, and whoever holds it can read it. It goes out of date, so it carries a "good until" date and can ask the ward. The first scan needs a signal once, to get the reader. A signature says who printed it, not that the advice is right. Our own translations are machine-drafted and cross-checked, and no professional has reviewed them yet. Not for real patients.

## 10. Look

See `docs/ART.md`. A white enamel fridge door in daylight, real paper, magnets, one receipt. The sheet is a serious document that a hospital would be proud of. The door is where the warmth is.

## 11. Done means

1. `node conformance/check_site.mjs` passes on both origins, page check included, with no FAIL and no REVIEW.
2. The runtime folder is byte for byte the published one, and it runs the network that came from pixels.
3. Two downloaded pictures and the empty reader work with the network off after one visit.
4. The sample codes are at most 700 bytes and version 22, and read at 45 degrees, with blur, noise and a crease (`bench/scan`).
5. 269 of 269 public networks survive press and unpack byte for byte after canonical JSON.
6. `bench/qa`: 0 words written by a model on a sheet's screen, whatever the model sends (property test), and the right line and verdict measured with a live model on questions in six languages that nobody had seen before, each set asked once.
7. A changed pill, a cut code and a foreign key each end in the right words, never in an answer.
8. Everything the drag and the camera do can be done with a keyboard and a screen reader. No serious axe finding.
9. The door is usable within 2 seconds on a mid-range laptop. Dragging holds 60 frames a second.
10. It has been printed and read from real paper by a real phone. (Needs a person. Listed as not done until it is.)

## 12. Changed after review

- Cut: live tracked overlay on moving video. One sharp frame, flattened, is steadier and looks better.
- Cut: "handed to exactly one family". Paper can be copied, so the claim is about portability.
- Changed: typed data became plain sentences that parse. One string for the person, the model and the code.
- Changed: "every number must be on the sheet" became "the model writes no number", and then "the model writes nothing". A list of forbidden words was 40 KB long, held back harmless sentences and could still miss one. Pointing needs no list.
- Added: the receipt, the break-it tests, the downloadable pictures, the empty reader, the storm sheet, the magnet, on-device agents.
- Kept against advice to cut: the draggable phone, because it reads real pixels and says so; the folded name corner, because it is the spec's private context as an object.
