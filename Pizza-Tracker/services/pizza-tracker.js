import { Order } from "../domain/order.js";
import { generateUUID, getDate } from "../infra/utils.js";

export class PizzaTracker {
  #repo;

  constructor(repo) {
    this.#repo = repo;
  }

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

  async getOrders() {
    return await this.#repo.getOrders();
  }

  async markAsDelivered(id, getCurrentDate = getDate) {
    const order = await this.#repo.getOrderById(id);

    if (!order) throw new Error("Order not found");

    order.markAsDelivered(getCurrentDate());

    await this.#repo.updateOrder(order);
  }

  async updateEta(id, eta, getCurrentDate = getDate) {
    const order = await this.#repo.getOrderById(id);

    if (!order) throw new Error("Order not found");

    order.updateEta(eta, getCurrentDate());

    await this.#repo.updateOrder(order);
  }
}
