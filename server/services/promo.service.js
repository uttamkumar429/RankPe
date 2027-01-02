const crypto = require("crypto");
const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const Coupon = require("../models/Coupon");
const CouponRedemption = require("../models/CouponRedemption");
const Referral = require("../models/Referral");
const User = require("../models/User");
const Subscription = require("../models/Subscription");
const notificationService = require("./notification.service");

const REFERRAL_REWARD_DAYS = Number(process.env.REFERRAL_REWARD_DAYS || 15);

const addDays = (baseDate, days) => {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + Number(days || 0));
  return d;
};

const normalizeCode = (raw) =>
  String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");

const computeDiscount = (coupon, originalPrice) => {
  const price = Number(originalPrice || 0);
  if (price <= 0) return { discountAmount: 0, finalAmount: 0 };

  let discount = 0;
  if (coupon.discountType === "PERCENT") {
    discount = Math.floor((price * Number(coupon.discountValue || 0)) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = Number(coupon.maxDiscount);
    }
  } else {
    discount = Math.floor(Number(coupon.discountValue || 0));
  }

  // Keep minimum Razorpay floor at INR 1
  const maxAllowedDiscount = Math.max(0, price - 1);
  discount = Math.min(discount, maxAllowedDiscount);
  const finalAmount = Math.max(1, price - discount);

  return { discountAmount: discount, finalAmount };
};

const validateCouponForPlan = async ({
  code,
  studentId,
  originalPrice,
  category = "ALL",
}) => {
  const normalized = normalizeCode(code);
  if (!normalized) {
    throw new ApiError(400, "Please enter a valid coupon code.");
  }

  const coupon = await Coupon.findOne({ code: normalized }).lean();
  if (!coupon || !coupon.isActive) {
    throw new ApiError(404, "Invalid or inactive coupon code.");
  }

  const now = new Date();
  if (coupon.validFrom && now < new Date(coupon.validFrom)) {
    throw new ApiError(400, "This coupon is not active yet.");
  }
  if (coupon.validUntil && now > new Date(coupon.validUntil)) {
    throw new ApiError(400, "This coupon has expired.");
  }

  if (
    coupon.applicableTo !== "ALL" &&
    category &&
    category !== "ALL" &&
    coupon.applicableTo !== category
  ) {
    throw new ApiError(
      400,
      `This coupon is valid only for ${coupon.applicableTo === "BOARD" ? "Board Exam" : "Govt Exam"} Pass.`
    );
  }

  if (Number(originalPrice) < Number(coupon.minOrderAmount || 0)) {
    throw new ApiError(
      400,
      `Minimum order of INR ${coupon.minOrderAmount} required for this coupon.`
    );
  }

  if (coupon.maxTotalUses && coupon.usedCount >= coupon.maxTotalUses) {
    throw new ApiError(400, "This coupon has reached its maximum usage limit.");
  }

  if (studentId && mongoose.isValidObjectId(studentId)) {
    const userUses = await CouponRedemption.countDocuments({
      coupon: coupon._id,
      student: studentId,
    });
    if (userUses >= Number(coupon.maxUsesPerUser || 1)) {
      throw new ApiError(400, "You have already used this coupon code.");
    }
  }

  const { discountAmount, finalAmount } = computeDiscount(coupon, originalPrice);

  return {
    couponId: coupon._id,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    originalAmount: Number(originalPrice),
    discountAmount,
    finalAmount,
    description: coupon.description || "",
  };
};

// Generate & persist a unique referral code for a student lazily
const ensureUserReferralCode = async (userId) => {
  const user = await User.findById(userId).select("_id fullName referralCode").lean();
  if (!user) throw new ApiError(404, "User not found.");
  if (user.referralCode) return user.referralCode;

  for (let i = 0; i < 6; i++) {
    const candidate = `RP${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    try {
      const updated = await User.findOneAndUpdate(
        { _id: userId, $or: [{ referralCode: null }, { referralCode: { $exists: false } }] },
        { $set: { referralCode: candidate } },
        { new: true }
      )
        .select("referralCode")
        .lean();
      if (updated?.referralCode) return updated.referralCode;
      const recheck = await User.findById(userId).select("referralCode").lean();
      if (recheck?.referralCode) return recheck.referralCode;
    } catch (err) {
      if (err?.code !== 11000) throw err;
    }
  }
  throw new ApiError(500, "Could not generate referral code. Please retry.");
};

const getMyReferralSummary = async (studentId) => {
  const referralCode = await ensureUserReferralCode(studentId);
  const referrals = await Referral.find({ referrer: studentId })
    .select("status rewardDaysGranted createdAt rewardedAt")
    .lean();

  const totalReferred = referrals.length;
  const rewardedCount = referrals.filter((r) => r.status === "REWARDED").length;
  const totalDaysEarned = referrals.reduce(
    (sum, r) => sum + Number(r.rewardDaysGranted || 0),
    0
  );

  return {
    referralCode,
    shareUrl: `https://rankpe.in/register?ref=${referralCode}`,
    rewardDaysPerPaidFriend: REFERRAL_REWARD_DAYS,
    totalReferred,
    rewardedCount,
    pendingCount: totalReferred - rewardedCount,
    totalDaysEarned,
  };
};

// Safely link a newly signed-up student to a referrer (blocks self-referral & double-linking)
const applyReferralCode = async (refereeId, rawCode) => {
  const code = normalizeCode(rawCode);
  if (!code) throw new ApiError(400, "Invalid referral code.");

  const referee = await User.findById(refereeId)
    .select("_id email phone referredBy")
    .lean();
  if (!referee) throw new ApiError(404, "Student account not found.");

  if (referee.referredBy) {
    return { applied: false, message: "Referral code already linked to your account." };
  }

  const referrer = await User.findOne({ referralCode: code })
    .select("_id email phone fullName")
    .lean();
  if (!referrer) {
    throw new ApiError(404, "Referral code not found.");
  }

  // Anti-fraud: block self-referral via same ID, phone, or email
  if (
    String(referrer._id) === String(referee._id) ||
    (referrer.phone && referee.phone && referrer.phone === referee.phone) ||
    (referrer.email && referee.email && referrer.email === referee.email)
  ) {
    throw new ApiError(400, "You cannot use your own referral code.");
  }

  try {
    await Referral.create({
      referrer: referrer._id,
      referee: referee._id,
      referralCode: code,
      status: "SIGNED_UP",
      rewardDaysGranted: 0,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return { applied: false, message: "Referral code already linked to your account." };
    }
    throw err;
  }

  await User.findByIdAndUpdate(referee._id, {
    $set: { referredBy: referrer._id },
  });

  return {
    applied: true,
    referrerName: referrer.fullName || "A RankPe student",
    message: `Referral linked! When you activate a RankPe Pass, your friend gets +${REFERRAL_REWARD_DAYS} free days.`,
  };
};

// Called asynchronously after a paid Subscription is atomically activated
const onPassActivated = async (subscription) => {
  if (!subscription?._id || !subscription?.student) return;

  // 1. Record Coupon Redemption (idempotent via unique subscriptionId)
  if (subscription.couponCode) {
    const coupon = await Coupon.findOne({ code: normalizeCode(subscription.couponCode) })
      .select("_id code")
      .lean();
    if (coupon) {
      try {
        await CouponRedemption.create({
          coupon: coupon._id,
          couponCode: coupon.code,
          student: subscription.student,
          subscriptionId: subscription._id,
          originalAmount: Number(subscription.originalAmount || subscription.amount || 0),
          discountAmount: Number(subscription.discountAmount || 0),
          finalAmount: Number(subscription.amount || 1),
          status: "APPLIED",
        });
        await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usedCount: 1 } });
      } catch (err) {
        if (err?.code !== 11000) {
          console.error("CouponRedemption Error:", err.message);
        }
      }
    }
  }

  // 2. Grant +15 Days Referral Reward to Referrer (atomic & idempotent)
  const claimedReferral = await Referral.findOneAndUpdate(
    { referee: subscription.student, status: "SIGNED_UP" },
    {
      $set: {
        status: "REWARDED",
        rewardDaysGranted: REFERRAL_REWARD_DAYS,
        qualifyingSubscriptionId: subscription._id,
        rewardedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!claimedReferral) return;

  const now = new Date();
  const activeReferrerPass = await Subscription.findOne({
    student: claimedReferral.referrer,
    status: "ACTIVE",
    endDate: { $gte: now },
  }).sort({ endDate: -1 });

  if (activeReferrerPass) {
    activeReferrerPass.endDate = addDays(activeReferrerPass.endDate, REFERRAL_REWARD_DAYS);
    await activeReferrerPass.save();
  } else {
    await Subscription.create({
      student: claimedReferral.referrer,
      category: subscription.category || "ALL",
      plan: subscription.category === "BOARD" ? "BOARD_6M" : "GOVT_6M",
      amount: 0,
      originalAmount: 0,
      discountAmount: 0,
      currency: "INR",
      status: "ACTIVE",
      startDate: now,
      endDate: addDays(now, REFERRAL_REWARD_DAYS),
      razorpayOrderId: `referral_reward_${claimedReferral._id}`,
      razorpayPaymentId: `referral_pay_${claimedReferral._id}`,
    });
  }

  try {
    await notificationService.createNotification({
      studentId: claimedReferral.referrer,
      type: "SYSTEM",
      title: "Referral Reward Unlocked!",
      message: `Your friend activated RankPe Pass. +${REFERRAL_REWARD_DAYS} free Pass days have been added to your account!`,
      actionUrl: "/student/subscription",
    });
  } catch (notifErr) {
    console.error("Referral Notification Error:", notifErr.message);
  }
};

// Admin Coupon Management
const createCoupon = async (payload, adminId) => {
  const code = normalizeCode(payload?.code);
  if (!code || code.length < 3) {
    throw new ApiError(400, "Coupon code must be at least 3 characters (A-Z, 0-9).");
  }
  const discountType = payload?.discountType === "PERCENT" ? "PERCENT" : "FLAT";
  const discountValue = Number(payload?.discountValue || 0);
  if (discountValue <= 0 || (discountType === "PERCENT" && discountValue > 90)) {
    throw new ApiError(400, "Invalid discount value (PERCENT max 90%, FLAT must be > 0).");
  }

  const created = await Coupon.create({
    code,
    description: String(payload?.description || "").trim(),
    discountType,
    discountValue,
    maxDiscount: payload?.maxDiscount ? Number(payload.maxDiscount) : null,
    minOrderAmount: Number(payload?.minOrderAmount || 0),
    applicableTo: ["ALL", "BOARD", "GOVT"].includes(payload?.applicableTo)
      ? payload.applicableTo
      : "ALL",
    maxTotalUses: payload?.maxTotalUses ? Number(payload.maxTotalUses) : null,
    maxUsesPerUser: Number(payload?.maxUsesPerUser || 1),
    validFrom: payload?.validFrom ? new Date(payload.validFrom) : new Date(),
    validUntil: payload?.validUntil ? new Date(payload.validUntil) : null,
    creatorTag: String(payload?.creatorTag || "").trim(),
    isActive: payload?.isActive !== false,
    createdBy: adminId || null,
  });

  return created;
};

const listCoupons = async () => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  const stats = await CouponRedemption.aggregate([
    {
      $group: {
        _id: "$coupon",
        redemptions: { $sum: 1 },
        totalRevenue: { $sum: "$finalAmount" },
        totalDiscountGiven: { $sum: "$discountAmount" },
      },
    },
  ]);
  const statMap = new Map(stats.map((s) => [String(s._id), s]));
  return coupons.map((c) => {
    const st = statMap.get(String(c._id));
    return {
      ...c,
      totalRevenue: st?.totalRevenue || 0,
      totalDiscountGiven: st?.totalDiscountGiven || 0,
    };
  });
};

const toggleCoupon = async (couponId) => {
  const coupon = await Coupon.findById(couponId);
  if (!coupon) throw new ApiError(404, "Coupon not found.");
  coupon.isActive = !coupon.isActive;
  await coupon.save();
  return coupon;
};

module.exports = {
  REFERRAL_REWARD_DAYS,
  normalizeCode,
  validateCouponForPlan,
  ensureUserReferralCode,
  getMyReferralSummary,
  applyReferralCode,
  onPassActivated,
  createCoupon,
  listCoupons,
  toggleCoupon,
};
