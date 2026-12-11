import { ProcessPool } from "./process-pool.js";
import { join } from "node:path";

// Three child processes, reused across requests.
const workerPool = new ProcessPool(join(import.meta.dirname, "worker.js"), 3);

/**
 * Run `fn` with `args` on a worker process. Uses promises without async await.
 *
 * The returned promise settles when that process sends its result.
 * `fn` is a function expression, evaluated in the worker.
 *
 * @param {string} fn
 * @param {unknown[]} args
 * @returns {Promise<{ result: unknown }>}
 */
export function compute(fn, args) {
  const { resolve, reject, promise } = Promise.withResolvers();

  workerPool
    .acquire()
    .then((worker) => {
      worker.send({ fn, args });

      worker.once("message", ({ result }) => {
        resolve({ result });
        // Worker only has one job. Release it once its done.
        workerPool.release(worker);
      });
    })
    .catch(reject);

  return promise;
}
