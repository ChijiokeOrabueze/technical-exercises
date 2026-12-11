import { Level } from "level";
import { nanoid } from "nanoid";

/**
 * Fill the `sales` database used by the total-sales scan.
 *
 * One hundred thousand rows. Each key is a random id. Each value is a
 * random amount from 1 to 100 and one of five products. Values are stored
 * as JSON.
 */

const db = new Level("sales", { valueEncoding: "json" });
const products = ["book", "game", "app", "song", "movie"];

async function populate() {
  for (let i = 0; i < 100000; i++) {
    await db.put(nanoid(), {
      amount: Math.ceil(Math.random() * 100),
      product: products[Math.floor(Math.random() * 5)],
    });
  }

  console.log("DB populated");
}

populate();
