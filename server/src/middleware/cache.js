import NodeCache from "node-cache";

// Default cache TTL is 1 hour (3600 seconds)
// useClones: false prevents internal deep cloning which crashes with Mongoose documents
const cache = new NodeCache({ 
  stdTTL: 3600, 
  checkperiod: 600,
  useClones: false 
});

/**
 * Middleware to cache GET requests.
 * @param {number} duration - Cache duration in seconds.
 */
export const cacheMiddleware = (duration) => (req, res, next) => {
  // Only cache GET requests
  if (req.method !== "GET") {
    return next();
  }

  const key = req.originalUrl || req.url;
  const cachedResponse = cache.get(key);

  if (cachedResponse) {
    // Add custom headers to indicate cache hit
    res.set("X-Cache", "HIT");
    res.set("Cache-Control", `public, max-age=${duration}`);
    return res.status(200).json(cachedResponse);
  }

  // Override res.json to store the response in cache before sending
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    // Only cache successful responses
    if (res.statusCode >= 200 && res.statusCode < 300) {
      // Stringify and parse to ensure we cache a clean POJO, 
      // avoiding Mongoose document circular references/internal state issues
      try {
        const cacheData = JSON.parse(JSON.stringify(body));
        cache.set(key, cacheData, duration);
      } catch (err) {
        console.warn(`[Cache] Failed to serialize response for ${key}:`, err.message);
      }
      res.set("X-Cache", "MISS");
      res.set("Cache-Control", `public, max-age=${duration}`);
    }
    return originalJson(body);
  };

  next();
};

/**
 * Clear specific cache keys or patterns.
 * @param {string|RegExp} pattern 
 */
export const invalidateCache = (pattern) => {
  const keys = cache.keys();
  if (pattern instanceof RegExp) {
    keys.forEach((key) => {
      if (pattern.test(key)) {
        cache.del(key);
      }
    });
  } else {
    cache.del(pattern);
  }
};

/**
 * Clear all cache.
 */
export const clearAllCache = () => {
  cache.flushAll();
};

export default cacheMiddleware;
