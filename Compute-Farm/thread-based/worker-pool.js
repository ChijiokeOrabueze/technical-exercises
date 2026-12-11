import { Worker } from "node:worker_threads";

/**
 * A fixed-size pool of worker threads.
 *
 * `acquire` reuses an idle thread, creates one while under the limit, or
 * waits when every slot is taken. A new thread is handed out once it fires
 * `"online"`. `release` gives that thread to the next waiter, or parks it
 * when nobody is waiting.
 */
export class WorkerPool {
  #workerFile;
  #maxWorkers;
  #freeWorkers = [];
  #activeWorkers = [];
  #waitingTasks = [];

  /**
   * @param {string} workerFile Module run by each thread.
   * @param {number} maxWorkers Most threads that may exist at once.
   */
  constructor(workerFile, maxWorkers) {
    this.#workerFile = workerFile;
    this.#maxWorkers = maxWorkers;
  }

  /**
   * Take a thread that is online.
   *
   * @returns {Promise<Worker>}
   */
  acquire() {
    return new Promise((resolve, reject) => {
      const freeWorker = this.#freeWorkers.pop();

      if (freeWorker) {
        resolve(freeWorker);
        return this.#activeWorkers.push(freeWorker);
      }

      // At capacity. `release` resolves this promise with a freed thread.
      if (this.#activeWorkers.length === this.#maxWorkers)
        return this.#waitingTasks.push({ resolve, reject });

      const newWorker = new Worker(this.#workerFile);

      newWorker
        .on("online", () => {
          resolve(newWorker);
          this.#activeWorkers.push(newWorker);
        })
        .on("exit", (code) => {
          this.#activeWorkers = this.#activeWorkers.filter(
            (worker) => worker !== newWorker,
          );
          this.#freeWorkers = this.#freeWorkers.filter(
            (worker) => worker !== newWorker,
          );

          console.log(`Worker exited with code ${code}`);

          // Rejects the acquire that created this thread, if that promise is still pending.
          reject(new Error(`Worker exited with code ${code}`));
        });
    });
  }

  /**
   * Return a thread. A queued acquire keeps it active. Otherwise it becomes idle.
   *
   * @param {Worker} worker
   */
  release(worker) {
    const pending = this.#waitingTasks.shift();

    if (pending) return pending.resolve(worker);

    this.#activeWorkers = this.#activeWorkers.filter((w) => w !== worker);
    this.#freeWorkers.push(worker);
  }
}
