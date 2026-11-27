/**
 * The item is in transit and has no warehouse location yet.
 *
 * `store` is the only legal move. It asks the item to record a location
 * and switch to stored. `deliver` throws: there is nothing on a shelf to send.
 */
export class ArrivingState {
  #item;

  /**
   * @param {{ id: string, moveToStore: (locationId: string) => void }} item
   */
  constructor(item) {
    this.#item = item;
  }

  /**
   * @param {string} locationId
   */
  store(locationId) {
    this.#item.moveToStore(locationId);
  }

  /**
   * @param {string} _address
   */
  deliver(_address) {
    throw new Error(
      `Item ${this.#item.id} cannot be delivered. It is still on transit to the store.`,
    );
  }

  /**
   * @returns {string}
   */
  describe() {
    return `Item ${this.#item.id} is on its way to the wayhouse`;
  }
}
