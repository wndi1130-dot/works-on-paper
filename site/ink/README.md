# Ink 1

A network of agents as bytes, as text and as a square. This page is meant to be enough to write a second reader in any language. `tests/ink/second_reader.rs` is one, in Rust, written from this page; a test compares the two.

`press` makes ink, `unpack` opens it, `warm` gets both ready. Their types are in `ink.js`. All numbers are unsigned unless said otherwise, `>>` keeps the sign, and all arithmetic is on integers that wrap at 32 bits.

## 1. The rows

UTF-8 text, two or three rows joined by one `\n`:

1. the name, `^[A-Za-z0-9_.-]{1,64}$`
2. the network, exactly as `JSON.stringify(JSON.parse(file))` writes it: an object with a list `tools`
3. optional: `{"<action>":{"as_of":"YYYY-MM-DD","result":<any JSON>}}`, at least one action, those two keys only

A name slip has three other rows: `slip`, the digest of its sheet, a name of 1 to 80 characters on one line, in Unicode form C, with no blank at either end.

## 2. The frame

| Bytes | Meaning |
| --- | --- |
| 1 | `0x10` unsealed, `0x11` sealed, `0x12` name slip. Refuse anything else. |
| 1 to 3 | length of the rows, LEB128: seven bits a byte, lowest first, top bit set when more follow. No padding. At most 65,536. |
| 96 or 2 | sealed: Ed25519 public key (32) and signature (64) over `ink1\n` and the rows. Otherwise: the first two bytes of SHA-256 of the rows. |
| rest | the stream of section 4 |

**Digest**: SHA-256 of the rows, in lowercase base32 (RFC 4648), the first 16 characters.

**Refuse before working**: text over 6,000 characters, stream over 4,000 bytes, rows over 65,536. **Refuse after**: a check or seal that is wrong, JSON deeper than 32, more than 64 tools, JSON not in the form of row 2. There is exactly one frame for each unsealed text, so compare rather than repair.

## 3. The text and the square

Characters `0-9A-Z$*+-./:` count 0 to 42 in that order. Two bytes are the number `256 a + b`, written as three characters, lowest first; a last single byte is two. Then one `0`, which readers take off. A scanned address holds the text after its `#`.

The QR code has two segments: the address with its `#` in byte mode, the text in alphanumeric mode. Its level is M in the smallest version that fits, up to 26, and L after that. M was measured against Q at the same printed width of 64 mm: of 416 pictures of a tilted, blurred, folded or partly covered page, one pass of an ordinary reader read level M (versions 16 and 17, one for each sheet) in 209 and level Q (versions 19 and 20) in 168; our own reader read 360 and 359 (`bench/scan/results.json`, `level_choice`). With our own reader, Q was better only where a thumb covered a fifth of the square. The ordinary reader did better with Q there too, and it read a few more with Q when a thumb covered 15% of the square (13 against 11) and when the page had a crease of 20 degrees (8 against 7).

## 4. The stream

An arithmetic coder. `low = 0`, `high = 2^32 - 1`, `value` = the first four bytes, highest first; bytes past the end are zeros. For each bit, highest first, with `p` from section 5:

    range  = high - low
    middle = low + (range >> 16) * p + (((range & 65535) * p) >> 16)
    bit    = 1 if value <= middle, then high = middle; else 0 and low = middle + 1
    while the top bytes of low and high are equal: shift low, high and value left by 8; low takes in 0, high 255, value the next byte

The writer ends with the fewest bytes (0 to 4) that name a number from `low` to `high` when zeros follow, and the smallest such number. Refuse a stream with a different ending. Refuse at once a byte below 32 that is not `\n`, a byte above 244, or a reader that has taken more than four bytes past the end.

## 5. The guess

The same model reads `primer.js` (UTF-8) first and then the rows, without a break. `p` is the chance of a 1, of 65,536. Everything starts at 0 unless a start is given.

**Tables.** `L` = 32768 40793 47911 53581 57724 60568 62428 63607 64357 64820 65097 65270 65374 65437 65476 65500 65514 65523 65528 65531 65533 65534 65535 65535 65535.
- `squash(d)`, for d = 0 to 2047: `(L[d>>7] * (128 - (d&127)) + L[(d>>7)+1] * (d&127)) >> 7`. For d < 0: `65536 - squash(-d)`. `squash(-2048) = squash(-2047)`.
- `stretch(q)`, q = 0 to 4095: the smallest d from -2047 up with `squash(d) >= 16 q + 8`, or 2047.
- `clamp(d)` keeps d within -2047 to 2047. `stir(a, b)`: `h = (a ^ b * 0x2545F491) * 0x5BD1E995`, then `h ^ (h >> 15)` with zeros shifted in.

**Histories.** What was seen in one place: (zeros, ones, last bit). With `few` the smaller count and `many` the larger, it exists when few <= 3 and many <= 40, 30, 12, 5 for few = 0, 1, 2, 3. When one count is 0, `last` is the bit seen, or 0 for (0, 0). Number them from 0 in the order of zeros + ones, then ones, then last: 251 in all. After a bit, its own count grows by 1; the other count, if above 2, becomes the number of binary digits it has; then the first is lowered until the history exists. The first guess for a history is `floor((2 ones + 1) * 65535 / (2 (zeros + ones + 1)))`.

**State.** `B` is the bits of this byte so far after a leading 1, `N` the same for this half byte. `c1` is the last byte, `c2`, `c3` the last two and three as one number, newest lowest.
- `word`: letters (A-Z, a-z, bytes from 128) and digits not right after an escaping `\`: `word = (word + (c | 32) + 1) * 0x2F0B4C47`. Any other byte ends it: if it is not 0, `before = word`, `word = 0`.
- `shape = shape << 4 | kind`: 1 a letter below 97, 2 other letters, 3 digit, 4 space, 5 `"`, 6 `.`, 7 `,`, 8 `\`, 9 the rest.
- `string`: 0 at an opening `"`; for each byte inside that is neither `\`, nor escaped, nor the closing `"`: `(string + c + 1) * 0x01000193`. `key` becomes `string` at a `:` outside strings.
- Counting lines: `digits` starts at -1. An escaped `n` sets `digits = number = 0`; an opening `"` sets those and `line = 0`. Otherwise, while `digits >= 0`: a digit with `digits < 4` makes `number = 10 number + digit` and `digits + 1`; anything else sets `line = number` if it is `.` and `digits > 0`, and then `digits = -1`. This comes before the string rule. `next` is character `digits` of `line + 1` in decimal, or `.` past its end.

**Nine contexts**, set at each new byte:

    0 stir(c1, 1)                                 5 stir(string ^ key * 0x3D4D51CB, 6)
    1 stir(c2, 2)                                 6 stir(word ^ c1, 7)
    2 stir(c3, 3)                                 7 stir(word ^ before * 0x2F0B4C47, 8)
    3 stir(shape & 0xFFFFF, 4)                    8 stir(next, 9) if digits >= 0,
    4 stir(key ^ c1 * 0x01000193, 5)                else stir(shape ^ c1 * 0x01000193, 10)

One table of 2^18 rows of 16 bytes serves all nine. At each half byte, for each context in order: `h = stir(context, B + 1)`, check `h >> 24` (zeros shifted in), row `h & (2^18 - 1)` or that number `^ 1`. Take the first whose byte 0 is the check. If neither: take the one with the smaller byte 1 (the first when equal), clear it, write the check. Byte `N` of the row is the history.

**Match.** `at` bytes have been read. After each byte: if `length > 0`, then `from` and `length` grow by 1. Slot = `stir(last four bytes, 0) >> 16` (zeros shifted in). If `length = 0`: let `f = seen[slot]`, count how many bytes before `f` equal those before `at`, at most 32 and at most `f`; if 5 or more, `from = f`, `length =` that count. Then `seen[slot] = at`. The match expects the next bit of byte `from`.

**Mix.** Eleven inputs: `stretch(guess[context][history] >> 4)` for each context, or 0 for history 0; the match, `stretch(trust[min(length, 63)] >> 4)`, negative when it expects a 0, or 0 without one; `stretch(plain[B] >> 4)`. `trust` starts at 56000, `plain` at 32768.
Three sets of eleven weights, each starting at 12000: number `B`; number `256 + c1`; number `512 + 16 r + known + (64 if word is not 0)`, with `r` = 0 for no match, 1 for length below 16, 2 below 32, 3 otherwise, and `known` = contexts whose history is not 0.
- `out[s] = clamp(sum of ((input * weight) >> 8) >> 8)`
- `mixed = clamp(sum of ((out[s] * top[B][s]) >> 8) >> 8)`, `top` starting at 21845.
- `fix` has 1,024 lists of 33, entry i starting at `squash(128 i - 2048)`, the last at `squash(2047)`. List `(stir(c1, 77) ^ B) & 1023`, `i = (mixed + 2048) >> 7`, `w = (mixed + 2048) & 127`: `fixed = (fix[i] * (128 - w) + fix[i + 1] * w) >> 7`.
- `p = (squash(mixed) + fixed) >> 1`, kept within 4 to 65532.

**Learn**, once the bit is known; `T` = 65535 for a 1, else 0:
- `top[B][s] += (out[s] * ((65536 bit - squash(mixed)) >> 3) + 8192) >> 14`
- `e = ((65536 bit - squash(out[s])) * 5) >> 3`; unless -512 < e < 512, each weight of set s `+= (input * e + 8192) >> 14`
- each context whose history is not 0: `guess += (((T - guess) >> 1) * floor(131072 / (2 n + 3))) >> 15`, n = times this guess was moved before, at most 255. Then its history takes the bit, 0 included. One context after another, since two may share a row.
- `plain[B] += (T - plain[B]) >> 5`. `fix[i]`, or `fix[i + 1]` when w >= 64: `+= (T - it) >> 6`.
- a match: `trust[min(length, 63)] += (R - it) >> 6`, R = 65535 if it was right, else 0 and `length = 0`.

## 6. Why it is small

The primer (`tools/primer/`) holds the challenge's public examples, common words and the standing words of our sheets, never a line of a sheet. `bench/ink/results.json` has the sizes with and without our words, and where the bytes of a sheet go.
