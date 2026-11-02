import { FailSafeSocket } from "./index.js";

/**
 * Sample producer for the fail-safe socket.
 *
 * Every five seconds it sends one JSON line: this process id, the current
 * time, and `process.memoryUsage()`. A trailing newline matches the server,
 * which reads one JSON value per line. Messages sent while the server is
 * down stay queued and flush after the next successful connect.
 */

const failSafeSocket = new FailSafeSocket({ port: 4545 });
let index = 0;

setInterval(() => {
  console.log("Sending data to server");
  const data = {
    id: `client: ${process.pid}`,
    index: ++index,
    time: Date.now(),
    data: process.memoryUsage(),
  };

  failSafeSocket.send(`${JSON.stringify(data)}\n`);
}, 5000);
