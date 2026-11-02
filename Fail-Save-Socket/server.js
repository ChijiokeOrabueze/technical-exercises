import { createServer } from "node:net";
import { createInterface } from "node:readline";

/**
 * Line-oriented TCP server for the fail-safe socket client.
 *
 * Each connection is read one line at a time. A line is parsed as JSON and
 * logged. The client targets port 4545.
 */

const server = createServer(async (socket) => {
  for await (const data of createInterface(socket)) {
    console.log({ data: JSON.parse(data) });
  }
});

server.listen(4545, () => console.log("server has started"));
