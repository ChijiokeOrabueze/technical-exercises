import { join } from "node:path";
import { WorkerPool } from "./worker-pool.js";
import { once } from "node:events";

// Two threads for the whole process.
const workerPool = new WorkerPool(join(import.meta.dirname, "worker.js"), 2);

/**
 * Run `fn` with `args` on a worker thread.
 *
 * The thread is taken from the pool and the first message it posts is
 * returned as-is, `{ result }`. The thread is not given back to the pool.
 *
 * @param {string} fn Function expression, compiled in the worker.
 * @param {unknown[]} args
 * @returns {Promise<{ result: unknown }>}
 */
export async function compute(fn, args) {
  const worker = await workerPool.acquire();

  worker.postMessage({ fn, args });

  const [data] = await once(worker, "message");

  return data;
}
