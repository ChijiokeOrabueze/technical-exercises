/**
 * `console` with a timestamp on the methods used for messages.
 *
 * `log`, `info`, `error`, and `debug` print an ISO time before their
 * arguments. Every other property is returned unchanged, so timers and
 * the rest of the console API still behave as they do on the original.
 */
const proxyConsole = new Proxy(console, {
  /**
   * @param {Console} target
   * @param {string | symbol} prop
   */
  get(target, prop) {
    if (["log", "info", "error", "debug"].includes(prop)) {
      return (...args) => {
        target[prop](new Date().toISOString(), ...args);
      };
    }

    return target[prop];
  },
});

const RESET = "\x1b[0m";

/**
 * `console` with color methods added beside the usual ones.
 *
 * `red`, `yellow`, and `green` print through `console.log`, wrapping the
 * first value in the matching ANSI color. `this` inside `get` is the
 * handler, which is where the color table lives. Any other property is
 * forwarded to the real console.
 */
const coloredConsole = new Proxy(console, {
  colors: { yellow: "\x1b[33m", red: "\x1b[31m", green: "\x1b[32m" },
  /**
   * @param {Console} target
   * @param {string | symbol} prop
   */
  get(target, prop) {
    if (prop in this.colors) {
      return (...args) => {
        target.log(`${this.colors[prop]}%s${RESET}`, ...args);
      };
    }

    return target[prop];
  },
});

// Print one object in red. `%s` stringifies it.
coloredConsole.red({ name: "johon" });
