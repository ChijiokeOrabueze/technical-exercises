import { setTimeout } from "node:timers/promises";

/**
 * Queue that can be consumed with `for await`.
 *
 * `enqueue` appends an item. `done` marks the queue closed. Closing does not
 * drop what is already buffered: a consumer finishes only when it polls and
 * the buffer is empty. Nothing pushes waiters awake. Each `next` looks
 * again on the following event-loop turn until there is an item or the
 * queue is closed.
 */
class AsyncQueue {
  #queue = [];
  #isDone = false;

  /**
   * Append one item. Not delivered until a consumer polls.
   *
   * @param {unknown} item
   */
  enqueue(item) {
    this.#queue.push(item);
  }

  /**
   * Close the queue. Consumers still drain items already buffered.
   */
  done() {
    this.#isDone = true;
  }

  /**
   * One async iterator per consumer.
   *
   * Several consumers can iterate the same queue. Each poll shifts the
   * next item, so they race for whatever is at the front.
   *
   * @returns {AsyncIterator<unknown>}
   */
  [Symbol.asyncIterator]() {
    const parent = this;
    return {
      next() {
        const { resolve, promise } = Promise.withResolvers();

        const runner = () => {
          const value = parent.#queue.shift();

          // An item was waiting. `done` is left unset, which `for await` treats as not done.
          if (value) return resolve({ value });

          if (parent.#isDone) return resolve({ done: true });

          // Empty and still open. Look again after the current turn.
          setImmediate(runner);
        };

        runner();
        return promise;
      },
    };
  }
}

const queue = new AsyncQueue();

/**
 * Consume the queue until it closes.
 *
 * The short timeout stands in for work and gives the other workers a
 * chance to take the next item.
 *
 * @param {AsyncQueue} queue
 * @param {number} id
 */
const worker = async (queue, id) => {
  for await (const item of queue) {
    await setTimeout(10);
    console.log(`worker - ${id}`, item);
  }
};

// The workers will listen until an item is placed on the queue or the queue is
// closed.
for (let i = 0; i < 4; i++) worker(queue, i);

// Drop one item every 100ms, ten items in all, then close the queue.
// That interval is slower than the 10ms of simulated work, so an idle
// worker is usually waiting when the next item arrives.
let i = 0;
const timer = setInterval(() => {
  if (i === 10) {
    queue.done();
    clearTimeout(timer);
    return;
  }

  queue.enqueue({ num: ++i });
}, 100);
