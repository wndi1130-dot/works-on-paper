// Many small jobs over a few threads. Each thread loads the worker file once; answers keep the order of the jobs.
import { availableParallelism, freemem } from "node:os";
import { Worker } from "node:worker_threads";

export async function pool(file, jobs, workerData = {}) {
  const roomy = Math.floor(freemem() / 400e6); // a thread needs about 300 MB
  const count = Math.max(1, Math.min(jobs.length, availableParallelism() - 4, roomy, 10));
  const answers = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: count }, () => new Promise((done, fail) => {
    const worker = new Worker(file, { workerData });
    let mine = -1;
    const give = () => { mine = next++; if (mine < jobs.length) worker.postMessage(jobs[mine]); else worker.terminate().then(done, fail); };
    worker.on("message", (answer) => { if (mine >= 0) answers[mine] = answer; give(); });
    worker.on("error", fail);
  })));
  return { answers, threads: count };
}
