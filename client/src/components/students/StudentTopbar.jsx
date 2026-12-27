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
    <header className="sticky top-0 z-30 border-b border-violet-200/60 bg-white/85 shadow-[0_2px_16px_-6px_rgba(99,102,241,0.16)] backdrop-blur-md transition-colors duration-200 dark:border-slate-800 dark:bg-slate-950/90">
      {/* Subtle Gen-Z Multi-Tone Aurora Accent Line */}
      <div className="h-[2.5px] w-full bg-gradient-to-r from-indigo-600 via-fuchsia-500 to-amber-400" />

      <div className="px-3 py-1.5 sm:px-5 lg:px-6 lg:py-2">
        <div className="flex items-center justify-between gap-2">
          {/* Mobile: Hamburger + BrandLogo */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={onMenuClick}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-200/80 bg-gradient-to-br from-white to-violet-50/70 text-slate-700 shadow-xs transition hover:border-violet-300 hover:text-violet-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Menu size={19} />
            </button>

            <div>
              <BrandLogo size="sm" />
            </div>
          </div>

          {/* Desktop: Bold Quick Nav Links right in front of Profile */}
          <nav
            aria-label="Primary Top Navigation"
            className="hidden items-center gap-1 rounded-2xl border border-violet-100/90 bg-gradient-to-r from-slate-50/90 via-violet-50/50 to-fuchsia-50/40 p-1 shadow-2xs lg:flex dark:border-slate-800 dark:bg-slate-900/70"
          >
            {TOPBAR_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-extrabold tracking-tight transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-sm shadow-violet-500/25"
                        : "text-slate-700 hover:bg-white hover:text-violet-700 hover:shadow-2xs dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-violet-300"
                    }`
                  }
                >
                  <Icon size={15} strokeWidth={2.3} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Notification Bell + Avatar-Only Profile */}
          <div className="flex items-center gap-2">
            <NotificationBell />

            <button
              type="button"
              onClick={() => navigate("/student/profile")}
              title={`View Profile (${fullName})`}
              aria-label="Open student profile"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 via-fuchsia-500 to-amber-400 p-[2px] shadow-xs transition hover:scale-105 hover:shadow-md hover:shadow-violet-500/25"
            >
              <span className="flex items-center justify-center rounded-full bg-white p-[1px] dark:bg-slate-950">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-xs font-extrabold text-white">
                    {initials}
                  </span>
                )}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile: Bold Quick Nav Strip inside Topbar (replaces old bottom bar) */}
        <nav
          aria-label="Mobile Top Navigation"
          className="mt-1.5 grid grid-cols-5 gap-1 rounded-xl border border-violet-100/90 bg-gradient-to-r from-slate-50/90 via-violet-50/60 to-fuchsia-50/40 p-1 lg:hidden dark:border-slate-800 dark:bg-slate-900/70"
        >
          {TOPBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[11px] font-extrabold tracking-tight transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-xs"
                      : "text-slate-700 hover:bg-white hover:text-violet-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`
                }
              >
                <Icon size={13} strokeWidth={2.4} className="hidden shrink-0 sm:inline-block" />
                <span className="truncate">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export default StudentTopbar;
