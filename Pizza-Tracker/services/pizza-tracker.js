import { Order } from "../domain/order.js";
import { generateUUID, getDate } from "../infra/utils.js";

export class PizzaTracker {
  #db;

  constructor(db) {
    this.#db = db;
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

    await this.#db.createOrder(order);
  }

  async getOrders() {
    return await this.#db.getOrders();
  }

  async markAsDelivered(id, getCurrentDate = getDate) {
    const order = await this.#db.getOrderById(id);

    if (!order) throw new Error("Order not found");

    order.markAsDelivered(getCurrentDate());

    await this.#db.updateOrder(order);
  }

  async updateEta(id, eta, getCurrentDate = getDate) {
    const order = await this.#db.getOrderById(id);

    if (!order) throw new Error("Order not found");

    order.updateEta(eta, getCurrentDate());

    await this.#db.updateOrder(order);
  }
}
