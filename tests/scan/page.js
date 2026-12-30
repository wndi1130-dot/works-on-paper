// What the browser test needs inside the page.
import * as scan from "/site/scan/scan.js";

window.picture = async () => {
  const grey = new Uint8Array(await (await fetch("/still")).arrayBuffer()), canvas = document.createElement("canvas");
  canvas.width = 1500; canvas.height = 2000;
  const image = new ImageData(1500, 2000);
  grey.forEach((v, i) => image.data.set([v, v, v, 255], i * 4));
  canvas.getContext("2d", { willReadFrequently: true }).putImageData(image, 0, 0);
  return canvas;
};
window.blobOf = (canvas, type = "image/png") => (canvas.convertToBlob ? canvas.convertToBlob({ type }) : new Promise((done) => canvas.toBlob(done, type)));
window.scan = scan;
