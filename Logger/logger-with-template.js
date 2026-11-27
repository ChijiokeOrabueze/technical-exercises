import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Template for a leveled logger.
 *
 * `addMessageContext` is the shared step: it prefixes an ISO time and the
 * level. The five level methods throw until a subclass installs them.
 * `ConsoleLogger` and `FileLogger` do that by assigning the prototype in
 * a loop, so each level is the same shape with a different destination.
 */
class Logger {
  /**
   * @param {unknown[]} messages
   * @param {string} level
   * @returns {unknown[]}
   */
  addMessageContext(messages, level) {
    return [new Date().toISOString(), level.toUpperCase(), ...messages];
  }

  /**
   * @param {...unknown} _messages
   */
  log(..._messages) {
    throw new Error("must implement");
  }

  /**
   * @param {...unknown} _messages
   */
  info(..._messages) {
    throw new Error("must implement");
  }

  /**
   * @param {...unknown} _messages
   */
  debug(..._messages) {
    throw new Error("must implement");
  }

  /**
   * @param {...unknown} _messages
   */
  warn(..._messages) {
    throw new Error("must implement");
  }

  /**
   * @param {...unknown} _messages
   */
  error(..._messages) {
    throw new Error("must implement");
  }
}

class ConsoleLogger extends Logger {}

// Each level prints one array: the timestamp, the level, and the arguments.
for (const method of ["log", "debug", "info", "warn", "error"]) {
  ConsoleLogger.prototype[method] = function (...messages) {
    console[method](
      ConsoleLogger.prototype.addMessageContext(messages, method),
    );
  };
}

class FileLogger extends Logger {}

/**
 * Path for one level's log file, under `files/`.
 *
 * @param {string} level
 * @returns {string}
 */
const getLogLevelFilename = (level) =>
  join(import.meta.dirname, `/files/${level}.log`);

// Create the directory once, up front, for every level file.
for (const method of ["log", "debug", "info", "warn", "error"]) {
  const loggerFilename = getLogLevelFilename(method);
  mkdirSync(dirname(loggerFilename), { recursive: true });
}

// Each level appends one line to its own file. Objects are JSON; strings are not.
for (const method of ["log", "debug", "info", "warn", "error"]) {
  FileLogger.prototype[method] = function (...messages) {
    appendFileSync(
      getLogLevelFilename(method),
      FileLogger.prototype
        .addMessageContext(messages, method)
        .map((value) =>
          typeof value === "string" ? value : JSON.stringify(value),
        )
        .join(" "),
    );
  };
}

// const consoleLogger = new ConsoleLogger();

// consoleLogger.log("log");
// consoleLogger.info("info");
// consoleLogger.warn("warn");
// consoleLogger.debug("debug");
// consoleLogger.error("error");

const fileLogger = new FileLogger();

fileLogger.log("log", { name: "mandy" }, ["hello", "hallo"]);
fileLogger.info("info");
fileLogger.warn("warn");
fileLogger.debug("debug");
fileLogger.error("error");
