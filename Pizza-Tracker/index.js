import { join } from "node:path";
import { Db } from "./persistence/db.js";
import { PizzaTracker } from "./services/pizza-tracker.js";
import { Order } from "./domain/order.js";

const db = new Db(join(import.meta.dirname, "store.app"));

await db.createTables();

const pizzaTracker = new PizzaTracker(db);

// await pizzaTracker.placeOrder("mandy", Order.PIZZA_TYPES.pepperoni);

await pizzaTracker.updateEta("28f41092-d15c-4de4-9db3-449799e65779", 20);

console.log({ orders: await pizzaTracker.getOrders() });
