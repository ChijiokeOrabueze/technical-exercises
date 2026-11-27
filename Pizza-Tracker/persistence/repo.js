import { getDate } from "../infra/utils.js";
import { Order } from "../domain/order.js";

/**
 * SQLite storage for pizza orders.
 *
 * Inserts write the whole row. Updates write only the columns that differ
 * from the row captured when that order was loaded with `getOrderById`.
 * The captured row is kept in a `WeakMap` keyed by the `Order` instance,
 * so an order that did not come from `getOrderById` cannot be updated.
 */
export class Repo {
  #db;
  #orders = new WeakMap();

  /**
   * @param {import("node:sqlite").DatabaseSync} db
   */
  constructor(db) {
    this.#db = db;
  }

  /**
   * Run a read and return every matching row.
   *
   * @param {string} sql
   * @param {Record<string, unknown>} [params]
   */
  async #query(sql, params = {}) {
    return await this.#db.prepare(sql).all(params);
  }

  /**
   * Run a write.
   *
   * @param {string} sql
   * @param {Record<string, unknown>} [params]
   */
  async #run(sql, params = {}) {
    return await this.#db.prepare(sql).run(params);
  }

  /**
   * Insert one new order. Dates are stored as ISO strings.
   *
   * @param {Order} order
   */
  async createOrder(order) {
    await this.#run(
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
        createdAt: order.stringifyCreatedAt,
        updatedAt: order.stringifiedUpdatedAt ?? null,
      },
    );
  }

  /**
   * Persist the fields that differ from the row this order was loaded from.
   *
   * Does nothing when no column changed. Throws when the order was never
   * loaded through `getOrderById`.
   *
   * @param {Order} order
   */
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

    // A missing ETA is `undefined` on the order and `null` on the row.
    if (order.eta !== (previousRawOrder.eta ?? undefined)) {
      updates.eta = order.eta;
      columUpdates.push("eta = :eta");
    }

    const createdAt = order.stringifyCreatedAt;
    if (createdAt !== previousRawOrder.createdAt) {
      updates.createdAt = createdAt;
      columUpdates.push("created_at = :createdAt");
    }

    const updatedAt = order.stringifiedUpdatedAt;
    if (updatedAt !== (previousRawOrder.updatedAt || null)) {
      updates.updatedAt = updatedAt;
      columUpdates.push("updated_at = :updatedAt");
    }

    if (!columUpdates.length) return;

    updates.previousId = previousRawOrder.id;

    await this.#run(
      `
      UPDATE pizza_order SET ${columUpdates.join(", ")} WHERE id = :previousId
    `,
      updates,
    );
  }

  /**
   * Every order as a plain object. Dates come back as `Date`s.
   * This path does not return `Order` instances and does not register
   * them for a later update.
   */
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

  /**
   * Load one order and remember the raw row for `updateOrder`.
   *
   * @param {string} id
   * @returns {Promise<Order | null>}
   */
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
      eta ?? undefined,
      getDate(created_at),
      updated_at ? getDate(updated_at) : undefined,
    );

    this.#orders.set(order, rawOrder);

    return order;
  }
}
