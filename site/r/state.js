// The decisions of the reader page, apart from the page: what may be shown, what went wrong, what can be asked. Pure.

/** The characters of ink in text form (docs/CONTRACTS.md §2). */
const INK = /^[0-9A-Z$*+\-./:]{16,6000}$/;

/**
 * Find the text form of a sheet in what was scanned, pasted or opened. Null when there is none.
 * @param {string} text a full address, or the bare text form
 */
export function inkIn(text) {
  const from = String(text).trim();
  const at = from.indexOf("#");
  let ink = at < 0 ? from : from.slice(at + 1);
  if (ink.includes("%")) { try { ink = decodeURIComponent(ink); } catch { return null; } }
  // A bare word or a web address is made of allowed characters too, so an address must point at a reader page.
  if (at >= 0 && at > 0 && !/\/r\/?(\?[^#]*)?$/i.test(from.slice(0, at))) return null;
  if (at < 0 && /^(HTTPS?|WIFI|TEL|MAILTO|BEGIN):/i.test(ink)) return null;
  return INK.test(ink) ? ink : null;
}

/**
 * What the page may do with a sheet that opened. A plain agent is never held back: nobody takes pills by it.
 * @param {{ sheet: any, seal: { state: string } }} opened
 * @param {string} today YYYY-MM-DD on this device
 * @returns {"sheet" | "agent" | "past" | "unsigned"}
 */
export function gate(opened, today) {
  if (!opened.sheet) return "agent";
  if (opened.seal.state !== "good") return "unsigned";
  if (opened.sheet.until && today > opened.sheet.until) return "past";
  return "sheet";
}

/** The day on this device, not in Greenwich. @param {Date} now */
export function dayOf(now) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/**
 * Which calm screen belongs to an error.
 * @param {any} error an InkError, LineError, OpenError or ScanError; anything else is our own fault
 * @returns {"notOurs" | "slipAlone" | "damaged" | "newer" | "changed" | "unclear" | "notPicture" | "refused" | "noCamera" | "cameraBusy" | "broken"}
 */
export function troubleOf(error) {
  const code = String(error?.code ?? "");
  if (error?.name === "ScanError") {
    if (code === "camera-denied") return "refused";
    if (code === "no-camera") return "noCamera";
    if (code.startsWith("camera-")) return "cameraBusy";
    return ["not-a-picture", "too-big", "not-ours"].includes(code) ? "notPicture" : "broken";
  }
  if (code === "not-ink") return "notOurs";
  if (code === "version") return "newer";
  if (code === "broken-seal") return "changed";
  if (code === "slip-alone") return "slipAlone";
  if (["damaged", "too-big", "not-json", "bad-name"].includes(code)) return "damaged";
  if (["line", "bad-network"].includes(code)) return "unclear";
  return "broken";
}

/**
 * Three questions this sheet can answer, as word keys. The first is about now: the coming dose, not one that has passed.
 * @param {any} sheet @param {string} slot the part of the day it is
 * @returns {{ key: string, values?: Record<string, string> }[]}
 */
export function notesFor(sheet, slot) {
  const has = (/** @type {(line: any) => boolean} */ test) => sheet.lines.some(test);
  /** @type {{ key: string, values?: Record<string, string> }[]} */ const out = [];
  const pills = sheet.lines.filter((/** @type {any} */ l) => l.type === "med");
  if (pills.length) {
    const order = slot === "morning" ? ["evening", "bedtime", "morning"] : slot === "noon" ? ["evening", "bedtime", "morning"] : slot === "evening" ? ["bedtime", "morning"] : ["morning", "bedtime"];
    const next = order.find((s) => pills.some((/** @type {any} */ l) => l.doses[s])) || "morning";
    out.push({ key: { morning: "askMorning", evening: "askTonight", bedtime: "askBedtime" }[/** @type {"morning" | "evening" | "bedtime"} */ (next)] });
  }
  const stop = sheet.lines.find((/** @type {any} */ l) => l.type === "stop");
  if (stop) out.push({ key: "askCanTake", values: { name: stop.items[0].name } });
  if (has((l) => l.type === "limit" && l.what === "weight")) out.push({ key: "askWeight" });
  if (has((l) => l.type === "limit" && l.what === "power-out")) out.push({ key: "askFood" });
  if (has((l) => l.type === "do" && l.id === "boil-water")) out.push({ key: "askWater" });
  if (has((l) => l.type === "place" && l.kind === "shelter")) out.push({ key: "askShelter" });
  if (has((l) => l.type === "visit")) out.push({ key: "askVisit" });
  if (has((l) => l.type === "call")) out.push({ key: "askCall" });
  return out.slice(0, 3);
}

/** The first of the visitor's languages that we have. @param {readonly string[]} wanted @param {readonly string[]} have */
export function firstLanguage(wanted, have) {
  for (const tag of wanted) {
    const base = tag.toLowerCase().split("-")[0];
    if (have.includes(base)) return base;
  }
  return "en";
}

/**
 * Where a page seen by the camera lies on the screen when the video fills it (object-fit: cover).
 * @param {{ w: number, h: number }} video @param {{ w: number, h: number }} screen
 */
export function cover(video, screen) {
  const scale = Math.max(screen.w / video.w, screen.h / video.h);
  return { scale, x: (screen.w - video.w * scale) / 2, y: (screen.h - video.h * scale) / 2 };
}
