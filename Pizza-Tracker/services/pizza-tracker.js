import { Order } from "../domain/order.js";
import { generateUUID, getDate } from "../infra/utils.js";

/**
 * Application service for placing and updating pizza orders.
 *
 * The repository does the persistence. Id generation and the clock are
 * parameters, with production defaults, so tests can pin both.
 */
export class PizzaTracker {
  #repo;

  /**
   * @param {{
   *   createOrder: (order: Order) => Promise<void>,
   *   getOrders: () => Promise<unknown[]>,
   *   getOrderById: (id: string) => Promise<Order | null>,
   *   updateOrder: (order: Order) => Promise<void>,
   * }} repo
   */
  constructor(repo) {
    this.#repo = repo;
  }

  /**
   * Create a pending order and store it.
   *
   * @param {string} customerName
   * @param {string} pizzaType One of `Order.PIZZA_TYPES`.
   * @param {() => string} [generateId]
   * @param {() => Date} [getCurrentDate]
   */
  async placeOrder(
    customerName,
    pizzaType,
    generateId = generateUUID,
    getCurrentDate = getDate,
  ) {
    const order = Order.create(
      generateId(),
      customerName,
      pizzaType,
      getCurrentDate(),
    );

    await this.#repo.createOrder(order);
  }

  /**
   * Every stored order, as plain objects from the repository.
   *
   * @returns {Promise<unknown[]>}
   */
  async getOrders() {
    return await this.#repo.getOrders();
  }

  /**
   * Load an order, mark it delivered, and save the change.
   *
   * @param {string} id
   * @param {() => Date} [getCurrentDate]
   */
  async markAsDelivered(id, getCurrentDate = getDate) {
    const order = await this.#repo.getOrderById(id);

    if (!order) throw new Error("Order not found");

    order.markAsDelivered(getCurrentDate());

    await this.#repo.updateOrder(order);
  }

  /**
   * Load an order, set its ETA in minutes, and save the change.
   *
   * @param {string} id
   * @param {number} eta
   * @param {() => Date} [getCurrentDate]
   */
  async updateEta(id, eta, getCurrentDate = getDate) {
    const order = await this.#repo.getOrderById(id);

    if (!order) throw new Error("Order not found");

    order.updateEta(eta, getCurrentDate());

    await this.#repo.updateOrder(order);
  }
}
