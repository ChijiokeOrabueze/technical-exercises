import { DatabaseSync } from "node:sqlite";
import { getDate } from "../infra/utils.js";
import { Order } from "../domain/order.js";

export class Db {
  #path;
  #db;
  #orders = new WeakMap();

  constructor(path) {
    this.#path = path;
    this.#db = null;
  }

  async createTables() {
    const db = await this.#connect();

    db.exec(`
        CREATE TABLE IF NOT EXISTS pizza_order (
            id TEXT PRIMARY KEY,
            customer_name TEXT NOT NULL,
            pizza_type TEXT NOT NULL,
            status TEXT NOT NULL,
            eta REAL,
            created_at TIMESTAMP NOT NULL,
            updated_at TIMESTAMP
        )
    `);
  }

  async #connect() {
    if (this.#db) return this.#db;

    this.#db = new DatabaseSync(this.#path || ":memory:");

    return this.#db;
  }

  async #query(sql, params = {}) {
    const db = await this.#connect();

    return db.prepare(sql).all(params);
  }

  async createOrder(order) {
    await this.#query(
      `
      INSERT INTO pizza_order (id, customer_name, pizza_type, status, eta, created_at, updated_at) VALUES (
        :id, :customerName, :pizzaType, :status, :eta, :createdAt, :updatedAt
      )
    `,
      {
        id: order.id,
        customerName: order.customerName,
        pizzaType: order.pizzaType,
        status: order.status,
        eta: order.eta ?? null,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt?.toISOString() || null,
      },
    );
  }

  async updateOrder(order) {
    const previousRawOrder = this.#orders.get(order);

    if (!previousRawOrder) throw new Error("Invalid update action");

    const updates = {};
    const columUpdates = [];

    if (order.id !== previousRawOrder.id) {
      updates.id = order.id;
      columUpdates.push("id = :id");
    }

    if (order.customerName !== previousRawOrder.customer_name) {
      updates.customerName = order.customerName;
      columUpdates.push("customer_name = :customerName");
    }

    if (order.pizzaType !== previousRawOrder.pizza_type) {
      updates.pizzaType = order.pizzaType;
      columUpdates.push("pizza_type = :pizzaType");
    }

    if (order.status !== previousRawOrder.status) {
      updates.status = order.status;
      columUpdates.push("status = :status");
    }

    if (order.eta !== (previousRawOrder.eta ?? undefined)) {
      updates.eta = order.eta;
      columUpdates.push("eta = :eta");
    }

    const createdAt = order.createdAt.toISOString();
    if (createdAt !== previousRawOrder.createdAt) {
      updates.createdAt = createdAt;
      columUpdates.push("created_at = :createdAt");
    }

    const updatedAt = order.updatedAt?.toISOString();
    if (updatedAt !== (previousRawOrder.updatedAt || null)) {
      updates.updatedAt = updatedAt;
      columUpdates.push("updated_at = :updatedAt");
    }

    if (!columUpdates.length) return;

    updates.previousId = previousRawOrder.id;

    await this.#query(
      `
      UPDATE pizza_order SET ${columUpdates.join(", ")} WHERE id = :previousId
    `,
      updates,
    );
  }

  async getOrders() {
    const rawOrders = await this.#query(`
        SELECT * FROM pizza_order
    `);

    return rawOrders.map((order) => ({
      id: order.id,
      customerName: order.customer_name,
      pizzaType: order.pizza_type,
      status: order.status,
      eta: order.eta ?? null,
      createdAt: getDate(order.created_at),
      updatedAt: order.updated_at ? getDate(order.updated_at) : undefined,
    }));
  }

  async getOrderById(id) {
    const [rawOrder] = await this.#query(
      `SELECT * FROM pizza_order WHERE id = :id`,
      { id },
    );

    if (!rawOrder) return null;

    const { customer_name, pizza_type, status, eta, created_at, updated_at } =
      rawOrder;

    const order = Order.reconstruct(
      rawOrder.id,
      customer_name,
      pizza_type,
      status,
      eta,
      getDate(created_at),
      updated_at ? getDate(updated_at) : undefined,
    );

    this.#orders.set(order, rawOrder);

    return order;
  }
}
