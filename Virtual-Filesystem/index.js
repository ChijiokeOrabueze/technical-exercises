/**
 * Build an in-memory stand-in for a small slice of `node:fs`.
 *
 * Files live in a `Map` keyed by path. `writeFile` stores a `Buffer`.
 * `readFile` returns that buffer, or a string when an encoding is passed
 * the same way Node accepts it: a string, or `{ encoding }`. A missing
 * path throws an error with Node's `ENOENT` code.
 *
 * @returns {{
 *   readFile: (filename: string, options?: string | { encoding?: BufferEncoding }) => Promise<Buffer | string>,
 *   writeFile: (filename: string, contents: string | Buffer, options?: string | { encoding?: BufferEncoding }) => Promise<void>,
 * }}
 */
function getVirtualFilesystemAdapter() {
  const store = new Map();

  return {
    /**
     * @param {string} filename
     * @param {string | { encoding?: BufferEncoding }} [options]
     * @returns {Promise<Buffer | string>}
     */
    async readFile(filename, options) {
      if (!store.has(filename)) {
        const error = new Error(
          `Error: ENOENT: no such file or directory, open ${filename}`,
        );

        error.code = "ENOENT";
        error.errno = 34;
        error.path = filename;

        throw error;
      }

      // Node allows `readFile(path, "utf8")` or `readFile(path, { encoding })`.
      const encoding =
        typeof options === "string" ? options : options?.encoding;
      const file = store.get(filename);

      // No encoding means the caller wants the raw bytes.
      if (!encoding) return file;

      return file.toString(encoding);
    },

    /**
     * @param {string} filename
     * @param {string | Buffer} contents
     * @param {string | { encoding?: BufferEncoding }} [options]
     */
    async writeFile(filename, contents, options) {
      const encoding =
        typeof options === "string" ? options : options?.encoding;

      const buffer = Buffer.from(contents, encoding);
      store.set(filename, buffer);
    },
  };
}

const fs = getVirtualFilesystemAdapter();

await fs.writeFile("file.txt", "Hello");
console.log(await fs.readFile("file.txt", "utf-8"));
