import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { toast } from "sonner";
import promoService from "../services/promoService"; // RANKPE_PHASE2_1_REF_SYNC
import StudentSidebar from "../components/students/StudentSidebar";
import StudentTopbar from "../components/students/StudentTopbar";

function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const location = useLocation();

  // Hide navigation chrome during an active CBT exam attempt for a distraction-free experience
  const isActiveExamRoute =
    /^\/student\/exam\/[^/]+$/.test(location.pathname) &&
    location.pathname !== "/student/exam/instructions";

  // Auto-link any ?ref= code captured before signup/login (runs silently once)
  useEffect(() => {
    let active = true;
    promoService.syncPendingReferralIfLoggedIn().then((result) => {
      if (active && result?.applied && result?.message) {
        toast.success(result.message);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Listen for focus-mode toggle from Chapter Tests / interactive quizzes so sidebar auto-hides during active test solving
  useEffect(() => {
    const handleFocusMode = (event) => {
      setFocusMode(Boolean(event?.detail));
    };
    window.addEventListener("rankpe:focus-mode", handleFocusMode);
    return () => {
      window.removeEventListener("rankpe:focus-mode", handleFocusMode);
    };
  }, []);

  // Close mobile drawer on route change; keep focusMode intact on active PYQ/Chapter test routes
  useEffect(() => {
    setSidebarOpen(false);
    const isPyqAttempt =
      /^\/student\/pyq\/[^/]+$/.test(location.pathname) &&
      !location.search.includes("mode=analysis") &&
      !location.search.includes("mode=solution");
    if (!isPyqAttempt) {
      setFocusMode(false);
    }
  }, [location.pathname, location.search]);

  // Keep a single consistent DOM tree so toggling focusMode NEVER unmounts <Outlet />
  const hideChrome = isActiveExamRoute || focusMode;

  return (
    <div
      className={
        hideChrome
          ? "min-h-screen bg-[#F6F7F4] transition-colors duration-200 dark:bg-[#111827]"
          : "flex h-screen overflow-hidden bg-[#F6F7F4] transition-colors duration-200 dark:bg-[#111827]"
      }
    >
      {/* SIDEBAR (Drawer on mobile, Sticky on desktop) */}
      {!hideChrome && (
        <StudentSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <div
        className={
          hideChrome
            ? "flex min-h-screen min-w-0 flex-1 flex-col"
            : "flex min-w-0 flex-1 flex-col overflow-hidden"
        }
      >
        {!hideChrome && (
          <StudentTopbar onMenuClick={() => setSidebarOpen(true)} />
        )}

        <main
          className={
            hideChrome
              ? focusMode && !isActiveExamRoute
                ? "mx-auto w-full max-w-7xl flex-1 px-3 py-3 sm:px-5 sm:py-4"
                : "flex-1"
              : "flex-1 overflow-y-auto p-3 pb-8 transition-colors duration-200 sm:p-5 sm:pb-8 lg:p-6 lg:pb-8"
          }
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default StudentLayout;
