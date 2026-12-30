// Seen on the page for any agent: "hello there" was taken for the site hello%20there. Only a browser reads it so, so this is asked in one.
import assert from "node:assert/strict";
import test from "node:test";
import { DESK, seen } from "../seen.mjs";

test("words with a space are no web address", { timeout: 120000 }, () => seen(async ({ open }) => {
  const page = await open("/any/", DESK);
  await page.waitForSelector("#card .paper");
  await page.evaluate(() => { /** @type {any} */ (document.querySelector("#address")).value = "hello there"; /** @type {any} */ (document.querySelector("#form")).requestSubmit(); });
  await page.waitForFunction(() => document.querySelector("#trouble")?.textContent);
  assert.match(await page.$eval("#trouble", (n) => n.textContent ?? ""), /^That is not a web address\. It looks like https:\/\/their\.site\/their_network/);
  const read = await page.evaluate(async (all) => {
    const { splitAddress } = await import(/** @type {any} */ ("/any/read.js"));
    return all.map((typed) => { try { return splitAddress(typed); } catch (error) { return /** @type {any} */ (error).code; } });
  }, ["hello there/net", "https://a%20b.site/net", " their.site/shop/net ", "localhost:8080/", "https://bücher.example/net"]);
  assert.deepEqual(read, ["address", "address", { base: "https://their.site/shop", name: "net" }, { base: "http://localhost:8080", name: "" }, { base: "https://xn--bcher-kva.example", name: "net" }]);
}));
