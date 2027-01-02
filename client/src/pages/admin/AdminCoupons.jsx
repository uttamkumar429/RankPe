import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Tag,
  Plus,
  Search,
  Copy,
  Check,
  ToggleLeft,
  ToggleRight,
  IndianRupee,
  Users,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";
import promoService from "../../services/promoService";

const INITIAL_FORM = {
  code: "",
  description: "",
  discountType: "PERCENT",
  discountValue: "20",
  maxDiscount: "",
  minOrderAmount: "",
  applicableTo: "ALL",
  maxTotalUses: "",
  maxUsesPerUser: "1",
  validUntil: "",
  creatorTag: "",
};

const formatDate = (value) => {
  if (!value) return "No expiry";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "No expiry";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  const [copiedCode, setCopiedCode] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const res = await promoService.adminListCoupons();
      setCoupons(Array.isArray(res?.data) ? res.data : []);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to load coupons."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    return coupons.reduce(
      (acc, c) => {
        const expired = c.validUntil && new Date(c.validUntil) < now;
        acc.total += 1;
        if (c.isActive && !expired) acc.active += 1;
        acc.uses += Number(c.usedCount || 0);
        acc.revenue += Number(c.totalRevenue || 0);
        acc.discount += Number(c.totalDiscountGiven || 0);
        return acc;
      },
      { total: 0, active: 0, uses: 0, revenue: 0, discount: 0 }
    );
  }, [coupons]);

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return coupons;
    return coupons.filter(
      (c) =>
        String(c.code || "").toLowerCase().includes(q) ||
        String(c.creatorTag || "").toLowerCase().includes(q) ||
        String(c.description || "").toLowerCase().includes(q) ||
        String(c.applicableTo || "").toLowerCase().includes(q)
    );
  }, [coupons, search]);

  const handleField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const code = String(form.code || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");

    if (code.length < 3) {
      toast.error("Coupon code kam se kam 3 characters ka hona chahiye.");
      return;
    }

    const discountValue = Number(form.discountValue || 0);
    if (discountValue <= 0) {
      toast.error("Discount value 0 se zyada honi chahiye.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        code,
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue,
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : 0,
        applicableTo: form.applicableTo,
        maxTotalUses: form.maxTotalUses ? Number(form.maxTotalUses) : null,
        maxUsesPerUser: form.maxUsesPerUser ? Number(form.maxUsesPerUser) : 1,
        validUntil: form.validUntil ? new Date(`${form.validUntil}T23:59:59`).toISOString() : null,
        creatorTag: form.creatorTag.trim(),
      };

      await promoService.adminCreateCoupon(payload);
      toast.success(`Coupon ${code} created!`);
      setForm(INITIAL_FORM);
      setShowCreate(false);
      await fetchCoupons();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Could not create coupon."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (coupon) => {
    try {
      setTogglingId(coupon._id);
      const res = await promoService.adminToggleCoupon(coupon._id);
      const updated = res?.data;
      setCoupons((prev) =>
        prev.map((c) =>
          c._id === coupon._id
            ? { ...c, isActive: updated ? updated.isActive : !c.isActive }
            : c
        )
      );
      toast.success(res?.message || "Coupon status updated.");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to toggle coupon."
      );
    } finally {
      setTogglingId("");
    }
  };

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Copied ${code}`);
      setTimeout(() => setCopiedCode(""), 1800);
    } catch {
      toast.error("Copy failed.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-6 h-6 text-[#0891B2]" />
              Coupons &amp; Promo Codes
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Festival offers, YouTube/Telegram creator codes, aur category-wise Pass discounts manage karein.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchCoupons}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0E4B68] text-white text-sm font-semibold hover:bg-[#0B162C] transition"
            >
              <Plus className="w-4 h-4" />
              {showCreate ? "Close Form" : "New Coupon"}
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Active / Total
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {stats.active}{" "}
              <span className="text-sm font-medium text-slate-400">
                / {stats.total}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-[#0891B2]" />
              Total Redemptions
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {stats.uses}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
              Revenue via Coupons
            </p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">
              ₹{stats.revenue.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Total Discount Given
            </p>
            <p className="text-2xl font-extrabold text-amber-700 mt-1">
              ₹{stats.discount.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Create Coupon Form */}
        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-cyan-200 bg-white p-5 sm:p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">
              Create New Coupon Code
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => handleField("code", e.target.value.toUpperCase())}
                  placeholder="e.g. RANKPE20"
                  maxLength={24}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold uppercase tracking-wider text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Discount Type *
                </label>
                <select
                  value={form.discountType}
                  onChange={(e) => handleField("discountType", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-[#0891B2] focus:outline-none"
                >
                  <option value="PERCENT">Percentage (%)</option>
                  <option value="FLAT">Flat Amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Discount Value * ({form.discountType === "PERCENT" ? "Max 90%" : "₹"})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max={form.discountType === "PERCENT" ? "90" : "5000"}
                  value={form.discountValue}
                  onChange={(e) => handleField("discountValue", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Applicable Pass Category
                </label>
                <select
                  value={form.applicableTo}
                  onChange={(e) => handleField("applicableTo", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-[#0891B2] focus:outline-none"
                >
                  <option value="ALL">All Passes (Board + Govt)</option>
                  <option value="GOVT">Govt Exam Pass Only</option>
                  <option value="BOARD">Board Exam Pass Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Max Discount Cap ₹ (Optional)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.maxDiscount}
                  onChange={(e) => handleField("maxDiscount", e.target.value)}
                  placeholder="e.g. 60"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Min Order ₹ (Optional)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.minOrderAmount}
                  onChange={(e) => handleField("minOrderAmount", e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Max Total Uses (Blank = Unlimited)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.maxTotalUses}
                  onChange={(e) => handleField("maxTotalUses", e.target.value)}
                  placeholder="e.g. 100"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Expiry Date (Optional)
                </label>
                <input
                  type="date"
                  value={form.validUntil}
                  onChange={(e) => handleField("validUntil", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description (Shown to students)
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => handleField("description", e.target.value)}
                  placeholder="e.g. New Year Special 20% Off"
                  maxLength={120}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Creator / Partner Tag (Optional)
                </label>
                <input
                  type="text"
                  value={form.creatorTag}
                  onChange={(e) => handleField("creatorTag", e.target.value)}
                  placeholder="e.g. Telegram / Coaching"
                  maxLength={60}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Max Uses Per Student
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={form.maxUsesPerUser}
                  onChange={(e) => handleField("maxUsesPerUser", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Coupon"}
              </button>
            </div>
          </form>
        )}

        {/* Search + Table */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search code, creator tag, or category..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0891B2] focus:outline-none"
              />
            </div>
            <p className="text-xs font-medium text-slate-500">
              Showing {filteredCoupons.length} of {coupons.length} coupons
            </p>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading coupons...
            </div>
          ) : filteredCoupons.length === 0 ? (
            <div className="p-10 text-center">
              <Tag className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                No coupons found
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Upar &quot;New Coupon&quot; button par click karke apna pehla promo code banayein.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Code</th>
                    <th className="px-4 py-3 font-semibold">Discount</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Uses</th>
                    <th className="px-4 py-3 font-semibold">Revenue</th>
                    <th className="px-4 py-3 font-semibold">Valid Until</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCoupons.map((c) => {
                    const isExpired =
                      c.validUntil && new Date(c.validUntil) < new Date();
                    return (
                      <tr key={c._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[#0B162C]">
                              {c.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(c.code)}
                              title="Copy code"
                              className="p-1 rounded hover:bg-slate-200 text-slate-500"
                            >
                              {copiedCode === c.code ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          {(c.description || c.creatorTag) && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {c.creatorTag ? `[${c.creatorTag}] ` : ""}
                              {c.description}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {c.discountType === "PERCENT"
                            ? `${c.discountValue}%${c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ""}`
                            : `₹${c.discountValue} FLAT`}
                          {c.minOrderAmount > 0 && (
                            <div className="text-xs font-normal text-slate-500">
                              Min ₹{c.minOrderAmount}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                            {c.applicableTo || "ALL"}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {c.usedCount || 0}
                          <span className="text-slate-400">
                            {" "}
                            / {c.maxTotalUses ? c.maxTotalUses : "∞"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-emerald-700">
                            ₹{Number(c.totalRevenue || 0).toLocaleString("en-IN")}
                          </div>
                          {Number(c.totalDiscountGiven || 0) > 0 && (
                            <div className="text-xs text-slate-500">
                              Disc: ₹{Number(c.totalDiscountGiven).toLocaleString("en-IN")}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {formatDate(c.validUntil)}
                        </td>
                        <td className="px-4 py-3">
                          {isExpired ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                              Expired
                            </span>
                          ) : c.isActive ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                              Active
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
                              Disabled
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={togglingId === c._id}
                            onClick={() => handleToggle(c)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                              c.isActive
                                ? "bg-amber-50 text-amber-800 hover:bg-amber-100"
                                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            } disabled:opacity-50`}
                          >
                            {c.isActive ? (
                              <>
                                <ToggleRight className="w-4 h-4" />
                                Disable
                              </>
                            ) : (
                              <>
                                <ToggleLeft className="w-4 h-4" />
                                Enable
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default AdminCoupons;
