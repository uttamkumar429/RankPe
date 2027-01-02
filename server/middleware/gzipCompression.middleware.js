const zlib = require("zlib");

const MIN_COMPRESS_BYTES = 1024; // Only compress JSON payloads >= 1 kB

/**
 * Zero-dependency Express 5-safe Gzip compression for large JSON API responses
 * (cuts 100-question CBT exam & chapter bank payloads by 70-85% on Indian 4G networks).
 * Automatically bypassed in Jest test mode, HEAD requests, and binary/PDF downloads.
 */
const gzipCompression = (req, res, next) => {
  if (process.env.NODE_ENV === "test" || req.method === "HEAD") {
    return next();
  }

  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  if (!acceptEncoding.toLowerCase().includes("gzip")) {
    return next();
  }

  const originalJson = res.json.bind(res);

  res.json = (body) => {
    if (res.headersSent) {
      return originalJson(body);
    }

    const cacheControl = String(res.getHeader("Cache-Control") || "");
    if (/no-transform/i.test(cacheControl)) {
      return originalJson(body);
    }

    let payload;
    try {
      payload = JSON.stringify(body);
    } catch {
      return originalJson(body);
    }

    if (!payload || Buffer.byteLength(payload, "utf8") < MIN_COMPRESS_BYTES) {
      return originalJson(body);
    }

    zlib.gzip(Buffer.from(payload, "utf8"), { level: 6 }, (err, compressed) => {
      if (err || res.headersSent) {
        if (!res.headersSent) {
          return originalJson(body);
        }
        return;
      }

      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("Content-Length", compressed.length);
      return res.end(compressed);
    });

    return res;
  };

  return next();
};

module.exports = gzipCompression;
