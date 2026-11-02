/**
 * Return an object that allocates its `Buffer` on the first write.
 *
 * Until then the wrapper only has `write`. That call allocates `size`
 * bytes, copies the buffer's other properties onto the wrapper, and then
 * writes. `write` is not copied, so later writes still enter through the
 * wrapper and reach the same buffer. Data fields are snapshotted at
 * creation; methods are bound to the real buffer.
 *
 * @param {number} size Bytes to allocate on first use.
 * @returns {{ write: (data: string) => number }}
 */
function createLazyBuffer(size) {
  let buffer;

  function getBufferOrCreate() {
    if (buffer) return buffer;

    buffer = Buffer.alloc(size);

    for (const prop in buffer) {
      // Leave the wrapper's write in place so it can allocate first.
      if (prop === "write") continue;

      if (typeof buffer[prop] !== "function") {
        this[prop] = buffer[prop];
        continue;
      }

      this[prop] = buffer[prop].bind(buffer);
    }

    return buffer;
  }

  return {
    write(data) {
      // `this` is the wrapper, which is where the copied methods are attached.
      const buffer = getBufferOrCreate.call(this);

      return buffer.write(data);
    },
  };
}

const lazyBuffer = createLazyBuffer(4);

lazyBuffer.write("starlight");
console.log({ lazyBuffer: lazyBuffer.toString() });
lazyBuffer.write("light");
console.log({ lazyBuffer: lazyBuffer.toString() });
