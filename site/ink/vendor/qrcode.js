/*
 * QR Code generator library
 *
 * Copyright (c) Project Nayuki. (MIT License)
 * https://www.nayuki.io/page/qr-code-generator-library
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 * the Software, and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 * - The above copyright notice and this permission notice shall be included in
 *   all copies or substantial portions of the Software.
 * - The Software is provided "as is", without warranty of any kind, express or
 *   implied, including but not limited to the warranties of merchantability,
 *   fitness for a particular purpose and noninfringement. In no event shall the
 *   authors or copyright holders be liable for any claim, damages or other
 *   liability, whether in an action of contract, tort or otherwise, arising from,
 *   out of or in connection with the Software or the use or other dealings in the
 *   Software.
 */


// Plain JavaScript made from the TypeScript edition for Works on Paper, December 2026.
// Kept: byte and alphanumeric segments, the smallest version that fits, the choice of mask, all checks.
// Changed: types became JSDoc, the grid is one flat Uint8Array (1 is dark), levels L and M only.
// Left out: numeric, kanji and ECI segments, and raising the error level when there is room.

/** @typedef {{ modeBits: number, countBits: number[], numChars: number, data: number[] }} Segment */
/** @typedef {"L" | "M"} Level */
/** @typedef {{ version: number, size: number, mask: number, modules: Uint8Array }} Code */

const MIN_VERSION = 1;
const MAX_VERSION = 40;

// For use in penaltyScore(), when evaluating which mask is best.
const PENALTY_N1 = 3;
const PENALTY_N2 = 3;
const PENALTY_N3 = 40;
const PENALTY_N4 = 10;

const ALPHANUMERIC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

/** Index 0 of each table is for padding, and is set to an illegal value. */
const LEVELS = {
	L: {
		formatBits: 1,
		eccPerBlock: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
		blocks: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
	},
	M: {
		formatBits: 0,
		eccPerBlock: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
		blocks: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
	},
};

/*---- Segments ----*/

/** A segment in byte mode. @param {Uint8Array} bytes @returns {Segment} */
export function makeBytes(bytes) {
	/** @type {number[]} */
	const data = [];
	for (const b of bytes) appendBits(b, 8, data);
	return { modeBits: 0x4, countBits: [8, 16, 16], numChars: bytes.length, data };
}

/**
 * A segment in alphanumeric mode: 0 to 9, A to Z (uppercase only), space,
 * dollar, percent, asterisk, plus, hyphen, period, slash, colon.
 * @param {string} text @returns {Segment}
 */
export function makeAlphanumeric(text) {
	const values = Array.from(text, (c) => ALPHANUMERIC.indexOf(c));
	if (values.includes(-1)) throw new RangeError("String contains unencodable characters in alphanumeric mode");
	/** @type {number[]} */
	const data = [];
	let i = 0;
	for (; i + 2 <= values.length; i += 2) // Process groups of 2
		appendBits(values[i] * 45 + values[i + 1], 11, data);
	if (i < values.length) // 1 character remaining
		appendBits(values[i], 6, data);
	return { modeBits: 0x2, countBits: [9, 11, 13], numChars: values.length, data };
}

/** The number of bits needed for the segments at a version, or Infinity when a length field is too small. @param {Segment[]} segs @param {number} version */
function totalBits(segs, version) {
	let result = 0;
	for (const seg of segs) {
		const count = countFieldBits(seg, version);
		if (seg.numChars >= 1 << count) return Infinity;
		result += 4 + count + seg.data.length;
	}
	return result;
}

/** @param {Segment} seg @param {number} version */
const countFieldBits = (seg, version) => seg.countBits[Math.floor((version + 7) / 17)];

/*---- The code ----*/

/** Do the segments fit? @param {Segment[]} segs @param {Level} level @param {number} version */
export const fits = (segs, level, version) => totalBits(segs, version) <= dataCodewords(version, level) * 8;

/**
 * The code for the segments at exactly this version and level, with the best of the eight masks.
 * @param {Segment[]} segs @param {Level} level @param {number} version @returns {Code}
 */
export function encodeSegments(segs, level, version) {
	if (version < MIN_VERSION || version > MAX_VERSION) throw new RangeError("Version value out of range");
	if (!fits(segs, level, version)) throw new RangeError("Data too long");

	// Concatenate all segments to create the data bit string
	/** @type {number[]} */
	const bits = [];
	for (const seg of segs) {
		appendBits(seg.modeBits, 4, bits);
		appendBits(seg.numChars, countFieldBits(seg, version), bits);
		for (const b of seg.data) bits.push(b);
	}
	// Add terminator and pad up to a byte if applicable
	const capacity = dataCodewords(version, level) * 8;
	appendBits(0, Math.min(4, capacity - bits.length), bits);
	appendBits(0, (8 - (bits.length % 8)) % 8, bits);
	// Pad with alternating bytes until data capacity is reached
	for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) appendBits(pad, 8, bits);
	// Pack bits into bytes in big endian
	const data = new Uint8Array(bits.length >> 3);
	bits.forEach((b, i) => { data[i >> 3] |= b << (7 - (i & 7)); });
	return draw(version, level, data);
}

/** @param {number} version @param {Level} level @param {Uint8Array} data @returns {Code} */
function draw(version, level, data) {
	const size = version * 4 + 17;
	const modules = new Uint8Array(size * size);
	const isFunction = new Uint8Array(size * size); // Function modules are not subjected to masking

	/** @param {number} x @param {number} y @param {number | boolean} dark */
	const setFunction = (x, y, dark) => {
		modules[y * size + x] = dark ? 1 : 0;
		isFunction[y * size + x] = 1;
	};

	// Draws a 9*9 finder pattern including the border separator, with the center module at (x, y).
	/** @param {number} x @param {number} y */
	const finder = (x, y) => {
		for (let dy = -4; dy <= 4; dy++)
			for (let dx = -4; dx <= 4; dx++) {
				const dist = Math.max(Math.abs(dx), Math.abs(dy)); // Chebyshev/infinity norm
				const xx = x + dx, yy = y + dy;
				if (0 <= xx && xx < size && 0 <= yy && yy < size) setFunction(xx, yy, dist !== 2 && dist !== 4);
			}
	};

	// Draws two copies of the format bits (with its own error correction code).
	/** @param {number} mask */
	const formatBits = (mask) => {
		const value = (LEVELS[level].formatBits << 3) | mask;
		let rem = value;
		for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
		const bits = ((value << 10) | rem) ^ 0x5412; // uint15
		// First copy
		for (let i = 0; i <= 5; i++) setFunction(8, i, getBit(bits, i));
		setFunction(8, 7, getBit(bits, 6));
		setFunction(8, 8, getBit(bits, 7));
		setFunction(7, 8, getBit(bits, 8));
		for (let i = 9; i < 15; i++) setFunction(14 - i, 8, getBit(bits, i));
		// Second copy
		for (let i = 0; i < 8; i++) setFunction(size - 1 - i, 8, getBit(bits, i));
		for (let i = 8; i < 15; i++) setFunction(8, size - 15 + i, getBit(bits, i));
		setFunction(8, size - 8, 1); // Always dark
	};

	// Horizontal and vertical timing patterns
	for (let i = 0; i < size; i++) {
		setFunction(6, i, i % 2 === 0);
		setFunction(i, 6, i % 2 === 0);
	}
	// 3 finder patterns (all corners except bottom right; overwrites some timing modules)
	finder(3, 3);
	finder(size - 4, 3);
	finder(3, size - 4);
	// Alignment patterns
	const align = alignmentPositions(version, size);
	align.forEach((x, i) => align.forEach((y, j) => {
		const last = align.length - 1;
		if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return; // not on the finder corners
		for (let dy = -2; dy <= 2; dy++)
			for (let dx = -2; dx <= 2; dx++) setFunction(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
	}));
	formatBits(0); // Dummy mask value; overwritten later
	// Two copies of the version bits (with its own error correction code), iff 7 <= version <= 40
	if (version >= 7) {
		let rem = version;
		for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
		const bits = (version << 12) | rem; // uint18
		for (let i = 0; i < 18; i++) {
			const a = size - 11 + (i % 3), b = Math.floor(i / 3);
			setFunction(a, b, getBit(bits, i));
			setFunction(b, a, getBit(bits, i));
		}
	}

	// Data and error correction codewords, in the funny zigzag scan
	const all = addEccAndInterleave(version, level, data);
	let i = 0; // Bit index into the data
	for (let right = size - 1; right >= 1; right -= 2) { // Index of right column in each column pair
		if (right === 6) right = 5;
		for (let vert = 0; vert < size; vert++)
			for (let j = 0; j < 2; j++) {
				const x = right - j;
				const upward = ((right + 1) & 2) === 0;
				const y = upward ? size - 1 - vert : vert;
				if (!isFunction[y * size + x] && i < all.length * 8) {
					modules[y * size + x] = getBit(all[i >>> 3], 7 - (i & 7));
					i++;
				}
				// Any remainder bits (0 to 7) stay light
			}
	}

	/** XORs the codeword modules with the given mask pattern. Applying it twice undoes it. @param {number} mask */
	const applyMask = (mask) => {
		for (let y = 0; y < size; y++)
			for (let x = 0; x < size; x++) if (!isFunction[y * size + x] && inverted(mask, x, y)) modules[y * size + x] ^= 1;
	};

	// Try each mask, keep the best
	let mask = 0, least = Infinity;
	for (let m = 0; m < 8; m++) {
		applyMask(m);
		formatBits(m);
		const penalty = penaltyScore(modules, size);
		if (penalty < least) { mask = m; least = penalty; }
		applyMask(m);
	}
	applyMask(mask);
	formatBits(mask);
	return { version, size, mask, modules };
}

/** @param {number} mask @param {number} x @param {number} y */
function inverted(mask, x, y) {
	switch (mask) {
		case 0: return (x + y) % 2 === 0;
		case 1: return y % 2 === 0;
		case 2: return x % 3 === 0;
		case 3: return (x + y) % 3 === 0;
		case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
		case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
		case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
		default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
	}
}

/** The penalty score of the current modules: the lower, the easier to read. @param {Uint8Array} modules @param {number} size */
function penaltyScore(modules, size) {
	let result = 0;
	// Adjacent modules in a row or column having the same color, and finder-like patterns
	for (const [along, across] of [[1, size], [size, 1]])
		for (let line = 0; line < size; line++) {
			let color = 0, run = 0;
			const history = [0, 0, 0, 0, 0, 0, 0];
			for (let k = 0; k < size; k++) {
				const module = modules[line * across + k * along];
				if (module === color) {
					run++;
					if (run === 5) result += PENALTY_N1;
					else if (run > 5) result++;
				} else {
					addHistory(run, history, size);
					if (!color) result += countPatterns(history) * PENALTY_N3;
					color = module;
					run = 1;
				}
			}
			if (color) { // Terminate dark run
				addHistory(run, history, size);
				run = 0;
			}
			addHistory(run + size, history, size); // Add light border to final run
			result += countPatterns(history) * PENALTY_N3;
		}
	// 2*2 blocks of modules having same color
	for (let y = 0; y < size - 1; y++)
		for (let x = 0; x < size - 1; x++) {
			const at = y * size + x, color = modules[at];
			if (color === modules[at + 1] && color === modules[at + size] && color === modules[at + size + 1]) result += PENALTY_N2;
		}
	// Balance of dark and light modules
	let dark = 0;
	for (const module of modules) dark += module;
	const total = size * size; // Note that size is odd, so dark/total != 1/2
	// Compute the smallest integer k >= 0 such that (45-5k)% <= dark/total <= (55+5k)%
	const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
	return result + k * PENALTY_N4;
}

/** Can only be called immediately after a light run is added. @param {number[]} history */
function countPatterns(history) {
	const n = history[1];
	const core = n > 0 && history[2] === n && history[3] === n * 3 && history[4] === n && history[5] === n;
	return (core && history[0] >= n * 4 && history[6] >= n ? 1 : 0) + (core && history[6] >= n * 4 && history[0] >= n ? 1 : 0);
}

/** Pushes the given run to the front and drops the last one. @param {number} run @param {number[]} history @param {number} size */
function addHistory(run, history, size) {
	if (history[0] === 0) run += size; // Add light border to initial run
	history.pop();
	history.unshift(run);
}

/** An ascending list of positions of alignment patterns, used on both the x and y axes. @param {number} version @param {number} size */
function alignmentPositions(version, size) {
	if (version === 1) return [];
	const count = Math.floor(version / 7) + 2;
	const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
	const result = [6];
	for (let pos = size - 7; result.length < count; pos -= step) result.splice(1, 0, pos);
	return result;
}

/** The number of data bits after all function modules are excluded, remainder bits included. @param {number} version */
function rawDataModules(version) {
	let result = (16 * version + 128) * version + 64;
	if (version >= 2) {
		const count = Math.floor(version / 7) + 2;
		result -= (25 * count - 10) * count - 55;
		if (version >= 7) result -= 36;
	}
	return result;
}

/** The number of 8-bit data (i.e. not error correction) codewords. @param {number} version @param {Level} level */
function dataCodewords(version, level) {
	const { eccPerBlock, blocks } = LEVELS[level];
	return Math.floor(rawDataModules(version) / 8) - eccPerBlock[version] * blocks[version];
}

/** The data with its error correction codewords, blocks interleaved. @param {number} version @param {Level} level @param {Uint8Array} data */
function addEccAndInterleave(version, level, data) {
	const numBlocks = LEVELS[level].blocks[version];
	const eccLength = LEVELS[level].eccPerBlock[version];
	const raw = Math.floor(rawDataModules(version) / 8);
	const numShort = numBlocks - (raw % numBlocks);
	const shortLength = Math.floor(raw / numBlocks);

	// Split data into blocks and append ECC to each block
	/** @type {number[][]} */
	const blocks = [];
	const divisor = reedSolomonDivisor(eccLength);
	for (let i = 0, k = 0; i < numBlocks; i++) {
		const part = Array.from(data.subarray(k, k + shortLength - eccLength + (i < numShort ? 0 : 1)));
		k += part.length;
		const ecc = reedSolomonRemainder(part, divisor);
		if (i < numShort) part.push(0);
		blocks.push(part.concat(ecc));
	}
	// Interleave (not concatenate) the bytes from every block into a single sequence
	/** @type {number[]} */
	const result = [];
	for (let i = 0; i < blocks[0].length; i++)
		blocks.forEach((block, j) => {
			if (i !== shortLength - eccLength || j >= numShort) result.push(block[i]); // Skip the padding byte in short blocks
		});
	return result;
}

/** A Reed-Solomon ECC generator polynomial, highest power first, without the leading 1. @param {number} degree */
function reedSolomonDivisor(degree) {
	/** @type {number[]} */
	const result = new Array(degree - 1).fill(0);
	result.push(1); // Start off with the monomial x^0
	// Compute the product polynomial (x - r^0) * (x - r^1) * ... * (x - r^{degree-1}), r = 0x02 in GF(2^8/0x11D)
	let root = 1;
	for (let i = 0; i < degree; i++) {
		for (let j = 0; j < result.length; j++) {
			result[j] = multiply(result[j], root);
			if (j + 1 < result.length) result[j] ^= result[j + 1];
		}
		root = multiply(root, 0x02);
	}
	return result;
}

/** @param {number[]} data @param {number[]} divisor */
function reedSolomonRemainder(data, divisor) {
	const result = divisor.map(() => 0);
	for (const b of data) { // Polynomial division
		const factor = b ^ /** @type {number} */ (result.shift());
		result.push(0);
		divisor.forEach((coef, i) => { result[i] ^= multiply(coef, factor); });
	}
	return result;
}

/** The product of two field elements modulo GF(2^8/0x11D), by Russian peasant multiplication. @param {number} x @param {number} y */
function multiply(x, y) {
	let z = 0;
	for (let i = 7; i >= 0; i--) {
		z = (z << 1) ^ ((z >>> 7) * 0x11d);
		z ^= ((y >>> i) & 1) * x;
	}
	return z;
}

/** Appends the given number of low-order bits of the value. @param {number} value @param {number} length @param {number[]} bits */
function appendBits(value, length, bits) {
	if (length < 0 || length > 31 || value >>> length !== 0) throw new RangeError("Value out of range");
	for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
}

/** @param {number} x @param {number} i */
const getBit = (x, i) => (x >>> i) & 1;
