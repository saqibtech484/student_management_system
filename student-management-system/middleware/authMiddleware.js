const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Login check: token sahi ho, account active ho aur password badalne ke baad purana token na ho
async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: "Authentication required" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    const user = await User.findById(decoded.id);
    if (!user || !user.active || user.tokenVersion !== decoded.tv) {
      return res.status(401).json({ message: "Session khatam ho gaya. Dobara sign in karein." });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Role check: allow("admin", "coadmin")
const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: "Aap ko is kaam ki ijazat nahi hai" });

module.exports = { protect, allow };
