import { Level } from "level";
const db = new Level("sales", { valueEncoding: "json" });

/**
 * Sum transaction amounts in the `sales` database.
 *
 * With no product, every transaction counts. Otherwise only rows whose
 * `product` matches are included. The scan walks the whole store.
 *
 * @param {string | null | undefined} product
 * @returns {Promise<number>}
 */
export async function getTotalSalesSum(product) {
  let sum = 0;

  for await (const [_, transaction] of db.iterator()) {
    if (!product || transaction.product === product) sum += transaction.amount;
  }

  return sum;
}
