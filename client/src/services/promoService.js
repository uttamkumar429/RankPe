import api from "./api";

const PENDING_REF_STORAGE_KEY = "rankpe_pending_ref_v1";

const normalizeCode = (raw) =>
  String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");

export const captureReferralFromUrl = (search) => {
  try {
    const query = typeof search === "string" ? search : window.location.search;
    if (!query) return "";
    const params = new URLSearchParams(query);
    const raw = params.get("ref") || params.get("referral");
    const code = normalizeCode(raw);
    if (code && code.length >= 4 && code.length <= 24) {
      window.localStorage.setItem(PENDING_REF_STORAGE_KEY, code);
      return code;
    }
  } catch {
    // Ignore storage/URL errors in restricted environments
  }
  return "";
};

export const getPendingReferral = () => {
  try {
    return normalizeCode(window.localStorage.getItem(PENDING_REF_STORAGE_KEY));
  } catch {
    return "";
  }
};

export const clearPendingReferral = () => {
  try {
    window.localStorage.removeItem(PENDING_REF_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
};

const promoService = {
  async validateCoupon({ code, plan }) {
    const { data } = await api.post("/promo/coupons/validate", {
      code: normalizeCode(code),
      plan,
    });
    return data;
  },

  async getMyReferral() {
    const { data } = await api.get("/promo/referral/me");
    return data;
  },

  async applyReferral(referralCode) {
    const { data } = await api.post("/promo/referral/apply", {
      referralCode: normalizeCode(referralCode),
    });
    return data;
  },

  async syncPendingReferralIfLoggedIn() {
    const code = getPendingReferral();
    if (!code) return null;

    try {
      const response = await this.applyReferral(code);
      clearPendingReferral();
      return response?.data || { applied: true };
    } catch (error) {
      const status = error?.response?.status;
      // Clear permanent client errors (already linked, self-referral, invalid code)
      if (status === 400 || status === 404 || status === 409) {
        clearPendingReferral();
      }
      return null;
    }
  },

  // Admin Coupon Management [RANKPE_PHASE2_1_ADMIN_PROMO_API]
  async adminListCoupons() {
    const { data } = await api.get("/promo/admin/coupons");
    return data;
  },

  async adminCreateCoupon(payload) {
    const { data } = await api.post("/promo/admin/coupons", payload);
    return data;
  },

  async adminToggleCoupon(couponId) {
    const { data } = await api.patch(`/promo/admin/coupons/${couponId}/toggle`);
    return data;
  },
};

export default promoService;
