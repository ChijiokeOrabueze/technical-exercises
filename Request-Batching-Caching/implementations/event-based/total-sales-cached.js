import EventEmitter from "node:events";
import { totalSales as totalSalesRaw } from "./total-sales.js";

// Emitters waiting on an in-flight scan, keyed by product.
const waiting = new Map();
// Sums still fresh enough to return without scanning. Errors are not stored.
const cache = new Map();
const CACHE_TTL = 300;

/**
 * Forward a shared result to one caller's emitter.
 *
 * @param {EventEmitter} event
 * @returns {(err: Error | null, sum?: number) => void}
 */
const emitter = (event) => (err, sum) => {
  if (err) return event.emit("error", err);
  event.emit("data", sum);
};

/**
 * Cached, batched sales total.
 *
 * A fresh sum is emitted on the next turn of the event loop, so a cache
 * hit is asynchronous in the same way a scan is. Callers who arrive during
 * a scan share it. The sum is kept for `CACHE_TTL` milliseconds. A failure
 * is forwarded and not cached, so the next caller scans again.
 *
 * @param {string | null | undefined} product
 * @returns {EventEmitter}
 */
export function totalSales(product) {
  const event = new EventEmitter();

  if (cache.has(product)) {
    process.nextTick(event.emit.bind(event, "data", cache.get(product)));
    return event;
  }

  if (waiting.has(product)) {
    waiting.get(product).push(emitter(event));

    return event;
  }

  waiting.set(product, [emitter(event)]);
  totalSalesRaw(product)
    .on("data", (sum) => {
      const pending = waiting.get(product);
      waiting.delete(product);
      cache.set(product, sum);

      for (const cb of pending) cb(null, sum);
      setTimeout(() => {
        cache.delete(product);
      }, CACHE_TTL);
    })
    .on("error", (err) => {
      const pending = waiting.get(product);
      waiting.delete(product);

      for (const cb of pending) cb(err);
    });

  return event;
}
