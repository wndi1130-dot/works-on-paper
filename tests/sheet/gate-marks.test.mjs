import assert from "node:assert/strict";
import { test } from "node:test";
import { original } from "../../site/sheet/hear.js";

// These are lexer tests. The independent generated oracle lives in gate-cases.mjs.
for (const [text, expected] of [
  ["water 1.2 L,900ml more", [[1.2, "L"], [900, "mL"]]],
  ["水１，２００毫升，９００毫升", [[1200, "mL"], [900, "mL"]]],
  ["sodium 1.200 mg and 1,000 mg", [[1200, "mg"], [1000, "mg"]]],
  ["1,2 lít nước và 950 ml", [[1.2, "L"], [950, "mL"]]],
  ["1 250 мл воды, 800 мл чая", [[1250, "mL"], [800, "mL"]]],
  ["one thousand two hundred mg and eight hundred mg", [[1200, "mg"], [800, "mg"]]],
  ["一千二百毫克，還有九百", [[1200, "mg"], [900, null]]],
  ["나트륨 천이백 밀리그램, 그리고 구백", [[1200, "mg"], [900, null]]],
  ["seiscientos mg y ochocientos mg", [[600, "mg"], [800, "mg"]]],
  ["sáu trăm ml và tám trăm ml", [[600, "mL"], [800, "mL"]]],
  ["шестьсот мг и восемьсот мг", [[600, "mg"], [800, "mg"]]],
  ["I drank .9 L and 60 fl oz", [[0.9, "L"], [60, "oz"]]],
  ["Room 210 in 2025, call 555-0142 at 7:30 pm, 2000 mg of sodium", [[2000, "mg"]]],
  ["900-1400 mg of sodium", [[900, null], [1400, "mg"]]],
  ["2500 ml and 12:30", [[2500, "mL"]]],
  ["2026 mg in 2026", [[2026, "mg"]]],
]) test(`original amounts | ${text}`, () => {
  assert.deepEqual(original(text).amounts.map(({ value, unit }) => [value, unit]), expected);
});
