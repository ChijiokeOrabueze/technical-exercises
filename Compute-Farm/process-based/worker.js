/**
 * Run one function string per message, in this child process.
 *
 * `fn` is a function expression. `new Function` returns a function that
 * returns that expression, and the result is called with `args`. The
 * value is sent back as `{ result }`. `"ready"` is sent once, at startup,
 * which is the signal the pool waits for before handing this process out.
 */
process.on("message", ({ fn, args }) => {
  const result = new Function(`return ${fn}`)()(...args);

  console.log({ result, args, fn });

  process.send({ result });
});

process.send("ready");
