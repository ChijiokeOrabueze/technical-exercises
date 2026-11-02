import { OfflineState } from "./states/offline-state.js";
import { OnlineState } from "./states/online-state.js";

/**
 * TCP client that keeps queued writes while it is disconnected.
 *
 * The socket starts offline. Each state implements `send` and `activate`,
 * and switching states calls `activate` on the new one. Online is wired to
 * fall back to offline, and offline is wired to return to online, so either
 * side flips the connection by calling `changeState()` with no argument.
 */
export class FailSafeSocket {
  #queue;
  #states;
  #currentState;
  #socket;

  /**
   * @param {import("node:net").NetConnectOpts} opts
   *   Passed to `net.connect` on every connection attempt.
   */
  constructor(opts) {
    this.#queue = [];
    this.#socket = null;
    this.#states = {
      online: new OnlineState({
        queue: this.#queue,
        getSocket: () => this.#socket,
        // Bound argument means OnlineState.changeState() selects offline.
        changeState: this.#changeState.bind(this, "offline"),
      }),
      offline: new OfflineState({
        options: opts,
        queue: this.#queue,
        // Bound argument means OfflineState.changeState() selects online.
        changeState: this.#changeState.bind(this, "online"),
        setSocket: (socket) => (this.#socket = socket),
      }),
    };
    this.#currentState = null;
    this.#changeState("offline");
  }

  /**
   * Hand one payload to whichever state is active.
   *
   * @param {string | Uint8Array} data
   */
  send(data) {
    this.#states[this.#currentState].send(data);
  }

  /**
   * Record the new state and let it set up (connect, or flush the queue).
   *
   * @param {"online" | "offline"} state
   */
  #changeState(state) {
    this.#currentState = state;
    this.#states[state].activate();
  }
}
