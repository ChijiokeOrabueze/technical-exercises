import EventEmitter from "node:events";
import { getTotalSalesSum } from "../total-sales-sum.js";

/**
 * Sales total as an event emitter.
 *
 * `"data"` carries the sum. `"error"` carries a failure. The emitter is
 * returned immediately, before the scan finishes, and the elapsed time is
 * logged when the scan settles.
 *
 * @param {string | null | undefined} product
 * @returns {EventEmitter}
 */
export function totalSales(product) {
  const event = new EventEmitter();
  const now = Date.now();

  getTotalSalesSum(product)
    .then(
      (sum) => event.emit("data", sum),
      (err) => event.emit("error", err),
    )
    .finally(() => console.log(`totalSales() took: ${Date.now() - now}ms`));

  return event;
}
