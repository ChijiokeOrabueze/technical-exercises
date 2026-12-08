import { setTimeout } from "node:timers/promises";
import { asyncConnectionProxy } from "./index.js";

/**
 * A stand-in database whose connection takes half a second.
 *
 * `query` is guarded by the proxy below, so it waits for `connect`.
 * `scream` is not guarded, so it runs even while the connection is open.
 * `isInitialized` is the flag the proxy checks.
 */
class Db {
  item = "star";
  #isInitialized = false;

  /**
   * Become ready after a short delay.
   */
  async connect() {
    await setTimeout(500);
    this.#isInitialized = true;
  }

  /**
   * @returns {boolean}
   */
  get isInitialized() {
    return this.#isInitialized;
  }

  /**
   * @param {string} sql
   * @returns {Promise<string>}
   */
  async query(sql) {
    console.log(`Processing sql - ${sql}`);
    await setTimeout(300);

    return `Result - ${sql}`;
  }

  /**
   * @param {string} param
   * @returns {Promise<string>}
   */
  async scream(param) {
    console.log(`Screaming - ${param}`);
    await setTimeout(100);

    return `Scream - ${param}`;
  }
}

// Only `query` waits. `scream`, `connect`, and plain properties do not.
export const db = asyncConnectionProxy(
  new Db(),
  "connect",
  ["query"],
  (obj) => obj.isInitialized,
);
