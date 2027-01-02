const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const controller = require("../controllers/promo.controller");

// Student endpoints
router.post("/coupons/validate", protect, authorize("student"), controller.validateCoupon);
router.get("/referral/me", protect, authorize("student"), controller.getMyReferral);
router.post("/referral/apply", protect, authorize("student"), controller.applyReferral);

// Admin endpoints
router.post("/admin/coupons", protect, authorize("admin", "superAdmin"), controller.adminCreateCoupon);
router.get("/admin/coupons", protect, authorize("admin", "superAdmin"), controller.adminListCoupons);
router.patch("/admin/coupons/:id/toggle", protect, authorize("admin", "superAdmin"), controller.adminToggleCoupon);

module.exports = router;
