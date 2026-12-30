// The finished files: the picture and the PDF, read back the way a phone and a printer would.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { readBarcodes } from "zxing-wasm/full";
import { openPress } from "../../tools/print.mjs";
import { samples } from "./samples.mjs";

let press, jobs;
before(async () => { jobs = await samples(); press = await openPress(); });
after(async () => { await press?.close(); });

test("the square reads from the picture, also from a bad copy of a bad copy", async () => {
  for (const [name, job] of Object.entries(jobs)) {
    const picture = await press.picture(job, { dpi: 300 });
    const codes = (await readBarcodes(picture, { formats: ["QRCode"], tryHarder: true, maxNumberOfSymbols: 4 })).filter((c) => c.isValid);
    assert.equal(codes.length, name === "takeHome" ? 2 : 1, name);
    if (name !== "takeHome") continue;
    const copy = await copier(Buffer.from(picture).toString("base64"));
    const again = (await readBarcodes(copy, { formats: ["QRCode"], tryHarder: true, maxNumberOfSymbols: 4 })).filter((c) => c.isValid).map((c) => c.text);
    const longest = codes.map((c) => c.text).sort((a, b) => b.length - a.length)[0];
    assert.ok(again.includes(longest), "the main square survives two copies");
  }
});

/** A tired office copier, twice: a little crooked, blurred, speckled, too dark, and then black or white with nothing between. */
async function copier(base64) {
  const out = await press.page.evaluate(async (source) => {
    let image = await createImageBitmap(new Blob([Uint8Array.from(atob(source), (c) => c.charCodeAt(0))]));
    let seed = 11;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    let canvas;
    for (const [angle, threshold] of [[0.4, 150], [-0.3, 118]]) {
      canvas = new OffscreenCanvas(1700, 2200);
      const g = canvas.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, 1700, 2200);
      g.translate(850, 1100); g.rotate((angle * Math.PI) / 180); g.filter = "blur(1.3px)";
      g.drawImage(image, -850, -1100, 1700, 2200);
      const data = g.getImageData(0, 0, 1700, 2200), d = data.data;
      for (let i = 0; i < d.length; i += 4) { const v = d[i] + (random() - 0.5) * 70 < threshold || random() < 0.0012 ? 25 : 250; d[i] = d[i + 1] = d[i + 2] = v; }
      g.putImageData(data, 0, 0);
      image = await createImageBitmap(canvas);
    }
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
    let text = ""; for (const b of bytes) text += String.fromCharCode(b);
    return btoa(text);
  }, base64);
  const bytes = Buffer.from(out, "base64");
  if (process.env.COPY_TO) writeFileSync(process.env.COPY_TO, bytes);
  return bytes;
}

test("the PDF is one page of real text, on Letter and on A4", async () => {
  // rust-exception: platform. PyMuPDF reads the finished file the way a printer would.
  const read = (pdf) => JSON.parse(execFileSync("python", ["-W", "ignore", "-c", `
import sys, json, pymupdf
d = pymupdf.open(stream=sys.stdin.buffer.read(), filetype="pdf"); p = d[0]
ws = p.get_text("words"); ds = [x["rect"] for x in p.get_drawings()]
ds = [r for r in ds if r.width < p.rect.width * .97]
print(json.dumps({"pages": len(d), "size": [p.rect.width/72, p.rect.height/72], "text": " ".join(w[4] for w in ws), "images": len(p.get_images()), "drawings": len(ds),
 "words": [min(w[0] for w in ws)/72, min(w[1] for w in ws)/72, max(w[2] for w in ws)/72, max(w[3] for w in ws)/72],
 "ink": [min(r.x0 for r in ds)/72, min(r.y0 for r in ds)/72, max(r.x1 for r in ds)/72, max(r.y1 for r in ds)/72]}))`], { input: pdf, encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" } }));
  for (const a4 of [false, true]) {
    const page = read(await press.pdf(jobs.storm, { a4 }));
    assert.equal(page.pages, 1);
    assert.ok(Math.abs(page.size[0] - (a4 ? 8.27 : 8.5)) < 0.02 && Math.abs(page.size[1] - (a4 ? 11.69 : 11)) < 0.02, String(page.size));
    for (const line of jobs.storm.data.lines) assert.ok(page.text.replace(/\s+/g, " ").includes(line.text), `the PDF says: ${line.text}`);
    assert.equal(page.images, 0, "the square is drawn, not a picture");
    const [w, h] = page.size, mm = 1 / 25.4;
    assert.ok(page.words[0] >= 15 * mm && w - page.words[2] >= 15 * mm, `text keeps 15 mm at the sides: ${page.words}`);
    assert.ok(page.ink[0] >= 6 * mm && w - page.ink[2] >= 6 * mm && page.ink[1] >= 6 * mm && h - page.ink[3] >= 6 * mm, `nothing in the part a printer cannot reach: ${page.ink}`);
  }
});

