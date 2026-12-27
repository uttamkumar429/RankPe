import { useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard,
  Award,
  FileCheck2,
  FileText,
  Trophy,
  History,
  CreditCard,
  Settings,
  LogOut,
  Layers,
  Newspaper,
  Medal,
  NotebookPen,
  LifeBuoy,
  X,
} from "lucide-react";

import { logout } from "../../redux/auth/authSlice";
import BrandLogo from "../common/BrandLogo";
import TelegramJoinBanner from "../common/TelegramJoinBanner";

const STUDENT_MENUS = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    path: "/student/dashboard",
  },
  {
    name: "Mock Tests",
    icon: FileCheck2,
    path: "/student/mock-tests",
  },
  {
    name: "Test Series",
    icon: Award,
    path: "/student/test-series",
  },
  {
    name: "Chapter Tests",
    icon: Layers,
    path: "/student/chapter-tests",
  },
  {
    name: "Revision Hub",
    icon: NotebookPen,
    path: "/student/mistake-notebook",
  },
  {
    name: "PYQ",
    icon: History,
    path: "/student/pyq",
  },
  {
    name: "Current Affairs",
    icon: Newspaper,
    path: "/student/current-affairs",
  },
  {
    name: "Study Material",
    icon: FileText,
    path: "/student/study-materials",
  },
  {
    name: "Results",
    icon: Trophy,
    path: "/student/results/history",
  },
  {
    name: "Leaderboard",
    icon: Medal,
    path: "/student/leaderboard",
  },
  {
    name: "RankPe Pass",
    icon: CreditCard,
    path: "/student/subscription",
  },
  {
    name: "Settings",
    icon: Settings,
    path: "/student/settings",
  },
  {
    name: "Help Centre",
    icon: LifeBuoy,
    path: "/student/help",
  },
];

function StudentSidebar({ isOpen = false, onClose }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const targetExam = useSelector((state) => state.auth?.user?.targetExam || "");

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  const handleLogout = () => {
    dispatch(logout());
    localStorage.clear();
    onClose?.();
    navigate("/", { replace: true });
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        aria-label="Student Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col border-r border-violet-100/90 bg-gradient-to-b from-white via-white to-violet-50/40 shadow-xl transition-transform duration-200 ease-out lg:static lg:h-full lg:z-auto lg:translate-x-0 lg:shadow-sm dark:border-slate-800 dark:from-slate-950 dark:via-slate-950 dark:to-indigo-950/20 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between border-b border-slate-200 p-5 lg:p-6 dark:border-slate-800">
          <BrandLogo size="sidebar" subtitle="Student Portal" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-4 flex-1 overflow-y-auto px-3 pb-4">
          {STUDENT_MENUS.map((menu) => {
            const Icon = menu.icon;

            return (
              <NavLink
                key={menu.path}
                to={menu.path}
                onClick={() => onClose?.()}
                className={({ isActive }) =>
                  `mb-1.5 flex items-center gap-3 rounded-xl px-4 py-3 font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 font-bold text-white shadow-md shadow-violet-500/25"
                      : "text-slate-700 hover:bg-violet-50/80 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-violet-400"
                  }`
                }
              >
                <Icon size={20} className="shrink-0" />
                <span className="truncate">{menu.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Telegram + Logout */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <TelegramJoinBanner targetExam={targetExam} variant="sidebar" onLinkClick={onClose} />
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <LogOut size={20} className="shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default StudentSidebar;
