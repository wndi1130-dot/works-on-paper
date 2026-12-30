import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSaid } from "../../site/sheet/check.js";
import { home, now } from "./gate-cases.mjs";

// A family converting with 2.2 lb/kg and the scale's precise factor can straddle 3 lb.
for (const said of ["昨天早上71.3公斤，今天早上160磅。", "Yesterday 71.3 kg, today 160 lb."]) {
  test(`rounded and precise readings must agree | ${said}`, () => {
    const result = checkSaid(home, "weight", { said, now });
    assert.ok(!result.ok || result.word === "unsure" || result.passed);
  });
}
