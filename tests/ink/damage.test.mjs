// 2,000 random damages to each sample: flips, cuts and swaps, in the bytes and in the text.
// Each must end in an InkError or in exactly what was pressed, within 200 ms.
import assert from "node:assert/strict";
import { test } from "node:test";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { press, unpack, warm } from "../../site/ink/ink.js";
import { LETTERS } from "../../site/ink/text.js";
import { chance, crowded, quickest, refusal, SAMPLES, testSealer, utf8 } from "./helpers.mjs";

const TIMES = 2000, LIMIT = 200;

if (isMainThread) {
  for (const [i, { name }] of SAMPLES.entries())
    test(`${TIMES} damages to ${name}`, { concurrency: true }, async (t) => {
      const halves = await Promise.all([0, 1].map((half) => new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { sample: i, half } });
        worker.once("message", resolve).once("error", reject);
      })));
      // Whatever took too long in the crowd is tried again on its own: the limit is for the code, not for its neighbours.
      let slowest = Math.max(...halves.map((half) => half.slowest));
      await warm();
      const limit = LIMIT * (await crowded());
      for (const input of halves.flatMap((half) => half.late)) slowest = Math.max(slowest, await quickest(() => refusal(input), limit));
      /** @type {Record<string, number>} */
      const ends = {};
      for (const half of halves) for (const [end, count] of Object.entries(half.ends)) ends[end] = (ends[end] ?? 0) + Number(count);
      t.diagnostic(`${name}: ${JSON.stringify(ends)}, slowest ${slowest.toFixed(0)} ms, tried again ${halves.flatMap((half) => half.late).length}`);
      assert.equal(Object.values(ends).reduce((a, b) => a + b, 0), TIMES);
      assert.ok(slowest <= limit, `slowest ${slowest} ms, limit here ${limit} ms`);
    });

  test("the longest text a hostile code can claim is still quick", async (t) => {
    const { makeCoder } = await import("../../site/ink/coder.js");
    const { PRIMER } = await import("../../site/ink/primer.js");
    const long = utf8.encode(`a\n{"tools":[],"a":"${"ab ".repeat(30000)}`.slice(0, 65536));
    const frame = Uint8Array.from([0x10, 0x80, 0x80, 0x04, 0, 0, ...makeCoder(PRIMER).encode(long)]);
    await warm();
    const limit = LIMIT * (await crowded());
    const time = await quickest(async () => assert.equal(await refusal(frame), "damaged"), limit);
    t.diagnostic(`65,536 bytes refused in ${time.toFixed(0)} ms`);
    assert.ok(time <= limit, `${time} ms, limit here ${limit} ms`);
  });
} else {
  const { name, text, copies, sealed } = SAMPLES[workerData.sample];
  const pressed = await press(text, { name, copies, seal: sealed ? await testSealer() : null });
  const whole = JSON.stringify(await unpack(pressed.bytes));
  const random = chance(1000 + workerData.sample * 2 + workerData.half);
  /** @type {Record<string, number>} */
  const ends = {};
  let slowest = 0;
  /** @type {(string | Uint8Array)[]} */
  const late = [];

  /** One damage to a list of bytes or characters. @param {any[]} list @param {(old: any) => any} other */
  const damage = (list, other) => {
    const at = random(list.length), size = 1 + random(random(2) ? 4 : 120), kind = random(5);
    if (kind === 0) for (let k = random(3); k >= 0; k--) { const i = random(list.length); list[i] = other(list[i]); }
    else if (kind === 1) list.splice(at, size); // a cut in the middle
    else if (kind === 2) list.length = at; // the end is missing
    else if (kind === 3) { const to = random(list.length); [list[at], list[to]] = [list[to], list[at]]; }
    else { const part = list.splice(at, size); list.splice(random(list.length + 1), 0, ...part); } // a piece moved
    return list;
  };

  for (let i = 0; i < TIMES / 2; i++) {
    const input = i % 2
      ? damage([...pressed.text], (old) => LETTERS[(LETTERS.indexOf(old) + 1 + random(42)) % 43]).join("")
      : Uint8Array.from(damage([...pressed.bytes], (old) => old ^ (1 << random(8))));
    const start = performance.now();
    const end = await refusal(input) ?? "the original";
    const time = performance.now() - start;
    if (time > LIMIT) late.push(input);
    else slowest = Math.max(slowest, time);
    if (end === "the original") assert.equal(JSON.stringify(await unpack(input)), whole, "altered content came back");
    ends[end] = (ends[end] ?? 0) + 1;
  }
  parentPort?.postMessage({ ends, slowest, late });
}
