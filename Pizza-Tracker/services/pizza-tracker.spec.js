/**
 * Service tests for PizzaTracker against an in-memory SQLite database.
 * The schema is created once. Each test starts from an empty table, and
 * the id and the clock are injected so the assertions do not depend on
 * `randomUUID` or the current time.
 */
import { after, afterEach, before, describe, it, suite } from "node:test";
import { Repo } from "../persistence/repo.js";
import { createOrder, truncateAllTables } from "../persistence/test-setup.js";
import { closeDb, createTables } from "../persistence/setup.js";
import { PizzaTracker } from "./pizza-tracker.js";
import { Order } from "../domain/order.js";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";

suite("Pizza tracker", () => {
  let db;

  before(async () => {
    db = new DatabaseSync(":memory:");
    await createTables(db);
  });

  afterEach(async () => {
    await truncateAllTables(db);
  });

  after(async () => {
    await closeDb(db);
    db = null;
  });

  it("successfully places order", async () => {
    const customerName = "helen";
    const pizzaType = Order.PIZZA_TYPES.large;
    const orderId = "some random Id";
    const now = new Date();

    const repo = new Repo(db);
    const sut = new PizzaTracker(repo);

    await sut.placeOrder(
      customerName,
      pizzaType,
      () => orderId,
      () => now,
    );

    const order = await repo.getOrderById(orderId);
    assert.deepEqual(order.data, {
      id: orderId,
      customerName,
      pizzaType,
      createdAt: now,
      eta: undefined,
      status: Order.ORDER_STATUS.pending,
      updatedAt: undefined,
    });
  });

  it("retrieves all orders", async () => {
    const createdAt = new Date("2026-11-26T13:39:21.949Z");
    const updatedAt = new Date("2026-11-27T14:39:21.949Z");
    const data = [
      {
        id: "order-1",
        customerName: "cust-1",
        pizzaType: Order.PIZZA_TYPES.large,
        status: Order.ORDER_STATUS.delivered,
        eta: 0,
        createdAt,
        updatedAt,
      },
      {
        id: "order-2",
        customerName: "cust-2",
        pizzaType: Order.PIZZA_TYPES.pepperoni,
        status: Order.ORDER_STATUS.pending,
        eta: null,
        createdAt,
        updatedAt: undefined,
      },
      {
        id: "order-3",
        customerName: "cust-1",
        pizzaType: Order.PIZZA_TYPES.large,
        status: Order.ORDER_STATUS.pending,
        eta: 90,
        createdAt,
        updatedAt,
      },
    ];

    for (const order of data) await createOrder(order, db);
    const repo = new Repo(db);
    const sut = new PizzaTracker(repo);

    const orders = await sut.getOrders();

    assert.deepEqual(orders, data);
  });

  it("reports delivery of pending order", async () => {
    const orderId = "order-1";
    const createdAt = new Date("2026-11-26T13:39:21.949Z");
    const now = new Date("2026-11-27T14:39:21.949Z");
    const order = {
      id: orderId,
      customerName: "cust-1",
      pizzaType: Order.PIZZA_TYPES.large,
      status: Order.ORDER_STATUS.pending,
      eta: 0,
      createdAt,
      updatedAt: undefined,
    };

    await createOrder(order, db);
    const repo = new Repo(db);
    const sut = new PizzaTracker(repo);

    await sut.markAsDelivered(orderId, () => now);

    const updatedOrder = await repo.getOrderById(orderId);
    assert.deepEqual(updatedOrder.data, {
      ...order,
      status: Order.ORDER_STATUS.delivered,
      updatedAt: now,
    });
  });

  it("updates expected time of arrival of pending order", async () => {
    const orderId = "order-1";
    const createdAt = new Date("2026-11-26T13:39:21.949Z");
    const now = new Date("2026-11-27T14:39:21.949Z");
    const currentEta = 12;
    const order = {
      id: orderId,
      customerName: "cust-1",
      pizzaType: Order.PIZZA_TYPES.large,
      status: Order.ORDER_STATUS.pending,
      eta: 34,
      createdAt,
      updatedAt: undefined,
    };

    await createOrder(order, db);
    const repo = new Repo(db);
    const sut = new PizzaTracker(repo);

    await sut.updateEta(orderId, currentEta, () => now);

    const updatedOrder = await repo.getOrderById(orderId);
    assert.deepEqual(updatedOrder.data, {
      ...order,
      eta: currentEta,
      updatedAt: now,
    });
  });
});
