const express = require("express");

const router = express.Router();

const authController = require("../controllers/auth.controller");
const otpController = require("../controllers/otp.controller");
const {
  loginLimiter,
  otpLimiter,
  registerLimiter,
} = require("../middleware/rateLimiter.middleware");

const {
  protect,
} = require("../middleware/auth.middleware");

const authorize =
  require("../middleware/role.middleware");

// Test Route
if (process.env.NODE_ENV !== "production") {
  router.get("/test", (req, res) => {
    res.json({
      message: "Auth Route Working",
    });
  });
}

// Register
router.post("/register", registerLimiter, authController.register);

// =====================================
// VERIFY STUDENT MOBILE OTP
// =====================================
router.post(
  "/verify-otp",
  otpLimiter,
  otpController.verifyStudentOtp
);

// =====================================
// FORGOT PASSWORD VIA MSG91 OTP
// =====================================
router.post(
  "/forgot-password/check",
  otpLimiter,
  otpController.checkResetPhone
);

router.post(
  "/reset-password",
  otpLimiter,
  otpController.resetPasswordWithOtp
);

router.post(
  "/login",
  loginLimiter,
  authController.login
);

// =====================================
// CHANGE PASSWORD
// STUDENT, ADMIN & SUPER ADMIN
// =====================================
router.post(
  "/change-password",
  protect,
  authorize("student", "admin", "superAdmin"),
  loginLimiter,
  authController.changePassword
);

router.post(
  "/admin/login",
  loginLimiter,
  authController.adminLogin
);

// =====================================
// GOOGLE 1-CLICK LOGIN / SIGNUP
// =====================================
router.post(
  "/google",
  loginLimiter,
  authController.googleAuth
);

// =====================================
// PASSWORDLESS MOBILE + OTP LOGIN / REGISTER
// =====================================
router.post(
  "/otp-auth",
  otpLimiter,
  otpController.otpLoginOrRegister
);

router.post(
  "/complete-onboarding",
  protect,
  otpController.completeOnboarding
);

module.exports = router;