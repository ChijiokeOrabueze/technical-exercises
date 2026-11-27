import { stringifyDate } from "../infra/utils.js";

export class Order {
  #id;
  #customerName;
  #pizzaType;
  #status;
  #eta;
  #createdAt;
  #updatedAt;
  static #symbol = Symbol();
  static PIZZA_TYPES = {
    pepperoni: "pepperoni",
    large: "large",
  };

  static ORDER_STATUS = {
    pending: "pending",
    delivered: "delivered",
  };

  constructor(
    token,
    id,
    customerName,
    pizzaType,
    status,
    createdAt,
    updatedAt,
    eta,
  ) {
    if (token !== Order.#symbol)
      throw new Error("Order constructor is private");

    this.#id = id;
    this.#customerName = customerName;
    this.#pizzaType = pizzaType;
    this.#status = status;
    this.#eta = eta;
    this.#createdAt = createdAt;
    this.#updatedAt = updatedAt;
  }

  get id() {
    return this.#id;
  }
  get customerName() {
    return this.#customerName;
  }
  get pizzaType() {
    return this.#pizzaType;
  }
  get status() {
    return this.#status;
  }
  get eta() {
    return this.#eta;
  }
  get createdAt() {
    return this.#createdAt;
  }
  get updatedAt() {
    return this.#updatedAt;
  }

  get stringifyCreatedAt() {
    return stringifyDate(this.createdAt);
  }

  get stringifiedUpdatedAt() {
    return this.updatedAt ? stringifyDate(this.updatedAt) : undefined;
  }

  get data() {
    return {
      id: this.id,
      customerName: this.customerName,
      pizzaType: this.pizzaType,
      status: this.status,
      eta: this.eta,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  static create(id, customerName, pizzaType, now) {
    if (!(pizzaType in this.PIZZA_TYPES)) throw new Error("Invalid pizza type");

    return new Order(
      this.#symbol,
      id,
      customerName,
      pizzaType,
      this.ORDER_STATUS.pending,
      now,
    );
  }

  static reconstruct(
    id,
    customerName,
    pizzaType,
    status,
    eta,
    createdAt,
    updatedAt,
  ) {
    return new Order(
      this.#symbol,
      id,
      customerName,
      pizzaType,
      status,
      createdAt,
      updatedAt,
      eta,
    );
  }

  canDeliver() {
    return this.#status === Order.ORDER_STATUS.pending;
  }

  markAsDelivered(now) {
    if (!this.canDeliver()) throw new Error("Already delivered");

    this.#status = Order.ORDER_STATUS.delivered;
    this.#updatedAt = now;
  }

  updateEta(eta, now) {
    if (!this.canDeliver()) throw new Error("Already delivered");

    this.#eta = eta;
    this.#updatedAt = now;
  }
}
