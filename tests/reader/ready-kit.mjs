// A Worker for Node, as a page has it, so that the two sides of site/reader/ready.js can be tried without a browser.
// Bun has one of its own.
import { Worker as Thread } from "node:worker_threads";

const INSIDE = `
const { parentPort, workerData } = require("node:worker_threads");
const heard = [], early = [];
let there = false;
globalThis.name = workerData.name;
globalThis.postMessage = (data) => parentPort.postMessage(data);
globalThis.addEventListener = (kind, act) => { if (kind === "message") heard.push(act); };
const give = (data) => { for (const act of heard) act({ data }); };
parentPort.on("message", (data) => { if (there) give(data); else early.push(data); });
import(workerData.url).then(() => { there = true; early.forEach(give); });
`;

export class PageWorker {
  /** The ones that were started. @type {PageWorker[]} */ static all = [];
  /** @param {URL} url @param {{ name?: string }} [options] */
  constructor(url, { name = "" } = {}) {
    PageWorker.all.push(this);
    this.gone = false;
    /** @type {((event: { data: any }) => void) | null} */ this.onmessage = null;
    /** @type {((event: any) => void) | null} */ this.onerror = null;
    this.thread = new Thread(INSIDE, { eval: true, workerData: { url: url.href, name } });
    this.thread.on("message", (data) => { if (!this.gone) this.onmessage?.({ data }); });
    this.thread.on("error", (error) => { if (!this.gone) this.onerror?.({ error }); });
  }
  /** @param {any} data */
  postMessage(data) { this.thread.postMessage(data); }
  terminate() { this.gone = true; this.thread.terminate(); }
}
