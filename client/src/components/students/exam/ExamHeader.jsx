import {
  LayoutGrid,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ShieldCheck,
  Gauge,
  PauseCircle,
} from "lucide-react";
import CountdownTimer from "./CountdownTimer";

const ExamHeader = ({
  title,
  subject,
  remainingTime,
  onTimeUp,
  answeredQuestions = 0,
  totalQuestions = 0,
  onOpenPalette,
  warningCount = 0,
  maxWarnings = 3,
  isFullscreen = false,
  onToggleFullscreen,
  paceInfo = null,
  onPauseExam,
  pausing = false,
}) => {
  return (
    <header className="sticky top-0 z-30 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur sm:px-4 sm:py-2">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Compact Exam Title & Subject */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <h1 className="truncate text-sm font-bold text-slate-800 sm:text-base lg:text-lg">
              {title}
            </h1>

            {warningCount > 0 ? (
              <span
                title={`Tab-switch warnings: ${warningCount} of ${maxWarnings}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 ring-1 ring-red-200 sm:text-xs"
              >
                <ShieldAlert size={12} />
                <span>
                  {warningCount}/{maxWarnings}
                </span>
              </span>
            ) : (
              <span
                title="Anti-cheat protection active"
                className="hidden shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex"
              >
                <ShieldCheck size={12} />
                <span>Protected</span>
              </span>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 sm:text-xs">
            <span className="truncate">{subject}</span>
            <span className="inline-flex items-center rounded-full bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-700 lg:hidden">
              {answeredQuestions}/{totalQuestions}
            </span>
            {paceInfo && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold lg:hidden ${paceInfo.badgeClass}`}
              >
                <Gauge size={10} />
                {paceInfo.label}
              </span>
            )}
          </div>
        </div>

        {/* Center: Compact Desktop Progress + Live Pace Coach */}
        <div className="hidden items-center gap-3 lg:flex">
          <div className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
            <span className="font-medium text-slate-500">Answered:</span>
            <span>
              {answeredQuestions}/{totalQuestions}
            </span>
          </div>

          {paceInfo && (
            <div
              title={paceInfo.tooltip}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${paceInfo.badgeClass}`}
            >
              <Gauge size={13} />
              <span>{paceInfo.label}</span>
            </div>
          )}
        </div>

        {/* Right: Compact Timer + Pause + Fullscreen + Mobile Palette */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <CountdownTimer
            remainingTime={remainingTime}
            onTimeUp={onTimeUp}
          />

          {onPauseExam && (
            <button
              type="button"
              onClick={onPauseExam}
              disabled={pausing}
              title="Pause exam and resume later from this exact question & time"
              className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60 sm:h-9 sm:px-2.5"
            >
              <PauseCircle size={15} />
              <span className="hidden sm:inline">
                {pausing ? "Saving..." : "Pause"}
              </span>
            </button>
          )}

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="hidden h-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-2 text-slate-700 transition hover:bg-slate-100 sm:inline-flex sm:h-9"
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          )}

          {onOpenPalette && (
            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="Open question palette"
              className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:h-9 lg:hidden"
            >
              <LayoutGrid size={15} />
              <span className="hidden sm:inline">Palette</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default ExamHeader;
