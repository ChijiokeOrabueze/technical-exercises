# Technical Exercises

A collection of small, self-contained projects and exercises I use to keep
practicing and sharpening my engineering skills. Each directory stands on its
own: a focused implementation of a pattern, library, or architectural idea I
want to understand more thoroughly. The point of the work is the practice itself
— writing the thing carefully, then coming back to it.

## Projects

### Request Builder

A small HTTPS client for Node.js, built directly on the `https` module rather
than a third-party HTTP library. Requests are assembled with a fluent builder:
method, URL, headers, query parameters, and an optional JSON body. Calling
`invoke()` sends the request and returns a response wrapper that streams the
body and exposes `text()` and `json()` helpers. The supported verbs (`get`,
`post`, `delete`, `patch`) are attached dynamically, so adding another verb does
not require a new hand-written method.

### API Playground

A TypeScript REST API built with Express and organized in layers: routers,
controllers, services, and repositories. Incoming requests are validated with
Zod, and the app applies Helmet, CORS, and Redis-backed rate limiting before
they reach a handler. Persistence is set up with Sequelize and PostgreSQL. The
feature currently in place is a user lookup exposed at `/api/v1/users/:userId`.

### Tamper-Free Queue

An in-process queue whose producer cannot inspect or drain it. Construction
hands the producer only an `enqueue` function; the queue and `dequeue` stay
with the consumer. A small HTTP server uses that function to accept JSON
bodies on port 3000, and a configurable number of workers pull items off the
queue. If a worker is already waiting, the item is handed over immediately.
Otherwise it stays buffered until the next `dequeue`. A companion client posts
one JSON payload to that server.

### Fail-Safe Socket

A TCP client that keeps sending when the server is down. The socket moves
between an offline state and an online state. Offline, each `send` is queued
and the connection is retried every five seconds. Online, queued messages are
written in order, and a failed write drops the socket back to offline with
the unsent item still at the head of the queue. A small server reads
newline-delimited JSON on port 4545, and a sample client posts process memory
usage on that same interval.

### HTTP Client Cache

A `Proxy` around the global `fetch` that stores responses in memory. The cache
key is the HTTP method plus a normalized URL, so a `URL` object and the
equivalent string share one entry. A later call with the same key returns the
stored `Response` instead of calling `fetch` again.

### Timestamped Logs

Two `Proxy` wrappers around `console`. One prefixes `log`, `info`, `error`,
and `debug` with an ISO timestamp and leaves every other property untouched.
The other adds `red`, `yellow`, and `green`, which print their arguments in
the matching ANSI color.

### Virtual Filesystem

An in-memory stand-in for a small slice of `node:fs`. `writeFile` stores the
contents of a path in a `Map`, and `readFile` returns them as a `Buffer` or
as a string when an encoding is given. A missing path throws an error shaped
like Node's `ENOENT`.

### Lazy Buffer

A buffer that does not allocate until the first `write`. That call creates a
`Buffer` of the requested size, copies the buffer's other methods onto the
wrapper, and writes the data. Later calls use the real buffer, so the
allocation is paid only when there is something to store.
