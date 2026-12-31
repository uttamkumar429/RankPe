import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { CheckCircle2, Globe } from "lucide-react";
import BrandLogo from "../common/BrandLogo";

const MOBILE_EXAM_PILLS = [
  { to: "/ssc-cgl-mock-test", label: "SSC", labelHi: "SSC" },
  { to: "/rrb-ntpc-mock-test", label: "Railway", labelHi: "रेलवे" },
  { to: "/bpsc-mock-test", label: "BPSC", labelHi: "BPSC" },
  { to: "/upsc-mock-test", label: "UPSC", labelHi: "UPSC" },
  { to: "/bihar-board-class-12-mock-test", label: "Bihar Board", labelHi: "बिहार बोर्ड" },
  { to: "/free-mock-test", label: "Free Mocks", labelHi: "फ्री मॉक टेस्ट" },
  { to: "/free-test-series", label: "Test Series", labelHi: "टेस्ट सीरीज" },
];

function PublicNavbar({ lang = "en", setLang }) {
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

        <nav
          aria-label="Primary Exam Navigation"
          className="hidden items-center gap-5 text-sm font-bold text-slate-200 lg:flex"
        >
          <Link to="/free-mock-test" className="transition hover:text-cyan-300">
            {lang === "hi" ? "फ्री मॉक टेस्ट" : "Free Mocks"}
          </Link>
          <Link to="/free-test-series" className="transition hover:text-cyan-300">
            {lang === "hi" ? "टेस्ट सीरीज" : "Test Series"}
          </Link>
          <Link to="/upsc-mock-test" className="transition hover:text-cyan-300">
            UPSC
          </Link>
          <Link to="/bpsc-mock-test" className="transition hover:text-cyan-300">
            BPSC
          </Link>
          <Link to="/ssc-cgl-mock-test" className="transition hover:text-cyan-300">
            SSC
          </Link>
          <Link to="/rrb-ntpc-mock-test" className="transition hover:text-cyan-300">
            Railway
          </Link>
          <Link to="/bihar-board-class-12-mock-test" className="transition hover:text-cyan-300">
            Bihar Board
          </Link>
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
              {/* Hidden on small mobile (<640px) so top bar stays spacious; Hero CTA is right below */}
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

      {/* Mobile & Tablet Horizontal Scrollable Quick Exam Strip */}
      <div className="border-t border-white/10 bg-[#081122]/85 lg:hidden">
        <nav
          aria-label="Quick Mobile Exam Navigation"
          className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2.5 overflow-x-auto px-3.5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3 sm:px-6"
        >
          {MOBILE_EXAM_PILLS.map((pill) => (
            <Link
              key={pill.to}
              to={pill.to}
              className="shrink-0 whitespace-nowrap rounded-full border border-white/20 bg-white/[0.10] px-4 py-2 text-center text-sm font-extrabold tracking-wide text-white transition hover:border-cyan-400/60 hover:bg-cyan-500/25 hover:text-cyan-200 sm:flex-1 sm:px-4"
            >
              {lang === "hi" ? pill.labelHi : pill.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export default PublicNavbar;
