import { parentPort } from "node:worker_threads";

/**
 * Run one function string per message, on this thread.
 *
 * `fn` is a function expression. It is compiled, called with `args`, and
 * the value is posted back as `{ result }`.
 */
parentPort.on("message", ({ fn, args }) => {
  const result = new Function(`return ${fn}`)()(...args);

  parentPort.postMessage({ result });
});
