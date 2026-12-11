import { createServer } from "node:http";
import { compute } from "./thread-based/compute.js";
// import { compute } from "./process-based/compute.js";

/**
 * HTTP front for the compute farm.
 *
 * `POST /compute` reads a JSON body, `{ fn, args }`, and runs it on the
 * threaded pool above. The process pool is the commented alternative.
 * Any other request is answered with a plain liveness string. The body
 * is collected by reducing the request's chunks into one buffer.
 */
createServer(async (req, res) => {
  if (req.url !== "/compute" || req.method !== "POST") {
    res.writeHead(200);
    return res.end("I am alive! MF!");
  }

  const buffer = await req.reduce(
    (acc, chunk) => Buffer.concat([acc, chunk]),
    Buffer.alloc(0),
  );
  const { fn, args } = JSON.parse(buffer.toString());

  try {
    const result = await compute(fn, args);

    res.writeHead(200);
    res.end(JSON.stringify(result));
  } catch (error) {
    res.writeHead(500);
    res.end(error.message);
  }
}).listen(8000, () => console.log("Server is listening"));
