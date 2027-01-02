const asyncHandler = require("../middleware/asyncHandler");
const { successResponse } = require("../utils/response");
const promoService = require("../services/promo.service");

const PLAN_PRICES_FALLBACK = {
  BOARD_6M: { price: Number(process.env.BOARD_6M_PRICE || 149), category: "BOARD" },
  BOARD_1Y: { price: Number(process.env.BOARD_1Y_PRICE || 249), category: "BOARD" },
  GOVT_6M: { price: Number(process.env.GOVT_6M_PRICE || process.env.PASS_6M_PRICE || 199), category: "GOVT" },
  GOVT_1Y: { price: Number(process.env.GOVT_1Y_PRICE || process.env.PASS_1Y_PRICE || 299), category: "GOVT" },
  PASS_6M: { price: Number(process.env.PASS_6M_PRICE || 199), category: "ALL" },
  PASS_1Y: { price: Number(process.env.PASS_1Y_PRICE || 299), category: "ALL" },
};

exports.validateCoupon = asyncHandler(async (req, res) => {
  const planKey = String(req.body?.plan || "PASS_6M").toUpperCase();
  const planInfo = PLAN_PRICES_FALLBACK[planKey] || PLAN_PRICES_FALLBACK.PASS_6M;

  const result = await promoService.validateCouponForPlan({
    code: req.body?.code,
    studentId: req.user?._id,
    originalPrice: planInfo.price,
    category: planInfo.category,
  });

  return successResponse(res, 200, "Coupon applied successfully.", result);
});

exports.getMyReferral = asyncHandler(async (req, res) => {
  const summary = await promoService.getMyReferralSummary(req.user._id);
  return successResponse(res, 200, "Referral summary fetched.", summary);
});

exports.applyReferral = asyncHandler(async (req, res) => {
  const result = await promoService.applyReferralCode(req.user._id, req.body?.referralCode);
  return successResponse(res, 200, result.message, result);
});

exports.adminCreateCoupon = asyncHandler(async (req, res) => {
  const coupon = await promoService.createCoupon(req.body, req.user._id);
  return successResponse(res, 201, "Coupon created successfully.", coupon);
});

exports.adminListCoupons = asyncHandler(async (req, res) => {
  const coupons = await promoService.listCoupons();
  return successResponse(res, 200, "Coupons fetched successfully.", coupons);
});

exports.adminToggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await promoService.toggleCoupon(req.params.id);
  return successResponse(
    res,
    200,
    `Coupon ${coupon.isActive ? "enabled" : "disabled"} successfully.`,
    coupon
  );
});
