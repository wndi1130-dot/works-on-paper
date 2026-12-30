// Seen in the reader: two quick presses on "Open the camera" opened two cameras, and closing one left the other in front.
import assert from "node:assert/strict";
import test from "node:test";
import { PHONE, rest, seen } from "../seen.mjs";

test("one camera for two quick presses, and it opens again after it was closed", { timeout: 120000 }, () => seen(async ({ open }) => {
  const page = await open("/r/", PHONE, { camera: true });
  await page.waitForFunction(() => document.body.dataset.view === "empty");
  const cameras = () => page.$$eval("dialog.camera", (all) => all.length);
  await page.$eval("#scan", (n) => { for (let i = 0; i < 2; i += 1) /** @type {HTMLElement} */ (n).click(); });
  await page.waitForSelector("dialog.camera");
  await rest(1200);
  assert.equal(await cameras(), 1);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("dialog.camera"));
  await rest(300);
  await page.$eval("#scan", (n) => /** @type {HTMLElement} */ (n).click());
  await page.waitForSelector("dialog.camera");
  assert.equal(await cameras(), 1);
}, { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] }));
