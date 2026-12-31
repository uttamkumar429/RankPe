function ExamBadgeIcon({ type = "all-free", size = "md" }) {
  const dim = size === "lg" ? "h-14 w-14" : "h-12 w-12";

  // UPSC — National Emblem / Ashoka Pillar Pillar-Crest style
  if (type === "upsc") {
    return (
      <div className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-slate-100 p-2 shadow-xs ${dim}`} aria-hidden="true">
        <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
          <rect x="6" y="38" width="36" height="4" rx="2" fill="#1E3A8A" />
          <rect x="10" y="33" width="28" height="4" rx="1.5" fill="#3B82F6" />
          <circle cx="24" cy="24" r="7" stroke="#1E3A8A" strokeWidth="2.4" fill="#EFF6FF" />
          <circle cx="24" cy="24" r="2.2" fill="#D97706" />
          <path d="M24 17V31M17 24H31M19.2 19.2L28.8 28.8M28.8 19.2L19.2 28.8" stroke="#1E3A8A" strokeWidth="1.2" />
          <path d="M16 14C16 10.5 19.5 8 24 8C28.5 8 32 10.5 32 14H16Z" fill="#D97706" />
          <rect x="14" y="13.5" width="20" height="2.8" rx="1.4" fill="#1E3A8A" />
        </svg>
      </div>
    );
  }

  // BPSC & Bihar State — Bodhi Tree & Shield Crest
  if (type === "bpsc" || type === "bihar") {
    return (
      <div className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50 to-teal-100 p-2 shadow-xs ${dim}`} aria-hidden="true">
        <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
          <path d="M24 5L40 11V24C40 33.5 32.8 40.2 24 43C15.2 40.2 8 33.5 8 24V11L24 5Z" fill="#0E4B68" />
          <path d="M24 8.5L36.5 13.2V23.8C36.5 31.4 30.8 36.8 24 39.2C17.2 36.8 11.5 31.4 11.5 23.8V13.2L24 8.5Z" fill="#ECFEFF" />
          <path d="M24 33V21" stroke="#0F766E" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="24" cy="17.5" r="5.5" fill="#10B981" />
          <circle cx="18.5" cy="21" r="4" fill="#059669" />
          <circle cx="29.5" cy="21" r="4" fill="#059669" />
          <rect x="17" y="32.5" width="14" height="2.6" rx="1.3" fill="#D97706" />
        </svg>
      </div>
    );
  }

  // SSC — Golden Shield & Star Crest
  if (type === "ssc") {
    return (
      <div className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-100 p-2 shadow-xs ${dim}`} aria-hidden="true">
        <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
          <path d="M24 5L39 10.5V23.5C39 32.8 32.2 39.6 24 43C15.8 39.6 9 32.8 9 23.5V10.5L24 5Z" fill="#B45309" />
          <path d="M24 8.2L35.8 12.6V23.2C35.8 30.8 30.4 36.4 24 39.3C17.6 36.4 12.2 30.8 12.2 23.2V12.6L24 8.2Z" fill="#FFFBEB" />
          <path d="M24 13L26.9 19.1L33.5 19.9L28.6 24.5L29.9 31L24 27.8L18.1 31L19.4 24.5L14.5 19.9L21.1 19.1L24 13Z" fill="#D97706" />
          <rect x="17" y="33.2" width="14" height="2.4" rx="1.2" fill="#0B162C" />
        </svg>
      </div>
    );
  }

  // Railway (RRB) — Express Train Front Locomotive
  if (type === "railway") {
    return (
      <div className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-red-100 p-2 shadow-xs ${dim}`} aria-hidden="true">
        <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
          <rect x="11" y="8" width="26" height="26" rx="6" fill="#B91C1C" />
          <rect x="15" y="12" width="18" height="10" rx="2.5" fill="#E0F2FE" />
          <circle cx="17.5" cy="28" r="2.3" fill="#FDE047" />
          <circle cx="30.5" cy="28" r="2.3" fill="#FDE047" />
          <rect x="21" y="27" width="6" height="2" rx="1" fill="#FECACA" />
          <path d="M15 34L10 41H15.5L18.5 34H15Z" fill="#0F172A" />
          <path d="M33 34L38 41H32.5L29.5 34H33Z" fill="#0F172A" />
          <rect x="13" y="37.5" width="22" height="2.2" rx="1" fill="#475569" />
          <rect x="19" y="5" width="10" height="3" rx="1.5" fill="#7F1D1D" />
        </svg>
      </div>
    );
  }

  // Bihar Board (BSEB) — Academic Book + Rising Sun Emblem
  if (type === "bihar-board") {
    return (
      <div className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-100 p-2 shadow-xs ${dim}`} aria-hidden="true">
        <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
          <circle cx="24" cy="17" r="7" fill="#F59E0B" />
          <path d="M24 6V8.5M14 10L16 12M34 10L32 12M11 18H13.5M34.5 18H37" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          <path d="M8 23C14 21 20 22 24 25.5C28 22 34 21 40 23V38C34 36 28 37 24 40C20 37 14 36 8 38V23Z" fill="#0E4B68" />
          <path d="M10.5 25.2C15 23.8 19.8 24.6 23 27.2V37C19.8 34.8 15 34.2 10.5 35.4V25.2Z" fill="#FFFFFF" />
          <path d="M37.5 25.2C33 23.8 28.2 24.6 25 27.2V37C28.2 34.8 33 34.2 37.5 35.4V25.2Z" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  // Free Mock & Test Series Hub — Golden Trophy Crest
  return (
    <div className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-cyan-100 p-2 shadow-xs ${dim}`} aria-hidden="true">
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
