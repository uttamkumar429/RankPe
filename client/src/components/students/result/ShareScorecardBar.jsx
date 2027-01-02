import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { Download, Share2, Sparkles } from "lucide-react";

import promoService from "../../../services/promoService";

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const truncateText = (text = "", maxLen = 46) => {
  const clean = String(text || "").trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
};

const generateScorecardBlob = ({
  studentName,
  examTitle,
  obtainedMarks,
  totalMarks,
  percentage,
  rank,
  totalParticipants,
  percentile,
  correctAnswers,
  wrongAnswers,
  skippedAnswers,
  referralCode,
}) =>
  new Promise((resolve, reject) => {
    try {
      const size = 1080;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      // Background gradient (RankPe Midnight Navy -> Ocean Teal)
      const bg = ctx.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0, "#0B162C");
      bg.addColorStop(0.55, "#0E4B68");
      bg.addColorStop(1, "#0891B2");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Subtle glow circles
      ctx.fillStyle = "rgba(6, 182, 212, 0.16)";
      ctx.beginPath();
      ctx.arc(920, 140, 220, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.beginPath();
      ctx.arc(140, 960, 240, 0, Math.PI * 2);
      ctx.fill();

      // Top Header Brand Pill
      drawRoundedRect(ctx, 72, 64, 240, 56, 28);
      ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 28px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText("RANKPE", 112, 102);

      // Right domain badge
      ctx.fillStyle = "#CFFAFE";
      ctx.font = "700 24px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("rankpe.in • Official Scorecard", size - 72, 100);
      ctx.textAlign = "left";

      // Main White Glass Card
      drawRoundedRect(ctx, 72, 160, size - 144, 710, 36);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      // Student & Exam Title
      ctx.fillStyle = "#0E4B68";
      ctx.font = "700 24px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText(truncateText(studentName || "RankPe Aspirant", 36).toUpperCase(), 120, 232);

      ctx.fillStyle = "#0F172A";
      ctx.font = "800 38px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText(truncateText(examTitle || "RankPe Mock Test", 34), 120, 286);

      // Score Hero Box
      drawRoundedRect(ctx, 120, 326, size - 240, 186, 26);
      const heroGrad = ctx.createLinearGradient(120, 326, size - 120, 512);
      heroGrad.addColorStop(0, "#0F172A");
      heroGrad.addColorStop(1, "#0E4B68");
      ctx.fillStyle = heroGrad;
      ctx.fill();

      ctx.fillStyle = "#94A3B8";
      ctx.font = "700 22px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText("SCORE OBTAINED", 164, 376);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 76px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText(`${Number(obtainedMarks || 0)} / ${Number(totalMarks || 0)}`, 164, 468);

      // Percentage Pill on right of Score Box
      drawRoundedRect(ctx, size - 360, 368, 200, 96, 22);
      ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
      ctx.fill();
      ctx.fillStyle = "#6EE7B7";
      ctx.font = "800 44px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${Number(percentage || 0).toFixed(1)}%`, size - 260, 432);
      ctx.textAlign = "left";

      // 3 KPI Boxes (Rank, Percentile, Accuracy)
      const attempted = Number(correctAnswers || 0) + Number(wrongAnswers || 0);
      const accuracy =
        attempted > 0
          ? Math.round((Number(correctAnswers || 0) / attempted) * 100)
          : 0;

      const kpis = [
        {
          label: "ALL-INDIA RANK",
          value: rank ? `#${rank}` : "#1",
          sub: totalParticipants ? `of ${totalParticipants} students` : "Top Performer",
          accent: "#D97706",
          bg: "#FFFBEB",
        },
        {
          label: "PERCENTILE",
          value: `${Number(percentile ?? 100).toFixed(1)}%`,
          sub: "Percentile Score",
          accent: "#0891B2",
          bg: "#ECFEFF",
        },
        {
          label: "ACCURACY",
          value: `${accuracy}%`,
          sub: `✓${correctAnswers || 0}  ✗${wrongAnswers || 0}  Skip ${skippedAnswers || 0}`,
          accent: "#059669",
          bg: "#ECFDF5",
        },
      ];

      const boxW = 264;
      const gap = 24;
      kpis.forEach((k, idx) => {
        const x = 120 + idx * (boxW + gap);
        const y = 548;
        drawRoundedRect(ctx, x, y, boxW, 180, 22);
        ctx.fillStyle = k.bg;
        ctx.fill();

        ctx.fillStyle = "#475569";
        ctx.font = "700 18px system-ui, -apple-system, Segoe UI, sans-serif";
        ctx.fillText(k.label, x + 24, y + 46);

        ctx.fillStyle = k.accent;
        ctx.font = "900 48px system-ui, -apple-system, Segoe UI, sans-serif";
        ctx.fillText(k.value, x + 24, y + 112);

        ctx.fillStyle = "#64748B";
        ctx.font = "600 18px system-ui, -apple-system, Segoe UI, sans-serif";
        ctx.fillText(k.sub, x + 24, y + 152);
      });

      // Date & Footer inside card
      const dateStr = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      ctx.fillStyle = "#64748B";
      ctx.font = "600 20px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText(`Verified CBT Mock Report • ${dateStr}`, 120, 816);

      if (referralCode) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#0E4B68";
        ctx.font = "800 22px system-ui, -apple-system, Segoe UI, sans-serif";
        ctx.fillText(`Use Invite Code: ${referralCode}`, size - 120, 816);
        ctx.textAlign = "left";
      }

      // Bottom Viral CTA Strip
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 28px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        "Practice Free Bilingual Govt & Board Exam Mocks on rankpe.in",
        size / 2,
        948
      );
      ctx.fillStyle = "#CFFAFE";
      ctx.font = "600 22px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText(
        "SSC • Railway • Bihar Police / Daroga • BPSC • Class 10th & 12th",
        size / 2,
        994
      );
      ctx.textAlign = "left";

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Could not generate scorecard image."));
          return;
        }
        resolve(blob);
      }, "image/png");
    } catch (err) {
      reject(err);
    }
  });

function ShareScorecardBar({
  examTitle,
  obtainedMarks,
  totalMarks,
  percentage,
  rank,
  totalParticipants,
  percentile,
  correctAnswers,
  wrongAnswers,
  skippedAnswers,
}) {
  const user = useSelector((state) => state.auth?.user || null);
  const [referral, setReferral] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    promoService
      .getMyReferral()
      .then((res) => {
        if (active && res?.data) setReferral(res.data);
      })
      .catch(() => {
        // Silent fallback to rankpe.in without ref code
      });
    return () => {
      active = false;
    };
  }, []);

  const studentName = user?.fullName || user?.name || "RankPe Student";
  const shareUrl = referral?.shareUrl || "https://rankpe.in";
  const referralCode = referral?.referralCode || "";

  const buildCaption = () => {
    const rankLine = rank
      ? `🏆 Rank #${rank}${totalParticipants ? ` / ${totalParticipants}` : ""} (${Number(percentile ?? 100).toFixed(1)}%ile)`
      : `🎯 Score: ${percentage}%`;
    return (
      `Maine RankPe par "${examTitle || "Mock Test"}" me ${obtainedMarks}/${totalMarks} (${Number(percentage || 0).toFixed(1)}%) score kiya! ` +
      `${rankLine}\n\nTum bhi free bilingual CBT mock test try karo: ${shareUrl}`
    );
  };

  const handleDownloadPng = async () => {
    if (busy) return;
    try {
      setBusy(true);
      const blob = await generateScorecardBlob({
        studentName,
        examTitle,
        obtainedMarks,
        totalMarks,
        percentage,
        rank,
        totalParticipants,
        percentile,
        correctAnswers,
        wrongAnswers,
        skippedAnswers,
        referralCode,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `RankPe-Scorecard-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.success("Scorecard PNG downloaded! Share it on WhatsApp Status.");
    } catch {
      toast.error("Unable to generate scorecard image.");
    } finally {
      setBusy(false);
    }
  };

  const handleWhatsAppShare = async () => {
    if (busy) return;
    const caption = buildCaption();

    try {
      setBusy(true);
      // Try native mobile file share (shares actual PNG + caption) when supported
      if (typeof navigator !== "undefined" && navigator.share && navigator.canShare) {
        const blob = await generateScorecardBlob({
          studentName,
          examTitle,
          obtainedMarks,
          totalMarks,
          percentage,
          rank,
          totalParticipants,
          percentile,
          correctAnswers,
          wrongAnswers,
          skippedAnswers,
          referralCode,
        });
        const file = new File([blob], "RankPe-Scorecard.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "My RankPe Scorecard",
            text: caption,
            files: [file],
          });
          return;
        }
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        setBusy(false);
        return;
      }
    } finally {
      setBusy(false);
    }

    // Universal WhatsApp fallback with personal ?ref= link
    window.open(
      `https://wa.me/?text=${encodeURIComponent(caption)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="rounded-2xl border border-cyan-200 bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#0891B2] p-4 sm:p-5 text-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-amber-300" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold">
            Share Your Scorecard &amp; Earn +15 Free Pass Days
          </h3>
          <p className="text-xs text-cyan-100 mt-0.5">
            Apna branded RankPe Scorecard download karein ya WhatsApp par doston ko challenge karein
            {referralCode ? ` (Invite Code: ${referralCode})` : ""}.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <button
          type="button"
          disabled={busy}
          onClick={handleDownloadPng}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0B162C] text-xs sm:text-sm font-bold hover:bg-slate-100 disabled:opacity-60 transition"
        >
          <Download className="w-4 h-4" />
          Download PNG
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={handleWhatsAppShare}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-white text-xs sm:text-sm font-bold hover:bg-emerald-600 disabled:opacity-60 transition"
        >
          <Share2 className="w-4 h-4" />
          WhatsApp Share
        </button>
      </div>
    </div>
  );
}

export default ShareScorecardBar;
