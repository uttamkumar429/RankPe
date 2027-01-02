import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Gift, Copy, Check, Share2, Users, CalendarPlus } from "lucide-react";

import promoService from "../../services/promoService";

function ReferralShareCard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState("");

  useEffect(() => {
    let active = true;
    promoService
      .getMyReferral()
      .then((res) => {
        if (!active) return;
        setSummary(res?.data || null);
      })
      .catch(() => {
        if (!active) return;
        setSummary(null);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async (text, field) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(field === "code" ? "Referral code copied!" : "Referral link copied!");
      setTimeout(() => setCopiedField(""), 2000);
    } catch {
      toast.error("Could not copy automatically. Please copy manually.");
    }
  };

  const handleWhatsAppShare = () => {
    if (!summary?.shareUrl) return;
    const msg =
      `Main RankPe par Govt & Board Exam ke bilingual CBT mock tests practice kar raha hoon. ` +
      `Mera referral link use karke join karo: ${summary.shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm animate-pulse">
        <div className="h-5 w-48 bg-slate-200 rounded mb-3" />
        <div className="h-12 bg-slate-100 rounded-xl" />
      </div>
    );
  }

  if (!summary?.referralCode) {
    return null;
  }

  const rewardDays = summary.rewardDaysPerPaidFriend || 15;

  return (
    <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/70 via-white to-slate-50 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0E4B68] text-white flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-1.5">
              +{rewardDays} Free Pass Days per Paid Friend
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Refer &amp; Earn Free RankPe Pass Days
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl">
              Apna referral link doston ko bhejein. Jab aapka dost aapke link se signup
              karke pehla paid RankPe Pass activate karega, aapke account me{" "}
              <strong className="text-slate-900">+{rewardDays} free days</strong>{" "}
              automatically add ho jayenge.
            </p>
          </div>
        </div>
      </div>

      {/* Code + Action Buttons */}
      <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="flex-1 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
              Your Referral Code
            </p>
            <p className="text-base font-extrabold tracking-widest text-[#0B162C] truncate">
              {summary.referralCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(summary.referralCode, "code")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition shrink-0"
          >
            {copiedField === "code" ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Code
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleCopy(summary.shareUrl, "link")}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition"
        >
          {copiedField === "link" ? (
            <Check className="w-4 h-4 text-emerald-600" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
          Copy Link
        </button>

        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
        >
          <Share2 className="w-4 h-4" />
          WhatsApp Share
        </button>
      </div>

      {/* Live Stats Strip */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-white border border-slate-200 px-3 py-2.5 text-center">
          <div className="flex items-center justify-center gap-1 text-slate-500 text-xs font-medium">
            <Users className="w-3.5 h-3.5" />
            Joined
          </div>
          <p className="text-lg font-extrabold text-slate-900 mt-0.5">
            {summary.totalReferred || 0}
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 px-3 py-2.5 text-center">
          <div className="flex items-center justify-center gap-1 text-slate-500 text-xs font-medium">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            Paid Friends
          </div>
          <p className="text-lg font-extrabold text-emerald-700 mt-0.5">
            {summary.rewardedCount || 0}
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 px-3 py-2.5 text-center">
          <div className="flex items-center justify-center gap-1 text-slate-500 text-xs font-medium">
            <CalendarPlus className="w-3.5 h-3.5 text-[#0891B2]" />
            Days Earned
          </div>
          <p className="text-lg font-extrabold text-[#0E4B68] mt-0.5">
            +{summary.totalDaysEarned || 0}d
          </p>
        </div>
      </div>
    </div>
  );
}

export default ReferralShareCard;
