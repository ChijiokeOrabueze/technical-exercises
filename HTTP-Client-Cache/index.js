const cache = new Map();

/**
 * `fetch` wrapped so identical requests reuse the first response.
 *
 * The cache key is the method plus a normalized URL. A `URL` instance and
 * the same address as a string therefore share one entry. The stored value
 * is the `Response` object itself, returned as-is on a later hit.
 */
const fetchProxy = new Proxy(fetch, {
  /**
   * @param {typeof fetch} target
   * @param {unknown} _
   * @param {Parameters<typeof fetch>} args
   * @returns {Promise<Response>}
   */
  async apply(target, _, args) {
    const [url, options] = args;
    let urlString = "";
    let method = "get";

    // The first argument may be a string, a URL, or a Request.
    if (url && (typeof url === "string" || url instanceof URL)) urlString = url;
    else if (typeof url === "object" && "url" in url) urlString = url.url;

    // A Request carries its method. Otherwise take it from init options.
    if (typeof url === "object" && "method" in url) method = url.method;
    else if (options && "method" in options) method = options.method;

    // No usable URL. Let fetch reject the call itself.
    if (!urlString) return target(...args);

    // Normalization makes "http://localhost:2000" match the trailing-slash form.
    urlString = new URL(urlString).toString();

    const cacheKey = `${method}:${urlString}`.toLowerCase();

    if (cache.has(cacheKey)) return cache.get(cacheKey);

    const result = await target(...args);

    cache.set(cacheKey, result);

    return result;
  },
});

// An empty target is forwarded to fetch, which rejects it.
// await fetchProxy("");

// These two calls share one cache entry. The URL object and the string
// normalize to the same key, so the second call does not hit the network.
await fetchProxy(new URL("https://www.google.com"));

await fetchProxy("https://www.google.com");
