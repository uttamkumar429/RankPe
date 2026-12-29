import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Menu,
  LayoutDashboard,
  BookOpen,
  FileText,
  History,
  Trophy,
  Target,
  ChevronDown,
  Check,
  Settings2,
} from "lucide-react";

import BrandLogo from "../common/BrandLogo";
import NotificationBell from "./notifications/NotificationBell";
import {
  fetchProfile,
  updateProfile,
} from "../../redux/studentProfile/profileThunk";
import { fetchAvailableExams } from "../../redux/studentExam/examThunk";
import {
  GOAL_HUB_OPTIONS,
  resolveGoalHub,
} from "../../constants/examPreferences";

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

  const [goalOpen, setGoalOpen] = useState(false);
  const [switchingGoal, setSwitchingGoal] = useState(false);
  const goalMenuRef = useRef(null);

  useEffect(() => {
    if (!profile) {
      dispatch(fetchProfile());
    }
  }, [dispatch, profile]);

  useEffect(() => {
    if (!goalOpen) return undefined;
    const handleOutside = (e) => {
      if (goalMenuRef.current && !goalMenuRef.current.contains(e.target)) {
        setGoalOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [goalOpen]);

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

  const rawPreferredExam = profile?.preferredExam || "";
  const activeGoalHub = resolveGoalHub(rawPreferredExam);
  const activeGoalMeta = GOAL_HUB_OPTIONS.find(
    (g) => g.value.toLowerCase() === activeGoalHub.toLowerCase()
  );
  const activeGoalLabel =
    activeGoalMeta?.shortLabel || activeGoalHub || "Select Goal";

  const handleSelectGoal = async (goalValue) => {
    if (!goalValue || switchingGoal) return;
    if (goalValue.toLowerCase() === activeGoalHub.toLowerCase() && rawPreferredExam) {
      setGoalOpen(false);
      return;
    }

    try {
      setSwitchingGoal(true);
      await dispatch(updateProfile({ preferredExam: goalValue })).unwrap();
      await dispatch(fetchProfile());
      dispatch(fetchAvailableExams());
      window.dispatchEvent(
        new CustomEvent("rankpe:exam-changed", { detail: goalValue })
      );
      toast.success(`Switched exam goal to ${goalValue}`);
      setGoalOpen(false);
    } catch (err) {
      toast.error(err || "Could not switch exam goal.");
    } finally {
      setSwitchingGoal(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-cyan-500/20 bg-[#0F172A]/95 text-white shadow-[0_4px_20px_-6px_rgba(14,116,144,0.32)] backdrop-blur-md transition-colors duration-200">
      {/* Subtle Top Accent Line */}
      <div className="h-[2.5px] w-full bg-gradient-to-r from-cyan-400 via-teal-400 to-sky-400" />

      <div className="px-3 py-2.5 sm:px-5 lg:px-6 lg:py-2.5">
        <div className="flex items-center justify-between gap-2.5 lg:gap-4">
          {/* Mobile: Hamburger + BrandLogo */}
          <div className="flex items-center gap-2 lg:hidden">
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

          {/* Desktop: Symmetrical Quick Nav Bar */}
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
                    `flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-[14px] font-extrabold tracking-tight transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-[#0E7490] to-[#0891B2] text-white shadow-sm shadow-cyan-500/25 ring-1 ring-cyan-300/40"
                        : "text-slate-100 hover:bg-white/10 hover:text-cyan-200"
                    }`
                  }
                >
                  <Icon size={17} strokeWidth={2.4} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: 1-Click Goal Switcher + Notification Bell + Avatar Profile */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {/* 1-Click Goal Switcher */}
            <div className="relative" ref={goalMenuRef}>
              <button
                type="button"
                onClick={() => setGoalOpen((prev) => !prev)}
                disabled={switchingGoal}
                aria-expanded={goalOpen}
                aria-label="Switch target exam goal"
                className="inline-flex h-10 max-w-[145px] items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-gradient-to-r from-[#0E4B68]/80 to-[#0891B2]/70 px-2.5 text-xs font-bold text-white shadow-xs transition hover:border-cyan-300/60 hover:from-[#0E5A7A] hover:to-[#06B6D4] sm:max-w-[190px] sm:px-3"
              >
                <Target size={14} className="shrink-0 text-cyan-200" />
                <span className="truncate">
                  {switchingGoal ? "Switching..." : activeGoalLabel}
                </span>
                <ChevronDown
                  size={14}
                  className={`shrink-0 text-cyan-200 transition-transform ${
                    goalOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {goalOpen && (
                <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-cyan-500/25 bg-[#0F172A] text-white shadow-2xl shadow-slate-950/60 ring-1 ring-white/10">
                  <div className="border-b border-white/10 bg-white/5 px-3.5 py-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                      Switch Exam Goal
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-300">
                      1-click hub unlocks all related mocks, series &amp; chapters
                    </p>
                  </div>

                  <div className="max-h-80 overflow-y-auto p-1.5">
                    {GOAL_HUB_OPTIONS.map((goal) => {
                      const isActive =
                        goal.value.toLowerCase() === activeGoalHub.toLowerCase();
                      return (
                        <button
                          key={goal.value}
                          type="button"
                          onClick={() => handleSelectGoal(goal.value)}
                          className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                            isActive
                              ? "bg-gradient-to-r from-[#0E7490]/60 to-[#0891B2]/45 text-white ring-1 ring-cyan-400/40"
                              : "text-slate-100 hover:bg-white/10"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold">
                                {goal.label}
                              </span>
                              <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-cyan-200">
                                {goal.badge}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-slate-300">
                              {goal.subtitle}
                            </p>
                          </div>
                          {isActive && (
                            <Check
                              size={15}
                              className="mt-0.5 shrink-0 text-cyan-300"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-white/10 bg-white/5 p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setGoalOpen(false);
                        navigate("/student/profile");
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <Settings2 size={13} />
                      <span>All Exams &amp; Profile Settings</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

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
