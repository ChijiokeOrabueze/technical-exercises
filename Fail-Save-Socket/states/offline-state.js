import { connect } from "node:net";

/**
 * Behavior while there is no usable TCP connection.
 *
 * `activate` opens a socket and, on failure, tries again five seconds later.
 * `send` only queues. Nothing is written until the online state takes over.
 */
export class OfflineState {
  /**
   * @param {{
   *   options: import("node:net").NetConnectOpts,
   *   queue: Array<string | Uint8Array>,
   *   changeState: () => void,
   *   setSocket: (socket: import("node:net").Socket) => void,
   * }} failSafeSocket Connect options, the shared queue, and the hooks that
   *   publish a live socket and switch to online.
   */
  constructor(failSafeSocket) {
    this.failSafeSocket = failSafeSocket;
  }

  activate() {
    const retry = () => setTimeout(this.activate.bind(this), 5000);

    const socket = connect(this.failSafeSocket.options, () => {
      this.failSafeSocket.setSocket(socket);
      // Drop the error listener so a later socket error does not schedule
      // a second reconnect from this attempt. Write failures reconnect
      // through the online state instead.
      socket.off("error", retry);
      this.failSafeSocket.changeState();
    });

    socket.on("error", retry);
  }

  /**
   * Hold the payload until a connection is up.
   *
   * @param {string | Uint8Array} data
   */
  send(data) {
    this.failSafeSocket.queue.push(data);
  }
}
