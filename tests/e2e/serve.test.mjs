// The local server stands in for the real one, so that a header that breaks a page breaks it here first.
import assert from "node:assert/strict";
import { request } from "node:http";
import { test } from "node:test";
import { serve } from "../../tools/serve.mjs";

/** The path goes out letter for letter; fetch would tidy it first. @param {string} origin @param {string} path @returns {Promise<{ status: number, headers: any, body: string }>} */
const get = (origin, path) => new Promise((done, fail) => {
  const { hostname, port } = new URL(origin);
  request({ hostname, port, path }, (r) => { let body = ""; r.setEncoding("utf8").on("data", (c) => (body += c)).on("end", () => done({ status: r.statusCode ?? 0, headers: r.headers, body })); }).on("error", fail).end();
});

test("a file has the same headers however its address is spelled, and nothing outside the site is sent", async () => {
  const home = await serve({ folder: "site", host: "127.0.0.1", port: 0, published: true });
  try {
    const plain = await get(home.origin, "/r/index.html");
    assert.equal(plain.status, 200);
    assert.ok(plain.headers["content-security-policy"], "the reading page has a policy");
    for (const path of ["/%72/index.html", "/r/%69ndex.html", "/bridge/..%2fr/index.html", "/bridge/%2e%2e/r/index.html", "//r//index.html"]) {
      const other = await get(home.origin, path);
      assert.deepEqual([other.status, other.body === plain.body, other.headers["content-security-policy"]], [200, true, plain.headers["content-security-policy"]], path);
    }
    for (const path of ["/..%2fpackage.json", "/..%5cpackage.json", "/%2e%2e/%2e%2e/package.json", "/r/..%2f..%2fpackage.json", "/..%2f.dev/site/index.html"]) assert.equal((await get(home.origin, path)).status, 404, path);
    for (const path of ["/%ZZ", "/%E0%A4%A"]) assert.equal((await get(home.origin, path)).status, 400, path);
    assert.equal((await get(home.origin, "/r")).headers.location, "/r/");
  } finally { await home.close(); }
});
