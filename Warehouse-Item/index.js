import { ArrivingState } from "./states/arriving.js";
import { DeliveredState } from "./states/delivered.js";
import { StoredState } from "./states/stored.js";

/**
 * An item moving through a warehouse, one state at a time.
 *
 * It starts arriving. `store` and `deliver` are forwarded to the current
 * state, which either performs the transition or throws. The item itself
 * holds the location and the delivery address and is the only thing that
 * changes state: arriving calls `moveToStore`, stored calls `deliver`.
 */
class WayhouseItem {
  #id;
  #states;
  #locationId;
  #currentState;
  #deliveryAddress;

  /**
   * @param {string} id
   */
  constructor(id) {
    this.#id = id;
    this.#states = {
      arriving: new ArrivingState({
        id,
        moveToStore: this.#moveToStore.bind(this),
      }),

      stored: new StoredState({
        id,
        getLocationId: () => this.#locationId,
        deliver: this.#deliver.bind(this),
      }),

      delivered: new DeliveredState({
        id,
        getDeliveryAddress: () => this.#deliveryAddress,
      }),
    };
    this.#changeState("arriving");
  }

  /**
   * Put the item in a warehouse location. Legal only while it is arriving.
   *
   * @param {string} locationId
   */
  store(locationId) {
    return this.#states[this.#currentState].store(locationId);
  }

  /**
   * Send the item to an address. Legal only while it is stored.
   *
   * @param {string} address
   */
  deliver(address) {
    return this.#states[this.#currentState].deliver(address);
  }

  /**
   * Describe the item in its current state.
   *
   * @returns {string}
   */
  describe() {
    return this.#states[this.#currentState].describe();
  }

  /**
   * @param {"arriving" | "stored" | "delivered"} state
   */
  #changeState(state) {
    this.#currentState = state;
  }

  /**
   * Record the location and leave the arriving state.
   *
   * @param {string} locationId
   */
  #moveToStore(locationId) {
    this.#locationId = locationId;
    this.#changeState("stored");
  }

  /**
   * Record the address, clear the warehouse location, and mark the item delivered.
   *
   * @param {string} address
   */
  #deliver(address) {
    this.#locationId = null;
    this.#deliveryAddress = address;
    this.#changeState("delivered");
  }
}

const address = "412 minowa street";
const locationId = "7683843-ZEE";
const item1 = new WayhouseItem("456");

// item1.deliver(address);
console.log({ desc1: item1.describe() });
item1.store(locationId);
// item1.store(locationId);
console.log({ desc2: item1.describe() });
item1.deliver(address);
// item1.deliver(locationId);
console.log({ desc3: item1.describe() });
