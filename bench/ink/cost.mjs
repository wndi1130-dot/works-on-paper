// Where the bytes of a sheet go: what each byte of the rows costs in the stream, summed by what it says.
import { Guesser } from "../../site/ink/guesser.js";

/** @typedef {"instructions" | "lines" | "wiring" | "rest"} Part */

/** The minified network in pieces, each with the part it belongs to. @param {any} value @param {string[]} path @returns {[string, Part][]} */
function pieces(value, path = []) {
  const part = partOf(path);
  if (value === null || typeof value !== "object") return [[JSON.stringify(value), part]];
  const list = Array.isArray(value), entries = Object.entries(value);
  /** @type {[string, Part][]} */
  const out = [[list ? "[" : "{", part]];
  entries.forEach(([key, item], i) => {
    out.push([`${i ? "," : ""}${list ? "" : `${JSON.stringify(key)}:`}`, partOf([...path, key], true)], ...pieces(item, [...path, key]));
  });
  out.push([list ? "]" : "}", part]);
  return out;
}

/** @param {string[]} path @param {boolean} [isKey] @returns {Part} */
function partOf(path, isKey = false) {
  if (!isKey && path[0] === "commondefs" && path.length === 3) return path[2] === "how" ? "instructions" : "lines";
  if (path[0] === "tools") return path[2] === "instructions" && !isKey ? "instructions" : "wiring";
  return "rest";
}

/**
 * Bytes of the stream by part: the agents' instructions, the printed lines with their heading, the
 * tool wiring (names, descriptions, schemas, who may call whom), and the rest.
 * @param {string} name @param {any} network @param {string} primer
 */
export function breakdown(name, network, primer) {
  const guesser = new Guesser(), utf8 = new TextEncoder();
  const learn = (/** @type {number} */ c) => {
    let bits = 0;
    for (let i = 7; i >= 0; i--) {
      const bit = (c >> i) & 1;
      bits -= Math.log2((bit ? guesser.p : 65536 - guesser.p) / 65536);
      guesser.update(bit);
    }
    return bits;
  };
  for (const c of utf8.encode(primer)) learn(c);
  const all = /** @type {[string, Part][]} */ ([[`${name}\n`, "rest"], ...pieces(network)]);
  if (all.map(([text]) => text).join("") !== `${name}\n${JSON.stringify(network)}`) throw new Error("The pieces do not add up to the network.");
  const out = Object.fromEntries(["instructions", "lines", "wiring", "rest"].map((part) => [part, { text: 0, stream: 0 }]));
  for (const [text, part] of all)
    for (const c of utf8.encode(text)) {
      out[part].text++;
      out[part].stream += learn(c) / 8;
    }
  for (const part of Object.values(out)) part.stream = Math.round(part.stream * 10) / 10;
  return out;
}
