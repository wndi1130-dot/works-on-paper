// How the door behaves on a modest laptop, measured and written to measured.json. Chrome draws without a graphics card here.
//   node tests/screens/door/measure.mjs drag      four seconds of dragging under a performance trace
//   node tests/screens/door/measure.mjs load      the first seconds at full speed
//   node tests/screens/door/measure.mjs slow      the same with the processor slowed down four times
//   node tests/screens/door/measure.mjs far       slowed down, and over a line of 10 Mbit/s that takes 40 ms each way there and back
//   DOOR_TRACE=<file>                             keep the whole trace there
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { atTheDoor, missing, shows, visit, wait } from "./browser.mjs";

const OUT = fileURLToPath(new URL("./measured.json", import.meta.url));
const part = process.argv[2] ?? "drag";
if (!["drag", "load", "slow", "far"].includes(part)) { console.error("drag, load, slow or far"); process.exit(1); }
if (missing) { console.error(missing); process.exit(1); }

/** The share of all processors that was busy during a stretch of work: other programs on the computer count as well. */
const ticks = () => cpus().map(({ times }) => ({ idle: times.idle, all: Object.values(times).reduce((a, b) => a + b) }));
const busy = (/** @type {ReturnType<typeof ticks>} */ a, /** @type {ReturnType<typeof ticks>} */ b) => Math.round(100 * (1 - b.reduce((s, t, i) => s + t.idle - a[i].idle, 0) / b.reduce((s, t, i) => s + t.all - a[i].all, 0)));
const at = (/** @type {number[]} */ list, /** @type {number} */ share) => Number([...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))]?.toFixed(1));

/** What a trace says about the main thread between two moments. Pure. @param {any[]} events */
export function read(events) {
  const mark = (/** @type {string} */ name) => events.find((e) => e.name === name && e.cat.includes("blink.user_timing"));
  const from = mark("drag-from"), to = mark("drag-to"), inside = events.filter((e) => e.pid === from.pid && e.tid === from.tid && e.ts >= from.ts && e.ts <= to.ts);
  const all = (/** @type {string} */ name) => inside.filter((e) => e.name === name && e.dur);
  const tasks = all("RunTask").map((e) => e.dur / 1000);
  if (!tasks.length) throw new Error("the trace holds no tasks of the main thread");
  const shown = events.filter((e) => e.pid === from.pid && e.ts >= from.ts && e.ts <= to.ts), count = (/** @type {string} */ name) => shown.filter((e) => e.name === name).length;
  return { drawn: count("DrawFrame"), dropped: count("DroppedFrame"), seconds: (to.ts - from.ts) / 1e6, layouts: inside.filter((e) => e.name === "Layout").length, styles: inside.filter((e) => /UpdateLayoutTree|RecalculateStyles/.test(e.name)).length, longest: at(tasks, 1), over8: tasks.filter((t) => t > 8).length, over16: tasks.filter((t) => t > 16.7).length, working: tasks.reduce((a, b) => a + b, 0) };
}

/** @type {any} */ const found = {};
await atTheDoor(async ({ url, browser }) => {
  if (part === "drag") {
    const { page } = await visit(browser, { width: 1440, height: 900 });
    await page.goto(url, { waitUntil: "load" });
    await shows(page, "lens", 20000);
    await wait(2500); // the runtime has come by now, as it has for a person who looked for a moment
    const start = await page.$eval("#phone", (n) => { const b = n.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + 60 }; });
    const devtools = await page.createCDPSession(), before = ticks();
    await page.tracing.start({ categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.frame", "blink.user_timing"], ...(process.env.DOOR_TRACE ? { path: process.env.DOOR_TRACE } : {}) });
    await page.mouse.move(start.x, start.y); await page.mouse.down(); await page.mouse.move(start.x, start.y + 12);
    await page.evaluate(() => {
      const w = /** @type {any} */ (window), phone = /** @type {HTMLElement} */ (document.querySelector("#phone"));
      w.frames = []; w.places = new Set(); w.going = true;
      const step = (/** @type {number} */ now) => { w.frames.push(now); w.places.add(phone.style.transform); if (w.going) requestAnimationFrame(step); };
      performance.mark("drag-from"); requestAnimationFrame(step);
    });
    // A hand that goes round over the paper, reported 125 times a second, as a mouse does.
    const began = performance.now();
    for (let next = 0; performance.now() - began < 4000; next += 8) {
      const t = (performance.now() - began) / 1000;
      devtools.send("Input.dispatchMouseEvent", { type: "mouseMoved", button: "left", buttons: 1, x: start.x - 150 + 150 * Math.cos(t * 2.4), y: start.y + 190 + 170 * Math.sin(t * 3.1) }).catch(() => {});
      while (performance.now() - began < next + 8) await new Promise((done) => setImmediate(done)); // timers of Windows tick only every 15.6 ms
    }
    const { frames, places } = await page.evaluate(() => { const w = /** @type {any} */ (window); w.going = false; performance.mark("drag-to"); return { frames: w.frames, places: w.places.size }; });
    await page.mouse.up();
    const trace = read(JSON.parse(new TextDecoder().decode(await page.tracing.stop())).traceEvents), gaps = frames.slice(1).map((/** @type {number} */ f, /** @type {number} */ i) => f - frames[i]);
    Object.assign(found, {
      seconds: Number(trace.seconds.toFixed(2)), frames: gaps.length, drawn: trace.drawn, dropped: trace.dropped, perSecond: Number((1000 * gaps.length / (frames.at(-1) - frames[0])).toFixed(1)), places,
      gap: { median: at(gaps, 0.5), p95: at(gaps, 0.95), longest: at(gaps, 1) },
      mainThread: { perFrame: Number((trace.working / gaps.length).toFixed(2)), longestTask: trace.longest, tasksOver8ms: trace.over8, tasksOver16ms: trace.over16, layouts: trace.layouts, styleUpdates: trace.styles },
      computerBusy: `${busy(before, ticks())} %`,
    });
  } else {
    // Other programs take turns on this computer, so one look says little: three visits, each with an empty cache, and the middle of them.
    const before = ticks(), runs = /** @type {Record<string, number>[]} */ ([]);
    while (runs.length < 3) {
      const { page } = await visit(browser, { width: 1440, height: 900 });
      if (part !== "load") await page.emulateCPUThrottling(4);
      if (part === "far") await page.emulateNetworkConditions({ download: 10e6 / 8, upload: 5e6 / 8, latency: 40 });
      await page.evaluateOnNewDocument(() => {
        const w = /** @type {any} */ (window);
        w.seen = { shift: 0, long: [], big: 0 };
        new PerformanceObserver((list) => { for (const e of /** @type {any[]} */ (list.getEntries())) if (!e.hadRecentInput) w.seen.shift += e.value; }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((list) => { for (const e of list.getEntries()) w.seen.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true });
        new PerformanceObserver((list) => { w.seen.big = Math.round(list.getEntries().at(-1)?.startTime ?? 0); }).observe({ type: "largest-contentful-paint", buffered: true });
        // The languages are written into the phone at the end of the door's start, just before it listens: from then on everything answers.
        new MutationObserver((_, me) => { if (document.querySelector("#tongues button")) { me.disconnect(); setTimeout(() => { w.seen.usable = Math.round(performance.now()); }, 0); } }).observe(document, { childList: true, subtree: true });
        new MutationObserver((_, me) => { if (document.querySelector("#panel .facts")) { me.disconnect(); w.seen.read = Math.round(performance.now()); } }).observe(document, { childList: true, subtree: true });
      });
      await page.goto(url, { waitUntil: "load" });
      await shows(page, "lens", 30000);
      await wait(1500);
      const seen = await page.evaluate(() => {
        const w = /** @type {any} */ (window), paint = performance.getEntriesByName("first-contentful-paint")[0];
        return { ...w.seen, first: Math.round(paint?.startTime ?? 0), sent: performance.getEntriesByType("resource").reduce((s, e) => s + /** @type {any} */ (e).encodedBodySize, 0), files: performance.getEntriesByType("resource").length };
      });
      const after = seen.long.filter((/** @type {number[]} */ [start]) => start >= seen.usable && start < seen.read).map((/** @type {number[]} */ [, long]) => long);
      runs.push({ firstPaint: seen.first, largestPaint: seen.big, usable: seen.usable, squareRead: seen.read, longestTaskWhileReading: Math.max(0, ...after), layoutShift: Number(seen.shift.toFixed(4)), files: seen.files, kilobytes: Math.round(seen.sent / 1024) });
      await page.browserContext().close();
    }
    for (const name of Object.keys(runs[0])) found[name] = runs.map((run) => run[name]).sort((a, b) => a - b)[1];
    Object.assign(found, { usableEachTime: runs.map((run) => run.usable), computerBusy: `${busy(before, ticks())} %` });
  }
}, { args: ["--disable-gpu"], most: 60000 });
const all = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
all[part] = { measured: new Date().toISOString(), ...found };
writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
console.log(JSON.stringify(all[part], null, 2));
process.exit(0);
