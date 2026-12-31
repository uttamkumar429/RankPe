import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { CheckCircle2, Globe } from "lucide-react";
import BrandLogo from "../common/BrandLogo";

const EXAM_NAV_ITEMS = [
  {
    key: "free-mocks",
    to: "/free-mock-test",
    label: "Free Mocks",
    labelHi: "फ्री मॉक टेस्ट",
    prefixes: ["/free-mock-test"],
    mobileOrder: 6,
  },
  {
    key: "test-series",
    to: "/free-test-series",
    label: "Test Series",
    labelHi: "टेस्ट सीरीज",
    prefixes: ["/free-test-series"],
    mobileOrder: 7,
  },
  {
    key: "upsc",
    to: "/upsc-mock-test",
    label: "UPSC",
    labelHi: "UPSC",
    prefixes: ["/upsc-"],
    mobileOrder: 4,
  },
  {
    key: "bpsc",
    to: "/bpsc-mock-test",
    label: "BPSC",
    labelHi: "BPSC",
    prefixes: ["/bpsc-", "/bihar-police-"],
    mobileOrder: 3,
  },
  {
    key: "ssc",
    to: "/ssc-cgl-mock-test",
    label: "SSC",
    labelHi: "SSC",
    prefixes: ["/ssc-"],
    mobileOrder: 1,
  },
  {
    key: "railway",
    to: "/rrb-ntpc-mock-test",
    label: "Railway",
    labelHi: "रेलवे",
    prefixes: ["/rrb-"],
    mobileOrder: 2,
  },
  {
    key: "bihar-board",
    to: "/bihar-board-class-12-mock-test",
    label: "Bihar Board",
    labelHi: "बिहार बोर्ड",
    prefixes: ["/bihar-board-"],
    mobileOrder: 5,
  },
];

const MOBILE_EXAM_PILLS = [...EXAM_NAV_ITEMS].sort(
  (a, b) => a.mobileOrder - b.mobileOrder
);

function isExamActive(pathname, prefixes) {
  return prefixes.some((prefix) => pathname.startsWith(prefix));
}

function PublicNavbar({ lang = "en", setLang }) {
  const { pathname } = useLocation();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const dashboardPath =
    user?.role === "admin" || user?.role === "superAdmin"
      ? "/admin/dashboard"
      : "/student/dashboard";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-700/60 bg-[#0B162C]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3">
        <Link to="/" className="flex shrink-0 items-center" aria-label="RankPe Home">
          <div className="rounded-xl bg-white/95 px-2 py-1 shadow-sm sm:px-2.5">
            <BrandLogo size="sm" />
          </div>
        </Link>

        {/* Desktop Primary Navigation with Active Exam Highlight */}
        <nav
          aria-label="Primary Exam Navigation"
          className="hidden items-center gap-1.5 text-sm font-bold text-slate-200 lg:flex"
        >
          {EXAM_NAV_ITEMS.map((item) => {
            const active = isExamActive(pathname, item.prefixes);
            return (
              <Link
                key={item.key}
                to={item.to}
                className={
                  active
                    ? "rounded-lg bg-cyan-400 px-3 py-1.5 font-black text-slate-950 shadow-sm transition"
                    : "rounded-lg px-3 py-1.5 text-slate-200 transition hover:bg-white/10 hover:text-cyan-300"
                }
              >
                {lang === "hi" ? item.labelHi : item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {typeof setLang === "function" && (
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-[13px] font-extrabold text-cyan-200 transition hover:bg-cyan-500/25 sm:px-3.5 sm:text-sm"
              title="Switch Language (English / Hindi)"
            >
              <Globe size={14} className="shrink-0" />
              <span className="whitespace-nowrap">
                {lang === "en" ? "EN | हिंदी" : "हिंदी | EN"}
              </span>
            </button>
          )}

          {isAuthenticated && user ? (
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-cyan-500 sm:px-4 sm:text-sm"
            >
              <CheckCircle2 size={15} />
              <span className="hidden sm:inline">
                {user.fullName ? `${user.fullName.split(" ")[0]} • Dashboard` : "Dashboard"}
              </span>
              <span className="sm:hidden">Dashboard</span>
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="whitespace-nowrap rounded-xl border border-white/25 bg-white/5 px-4 py-2 text-[13px] font-bold text-slate-100 transition hover:bg-white/15 sm:text-sm"
              >
                {lang === "hi" ? "लॉगिन" : "Login"}
              </Link>
              <Link
                to="/register"
                className="hidden whitespace-nowrap rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-cyan-500 sm:inline-flex sm:text-sm"
              >
                {lang === "hi" ? "फ्री रजिस्टर" : "Start Free"}
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Horizontal Scrollable Quick Exam Strip with Active Highlight */}
      <div className="border-t border-white/10 bg-[#081122]/85 lg:hidden">
        <nav
          aria-label="Quick Mobile Exam Navigation"
          className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2.5 overflow-x-auto px-3.5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3 sm:px-6"
        >
          {MOBILE_EXAM_PILLS.map((pill) => {
            const active = isExamActive(pathname, pill.prefixes);
            return (
              <Link
                key={pill.key}
                to={pill.to}
                className={
                  active
                    ? "shrink-0 whitespace-nowrap rounded-full border border-cyan-300 bg-cyan-400 px-4 py-2 text-center text-sm font-black tracking-wide text-slate-950 shadow-sm transition sm:flex-1 sm:px-4"
                    : "shrink-0 whitespace-nowrap rounded-full border border-white/20 bg-white/[0.10] px-4 py-2 text-center text-sm font-extrabold tracking-wide text-white transition hover:border-cyan-400/60 hover:bg-cyan-500/25 hover:text-cyan-200 sm:flex-1 sm:px-4"
                }
              >
                {lang === "hi" ? pill.labelHi : pill.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export default PublicNavbar;
