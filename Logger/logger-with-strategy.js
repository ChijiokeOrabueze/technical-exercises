import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Build a logger that stamps each call, then hands it to a strategy.
 *
 * The strategy is any object with `log`, `info`, `warn`, `debug`, and
 * `error`. Those methods receive the timestamp and the level already
 * prepended, followed by the original arguments. Swapping the strategy
 * changes where the line goes without changing the stamp.
 *
 * @param {{
 *   log: (...messages: unknown[]) => unknown,
 *   info: (...messages: unknown[]) => unknown,
 *   warn: (...messages: unknown[]) => unknown,
 *   debug: (...messages: unknown[]) => unknown,
 *   error: (...messages: unknown[]) => unknown,
 * }} strategy
 */
function getLogger(strategy) {
  const addMessageContext = (messages, level) => [
    new Date().toISOString(),
    level.toUpperCase(),
    ...messages,
  ];

  return {
    log(...messages) {
      return strategy.log(...addMessageContext(messages, "log"));
    },
    info(...messages) {
      return strategy.info(...addMessageContext(messages, "info"));
    },
    warn(...messages) {
      return strategy.warn(...addMessageContext(messages, "warn"));
    },
    debug(...messages) {
      return strategy.debug(...addMessageContext(messages, "debug"));
    },
    error(...messages) {
      return strategy.error(...addMessageContext(messages, "error"));
    },
  };

  //   const context = {};

  // for (const method of ["log", "info"]) {
  //     context[method] = (msg) => strategy[method](addMessageContext(msg, method))
  // }

  // return context;
}

// Forward each level name straight to the matching console method.
const consoleStrategy = new Proxy(
  {},
  {
    get(_target, method) {
      return console[method];
    },
  },
);

// Either log to same file or different.
const loggerFilename = join(import.meta.dirname, "/files/log.log");
const getLogLevelFilename = (level) =>
  join(import.meta.dirname, `/files/${level}.log`);

// Ignore the level name and append every call, as one line, to the same file.
const fileStrategy = new Proxy(
  {},
  {
    get(_target) {
      return (...msgs) => {
        const finalData = msgs
          .map((msg) => (typeof msg === "string" ? msg : JSON.stringify(msg)))
          .join(" ");
        // const loggerFilename = getLogLevelFilename(level);
        mkdirSync(dirname(loggerFilename), { recursive: true });
        appendFileSync(loggerFilename, `${finalData}\n`);
      };
    },
  },
);

const consoleLogger = getLogger(consoleStrategy);

consoleLogger.log({ id: "log" }, ["hello", "hi"], false);
consoleLogger.info("info");
consoleLogger.warn("warn");
consoleLogger.debug("debug");
consoleLogger.error("error");

// const fileLogger = getLogger(fileStrategy);

// fileLogger.log({ id: "log" }, ["hello", "hi"], false);
// fileLogger.info("info");
// fileLogger.warn("warn");
// fileLogger.debug("debug");
// fileLogger.error("error");
