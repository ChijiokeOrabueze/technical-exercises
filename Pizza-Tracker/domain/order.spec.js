/**
 * Domain tests for Order. They build orders with `create` and `reconstruct`
 * and never touch the database. Covered paths are a valid create, a rejected
 * pizza type, reconstruction, and the pending-only rules for delivery and ETA.
 */
import { describe, it, suite } from "node:test";
import { Order } from "./order.js";
import assert from "node:assert/strict";

suite("Pizza Order", { concurrency: true }, () => {
  const createOrder = (
    id,
    customerName,
    pizzaType,
    status,
    eta,
    createdAt,
    updatedAt,
  ) => {
    return Order.reconstruct(
      id,
      customerName,
      pizzaType,
      status,
      eta,
      createdAt,
      updatedAt,
    );
  };
  it("creates pizza order", (t) => {
    for (const pizzaType in Order.PIZZA_TYPES) {
      t.test(`for pizza type ${pizzaType}`, () => {
        const now = new Date();
        const id = "some id";
        const customerName = "Peter";

        const result = Order.create(
          id,
          customerName,
          Order.PIZZA_TYPES[pizzaType],
          now,
        );

        assert.equal(result.id, id);
        assert.equal(result.customerName, customerName);
        assert.equal(result.createdAt, now);
        assert.equal(result.eta, undefined);
        assert.equal(result.status, Order.ORDER_STATUS.pending);
        assert.equal(result.updatedAt, undefined);
        assert.equal(result.pizzaType, pizzaType);
      });
    }
  });

  it("doesn't create order when pizza type is invalid", () => {
    const now = new Date();
    const id = "some id";
    const customerName = "Peter";

    assert.throws(() =>
      Order.create(id, customerName, "invalid pizza type", now),
    );
  });

  it("reconstructs saved pizza order", (t) => {
    const cases = [
      {
        name: "",
        pizzaType: Order.PIZZA_TYPES.pepperoni,
        eta: 8,
        updatedAt: new Date(),
        status: Order.ORDER_STATUS.delivered,
      },

      {
        name: "",
        pizzaType: Order.PIZZA_TYPES.large,
        eta: 0,
        updatedAt: undefined,
        status: Order.ORDER_STATUS.pending,
      },
      {
        name: "",
        pizzaType: Order.PIZZA_TYPES.pepperoni,
        eta: undefined,
        updatedAt: new Date(),
        status: Order.ORDER_STATUS.delivered,
      },
    ];

    for (const { name, pizzaType, eta, updatedAt, status } of cases) {
      t.test(name, () => {
        const createdAt = new Date(-1000000);
        const id = "some id";
        const customerName = "Peter";

        const result = Order.reconstruct(
          id,
          customerName,
          pizzaType,
          status,
          eta,
          createdAt,
          updatedAt,
        );

        assert.equal(result.id, id);
        assert.equal(result.customerName, customerName);
        assert.equal(result.createdAt, createdAt);
        assert.equal(result.eta, eta);
        assert.equal(result.status, status);
        assert.equal(result.updatedAt, updatedAt);
        assert.equal(result.pizzaType, pizzaType);
      });
    }
  });

  describe("order delivery", () => {
    it("marks delivered orders", () => {
      const now = new Date();
      const createdAt = new Date(now.getTime() - 1000000);
      const id = "some id";
      const customerName = "Peter";
      const pizzaType = Order.PIZZA_TYPES.pepperoni;
      const sut = Order.reconstruct(
        id,
        customerName,
        pizzaType,
        Order.ORDER_STATUS.pending,
        67,
        createdAt,
      );

      sut.markAsDelivered(now);

      assert.equal(sut.status, Order.ORDER_STATUS.delivered);
      assert.equal(sut.updatedAt, now);
      assert.equal(sut.id, id);
      assert.equal(sut.customerName, customerName);
      assert.equal(sut.createdAt, createdAt);
      assert.equal(sut.eta, 67);
      assert.equal(sut.pizzaType, pizzaType);
    });

    it("rejects order delivery when order is already delivered", () => {
      const now = new Date();
      const createdAt = new Date(now.getTime() - 1000000);
      const deliveryDate = new Date(createdAt.getTime() + 2000);

      const id = "some id";
      const customerName = "Peter";
      const pizzaType = Order.PIZZA_TYPES.pepperoni;
      const sut = Order.reconstruct(
        id,
        customerName,
        pizzaType,
        Order.ORDER_STATUS.delivered,
        67,
        createdAt,
        deliveryDate,
      );

      assert.throws(() => sut.markAsDelivered(now));
      assert.equal(sut.status, Order.ORDER_STATUS.delivered);
      assert.equal(sut.updatedAt, deliveryDate);
      assert.equal(sut.id, id);
      assert.equal(sut.customerName, customerName);
      assert.equal(sut.createdAt, createdAt);
      assert.equal(sut.eta, 67);
      assert.equal(sut.pizzaType, pizzaType);
    });
  });

  describe("order expected time of arrival", () => {
    it("sets order eta", () => {
      const now = new Date();
      const createdAt = new Date(now.getTime() - 1000000);
      const id = "some id";
      const customerName = "Peter";
      const pizzaType = Order.PIZZA_TYPES.pepperoni;
      const eta = 67;
      const sut = Order.reconstruct(
        id,
        customerName,
        pizzaType,
        Order.ORDER_STATUS.pending,
        67,
        createdAt,
      );

      sut.updateEta(eta, now);

      assert.equal(sut.status, Order.ORDER_STATUS.pending);
      assert.equal(sut.updatedAt, now);
      assert.equal(sut.id, id);
      assert.equal(sut.customerName, customerName);
      assert.equal(sut.createdAt, createdAt);
      assert.equal(sut.eta, eta);
      assert.equal(sut.pizzaType, pizzaType);
    });

    it("doesn't allow setting eta when order is already delivered", () => {
      const now = new Date();
      const createdAt = new Date(now.getTime() - 1000000);
      const etaSetDate = new Date(createdAt.getTime() + 4000);
      const id = "some id";
      const customerName = "Peter";
      const pizzaType = Order.PIZZA_TYPES.pepperoni;
      const sut = Order.reconstruct(
        id,
        customerName,
        pizzaType,
        Order.ORDER_STATUS.delivered,
        43,
        createdAt,
        etaSetDate,
      );

      assert.throws(() => sut.updateEta(34, now));
      assert.equal(sut.status, Order.ORDER_STATUS.delivered);
      assert.equal(sut.updatedAt, etaSetDate);
      assert.equal(sut.id, id);
      assert.equal(sut.customerName, customerName);
      assert.equal(sut.createdAt, createdAt);
      assert.equal(sut.eta, 43);
      assert.equal(sut.pizzaType, pizzaType);
    });
  });
});
