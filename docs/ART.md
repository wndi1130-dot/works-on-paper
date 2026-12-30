# Art direction

One picture: **a white enamel fridge door on a bright morning, with real paper on it.** Everything on the page is an object that could be on that door. If a thing has no physical reason to be there, it is not there.

## Rules

1. The paper is the hero. It is the largest, sharpest, calmest thing on screen. Never tilt it more than 0.6 degrees, never tint it, never put an effect on it.
2. Warmth comes from the door: magnets, a receipt, sticky notes, a pizza magnet. Three warm things in view at once, not eight.
3. Light comes from the upper left, soft window light. Every shadow agrees with it: short, blue-grey `rgb(38 52 58 / .22)`, offset right and down. No glow, no coloured shadow, no gradient used as decoration.
4. Colour is rationed. Enamel, paper and ink carry the page. Highlighter yellow is used only for "this line decided". Red is used only for danger and for one magnet.
5. Type does the hierarchy. No boxes around text that does not need one. No pills, no chips, no icons in circles, no emoji, no badges.
6. Motion is what the object would do: paper slides, a magnet clicks down, a receipt feeds, a highlighter strokes left to right. 120 to 420 ms, ease-out. Under `prefers-reduced-motion` things are simply in their end state.
7. Words on the interface are short and plain, sentence case, no exclamation marks. A button says what happens: "Read this sheet", not "Try it now".

## Tokens (`site/ui/tokens.css`)

| Token | Value | Use |
| --- | --- | --- |
| `--enamel` | `#E8EDEB` | the door |
| `--enamel-hi` | `#F6F9F8` | light falling on it |
| `--enamel-lo` | `#CFD8D6` | seams, edges |
| `--paper` | `#FFFFFF` | sheets |
| `--ink` | `#14191B` | text |
| `--ink-2` | `#4A5559` | secondary text, 7:1 on paper |
| `--rule` | `#B9C3C4` | hairlines on paper |
| `--marker` | `#FFF04A` | highlighter, `mix-blend-mode: multiply` over ink |
| `--pen` | `#1F46C8` | links, focus, handwriting |
| `--stop` | `#C8261B` | danger, one magnet |
| `--leaf` | `#1E7A4C` | one magnet, "within the limit" |
| `--sun` | `#F2B705` | one magnet |
| `--note` | `#FFE98A` | sticky notes |

Contrast: body text at least 7:1, large text at least 4.5:1, focus ring 3 px `--pen` with 2 px gap.

Dim kitchen: when the system asks for dark, the door becomes a kitchen with the light off: enamel `#20282B`, paper stays paper at `#F3F1EA`. The words on the door turn light, the shadows get darker, and the focus ring becomes `#9DB2FF` because the pen is too dark to see there. The colours on the paper stay the same.

## Type

- **Atkinson Hyperlegible Next** (variable, OFL) for the sheet and the interface. It was drawn by the Braille Institute for low-vision readers, which is the reason to use it.
- **Atkinson Hyperlegible Mono** for the receipt, for code and for text that is pasted in.
- Translations: subset files of Noto Sans KR, Noto Sans TC and Noto Sans (Vietnamese, Cyrillic), only the characters the phrase book needs, weights 400 and 700.
- Sizes on the door: 15 / 17 / 21 / 28 / 44. Line length at most 62 characters.
- Tabular figures wherever numbers line up.
- **No slashed zero.** The typeface draws its zero with a slash. On a medicine line that is a known hazard: the ISMP list of error-prone symbols warns that a slashed zero has been read as 4, 6, 8 and 9. Our font files carry a plain zero (the licence allows changes).
- Amounts of 1,000 and more are printed with a comma, as the same list asks.

## The sheet (US Letter, also safe on A4 with 15 mm margins)

- A serious, beautiful document in black on white that survives a bad copier. No grey fills under text. No colour needed.
- Top left: issuer in small text, then the title, large: **Going home** / **Storm sheet**. Top right: the name corner behind a dashed fold line.
- Lines are numbered in the margin with large tabular figures, because the number is how everyone refers to a line.
- Medicines are rows with four columns, morning, noon, evening, bedtime. Pills are filled circles, one per pill. An empty slot is a small dash, never blank.
- Groups are separated by space and one heavy rule, with a short heading. "Call 911" stands alone, reversed white on black.
- The square: 64 mm, lower right, 4-module quiet zone, not across a fold at 1/3 or 2/3 height. Beside it: **Scan it and ask in your language.** Then: "The whole helper is printed in this square. It takes 377 bytes, and after the first time it needs no signal."
- Four corner marks of different shape, 5 mm, for flattening the photograph.
- Under the title: the printed date and the date until which the sheet is good.
- Footer: issuer, sheet number, the first 8 characters of the SHA-256 of the key, and a line that says the example is made up.
- The translated sheet uses the same grid and the same boxes, so the two register exactly.

## The door (first screen, desktop 1440 x 900)

- Letters spell WORKS ON PAPER, top left, plastic fridge letters, slightly uneven, one or two can be nudged.
- The discharge sheet hangs left of centre from two round magnets, about 48% of the width, cropped by the bottom of the screen. Its square is visible without scrolling.
- The phone lies over it at the right, about 300 px wide, a plain dark slab with a thin rim. It is held by nothing, and can be dragged.
- One sentence and one instruction, printed on the enamel, right of the letters.
- Right edge: the receipt hangs from one magnet and grows as agents work. Below it the pizza magnet and the storm sheet, half seen, each a button.
- Sticky notes with questions sit where the phone was, after the first read.
- The seam of the lower door starts the second screen.

## On a phone

There is no drawn phone: the visitor is holding one. The sheet fills the width. A strip of glass the width of the screen lies across it and can be dragged down the page; under it the line is in the chosen language. The question box is at the bottom, within reach of a thumb.

## Do not

Purple, teal-to-violet, glass, neon, dark hero with glowing code, bento cards, three-column feature grids, floating blobs, fake testimonials, "AI-powered", rocket words.
