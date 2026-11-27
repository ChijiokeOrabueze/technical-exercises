import { join } from "node:path";
import { Repo } from "./persistence/repo.js";
import { PizzaTracker } from "./services/pizza-tracker.js";
import { Order } from "./domain/order.js";
import { DatabaseSync } from "node:sqlite";
import { createTables } from "./persistence/setup.js";

/**
 * Open the on-disk database next to this file, then update one order's ETA
 * and print every order. Placing a new order is left commented out.
 */

const db = new DatabaseSync(join(import.meta.dirname, "store.app"));
await createTables(db);

const repo = new Repo(db);

const pizzaTracker = new PizzaTracker(repo);

// await pizzaTracker.placeOrder("mandy", Order.PIZZA_TYPES.pepperoni);

await pizzaTracker.updateEta("28f41092-d15c-4de4-9db3-449799e65779", 20);

// await pizzaTracker.markAsDelivered("28f41092-d15c-4de4-9db3-449799e65779");

console.log({ orders: await pizzaTracker.getOrders() });
