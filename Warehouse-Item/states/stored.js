/**
 * The item is on a shelf.
 *
 * `store` throws, because a location was already assigned. `deliver`
 * hands the address back to the item, which clears the location and
 * switches to delivered.
 */
export class StoredState {
  #item;

  /**
   * @param {{
   *   id: string,
   *   getLocationId: () => string,
   *   deliver: (address: string) => void,
   * }} item
   */
  constructor(item) {
    this.#item = item;
  }

  /**
   * @param {string} _locationId
   */
  store(_locationId) {
    throw new Error(`Item ${this.#item.id} is already in the wayhouse.`);
  }

  /**
   * @param {string} address
   */
  deliver(address) {
    this.#item.deliver(address);
  }

  /**
   * @returns {string}
   */
  describe() {
    return `Item ${this.#item.id} is stored in location ${this.#item.getLocationId()}`;
  }
}
