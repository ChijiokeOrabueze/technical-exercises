import EventEmitter from "node:events";
import { totalSales as totalSalesRaw } from "./total-sales.js";

// Emitters waiting on the scan already running for a product.
const waiting = new Map();

/**
 * Turn one shared scan result into `"data"` or `"error"` on a caller's emitter.
 *
 * @param {EventEmitter} event
 * @returns {(err: Error | null, sum?: number) => void}
 */
const emitter = (event) => (err, sum) => {
  if (err) return event.emit("error", err);
  event.emit("data", sum);
};

/**
 * One scan for every caller who asks for the same product at the same time.
 *
 * Each call gets its own emitter. If a scan for that product is already
 * running, the new emitter is attached to it and no second scan starts.
 * When the scan emits, every attached emitter receives the sum or the error,
 * and the waiting list is cleared.
 *
 * @param {string | null | undefined} product
 * @returns {EventEmitter}
 */
export function totalSales(product) {
  const event = new EventEmitter();

  if (waiting.has(product)) {
    waiting.get(product).push(emitter(event));

    return event;
  }

  waiting.set(product, [emitter(event)]);
  totalSalesRaw(product)
    .on("data", (sum) => {
      const pending = waiting.get(product);
      waiting.delete(product);

      for (const cb of pending) cb(null, sum);
    })
    .on("error", (err) => {
      const pending = waiting.get(product);
      waiting.delete(product);

      for (const cb of pending) cb(err);
    });

  return event;
}
