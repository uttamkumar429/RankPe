import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Award,
  GraduationCap,
  Landmark,
  Tag,
  X,
} from "lucide-react";

import paymentService from "../../services/paymentService";
import promoService from "../../services/promoService"; // RANKPE_PHASE2_1_COUPON_UI
import ReferralShareCard from "../../components/students/ReferralShareCard";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

const isBoardTarget = (examName = "") => {
  const lower = String(examName || "").toLowerCase();
  return (
    lower.includes("board") ||
    lower.includes("class 10") ||
    lower.includes("class 12") ||
    lower.includes("class 9") ||
    lower.includes("class 11") ||
    lower.includes("10th") ||
    lower.includes("12th") ||
    lower.includes("matric") ||
    lower.includes("bseb") ||
    lower.includes("cbse") ||
    lower.includes("icse")
  );
};

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });
      existingScript.addEventListener(
        "error",
        () => reject(new Error("Unable to load payment checkout.")),
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () =>
      reject(new Error("Unable to load payment checkout."));
    document.body.appendChild(script);
  });

const formatDate = (date) => {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const DEFAULT_PLANS_BY_CATEGORY = {
  BOARD: [
    {
      code: "BOARD_6M",
      category: "BOARD",
      name: "Board Exam Pass (6 Months)",
      price: 99,
      days: 180,
      currency: "INR",
      badge: "Board Special",
    },
    {
      code: "BOARD_1Y",
      category: "BOARD",
      name: "Board Exam Pass (1 Year)",
      price: 149,
      days: 365,
      currency: "INR",
      badge: "Best Value",
    },
  ],
  GOVT: [
    {
      code: "GOVT_6M",
      category: "GOVT",
      name: "Govt Exam Pass (6 Months)",
      price: 199,
      days: 180,
      currency: "INR",
      badge: "Popular",
    },
    {
      code: "GOVT_1Y",
      category: "GOVT",
      name: "Govt Exam Pass (1 Year)",
      price: 299,
      days: 365,
      currency: "INR",
      badge: "Best Value",
    },
  ],
};

const CATEGORY_META = {
  BOARD: {
    label: "Board Exam Pass",
    subtitle: "Bihar Board Class 10th & 12th",
    features: [
      "All Class 10th & 12th Subject-wise Ranker Test Series",
      "Daily 3-Subject Mix Tests & Full-Length Board Mocks",
      "All Premium VVI Subjective Notes, Model Papers & PDFs",
      "100% One-Time UPI payment (No monthly auto-debit)",
    ],
  },
  GOVT: {
    label: "Govt Exam Pass",
    subtitle: "SSC, Railway, Bihar Police, Daroga & BPSC",
    features: [
      "All Sarkari Exam Test Series (SSC, Railway, Police, BPSC)",
      "Unlimited Full-Length CBT Mocks & Sectional Tests",
      "Bilingual Solutions, Ranker's Notes & All-India Rank",
      "100% One-Time UPI payment (No monthly auto-debit)",
    ],
  },
};

function SubscriptionPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user || null);
  const targetExam = user?.targetExam || "";

  const [activeTab, setActiveTab] = useState(() =>
    isBoardTarget(targetExam) ? "BOARD" : "GOVT"
  );
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  useEffect(() => {
    if (targetExam) {
      setActiveTab(isBoardTarget(targetExam) ? "BOARD" : "GOVT");
    }
  }, [targetExam]);

  const fetchStatus = async () => {
    const response = await paymentService.getPassStatus();
    setStatus(response?.data || null);
  };

  useEffect(() => {
    let active = true;

    paymentService
      .getPassStatus()
      .then((response) => {
        if (!active) return;
        setStatus(response?.data || null);
      })
      .catch((error) => {
        if (!active) return;
        toast.error(
          error?.response?.data?.message ||
            error?.message ||
            "Unable to load RankPe Pass status."
        );
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const plansByCategory =
    status?.plansByCategory || DEFAULT_PLANS_BY_CATEGORY;
  const currentPlans =
    plansByCategory[activeTab] || DEFAULT_PLANS_BY_CATEGORY[activeTab];
  const currentMeta = CATEGORY_META[activeTab];
  const activeCategoryPass = status?.activePasses?.[activeTab] || null;

  useEffect(() => {
    setAppliedCoupon(null);
    setCouponError("");
  }, [activeTab]);

  const handleApplyCoupon = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const trimmed = String(couponInput || "").trim().toUpperCase();
    if (!trimmed) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    setCouponLoading(true);
    setCouponError("");

    try {
      const checks = await Promise.allSettled(
        currentPlans.map((plan) =>
          promoService.validateCoupon({ code: trimmed, plan: plan.code })
        )
      );

      const discountByPlan = {};
      let firstMeta = null;
      let firstErr = "";

      checks.forEach((res, idx) => {
        const plan = currentPlans[idx];
        if (res.status === "fulfilled" && res.value?.data) {
          const d = res.value.data;
          discountByPlan[plan.code] = {
            originalAmount: d.originalAmount,
            discountAmount: d.discountAmount,
            finalAmount: d.finalAmount,
          };
          if (!firstMeta) firstMeta = d;
        } else if (!firstErr && res.status === "rejected") {
          firstErr =
            res.reason?.response?.data?.message ||
            res.reason?.message ||
            "Invalid coupon code.";
        }
      });

      if (!firstMeta || Object.keys(discountByPlan).length === 0) {
        setAppliedCoupon(null);
        const msg = firstErr || "Invalid or inapplicable coupon code.";
        setCouponError(msg);
        toast.error(msg);
        return;
      }

      setAppliedCoupon({
        code: firstMeta.code,
        description: firstMeta.description || "",
        discountByPlan,
      });
      setCouponInput(firstMeta.code);
      toast.success(`Coupon ${firstMeta.code} applied!`);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError("");
  };

  const handleBuyPass = async (planCode) => {
    if (paymentLoading) return;

    try {
      setPaymentLoading(true);
      setSelectedPlan(planCode);

      const eligibleCouponCode = appliedCoupon?.discountByPlan?.[planCode]
        ? appliedCoupon.code
        : null;
      const response = await paymentService.createPassOrder(planCode, eligibleCouponCode);
      const data = response?.data;

      if (!data?.orderId) {
        throw new Error("RankPe Pass order could not be created.");
      }

      if (data?.mock) {
        await paymentService.verifyPassPayment({
          razorpay_order_id: data.orderId,
          razorpay_payment_id: `mock_payment_${Date.now()}`,
          razorpay_signature: "mock_signature",
        });

        toast.success("RankPe Pass activated successfully!");
        await fetchStatus();
        return;
      }

      await loadRazorpay();

      if (!data?.keyId) {
        throw new Error("Payment service is not configured.");
      }

      await new Promise((resolve, reject) => {
        let completed = false;

        const checkout = new window.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency || "INR",
          name: "RankPe",
          prefill: (() => {
            const rawContact =
              data?.prefill?.contact ||
              user?.phone ||
              user?.mobile ||
              "";
            const digits = String(rawContact).replace(/[^0-9]/g, "").slice(-10);
            const prefillObj = {
              name: data?.prefill?.name || user?.fullName || user?.name || "",
              email: data?.prefill?.email || user?.email || "",
            };
            if (digits.length === 10) {
              prefillObj.contact = `+91${digits}`;
            }
            return prefillObj;
          })(),
          description: data.planName || "RankPe One-Time Exam Pass",
          order_id: data.orderId,
          handler: async (paymentResponse) => {
            try {
              if (completed) return;
              completed = true;

              await paymentService.verifyPassPayment({
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              });

              resolve();
            } catch (error) {
              reject(error);
            }
          },
          modal: {
            ondismiss: () => {
              if (completed) return;
              completed = true;
              reject(new Error("Payment was cancelled."));
            },
          },
          theme: { color: "#2563eb" },
        });

        checkout.open();
      });

      toast.success("RankPe Pass activated successfully!");
      setAppliedCoupon(null);
      setCouponInput("");
      await fetchStatus();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Payment could not be completed."
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-slate-200 rounded" />
          <div className="h-44 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] text-white p-6 sm:p-8 shadow-lg shadow-cyan-950/20">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          One-Time Payment • No Monthly Auto-Debit
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold">
          RankPe {currentMeta.label}
        </h1>
        <p className="text-blue-100 mt-2 text-sm sm:text-base max-w-2xl">
          App, Chapter-wise Tests, PYQs, Daily Current Affairs aur Free Study
          Materials hamesha FREE hain. Sirf apne exam category ka pass lein —
          koi extra fees nahi.
        </p>

        {/* Category Switcher */}
        <div className="mt-5 inline-flex rounded-xl bg-white/15 p-1 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("BOARD")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === "BOARD"
                ? "bg-white text-[#0E4B68] shadow-sm"
                : "text-white hover:bg-white/10"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Board Exam (10th/12th)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("GOVT")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === "GOVT"
                ? "bg-white text-[#0E4B68] shadow-sm"
                : "text-white hover:bg-white/10"
            }`}
          >
            <Landmark className="w-4 h-4" />
            Govt Exams (SSC/Railway/Police)
          </button>
        </div>
      </div>

      {activeCategoryPass ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-emerald-900">
                {currentMeta.label} Active ({activeCategoryPass.plan})
              </h2>
              <p className="text-sm text-emerald-800 mt-1">
                Valid from {formatDate(activeCategoryPass.startDate)} to{" "}
                <strong>{formatDate(activeCategoryPass.endDate)}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/student/test-series")}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            Go to Test Series
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Coupon Code Box */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
            <form
              onSubmit={handleApplyCoupon}
              className="flex flex-col sm:flex-row sm:items-center gap-2.5"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 shrink-0">
                <Tag className="w-4 h-4 text-[#0891B2]" />
                Have a Coupon Code?
              </div>
              <div className="flex flex-1 items-center gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    if (couponError) setCouponError("");
                  }}
                  placeholder="Enter code (e.g. RANKPE20)"
                  maxLength={24}
                  disabled={couponLoading || paymentLoading}
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold uppercase tracking-wider text-slate-900 placeholder:font-normal placeholder:normal-case placeholder:tracking-normal focus:border-[#0891B2] focus:outline-none focus:ring-2 focus:ring-[#0891B2]/20"
                />
                <button
                  type="submit"
                  disabled={couponLoading || paymentLoading || !couponInput.trim()}
                  className="px-4 py-2 rounded-xl bg-[#0E4B68] text-white text-sm font-semibold hover:bg-[#0B162C] disabled:opacity-50 transition shrink-0"
                >
                  {couponLoading ? "Checking..." : "Apply"}
                </button>
              </div>
            </form>

            {appliedCoupon && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs sm:text-sm text-emerald-900">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Coupon <strong>{appliedCoupon.code}</strong> applied
                    {appliedCoupon.description ? ` — ${appliedCoupon.description}` : ""}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-red-600"
                >
                  <X className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            )}

            {couponError && (
              <p className="mt-2 text-xs font-medium text-red-600">{couponError}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {currentPlans.map((plan) => {
            const isBestValue = plan.code.endsWith("_1Y");
            const isSelected = selectedPlan === plan.code;
            const discountInfo = appliedCoupon?.discountByPlan?.[plan.code] || null;
            const displayPrice = discountInfo ? discountInfo.finalAmount : plan.price;

            return (
              <div
                key={plan.code}
                className={`rounded-2xl border p-6 bg-white flex flex-col justify-between transition ${
                  isBestValue
                    ? "border-[#0891B2] ring-1 ring-[#0891B2] shadow-md"
                    : "border-slate-200 shadow-sm"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4B68]">
                      <Award className="w-4 h-4" />
                      {plan.name}
                    </span>
                    {plan.badge && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-medium text-slate-500">
                    {currentMeta.subtitle}
                  </p>

                  <div className="flex flex-wrap items-baseline gap-2 my-3">
                    <span className="text-3xl font-extrabold text-slate-900">
                      ₹{displayPrice}
                    </span>
                    {discountInfo && discountInfo.discountAmount > 0 && (
                      <>
                        <span className="text-base font-semibold text-slate-400 line-through">
                          ₹{plan.price}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          Save ₹{discountInfo.discountAmount}
                        </span>
                      </>
                    )}
                    <span className="text-sm text-slate-500">
                      / {plan.days} days (One-Time)
                    </span>
                  </div>

                  <ul className="space-y-2 text-sm text-slate-700 mt-4">
                    {currentMeta.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        {idx === currentMeta.features.length - 1 ? (
                          <ShieldCheck className="w-4 h-4 text-[#0891B2] shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        )}
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={paymentLoading}
                  onClick={() => handleBuyPass(plan.code)}
                  className={`mt-6 w-full py-3 rounded-xl font-semibold text-sm transition ${
                    isBestValue
                      ? "bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] text-white hover:from-[#0B162C] hover:to-[#0891B2]"
                      : "bg-[#0B162C] text-white hover:bg-[#0E4B68]"
                  } disabled:opacity-60`}
                >
                  {paymentLoading && isSelected
                    ? "Opening Checkout..."
                    : `Unlock for ₹${displayPrice} (One-Time)`}
                </button>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* Student Refer & Earn (+15 Free Pass Days) */}
      <ReferralShareCard />
    </div>
  );
}

export default SubscriptionPage;
