// Basic security headers
function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  next();
}

// Sirf apni website ko API use karne do
function isAllowedOrigin(origin) {
  if (!origin) return true; // curl / same-origin
  const allowed = (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map((s) => s.trim());
  if (allowed.includes(origin)) return true;
  // Development mein Vite kabhi 5174 waghera port le leta hai
  return process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}
const corsOptions = { origin: (origin, done) => done(null, isAllowedOrigin(origin)) };

// MongoDB operator injection ($ne, $gt ...) rokne ke liye
function hasOperator(value) {
  if (!value || typeof value !== "object") return false;
  return Object.entries(value).some(([key, v]) => key.startsWith("$") || hasOperator(v));
}
function rejectOperators(req, res, next) {
  if (req.body === undefined || req.body === null) req.body = {};
  if (hasOperator(req.body)) return res.status(400).json({ message: "Invalid input" });
  next();
}

// Simple in-memory rate limiter (brute force se bachao)
function rateLimit({ max, minutes, key }) {
  const hits = new Map();
  const windowMs = minutes * 60 * 1000;
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    const id = `${req.ip}|${key ? key(req) : ""}`;
    let entry = hits.get(id);
    if (!entry || entry.reset < now) entry = { count: 0, reset: now + windowMs };
    entry.count += 1;
    hits.set(id, entry);
    if (entry.count > max) return res.status(429).json({ message: "Bohat zyada koshishein. Thori der baad try karein." });
    next();
  };
}

module.exports = { securityHeaders, corsOptions, rejectOperators, rateLimit };
