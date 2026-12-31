import { useState } from "react";

const LOGO_MAP = {
  upsc: { src: "/exam-logos/upsc.png", alt: "UPSC Official Emblem" },
  bpsc: { src: "/exam-logos/bpsc.png", alt: "BPSC Official Emblem" },
  bihar: { src: "/exam-logos/bihar-govt.svg", alt: "Government of Bihar (बिहार सरकार) Emblem" },
  ssc: { src: "/exam-logos/ssc.png", alt: "SSC Staff Selection Commission Emblem" },
  railway: { src: "/exam-logos/railway.png", alt: "Indian Railways RRB Emblem" },
  "bihar-board": { src: "/exam-logos/bihar-govt.svg", alt: "Bihar Sarkar — Bihar Board Emblem" },
};

function ExamBadgeIcon({ type = "all-free", size = "md" }) {
  const [imgErr, setImgErr] = useState(false);
  const dim = size === "lg" ? "h-20 w-20 sm:h-[84px] sm:w-[84px]" : "h-[72px] w-[72px] sm:h-20 sm:w-20";
  const cfg = LOGO_MAP[type];

  if (cfg && !imgErr) {
    return (
      <div
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-sm ${dim}`}
      >
        <img
          src={cfg.src}
          alt={cfg.alt}
          loading="lazy"
          onError={() => setImgErr(true)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  // Free Mock & Test Series Hub (or fallback) — Clean Golden Trophy Crest
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-cyan-100 p-2 shadow-xs ${dim}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
        <path d="M15 9H33V20C33 25 29 29 24 29C19 29 15 25 15 20V9Z" fill="#F59E0B" />
        <path d="M15 12H10C10 18 12.2 21.5 15.8 22" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M33 12H38C38 18 35.8 21.5 32.2 22" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="21.5" y="29" width="5" height="6" fill="#B45309" />
        <rect x="15" y="35" width="18" height="4.5" rx="2" fill="#0B162C" />
        <path d="M24 13L25.4 16L28.6 16.4L26.2 18.6L26.8 21.8L24 20.2L21.2 21.8L21.8 18.6L19.4 16.4L22.6 16L24 13Z" fill="#FFFBEB" />
      </svg>
    </div>
  );
}

export default ExamBadgeIcon;
