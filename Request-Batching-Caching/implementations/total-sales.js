import { getTotalSalesSum } from "./total-sales-sum.js";

/**
 * Callback form of the sales total.
 *
 * The Node callback shape is `(err, sum)`. A rejection is passed as the
 * error and a fulfillment as the sum. The elapsed time is logged either way.
 *
 * @param {string | null | undefined} product
 * @param {(err: Error | null, sum?: number) => void} cb
 */
export function totalSales(product, cb) {
  const now = Date.now();

  getTotalSalesSum(product)
    .then((sum) => cb(null, sum), cb)
    .finally(() => console.log(`totalSales() took: ${Date.now() - now}ms`));
}
