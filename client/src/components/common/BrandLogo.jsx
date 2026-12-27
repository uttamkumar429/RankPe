import { useId } from "react";

const SIZE_MAP = {
  sm: {
    icon: "h-10 w-10 sm:h-11 sm:w-11",
    text: "text-2xl sm:text-[28px]",
    sub: "text-xs sm:text-[13px]",
  },
  sidebar: {
    icon: "h-12 w-12",
    text: "text-[26px] sm:text-3xl",
    sub: "text-xs sm:text-[13px]",
  },
  md: {
    icon: "h-12 w-12 sm:h-13 sm:w-13",
    text: "text-3xl sm:text-[32px]",
    sub: "text-xs sm:text-sm",
  },
  lg: {
    icon: "h-14 w-14 sm:h-16 sm:w-16",
    text: "text-4xl sm:text-[42px]",
    sub: "text-sm sm:text-base",
  },
};

function BrandLogo({
  size = "md",
  theme = "light",
  subtitle = "",
  badge = "",
  className = "",
}) {
  const uid = useId().replace(/:/g, "");
  const s = SIZE_MAP[size] || SIZE_MAP.md;

  const isDark = theme === "dark";
  const isForceLight = theme === "forceLight";
  const firstWordClass = isDark
    ? "text-white"
    : isForceLight
    ? "text-slate-950"
    : "text-slate-950 dark:text-white";
  const secondWordClass = isDark
    ? "bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400 bg-clip-text text-transparent"
    : "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 bg-clip-text text-transparent dark:from-amber-300 dark:via-yellow-300 dark:to-orange-400";
  const subtitleClass = isDark
    ? "text-slate-200"
    : "text-slate-600 dark:text-slate-300";

  return (
    <div
      className={`group inline-flex items-center gap-3 select-none cursor-pointer ${className}`}
    >
      {/* Unified RankPe Emblem (#1): Ascending Rank Bars + Upward Arrow + Geometric R */}
      <span
        className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl shadow-[0_6px_18px_rgba(15,23,42,0.35)] ring-1 ring-amber-400/30 transition-all duration-300 ease-out group-hover:scale-105 group-hover:-rotate-2 group-hover:shadow-[0_10px_24px_rgba(245,158,11,0.32)] group-hover:ring-amber-400/60 active:scale-95 ${s.icon}`}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full rounded-2xl"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`rpNavy-${uid}`}
              x1="4"
              y1="4"
              x2="60"
              y2="60"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#111A30" />
              <stop offset="100%" stopColor="#0B1324" />
            </linearGradient>
            <linearGradient
              id={`rpGold-${uid}`}
              x1="12"
              y1="10"
              x2="52"
              y2="54"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#EA930A" />
            </linearGradient>
          </defs>

          {/* Rounded Squircle Base */}
          <rect width="64" height="64" rx="15" fill={`url(#rpNavy-${uid})`} />
          <rect
            x="1.5"
            y="1.5"
            width="61"
            height="61"
            rx="13.5"
            stroke="#38BDF8"
            strokeOpacity="0.16"
            strokeWidth="1"
          />

          {/* Bar 1 (Short) + Teal Shadow Edge */}
          <rect x="15.5" y="37" width="4.4" height="14" rx="0.8" fill="#0E7490" />
          <rect x="13" y="37" width="4.6" height="14" rx="0.8" fill={`url(#rpGold-${uid})`} />

          {/* Bar 2 (Medium) + Teal Shadow Edge */}
          <rect x="23.5" y="29" width="4.4" height="22" rx="0.8" fill="#0E7490" />
          <rect x="21" y="29" width="4.6" height="22" rx="0.8" fill={`url(#rpGold-${uid})`} />

          {/* Bar 3 (Upward Arrow Shaft & Head) */}
          <path
            d="M32.5 11.5L39.5 19.8H35.6V34.2L29.4 40.4V19.8H25.5L32.5 11.5Z"
            fill={`url(#rpGold-${uid})`}
          />

          {/* Diagonal Teal Accent Slash + Bottom-Center Base */}
          <path d="M21 51L37.5 34.5L39.5 36.5L25 51H21Z" fill="#0E7490" />
          <path d="M24.2 51L35.6 39.6V51H24.2Z" fill={`url(#rpGold-${uid})`} />

          {/* Geometric R Loop + Leg (with Teal Accent Depth) */}
          <path
            d="M36.5 23.2H43.2C48.4 23.2 51.8 26.2 51.8 31.1C51.8 35.1 49.4 37.9 45.4 38.8L52.2 51H46.1L39.8 39.6H35.6V35.2H42.6C45.3 35.2 46.9 33.6 46.9 31.1C46.9 28.6 45.3 27.2 42.6 27.2H36.5V23.2Z"
            fill="#0E7490"
            transform="translate(-1.5, 0.8)"
          />
          <path
            d="M36.5 23.2H43.2C48.4 23.2 51.8 26.2 51.8 31.1C51.8 35.1 49.4 37.9 45.4 38.8L52.2 51H46.1L39.8 39.6H35.6V35.2H42.6C45.3 35.2 46.9 33.6 46.9 31.1C46.9 28.6 45.3 27.2 42.6 27.2H36.5V23.2Z"
            fill={`url(#rpGold-${uid})`}
          />
        </svg>
      </span>

      <div className="leading-tight">
        <div className="flex items-center gap-2">
          <span
            className={`font-black tracking-tight transition-transform duration-200 group-hover:translate-x-0.5 ${s.text}`}
          >
            <span className={firstWordClass}>Rank</span>
            <span className={secondWordClass}>Pe</span>
          </span>
          {badge && (
            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className={`mt-0.5 font-semibold ${s.sub} ${subtitleClass}`}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export default BrandLogo;
