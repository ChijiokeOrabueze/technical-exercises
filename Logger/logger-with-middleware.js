import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Logger whose output is a pipeline of middleware.
 *
 * `use` appends a function and returns the logger, so the pipeline is
 * declared as a chain. Each function receives the value returned by the
 * previous one, plus the level name (`log`, `info`, `debug`, `warn`, or
 * `error`). The first function receives the original arguments. Later
 * functions may change that value's shape; the sample turns an argument
 * list into one string before writing it.
 */
class Logger {
  #middlewares = [];

  /**
   * @param {...unknown} messages
   * @returns {Promise<void>}
   */
  log(...messages) {
    return this.#run(messages, "log");
  }

  /**
   * @param {...unknown} messages
   * @returns {Promise<void>}
   */
  info(...messages) {
    return this.#run(messages, "info");
  }

  /**
   * @param {...unknown} messages
   * @returns {Promise<void>}
   */
  debug(...messages) {
    return this.#run(messages, "debug");
  }

  /**
   * @param {...unknown} messages
   * @returns {Promise<void>}
   */
  warn(...messages) {
    return this.#run(messages, "warn");
  }

  /**
   * @param {...unknown} messages
   * @returns {Promise<void>}
   */
  error(...messages) {
    return this.#run(messages, "error");
  }

  /**
   * Append one stage. Called in the order the stages should run.
   *
   * @param {(messages: unknown, logLevel: string) => unknown | Promise<unknown>} middlware
   * @returns {this}
   */
  use(middlware) {
    this.#middlewares.push(middlware);

    return this;
  }

  /**
   * Run the pipeline. Each stage may be async. The value it returns is
   * the next stage's input. The level is passed through unchanged.
   *
   * @param {unknown[]} messages
   * @param {string} logLevel
   */
  async #run(messages, logLevel) {
    let result = messages;

    for (const middlware of this.#middlewares) {
      result = await middlware(result, logLevel);
    }
  }
}

const logger = new Logger();

const loggerFilename = join(import.meta.dirname, "/files/log.log");
logger
  // Stamp the arguments with an ISO time and the level.
  .use((messages, logLevel) => [
    new Date().toISOString(),
    `(${logLevel.toUpperCase()})`,
    ...messages,
  ])
  // Print the stamped arguments, then pass them on.
  .use((messages, logLevel) => {
    console[logLevel](...messages);
    return messages;
  })
  // Collapse the list into one line. Objects are JSON; strings stay as they are.
  .use((messages) =>
    messages
      .map((message) =>
        typeof message === "string" ? message : JSON.stringify(message),
      )
      .join(" "),
  )
  // Append that line to a single log file, creating the directory if needed.
  .use((message) => {
    mkdirSync(dirname(loggerFilename), { recursive: true });
    appendFileSync(loggerFilename, message + "\n");
  });

logger.log({ id: "log" }, ["hello", "hi"], false);
logger.info("info");
logger.warn("warn");
logger.debug("debug");
logger.error("error");
