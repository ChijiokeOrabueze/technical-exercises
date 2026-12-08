/**
 * Wrap a client so selected methods wait until it has connected.
 *
 * The connection starts as soon as the proxy is created. A second call to
 * the connect method, while the first is still running, receives the same
 * promise instead of opening another connection. Methods named in `methods`
 * are held in a queue until that attempt settles. Any other method, and
 * every non-function property, is passed through immediately.
 *
 * When the connection settles, each waiting call receives the fulfillment
 * value or the rejection reason. A truthy value rejects the call. A falsy
 * one, including the `undefined` a successful `connect` returns, runs the
 * real method.
 *
 * @param {object} target Client to wrap. Its methods are called with this object as `this`.
 * @param {string} connectMethodName Name of the method that connects the client.
 * @param {string[]} methods Methods that must wait until the client is initialized.
 * @param {(target: object) => boolean} isInitialized Reports whether the client is ready.
 * @returns {object}
 */
export function asyncConnectionProxy(
  target,
  connectMethodName,
  methods,
  isInitialized,
) {
  // Waiters parked by guarded methods. Each is called with the connection result.
  const queue = [];
  // The one connection attempt in flight, shared by every caller.
  let pendingConnection = null;

  /**
   * Release every parked call with the connection's result.
   *
   * @param {unknown} error Rejection reason, or the value the connection resolved to.
   */
  const consumeQueue = (error) => {
    while (queue.length) queue.shift()(error);
  };

  /**
   * Start the connection, or join the attempt that is already running.
   *
   * Does nothing once the client is initialized. The attempt is cleared
   * after it settles, whether it succeeded or failed.
   *
   * @returns {Promise<unknown>}
   */
  const connect = async () => {
    if (isInitialized(target)) return;
    if (pendingConnection) return pendingConnection;

    pendingConnection = target[connectMethodName].call(target);

    pendingConnection.then(consumeQueue, consumeQueue).finally(() => {
      pendingConnection = null;
    });

    return pendingConnection;
  };

  // Begin connecting before any method is used. Async object doesn't need to
  // implement any form of connection piggy backing and we don't have to worry
  // that the client never called connect.
  connect();

  return new Proxy(target, {
    get(obj, accessor) {
      const item = obj[accessor];

      // Data properties, such as `item` on the sample database, are returned as they are.
      if (typeof item !== "function") return item;

      // Callers of the connect method share the deduplicated attempt above.
      if (accessor === connectMethodName) return connect;

      // Unguarded methods, and guarded methods on an already ready client, run now.
      if (!methods.includes(accessor) || isInitialized(obj))
        return item.bind(obj);

      // Hold this call until the connection settles, then run or reject it.
      return (...params) => {
        return new Promise((resolve, reject) => {
          queue.push((error) => {
            if (error) return reject(error);
            item.call(obj, ...params).then(resolve, reject);
          });
        });
      };
    },
  });
}
