import { totalSales as totalSalesBatched } from "./total-sales-batched.js";

const cache = new Map();
const CACHE_TTL = 300; //ms

/**
 * Serve a recent total from memory, and batch the scan on a miss.
 *
 * A hit invokes the callback on the next turn of the event loop. That
 * deferral matters. Calling the callback immediately would be Zalgo: the
 * same function would be synchronous on a hit and asynchronous on a miss.
 * Under load, a run of hits would never return to the event loop, so other
 * requests could not run.
 *
 * A miss subscribes twice. The first subscription stores `[err, sum]` and
 * drops it after `CACHE_TTL`. The second is the caller's callback. The
 * batcher underneath makes those two subscriptions share one scan.
 *
 * @param {string | null | undefined} product
 * @param {(err: Error | null, sum?: number) => void} cb
 */
export function totalSales(product, cb) {
  if (cache.has(product))
    return process.nextTick(() => cb(...cache.get(product)));

  totalSalesBatched(product, (err, data) => {
    cache.set(product, [err, data]);
    setTimeout(() => cache.delete(product), CACHE_TTL);
  });
  totalSalesBatched(product, cb);
}
