# Scan: from a picture of paper to text, and to the page seen square-on

```js
import { warm, readCodes, flatten, Camera } from "../scan/scan.js";
import * as geometry from "../paper/geometry.js";

const camera = new Camera();
await camera.start(video);                       // from a tap; throws a ScanError with a sentence to show
const frame = await camera.next();               // the sharpest of the last few frames
const [code] = await readCodes(frame);           // { text, corners, version, level }, largest first; [] when there is none
const page = await flatten(frame, code, geometry); // { canvas, quality: { marks, found, error }, map }
camera.stop();
```

- `readCodes` takes pixels, a bitmap, a canvas, a video, an image or a file. `budget` (2500 ms) is when it stops starting new attempts. In a live loop use about 600.
- `quality.error` is the likely error at the worst corner of the page in printed millimetres. Above about 3, show the lines as a list rather than on the photograph.
- `map` is nine numbers: `apply(map, point on the flat canvas)` is the point in the source picture.
- A frame from `next()` stays valid until `next()` is called again. Finish with it first.
- Errors are `ScanError` with `code`: `not-a-picture`, `too-big`, `too-slow`, `no-reader`, `no-code`, `no-page`, `bad-size`, `bad-points`, `not-ours`, `camera-denied`, `no-camera`, `camera-busy`, `camera-lost`, `camera-stopped`, `failed`.

**How it reads.** First zxing-cpp looks at the picture as it is. When that fails, which is most of the time for a whole page held at a slant, `finders.js` finds the three big squares and `regrid.js` pins a grid to every alignment square, reads each module at five spots, works out how much neighbours leak into each other from the code itself, takes that out, and hands zxing-cpp a clean drawing. After that come smaller copies and a crop in even light.

**How it flattens.** `marks.js` starts from the squares inside the code, looks for each corner mark where it should be, nearest first, and keeps the ones that agree. All maths is on plain arrays and runs in Node.

**Files to keep for offline use:** every `.js` here, `vendor/share.js`, `vendor/reader/index.js`, `vendor/zxing_reader.wasm`. The page needs `script-src 'self' 'wasm-unsafe-eval'` and nothing from other addresses. Without a worker the same code runs in the page.

**Limits.** One flat map cannot follow a folded page; the error then says so. A fold through the code itself was read every time at 10 degrees and about half the time at 20. Numbers: `node bench/scan/run.mjs`, results in `bench/scan/results.json`.
