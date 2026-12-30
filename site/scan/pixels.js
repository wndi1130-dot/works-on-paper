// Plain pixel arrays in, plain pixel arrays out. Nothing here needs a canvas.

/** @typedef {{ width: number, height: number, data: Uint8Array | Uint8ClampedArray }} Pixels four bytes a pixel */
/** @typedef {{ width: number, height: number, data: Uint8Array }} Gray one byte a pixel */

/** Brightness. See-through pixels count as white, because that is what a page would show. @param {Pixels} pixels @returns {Gray} */
export function toGray({ width, height, data }) {
  const out = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    const light = (306 * data[p] + 601 * data[p + 1] + 117 * data[p + 2] + 512) >> 10;
    const alpha = data[p + 3];
    out[i] = alpha === 255 ? light : (light * alpha + 255 * (255 - alpha)) / 255;
  }
  return { width, height, data: out };
}

/** Average k by k blocks. Averaging also takes noise down, which a plain resize would keep. @param {Gray} gray @param {number} k @returns {Gray} */
export function shrink({ width, height, data }, k) {
  const w = Math.floor(width / k), h = Math.floor(height / k), out = new Uint8Array(w * h), sums = new Uint32Array(w);
  const half = (k * k) >> 1;
  for (let y = 0; y < h; y++) {
    sums.fill(0);
    for (let dy = 0; dy < k; dy++) {
      let p = (y * k + dy) * width;
      for (let x = 0; x < w; x++) for (let dx = 0; dx < k; dx++) sums[x] += data[p++];
    }
    for (let x = 0; x < w; x++) out[y * w + x] = (sums[x] + half) / (k * k);
  }
  return { width: w, height: h, data: out };
}

/** Cut out a box, kept inside the picture. @param {Gray} gray @param {{ x: number, y: number, w: number, h: number }} box */
export function crop({ width, height, data }, box) {
  const x = Math.max(0, Math.floor(box.x)), y = Math.max(0, Math.floor(box.y));
  const w = Math.max(0, Math.min(width, Math.ceil(box.x + box.w)) - x), h = Math.max(0, Math.min(height, Math.ceil(box.y + box.h)) - y);
  const out = new Uint8Array(w * h);
  for (let r = 0; r < h; r++) out.set(data.subarray((y + r) * width + x, (y + r) * width + x + w), r * w);
  return { x, y, gray: /** @type {Gray} */ ({ width: w, height: h, data: out }) };
}

/** Twice the size, so that a module two pixels wide has a middle to sample. @param {Gray} gray @returns {Gray} */
export function double({ width, height, data }) {
  const W = width * 2, H = height * 2, out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const sy = Math.max(0, (y - 0.5) / 2), y0 = Math.floor(sy), y1 = Math.min(height - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < W; x++) {
      const sx = Math.max(0, (x - 0.5) / 2), x0 = Math.floor(sx), x1 = Math.min(width - 1, x0 + 1), fx = sx - x0;
      const top = data[y0 * width + x0] * (1 - fx) + data[y0 * width + x1] * fx;
      const low = data[y1 * width + x0] * (1 - fx) + data[y1 * width + x1] * fx;
      out[y * W + x] = top * (1 - fy) + low * fy + 0.5;
    }
  }
  return { width: W, height: H, data: out };
}

/** Steeper edges: every pixel moves away from the average of the 5 by 5 around it. @param {Gray} gray @returns {Gray} */
export function crispen({ width, height, data }) {
  const rows = new Uint16Array(width * height), out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0, o = y * width; x < width; x++) {
    let s = 0;
    for (let d = -2; d <= 2; d++) s += data[o + Math.min(width - 1, Math.max(0, x + d))];
    rows[o + x] = s;
  }
  for (let y = 0; y < height; y++) {
    const at = [-2, -1, 0, 1, 2].map((d) => Math.min(height - 1, Math.max(0, y + d)) * width);
    for (let x = 0, o = y * width; x < width; x++) {
      const v = 3 * data[o + x] - (2 * (rows[at[0] + x] + rows[at[1] + x] + rows[at[2] + x] + rows[at[3] + x] + rows[at[4] + x])) / 25;
      out[o + x] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  return { width, height, data: out };
}

/**
 * Stronger contrast that follows the light: in every neighbourhood the darkest becomes black and the lightest white.
 * A lamp on one side of the page or a grey photocopy then looks like plain ink on paper.
 * @param {Gray} gray @param {number} block side of a neighbourhood in pixels @returns {Gray}
 */
export function evenLight({ width, height, data }, block) {
  const gw = Math.max(1, Math.ceil(width / block)), gh = Math.max(1, Math.ceil(height / block));
  const low = new Float32Array(gw * gh).fill(255), high = new Float32Array(gw * gh);
  for (let y = 0; y < height; y++) {
    const gy = Math.floor(y / block) * gw;
    for (let x = 0, p = y * width; x < width; x++, p++) {
      const g = gy + Math.floor(x / block), v = data[p];
      if (v < low[g]) low[g] = v;
      if (v > high[g]) high[g] = v;
    }
  }
  const lo = spread(low, gw, gh, Math.min), hi = spread(high, gw, gh, Math.max);
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const fy = Math.min(gh - 1, Math.max(0, (y + 0.5) / block - 0.5)), y0 = Math.floor(fy), y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0, p = y * width; x < width; x++, p++) {
      const fx = Math.min(gw - 1, Math.max(0, (x + 0.5) / block - 0.5)), x0 = Math.floor(fx), x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0;
      const a = y0 * gw + x0, b = y0 * gw + x1, c = y1 * gw + x0, d = y1 * gw + x1;
      const dark = (lo[a] * (1 - tx) + lo[b] * tx) * (1 - ty) + (lo[c] * (1 - tx) + lo[d] * tx) * ty;
      const light = (hi[a] * (1 - tx) + hi[b] * tx) * (1 - ty) + (hi[c] * (1 - tx) + hi[d] * tx) * ty;
      // Where there is hardly any contrast there is nothing to read, only noise to blow up.
      const v = ((data[p] - dark) * 255) / Math.max(24, light - dark);
      out[p] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  return { width, height, data: out };
}

/** Each cell takes the most extreme value of itself and its neighbours. @param {Float32Array} grid @param {number} w @param {number} h @param {(a: number, b: number) => number} pick */
function spread(grid, w, h, pick) {
  const out = new Float32Array(grid.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = grid[y * w + x];
    for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) v = pick(v, grid[j * w + i]);
    out[y * w + x] = v;
  }
  return out;
}
