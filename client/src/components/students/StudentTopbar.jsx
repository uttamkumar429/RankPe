import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Menu,
  LayoutDashboard,
  BookOpen,
  FileText,
  History,
  Trophy,
} from "lucide-react";

import BrandLogo from "../common/BrandLogo";
import NotificationBell from "./notifications/NotificationBell";
import { fetchProfile } from "../../redux/studentProfile/profileThunk";

const TOPBAR_NAV_ITEMS = [
  { name: "Home", icon: LayoutDashboard, path: "/student/dashboard" },
  { name: "Exams", icon: BookOpen, path: "/student/exams" },
  { name: "Materials", icon: FileText, path: "/student/study-materials" },
  { name: "PYQ", icon: History, path: "/student/pyq" },
  { name: "Results", icon: Trophy, path: "/student/results/history" },
];

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

function StudentTopbar({ onMenuClick }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const profile = useSelector((state) => state.studentProfile?.profile);
  const dashboardStudent = useSelector(
    (state) => state.studentDashboard?.student
  );
  const authUser = useSelector((state) => state.auth?.user);

  useEffect(() => {
    if (!profile) {
      dispatch(fetchProfile());
    }
  }, [dispatch, profile]);

  const fullName =
    profile?.fullName ||
    dashboardStudent?.fullName ||
    authUser?.fullName ||
    "Student";

  const avatarUrl =
    profile?.profilePhoto ||
    dashboardStudent?.profilePhoto ||
    authUser?.profilePhoto ||
    "";

  const initials = getInitials(fullName);

  return (
    <header className="sticky top-0 z-30 border-b border-cyan-500/20 bg-[#0F172A]/95 text-white shadow-[0_4px_20px_-6px_rgba(14,116,144,0.32)] backdrop-blur-md transition-colors duration-200">
      {/* Subtle Top Accent Line */}
      <div className="h-[2.5px] w-full bg-gradient-to-r from-cyan-400 via-teal-400 to-sky-400" />

      <div className="px-3 py-2.5 sm:px-5 lg:px-6 lg:py-2.5">
        <div className="flex items-center justify-between gap-3 lg:gap-5">
          {/* Mobile: Hamburger + BrandLogo */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={onMenuClick}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-white/10 text-cyan-100 transition hover:border-cyan-400/50 hover:bg-white/15 hover:text-white"
            >
              <Menu size={21} />
            </button>

            <div className="flex items-center">
              <BrandLogo size="sm" theme="dark" />
            </div>
          </div>

          {/* Desktop: Full-Width Symmetrical Quick Nav Bar */}
          <nav
            aria-label="Primary Top Navigation"
            className="hidden flex-1 items-center gap-1.5 rounded-2xl border border-cyan-400/20 bg-white/5 p-1.5 lg:flex"
          >
            {TOPBAR_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-[15px] font-extrabold tracking-tight transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-[#0E7490] to-[#0891B2] text-white shadow-sm shadow-cyan-500/25 ring-1 ring-cyan-300/40"
                        : "text-slate-100 hover:bg-white/10 hover:text-cyan-200"
                    }`
                  }
                >
                  <Icon size={18} strokeWidth={2.4} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Notification Bell + Avatar Profile */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-slate-900 shadow-xs">
              <NotificationBell />
            </div>

            <button
              type="button"
              onClick={() => navigate("/student/profile")}
              title={`View Profile (${fullName})`}
              aria-label="Open student profile"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-tr from-cyan-400 via-teal-400 to-sky-400 p-[2px] shadow-sm shadow-cyan-500/30 transition hover:scale-105 hover:shadow-md hover:shadow-cyan-400/40"
            >
              <span className="flex items-center justify-center rounded-full bg-[#0F172A] p-[1px]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="h-9 w-9 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 text-xs font-extrabold text-[#0B162C]">
                    {initials}
                  </span>
                )}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile: Larger, High-Legibility Quick Nav Strip */}
        <nav
          aria-label="Mobile Top Navigation"
          className="mt-2.5 grid grid-cols-5 gap-1.5 rounded-xl border border-cyan-400/20 bg-white/5 p-1.5 lg:hidden"
        >
          {TOPBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[12px] font-extrabold tracking-tight transition-all duration-200 sm:flex-row sm:gap-1.5 sm:text-sm ${
                    isActive
                      ? "bg-gradient-to-r from-[#0E7490] to-[#0891B2] text-white shadow-xs ring-1 ring-cyan-300/40"
                      : "text-slate-100 hover:bg-white/10 hover:text-cyan-200"
                  }`
                }
              >
                <Icon size={16} strokeWidth={2.4} className="shrink-0" />
                <span className="truncate leading-none">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export default StudentTopbar;
