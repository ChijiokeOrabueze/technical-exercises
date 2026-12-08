import { db } from "./consumer.js";

/**
 * Use the database while its connection is still in progress.
 *
 * `item` is read immediately. The two `query` calls are held until
 * `connect` finishes. `scream` is not guarded, so it runs at once.
 * `Promise.allSettled` waits for all three regardless of the order they finish.
 */

console.log({ h: db.item });

await Promise.allSettled([
  db.query("q1").then((res) => {
    console.log({ res });
  }),
  db.scream("s1"),
  db.query("q2"),
]);
