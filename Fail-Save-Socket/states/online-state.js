/**
 * Behavior while the TCP connection is open.
 *
 * Outgoing data is queued, then written from the front. The first failed
 * write stops the flush and asks the socket to go offline. The failed item
 * stays at the head of the queue for the next connection.
 */
export class OnlineState {
  #isFlushing = false;
  /**
   * @param {{
   *   queue: Array<string | Uint8Array>,
   *   getSocket: () => import("node:net").Socket,
   *   changeState: () => void,
   * }} failSafeSocket Shared queue, the live socket, and the switch to offline.
   */
  constructor(failSafeSocket) {
    this.failSafeSocket = failSafeSocket;
  }

  // A new connection may already have data that arrived while offline.
  activate() {
    this.#tryFlush();
  }

  /**
   * Queue one payload, then try to write everything waiting.
   *
   * @param {string | Uint8Array} data
   */
  send(data) {
    this.failSafeSocket.queue.push(data);

    // If we are already flushing - already reading the queue - don't call
    // again. This preserves the order of data and the flow. Without this we can
    // potentially create 2 separate writes both reading the same queue which
    // can be both an issue of concurrency and data order.
    if (!this.#isFlushing) this.#tryFlush();
  }

  /**
   * Write queued items in order.
   *
   * Returns as soon as a write fails or throws, leaving the unsent item
   * in place and switching to the offline state.
   */
  async #tryFlush() {
    this.#isFlushing = true;
    while (this.failSafeSocket.queue.length) {
      try {
        const flushed = await this.#tryWrite(this.failSafeSocket.queue[0]);

        // The socket rejected the write. Reconnect before trying again.
        if (!flushed) return this.failSafeSocket.changeState();

        this.failSafeSocket.queue.shift();
      } catch (error) {
        return this.failSafeSocket.changeState();
      }
    }

    this.#isFlushing = false;
  }

  /**
   * Write one payload.
   *
   * Resolves `false` when the socket reports an error, instead of throwing,
   * so the flush loop can choose to go offline.
   *
   * @param {string | Uint8Array} data
   * @returns {Promise<boolean>}
   */
  #tryWrite(data) {
    return new Promise((resolve) => {
      this.failSafeSocket.getSocket().write(data, (err) => {
        if (!err) return resolve(true);

        console.log("Failed to write to socket with error", err.message);

        resolve(false);
      });
    });
  }
}
