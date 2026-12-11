import { fork } from "node:child_process";

/**
 * A fixed-size pool of child processes.
 *
 * `acquire` hands out an idle process, forks a new one while the pool is
 * under its limit, or waits when every slot is taken. A new process is
 * handed out only after it sends `"ready"`. `release` gives the process
 * to the next waiter, or returns it to the idle list when nobody is waiting.
 */
export class ProcessPool {
  #workerFile;
  #maxPool;
  #freeWorkers = [];
  #activeWorkers = [];
  #pendingRequests = [];

  /**
   * @param {string} workerFile Module forked for each worker.
   * @param {number} maxPool Most processes that may exist at once.
   */
  constructor(workerFile, maxPool) {
    this.#workerFile = workerFile;
    this.#maxPool = maxPool;
  }

  /**
   * Take a worker. Resolves with a process that has reported itself ready.
   *
   * @returns {Promise<import("node:child_process").ChildProcess>}
   */
  acquire() {
    return new Promise((resolve, reject) => {
      const freeWorker = this.#freeWorkers.pop();

      // An idle process can do the job immediately.
      if (freeWorker) {
        resolve(freeWorker);
        return this.#activeWorkers.push(freeWorker);
      }

      // Every slot is taken. This caller runs when some job calls release.
      if (this.#activeWorkers.length === this.#maxPool) {
        return this.#pendingRequests.push({ resolve, reject });
      }

      const newWorker = fork(this.#workerFile);

      newWorker
        .once("message", (event) => {
          // The first message must be the startup signal. Anything else is discarded.
          if (event !== "ready") {
            newWorker.kill();
            return;
          }
          resolve(newWorker);
          this.#activeWorkers.push(newWorker);
        })
        .once("exit", (code) => {
          console.log(`Worker exited with code ${code}`);
          this.#activeWorkers = this.#activeWorkers.filter(
            (worker) => worker !== newWorker,
          );
          this.#freeWorkers = this.#freeWorkers.filter(
            (worker) => worker !== newWorker,
          );
          // Rejects the acquire that forked this process. A later exit, after
          // that promise already resolved, has no further effect.
          reject(new Error(`Worker exited with code ${code}`));
        });
    });
  }

  /**
   * Return a worker. A queued acquire receives it still counted as active.
   * With no one waiting, it moves from the active list to the idle list.
   *
   * @param {import("node:child_process").ChildProcess} worker
   */
  release(worker) {
    const pending = this.#pendingRequests.shift();

    if (pending) return pending.resolve(worker);

    this.#activeWorkers = this.#activeWorkers.filter((w) => w !== worker);
    this.#freeWorkers.push(worker);
  }
}
