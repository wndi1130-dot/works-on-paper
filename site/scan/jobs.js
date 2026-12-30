// The work itself, the same in the worker and in the page.
import { decode, load } from "./decode.js";
import { flattenPixels } from "./marks.js";
import { toGray } from "./pixels.js";
import { toPixels } from "./raster.js";

export const jobs = {
  /** @param {{ wasmBinary?: ArrayBuffer | Uint8Array }} [options] */
  async warm(options) { await load(options); },

  /** @param {{ source: import("./raster.js").Source, options: { max?: number, budget?: number } }} job */
  async read({ source, options }) {
    const raster = await toPixels(source);
    const codes = await decode(toGray(raster), options);
    const { scale } = raster;
    if (scale === 1) return codes;
    return codes.map((c) => ({ ...c, corners: c.corners.map((p) => ({ x: p.x * scale, y: p.y * scale })) }));
  },

  /** @param {{ source: import("./raster.js").Source, code: import("./decode.js").Code, geometry: import("./marks.js").Geometry, width: number }} job */
  async flatten({ source, code, geometry, width }) {
    const raster = await toPixels(source), { scale } = raster;
    const made = flattenPixels(raster, toGray(raster), { version: code.version, corners: code.corners.map((p) => ({ x: p.x / scale, y: p.y / scale })) }, geometry, width);
    return { ...made, map: made.map.map((v, i) => (i < 6 ? v * scale : v)) };
  },
};
