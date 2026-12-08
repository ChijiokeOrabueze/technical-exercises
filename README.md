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

### My Iterator

A chainable iterator in the spirit of the native `Iterator` helpers. `from`
adopts a `next` function onto a fresh instance, and a subclass can supply
`next` instead. `map` and `filter` stay lazy: each returns a new iterator that
pulls from the previous one, and `filter` walks ahead until a value passes,
without buffering the rejected ones. `reduce` and `toArray` are the eager end
of the chain. The iterator is also iterable, and it can be walked once because
it returns itself from `[Symbol.iterator]`. The sample sequence counts from 0
through 10, leaves one step without a value, drops that step, and sums the rest.

### Async Queue

An async iterable queue. `enqueue` appends an item, and `done` closes the
queue without dropping what is already buffered. Consumers use `for await`.
Each poll looks again on the next event-loop turn until an item is available
or the queue is closed, and several consumers race for the item at the front.
The sample starts four workers, each of which pauses briefly to stand in for
work, while a timer drops ten items onto the queue and then closes it.

### Logger

Three ways to send the same leveled calls to different outputs. The middleware
logger runs every message through a chain: a timestamp and level, a write to
the console, a single string, then a line appended to one file. The template
logger leaves `log`, `info`, `debug`, `warn`, and `error` unimplemented on the
base class and installs them on a console logger and a file logger; the file
logger writes each level to its own file. The strategy logger stamps each
message and then delegates. A console strategy forwards to `console`, and a
file strategy appends every level to one log file.

### Warehouse Item

A state machine for an item moving through a warehouse. It starts arriving.
`store` is legal only in that state, and it records a location. `deliver` is
legal only while the item is stored, and it records the address and clears
the location. Either call from the wrong state throws. `describe` reports
where the item is now.

### Pizza Tracker

A small order tracker split into a domain model, a service, and a SQLite
repository. An order is created pending, for pepperoni or large, and the
constructor is closed: `create` and `reconstruct` are the two ways in.
Delivery and an ETA change are allowed only while the order is still pending.
The repository inserts a row and, on update, writes only the columns that
differ from the row loaded earlier. The service places orders, lists them,
marks them delivered, and updates an ETA. Node's test runner covers the
domain model on its own and the service against an in-memory database.

### Spammers Heaven

A signup page served by Node's `http` module, with a Playwright test for the
form. `GET /` renders a name, username, and email form. `POST /submit` reads
the URL-encoded body and answers with a 303 redirect to `/thank-you`, carrying
the submitted name in the query string. That page greets the subscriber. The
test fills the three fields, submits, and expects the confirmation text.
Playwright targets `http://localhost:8080`, where the server listens.

### Async Initializer

A proxy that lets callers use a client before its connection has finished.
The connection starts when the proxy is created, and overlapping calls to the
connect method share that one attempt. Methods named in a guarded list wait
until the attempt settles, then run. A failed connection rejects the waiting
calls. Every other method, and every plain property, passes through at once.
The sample database guards `query` and leaves `scream` unguarded, so a query
issued during the connection delay is queued while a scream runs immediately.
