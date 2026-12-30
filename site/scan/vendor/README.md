# Vendored: the QR reader

From the npm package `zxing-wasm` 3.1.9 (MIT, `LICENSE.zxing-wasm.txt`). The WebAssembly file is a build of zxing-cpp (Apache-2.0, `LICENSE.zxing-cpp.txt`).

| Here | In the package | Changed |
| --- | --- | --- |
| `zxing_reader.wasm` | `dist/reader/zxing_reader.wasm` | no |
| `reader/index.js` | `dist/es/reader/index.js` | no |
| `share.js` | `dist/es/share.js` | one line: the CDN address became a file next to it |
| `reader/index.d.ts` | written here | types of the three calls we use |

`tests/scan/vendor.test.mjs` compares these files with the package and fails if anything else differs.
