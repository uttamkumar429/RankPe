const jwt = require("jsonwebtoken");
const User = require("../models/User");

// RANKPE_V27_AUTH_CACHE: Short 60s bounded RAM cache to avoid Atlas round-trip on every API call
const AUTH_USER_CACHE_TTL_MS = 60 * 1000;
const AUTH_USER_CACHE_MAX = 5000;
const authUserCache = new Map();

const getCachedAuthUser = async (userId) => {
  const key = String(userId || "");
  if (!key) return null;
  const now = Date.now();
  const cached = authUserCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.user;
  }
  const user = await User.findById(key).select("-password").lean();
  if (user) {
    if (authUserCache.size >= AUTH_USER_CACHE_MAX) {
      const oldestKey = authUserCache.keys().next().value;
      if (oldestKey) authUserCache.delete(oldestKey);
    }
    authUserCache.set(key, { user, expiresAt: now + AUTH_USER_CACHE_TTL_MS });
  }
  return user;
};


const protect = async (req, res, next) => {
  try {
    let token;

    // Check Authorization Header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    // Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Get User
    const user = await getCachedAuthUser(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked.",
      });
    }

    req.user = user;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};

module.exports = {
  protect,
};