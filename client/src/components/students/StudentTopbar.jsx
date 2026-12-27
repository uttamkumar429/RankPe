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
    <header className="sticky top-0 z-30 border-b border-cyan-500/20 bg-[#0B162C]/95 text-white shadow-[0_4px_20px_-6px_rgba(6,182,212,0.28)] backdrop-blur-md transition-colors duration-200">
      {/* Electric Cyan-to-Teal Top Glow Line */}
      <div className="h-[2.5px] w-full bg-gradient-to-r from-cyan-400 via-teal-400 to-sky-400" />

      <div className="px-3 py-2 sm:px-5 lg:px-6 lg:py-2">
        <div className="flex items-center justify-between gap-2">
          {/* Mobile: Hamburger + Crisp White Pill BrandLogo */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={onMenuClick}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-white/10 text-cyan-100 transition hover:border-cyan-400/50 hover:bg-white/15 hover:text-white"
            >
              <Menu size={19} />
            </button>

            <div className="flex items-center">
              <BrandLogo size="sm" theme="dark" />
            </div>
          </div>

          {/* Desktop: Bold Quick Nav Links in front of Profile */}
          <nav
            aria-label="Primary Top Navigation"
            className="hidden items-center gap-1 rounded-2xl border border-cyan-400/15 bg-white/5 p-1 lg:flex"
          >
            {TOPBAR_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-1.5 text-[13px] font-extrabold tracking-tight transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-cyan-400 to-teal-400 text-[#0B162C] shadow-sm shadow-cyan-400/30"
                        : "text-slate-200 hover:bg-white/10 hover:text-cyan-300"
                    }`
                  }
                >
                  <Icon size={15} strokeWidth={2.4} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Notification Bell + Avatar-Only Profile */}
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-white/95 text-slate-900 shadow-xs">
              <NotificationBell />
            </div>

            <button
              type="button"
              onClick={() => navigate("/student/profile")}
              title={`View Profile (${fullName})`}
              aria-label="Open student profile"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-tr from-cyan-400 via-teal-400 to-sky-400 p-[2px] shadow-sm shadow-cyan-500/30 transition hover:scale-105 hover:shadow-md hover:shadow-cyan-400/40"
            >
              <span className="flex items-center justify-center rounded-full bg-[#0B162C] p-[1px]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 text-xs font-extrabold text-[#0B162C]">
                    {initials}
                  </span>
                )}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile: Bold Quick Nav Strip inside Midnight Topbar */}
        <nav
          aria-label="Mobile Top Navigation"
          className="mt-2 grid grid-cols-5 gap-1 rounded-xl border border-cyan-400/15 bg-white/5 p-1 lg:hidden"
        >
          {TOPBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-xs font-extrabold tracking-tight transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-cyan-400 to-teal-400 text-[#0B162C] shadow-xs"
                      : "text-slate-200 hover:bg-white/10 hover:text-cyan-300"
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
