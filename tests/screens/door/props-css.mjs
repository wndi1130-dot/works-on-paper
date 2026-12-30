// The places of the pictures on the door come from site/ui/props/props.json, not from anybody's memory.
//   node tests/screens/door/props-css.mjs --write    writes site/door/props.css after the pictures were made again
// door.test.mjs fails when the two differ.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const at = (/** @type {string} */ path) => fileURLToPath(new URL(`../../../${path}`, import.meta.url));
const n = (/** @type {number} */ value) => String(Number(value.toFixed(3)));

/** The title as it stands on the door: which letters make a word. */
const WORDS = [["w", "o1", "r1", "k", "s"], ["o2", "n"], ["p1", "a", "p2", "e", "r2"]];
const THINGS = ["magnet-red", "magnet-black", "magnet-steel", "magnet-pizza", "sticky", "phone", "paper-shadow"];

/** Pure. @param {any} made the content of props.json @returns {string} */
export function propsCss(made) {
  const { props, sign } = made;
  const rows = [
    "/* Made from site/ui/props/props.json by tests/screens/door/props-css.mjs. Do not edit. Inches; -l and -t from the top left corner of the thing itself, so the shadow of a picture may start left of it. */",
    ":root {",
    ...THINGS.map((name) => {
      const { in: [w, h], object: [x, y] } = props[name];
      return `  --${name}-l: ${n(-x)}; --${name}-t: ${n(-y)}; --${name}-w: ${n(w)}; --${name}-h: ${n(h)};`;
    }),
    `  --glass-l: ${n(props.phone.screen[0] - props.phone.object[0])}; --glass-t: ${n(props.phone.screen[1] - props.phone.object[1])}; --glass-w: ${n(props.phone.screen[2])}; --glass-h: ${n(props.phone.screen[3])}; --glass-r: ${n(props.phone.screenRadius)};`,
    "}",
  ];
  WORDS.forEach((word, i) => {
    const place = word.map((id) => { const p = props[`letter-${id}`], [x, y] = sign[`letter-${id}`]; return { id, p, left: x + p.object[0], top: y + p.object[1] }; });
    const left = Math.min(...place.map((l) => l.left)), top = place.reduce((sum, l) => sum + l.top, 0) / place.length;
    const wide = Math.max(...place.map((l) => l.left + l.p.object[2])) - left;
    rows.push(`.word:nth-child(${i + 1}) { --wide: ${n(wide)}; }`);
    for (const { id, p, left: x, top: y } of place) rows.push(`.letter[data-l="${id}"] { --l: ${n(x - left - p.object[0])}; --t: ${n(y - top - p.object[1])}; --w: ${n(p.in[0])}; --h: ${n(p.in[1])}; }`);
  });
  return rows.join("\n") + "\n";
}

export const madeFrom = () => JSON.parse(readFileSync(at("site/ui/props/props.json"), "utf8"));
export const written = () => readFileSync(at("site/door/props.css"), "utf8");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const css = propsCss(madeFrom());
  if (process.argv.includes("--write")) writeFileSync(at("site/door/props.css"), css);
  else process.stdout.write(css);
}
