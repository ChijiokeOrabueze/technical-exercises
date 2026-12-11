import { totalSales as totalSalesRaw } from "./total-sales.js";

// Callbacks waiting on the scan already running for a product.
const waiting = new Map();

/**
 * Collapse concurrent totals for one product into a single scan.
 *
 * The first caller for a product starts the work and is stored with it.
 * Callers who arrive before that scan finishes append their callback and
 * return. When the scan settles, every stored callback receives the same
 * error or sum, and the product is removed so the next caller starts fresh.
 *
 * @param {string | null | undefined} product
 * @param {(err: Error | null, sum?: number) => void} cb
 */
export function totalSales(product, cb) {
  if (waiting.get(product)?.length) {
    waiting.get(product).push(cb);
    return;
  }

  waiting.set(product, [cb]);

  totalSalesRaw(product, (err, data) => {
    const cbs = waiting.get(product) || [];
    waiting.delete(product);

    for (const cb of cbs) cb(err, data);
  });
}
