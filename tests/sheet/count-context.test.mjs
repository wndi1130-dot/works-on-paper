// These exercise the arithmetic before the final word check. Withholding an answer
// is not a substitute for counting a number that belongs to a different meal.
import test from "node:test";
import assert from "node:assert/strict";
import { answerLocally } from "../../site/reader/local.js";
import { checkSaid } from "../../site/sheet/check.js";
import { hear } from "../../site/sheet/hear.js";
import { home, storm, now } from "./gate-cases.mjs";

for (const [said, amount] of [
  ["晚上的鈉是410毫克，還有睡前的鈉是960毫克。下午的鈉是960毫克，會不會太多？", 2330],
  ["上午吃了320毫克鈉，然後睡前的鈉是1100毫克，早上的鈉是1100毫克，會不會太多？", 2520],
  ["早餐的鈉是500毫克。睡前的鈉是800毫克。午餐的鈉是800毫克，會不會太多？", 2100],
]) test(`same number at different meals | ${said}`, () => {
  const r = answerLocally(said, home, { now }).verdict;
  assert.equal(r?.given.amount, amount);
  assert.equal(r?.over, true);
});

for (const unit of ["fl oz", "fl. oz", "fluid ounces"]) test(`the first volume keeps its unit | ${unit}`, () => {
  const said = `60 ${unit} de agua y luego una taza de 250 ml`;
  assert.equal(hear(said).amounts[0].unit, "oz");
  const r = checkSaid(home, "drinks", { said, now });
  assert.ok(r.ok && r.passed);
  assert.equal(r.given.unit, "oz");
  // 2,050 mL expressed in fluid ounces at the sheet's six decimal places.
  assert.equal(r.given.amount, Number((2050 / 30).toFixed(6)));
});

for (const said of ["I gained 4 pounds in a second.", "I gained 4 lb in an hour.", "I gained 1 lb in one hour."]) {
  test(`a moment supplies no weighing interval | ${said}`, () => {
    const r = checkSaid(home, "weight", { said, now });
    assert.ok(!r.ok || r.word === "unsure");
  });
}
for (const said of ["Over the first three days at home I gained 3.5 pounds, and then over a second period just as long, I put on another 3.5 pounds.", "I gained 3.5 pounds since yesterday, and over a second day I put on another 3.5 pounds."]) {
  test(`a second one is no second on the clock | ${said}`, () => {
    const r = checkSaid(home, "weight", { said, now });
    assert.ok(r.ok && r.word === "over");
  });
}
for (const glue of [" equivalent to ", " which equals ", " in pounds ", " (", " or "]) {
  test(`one gain in pounds and kilos | ${glue}`, () => {
    const said = "I gained 1 kg" + glue + "2.2 lb" + (glue === " (" ? ")" : "") + " since yesterday.";
    const r = checkSaid(home, "weight", { said, now });
    assert.ok(r.ok && !r.passed);
    assert.ok(Math.abs((r.given.unit === "kg" ? r.given.amount * 2.20462 : r.given.amount) - 2.2) < 0.02);
  });
}
for (const [before, text, total] of [
  ["soup 600, bread 500", "then I was hungry so i had 1100 mg of chips", 2200],
  ["soup 700, bread 400", "then I ate 1200 mg of ramen", 2300],
  ["soup 600 mg, bread 500 mg", "then I was hungry so I had 1100 mg of chips", 2200],
  ["I drank 1.2 L of water", "and then 900 ml of tea", 2100],
]) test(`carry earlier amounts into the next turn | ${before} | ${text}`, () => {
  const v = answerLocally(text, home, { now, before }).verdict;
  assert.equal(v?.over, true);
  assert.equal(v.given.unit === "L" ? v.given.amount * 1000 : v.given.amount, total);
});

for (const [before, text] of [
  [null, "The generator was 10 feet away, we moved the car to 30 feet."],
  [null, "Generator 12 feet from the door and I moved the grill to 25 feet."],
  [null, "The generator was at 10 feet, we moved it to 30 feet but then put it back."],
  [null, "El generador estaba a 3 metros de la puerta, moví el carro a 10 metros."],
  [null, "발전기가 문에서 3미터였고 차는 10미터로 옮겼어"],
  [null, "發電機離門3公尺 車子移到10公尺外"],
  [null, "Máy phát điện cách cửa 3 mét, tôi dời xe tới 10 mét."],
  [null, "Генератор был в 3 метрах, передвинули до 10 метров но провод короткий и вернули обратно."],
  ["generator is 10 feet from the door", "we moved the car to 30 feet"],
]) test(`keep the unsafe distance when the move is undone or refers to a different object | ${text}`, () => {
  const r = checkSaid(storm, "generator-distance", { said: before ? [before, text] : text, now });
  assert.ok(r.ok && r.passed && r.word === "short", JSON.stringify(r));
  assert.ok(r.given.amount < 20);
});

test("a shorter outage is not a second, full day", () => {
  for (const text of ["El congelador lleva 20 horas sin luz, menos de un día entero.", "The freezer was out 20 hours, less than a day."]) {
    assert.equal(answerLocally(text, storm, { now }).verdict?.word, "under", text);
  }
});
