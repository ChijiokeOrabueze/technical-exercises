import { createServer } from "node:http";
import { totalSales } from "./implementations/event-based/total-sales-cached.js";
// import { totalSales } from "./implementations/event-based/total-sales-batched.js";
// import { totalSales } from "./implementations/event-based/total-sales.js";
// import { totalSales } from "./implementations/total-sales-cached.js";
// import { totalSales } from "./implementations/total-sales-batched.js";
// import { totalSales } from "./implementations/total-sales.js";

/**
 * HTTP front for a product's sales total.
 *
 * The active implementation is the evented total that batches concurrent
 * requests and caches the sum. The other implementations are the same
 * operation as a callback, and without batching or caching. The product
 * comes from the `product` query parameter. A sum is written as JSON.
 * A failure is a 500.
 */

// createServer((req, res) => {
//   const url = new URL(req.url, "http://localhost:8000");
//   const product = url.searchParams.get("product");

//   totalSales(product, (err, sum) => {
//     if (err) {
//       res.writeHead(500);
//       return res.end(`Failed with error ${err.message}`);
//     }

//     res.writeHead(200);
//     res.end(JSON.stringify({ sum }));
//   });
// }).listen(8000, () => console.log("Server started"));

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost:8000");
  const product = url.searchParams.get("product");

  const event = totalSales(product);
  event
    .once("data", (sum) => {
      res.writeHead(200);
      res.end(JSON.stringify({ sum }));
    })
    .once("error", (err) => {
      res.writeHead(500);
      return res.end(`Failed with error ${err.message}`);
    });
}).listen(8000, () => console.log("Server started"));
