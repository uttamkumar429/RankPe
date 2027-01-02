const rateLimit = require("express-rate-limit");

const isProduction =
  process.env.NODE_ENV === "production";

// ===============================
// General API Limiter
// ===============================

const apiLimiter = rateLimit({

  windowMs: 15 * 60 * 1000,

  max: isProduction ? 1000 : 100000,

  standardHeaders: true,

  legacyHeaders: false,

  // Skip OPTIONS preflight requests
  skip: (req) => {

    if (process.env.NODE_ENV === "test") {
      return true;
    }

    if (req.method === "OPTIONS") {
      return true;
    }

    if (
      req.originalUrl ===
      "/api/student/payments/webhook"
    ) {
      return true;
    }

    return false;
  },

  message: {
    success: false,

    message:
      "Too many requests. Please try again after 15 minutes.",
  },

});

// ===============================
// Login Limiter
// ===============================

const loginLimiter = rateLimit({

  windowMs: 15 * 60 * 1000,

  max: isProduction ? 10 : 100,

  standardHeaders: true,

  legacyHeaders: false,

  skip: (req) =>
    process.env.NODE_ENV === "test" ||
    req.method === "OPTIONS",

  message: {
    success: false,

    message:
      "Too many login attempts. Please try again later.",
  },

});


// ===============================
// OTP & Password Reset Limiter (Strict)
// ===============================
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 6 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    process.env.NODE_ENV === "test" || req.method === "OPTIONS",
  message: {
    success: false,
    message: "Too many OTP requests. Please wait 15 minutes before trying again.",
  },
});

// ===============================
// Account Registration Limiter
// ===============================
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isProduction ? 10 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    process.env.NODE_ENV === "test" || req.method === "OPTIONS",
  message: {
    success: false,
    message: "Too many registration attempts from this IP. Please try again after an hour.",
  },
});

module.exports = {

  apiLimiter,
  loginLimiter,
  otpLimiter,
  registerLimiter,
};