import { stringifyDate } from "../infra/utils.js";

/**
 * A pizza order.
 *
 * The constructor is closed. `create` is the way to open a new pending
 * order, and `reconstruct` is the way to restore one that was saved.
 * Both pass a private symbol the constructor checks, so a caller cannot
 * build an order by calling `new Order`.
 *
 * Delivery and ETA changes are allowed only while the status is pending.
 */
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

  /**
   * @param {symbol} token Proof that the caller is `create` or `reconstruct`.
   * @param {string} id
   * @param {string} customerName
   * @param {string} pizzaType
   * @param {string} status
   * @param {Date} createdAt
   * @param {Date | undefined} updatedAt
   * @param {number | undefined} eta Minutes, when one has been set.
   */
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

  /** ISO form of the creation time, for the database row. */
  get stringifyCreatedAt() {
    return stringifyDate(this.createdAt);
  }

  /**
   * ISO form of the last update, or `undefined` when the order has not changed.
   *
   * @returns {string | undefined}
   */
  get stringifiedUpdatedAt() {
    return this.updatedAt ? stringifyDate(this.updatedAt) : undefined;
  }

  /**
   * Plain copy of the order fields.
   *
   * @returns {{
   *   id: string,
   *   customerName: string,
   *   pizzaType: string,
   *   status: string,
   *   eta: number | undefined,
   *   createdAt: Date,
   *   updatedAt: Date | undefined,
   * }}
   */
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

  /**
   * Open a pending order. Rejects a pizza type that is not in `PIZZA_TYPES`.
   *
   * @param {string} id
   * @param {string} customerName
   * @param {string} pizzaType
   * @param {Date} now Creation time, supplied by the caller so tests can fix the clock.
   * @returns {Order}
   */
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

  /**
   * Restore an order from stored fields.
   *
   * The parameter order here puts `eta` before the dates. The constructor
   * wants the dates first, and this method passes them in that order.
   *
   * @param {string} id
   * @param {string} customerName
   * @param {string} pizzaType
   * @param {string} status
   * @param {number | undefined} eta
   * @param {Date} createdAt
   * @param {Date | undefined} updatedAt
   * @returns {Order}
   */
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

  /**
   * An order can still change while it is pending.
   *
   * @returns {boolean}
   */
  canDeliver() {
    return this.#status === Order.ORDER_STATUS.pending;
  }

  /**
   * Mark the order delivered and record when that happened.
   *
   * @param {Date} now
   */
  markAsDelivered(now) {
    if (!this.canDeliver()) throw new Error("Already delivered");

    this.#status = Order.ORDER_STATUS.delivered;
    this.#updatedAt = now;
  }

  /**
   * Replace the ETA. Refused once the order has been delivered.
   *
   * @param {number} eta Minutes until delivery.
   * @param {Date} now
   */
  updateEta(eta, now) {
    if (!this.canDeliver()) throw new Error("Already delivered");

    this.#eta = eta;
    this.#updatedAt = now;
  }
}
