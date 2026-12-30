// The guesser: given all the text so far, how likely is the next bit a 1?
// Integers only, so that every engine makes the same guesses. One guess that differs in the last
// place and nothing after it could be read back.
// README.md in this folder says the same in words, for a second reader in another language.

// ---------------------------------------------------------------------------------------------
// Fixed tables

/** 65536 / (1 + e^-x) for x = 0, 0.5, 1 ... 12. Below zero it mirrors. */
const LOGISTIC = [32768, 40793, 47911, 53581, 57724, 60568, 62428, 63607, 64357, 64820, 65097, 65270, 65374, 65437, 65476, 65500, 65514, 65523, 65528, 65531, 65533, 65534, 65535, 65535, 65535];

/** squash: from the logistic domain (256 is 1.0) to a probability of 65536. Index is d + 2048. */
const SQUASH = new Uint16Array(4096);
/** stretch: the way back, from a probability of 4096. */
const STRETCH = new Int16Array(4096);

for (let d = 0; d < 2048; d++) {
  const i = d >> 7, part = d & 127;
  const p = (LOGISTIC[i] * (128 - part) + LOGISTIC[i + 1] * part) >> 7;
  SQUASH[2048 + d] = p;
  SQUASH[2048 - d] = 65536 - p;
}
SQUASH[0] = SQUASH[1];
for (let p = 0, d = -2047; p < 4096; p++) {
  while (d < 2047 && SQUASH[2048 + d] < p * 16 + 8) d++;
  STRETCH[p] = d;
}

// A history is what one context has seen in one place: how many zeros, how many ones, and which
// came last. 251 of them are enough. CAP[fewer] is the most the larger count may reach.
const CAP = [40, 30, 12, 5];
const NEXT = new Uint8Array(512); // history * 2 + bit -> history
const FIRST_GUESS = new Uint16Array(256);

(() => {
  /** @type {{ zeros: number, ones: number, last: number }[]} */
  const all = [];
  const number = new Map();
  const fits = (/** @type {number} */ a, /** @type {number} */ b) => Math.min(a, b) < CAP.length && Math.max(a, b) <= CAP[Math.min(a, b)];
  // Numbered by how much they have seen, so a smaller number is the one to give up first.
  for (let seen = 0; seen <= CAP[0]; seen++)
    for (let ones = 0; ones <= seen; ones++)
      for (let last = 0; last < 2; last++) {
        const zeros = seen - ones;
        if (!fits(zeros, ones) || (ones === 0 && last === 1) || (zeros === 0 && ones > 0 && last === 0)) continue;
        number.set(`${zeros},${ones},${last}`, all.length);
        all.push({ zeros, ones, last });
      }
  all.forEach(({ zeros, ones }, at) => {
    FIRST_GUESS[at] = Math.floor(((2 * ones + 1) * 65535) / (2 * (zeros + ones + 1)));
    for (let bit = 0; bit < 2; bit++) {
      let same = (bit ? ones : zeros) + 1;
      let other = bit ? zeros : ones;
      if (other > 2) other = 32 - Math.clz32(other); // a surprise makes old evidence count for less
      while (!fits(same, other)) same--;
      NEXT[at * 2 + bit] = number.get(bit ? `${other},${same},1` : `${same},${other},0`);
    }
  });
})();

/** How far a guess moves after it was seen n times: 65536 / (n + 1.5). */
const PACE = new Uint16Array(256);
for (let n = 0; n < 256; n++) PACE[n] = Math.floor(131072 / (2 * n + 3));

// ---------------------------------------------------------------------------------------------
// The guesser. Nine contexts each give an opinion on the next bit, a match with earlier text gives
// one more, and three small sets of weights learn whom to believe.

const CONTEXTS = 9;
const INPUTS = CONTEXTS + 2; // the contexts, the match, and the byte so far on its own
const ROWS = 1 << 18; // 16 bytes each: a check byte, then a history for each of the 15 places in half a byte
const HISTORY = 1 << 17; // the primer and the longest rows fit in this
const MATCH_MIN = 5;
const SETS = 3;
const REACH_SET = 512; // the first 512 weight sets are chosen by the byte so far and by the byte before
const FIXES = 1024;

/** Stirs two numbers into 32 bits. @param {number} a @param {number} b */
const stir = (a, b) => {
  const h = Math.imul(a ^ Math.imul(b, 0x2545f491), 0x5bd1e995);
  return h ^ (h >>> 15);
};

/** @param {number} d */
const clamp = (d) => (d > 2047 ? 2047 : d < -2047 ? -2047 : d);

export class Guesser {
  constructor() {
    // What each context has seen, and what such a history has meant so far.
    this.rows = new Uint8Array(ROWS * 16);
    this.fours = new Int32Array(this.rows.buffer); // the same bytes four at a time, to clear a row quickly
    this.hash = new Int32Array(CONTEXTS);
    this.row = new Int32Array(CONTEXTS);
    this.guess = new Uint16Array(CONTEXTS * 256);
    this.seen = new Uint8Array(CONTEXTS * 256);
    for (let i = 0; i < CONTEXTS; i++) this.guess.set(FIRST_GUESS, i * 256);
    this.plain = new Uint16Array(256).fill(32768);

    // Who is believed.
    this.input = new Int32Array(INPUTS);
    this.weight = new Int32Array((REACH_SET + 128) * INPUTS).fill(12000);
    this.top = new Int32Array(256 * SETS).fill(21845);
    this.setAt = new Int32Array(SETS);
    this.setOut = new Int32Array(SETS);
    this.mixed = 0;
    this.fix = new Uint16Array(FIXES * 33);
    for (let i = 0; i < this.fix.length; i++) this.fix[i] = SQUASH[Math.min(4095, (i % 33) * 128)];
    this.fixAt = 0;

    // The text so far, and where the last four bytes were seen before.
    this.text = new Uint8Array(HISTORY);
    this.at = 0;
    this.lastSeen = new Int32Array(1 << 16);
    this.matchGuess = new Uint16Array(64).fill(56000);
    this.matchAt = 0;
    this.matchLength = 0;
    this.matchBit = -1;

    // Where we are.
    this.byte = 1; // the bits of this byte so far, after a leading 1
    this.node = 1; // the same for this half byte
    this.last4 = 0;
    this.word = 0;
    this.wordBefore = 0;
    this.shape = 0;
    this.inString = 0;
    this.escaped = 0;
    this.string = 0;
    this.key = 0;
    this.line = 0; // the number of the numbered line we are in
    this.lineNumber = 0; // the number being read at the start of a line
    this.lineDigits = -1; // how many digits of it, or -1 past the start of a line

    /** The chance that the next bit is 1, of 65536. */
    this.p = 32768;
    this.setContexts();
    this.findRows();
    this.predict();
  }

  /** Become the same as another guesser. @param {Guesser} other */
  copy(other) {
    const mine = /** @type {any} */ (this);
    for (const [name, value] of Object.entries(other)) {
      if (typeof value === "number") mine[name] = value;
      else if (name !== "fours") mine[name].set(value);
    }
    return this;
  }

  /** Learn that the next bit was `bit`, and guess the one after. @param {number} bit */
  update(bit) {
    const { rows, row, guess, seen, plain, fix, matchGuess, input, weight, top, setAt, setOut } = this;
    const { node, byte } = this;
    const target = bit ? 65535 : 0;

    const topError = ((bit << 16) - SQUASH[this.mixed + 2048]) >> 3;
    for (let s = 0; s < SETS; s++) {
      const from = setAt[s], out = setOut[s];
      top[byte * SETS + s] += (Math.imul(out, topError) + 8192) >> 14;
      const error = (((bit << 16) - SQUASH[out + 2048]) * 5) >> 3;
      if (error > -512 && error < 512) continue; // a set that was right already has nothing to learn
      for (let i = 0; i < INPUTS; i++) weight[from + i] += (Math.imul(input[i], error) + 8192) >> 14;
    }
    for (let i = 0; i < CONTEXTS; i++) {
      const slot = row[i] + node, history = rows[slot];
      if (history) {
        const g = i * 256 + history, n = seen[g], old = guess[g];
        guess[g] = old + (Math.imul((target - old) >> 1, PACE[n]) >> 15);
        if (n < 255) seen[g] = n + 1;
      }
      rows[slot] = NEXT[history * 2 + bit];
    }
    plain[byte] += (target - plain[byte]) >> 5;
    fix[this.fixAt] += (target - fix[this.fixAt]) >> 6;
    if (this.matchBit >= 0) {
      const m = Math.min(this.matchLength, 63), right = this.matchBit === bit;
      matchGuess[m] += ((right ? 65535 : 0) - matchGuess[m]) >> 6;
      if (!right) this.matchLength = 0;
    }

    this.byte = byte * 2 + bit;
    this.node = node * 2 + bit;
    if (this.byte > 255) {
      this.take(this.byte & 255);
      this.byte = 1;
      this.setContexts();
    }
    if (this.node > 15) {
      this.node = 1;
      this.findRows();
    }
    this.predict();
  }

  predict() {
    const { rows, row, guess, input, weight, top, setAt, setOut, fix } = this;
    const { node, byte, matchLength } = this;

    let known = 0; // contexts that have been here before
    for (let i = 0; i < CONTEXTS; i++) {
      const history = rows[row[i] + node];
      if (history) {
        input[i] = STRETCH[guess[i * 256 + history] >> 4];
        known++;
      } else input[i] = 0;
    }
    input[CONTEXTS] = this.matchOpinion();
    input[CONTEXTS + 1] = STRETCH[this.plain[byte] >> 4];

    const reach = matchLength === 0 ? 0 : matchLength < 16 ? 1 : matchLength < 32 ? 2 : 3;
    setAt[0] = byte * INPUTS;
    setAt[1] = (256 + (this.last4 & 255)) * INPUTS;
    setAt[2] = (REACH_SET + reach * 16 + known + (this.word ? 64 : 0)) * INPUTS;

    const f0 = setAt[0], f1 = setAt[1], f2 = setAt[2];
    let s0 = 0, s1 = 0, s2 = 0;
    for (let i = 0; i < INPUTS; i++) {
      const x = input[i];
      s0 += Math.imul(x, weight[f0 + i]) >> 8;
      s1 += Math.imul(x, weight[f1 + i]) >> 8;
      s2 += Math.imul(x, weight[f2 + i]) >> 8;
    }
    setOut[0] = clamp(s0 >> 8); setOut[1] = clamp(s1 >> 8); setOut[2] = clamp(s2 >> 8);
    let mixed = 0;
    for (let s = 0; s < SETS; s++) mixed += Math.imul(setOut[s], top[byte * SETS + s]) >> 8;
    mixed = clamp(mixed >> 8);
    this.mixed = mixed;

    // Last correction: when the mix said this much at a place like this, how often was it right?
    const step = (mixed + 2048) >> 7, part = (mixed + 2048) & 127;
    const at = ((stir(this.last4 & 255, 77) ^ byte) & (FIXES - 1)) * 33 + step;
    this.fixAt = at + (part >> 6);
    const fixed = (fix[at] * (128 - part) + fix[at + 1] * part) >> 7;
    const p = (SQUASH[mixed + 2048] + fixed) >> 1;
    this.p = p < 4 ? 4 : p > 65532 ? 65532 : p;
  }

  /** What followed the last time the text was like this. */
  matchOpinion() {
    this.matchBit = -1;
    if (this.matchLength === 0) return 0;
    const next = this.text[this.matchAt] | 256, done = 31 - Math.clz32(this.byte);
    this.matchBit = (next >> (7 - done)) & 1;
    const trust = STRETCH[this.matchGuess[Math.min(this.matchLength, 63)] >> 4];
    return this.matchBit ? trust : -trust;
  }

  /** The row of each context for this half byte: its own, or the less used of two to start afresh. */
  findRows() {
    const { rows, fours, row, hash, byte } = this;
    for (let i = 0; i < CONTEXTS; i++) {
      const h = stir(hash[i], byte + 1), check = h >>> 24;
      const one = (h & (ROWS - 1)) * 16, two = one ^ 16;
      if (rows[one] === check) row[i] = one;
      else if (rows[two] === check) row[i] = two;
      else {
        const start = rows[one + 1] <= rows[two + 1] ? one : two;
        const four = start >> 2;
        fours[four] = fours[four + 1] = fours[four + 2] = fours[four + 3] = 0;
        rows[start] = check;
        row[i] = start;
      }
    }
  }

  /** A whole byte is known. @param {number} c */
  take(c) {
    this.last4 = (this.last4 << 8) | c;
    this.text[this.at++] = c;

    const small = c | 32;
    const letter = (small >= 97 && small <= 122) || c >= 128, digit = c >= 48 && c <= 57;
    if ((letter || digit) && !this.escaped) this.word = Math.imul(this.word + small + 1, 0x2f0b4c47);
    else if (this.word) {
      this.wordBefore = this.word;
      this.word = 0;
    }
    const kind = letter ? (c < 97 ? 1 : 2) : digit ? 3 : c === 32 ? 4 : c === 34 ? 5 : c === 46 ? 6 : c === 44 ? 7 : c === 92 ? 8 : 9;
    this.shape = (this.shape << 4) | kind;

    // Lines that count: "1. ...\n2. ...". A line starts after \n or at the start of a string.
    if (this.escaped && c === 110) this.lineDigits = this.lineNumber = 0;
    else if (this.lineDigits >= 0) {
      if (digit && this.lineDigits < 4) {
        this.lineNumber = this.lineNumber * 10 + c - 48;
        this.lineDigits++;
      } else {
        if (c === 46 && this.lineDigits > 0) this.line = this.lineNumber;
        this.lineDigits = -1;
      }
    }

    // JSON: inside a string or not, the string so far, and the key it belongs to.
    if (this.escaped) this.escaped = 0;
    else if (c === 92) this.escaped = 1;
    else if (c === 34) {
      this.inString ^= 1;
      if (this.inString) this.string = this.line = this.lineNumber = this.lineDigits = 0;
    } else if (this.inString) this.string = Math.imul(this.string + c + 1, 0x01000193);
    else if (c === 58) this.key = this.string;

    this.followMatch();
  }

  followMatch() {
    const { text, at } = this;
    if (this.matchLength > 0) {
      this.matchAt++;
      this.matchLength++;
    }
    const slot = stir(this.last4, 0) >>> 16;
    if (this.matchLength === 0) {
      const from = this.lastSeen[slot];
      let same = 0;
      while (same < 32 && same < from && text[from - 1 - same] === text[at - 1 - same]) same++;
      if (same >= MATCH_MIN) {
        this.matchAt = from;
        this.matchLength = same;
      }
    }
    this.lastSeen[slot] = at;
  }

  /** The character that would carry the count on: a digit of the next number, or the dot after it. */
  nextInCount() {
    const next = String(this.line + 1);
    return this.lineDigits < next.length ? next.charCodeAt(this.lineDigits) : 46;
  }

  setContexts() {
    const { hash, last4, word, key, shape } = this;
    const last = last4 & 0xff;
    hash[0] = stir(last, 1);
    hash[1] = stir(last4 & 0xffff, 2);
    hash[2] = stir(last4 & 0xffffff, 3);
    hash[3] = stir(shape & 0xfffff, 4);
    hash[4] = stir(key ^ Math.imul(last, 0x01000193), 5);
    hash[5] = stir(this.string ^ Math.imul(key, 0x3d4d51cb), 6);
    hash[6] = stir(word ^ last, 7);
    hash[7] = stir(word ^ Math.imul(this.wordBefore, 0x2f0b4c47), 8);
    hash[8] = this.lineDigits >= 0 ? stir(this.nextInCount(), 9) : stir(shape ^ Math.imul(last, 0x01000193), 10);
  }
}
