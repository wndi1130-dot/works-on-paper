import { jobs } from "./jobs.js";

self.addEventListener("message", async ({ data: { id, name, job } }) => {
  try {
    const value = await jobs[/** @type {keyof typeof jobs} */ (name)](job);
    self.postMessage({ id, value });
  } catch (error) {
    // Only our own errors have words as their code: the browser's have a number, and anything at all can be thrown.
    const { code, message } = /** @type {{ code?: unknown, message?: unknown }} */ (error ?? {}), ours = typeof code === "string" && code !== "";
    self.postMessage({ id, error: { code: ours ? code : "failed", message: ours ? String(message) : "The picture could not be read." } });
  }
});
self.postMessage({ ready: true });
