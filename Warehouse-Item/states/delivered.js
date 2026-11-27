/**
 * The item has left the warehouse.
 *
 * Both `store` and `deliver` throw. The description reports the address
 * recorded when the item was delivered.
 */
export class DeliveredState {
  #item;

  /**
   * @param {{ id: string, getDeliveryAddress: () => string }} item
   */
  constructor(item) {
    this.#item = item;
  }

  /**
   * @param {string} _locationId
   */
  store(_locationId) {
    throw new Error(`Item ${this.#item.id} is already delivered.`);
  }

  /**
   * @param {string} _address
   */
  deliver(_address) {
    throw new Error(`Item ${this.#item.id} is already delivered.`);
  }

  /**
   * @returns {string}
   */
  describe() {
    return `Item ${this.#item.id} was delivered to ${this.#item.getDeliveryAddress()}`;
  }
}
