import { useState } from "react";
import { Flame, Check, Target, Zap, ArrowRight, Trophy } from "lucide-react";

const GOAL_STORAGE_KEY = "rankpe_weekly_goal_v1";
const GOAL_OPTIONS = [3, 5, 7];

const readSavedGoal = () => {
  try {
    const val = Number(window.localStorage.getItem(GOAL_STORAGE_KEY));
    return GOAL_OPTIONS.includes(val) ? val : 5;
  } catch {
    return 5;
  }
};

function HabitStreakCard({ habitTracker, onStartPractice }) {
  const [weeklyGoal, setWeeklyGoal] = useState(readSavedGoal);

  if (!habitTracker) return null;

  const currentStreak = Number(habitTracker.currentStreak || 0);
  const bestStreak = Number(habitTracker.bestStreak || 0);
  const practicedToday = Boolean(habitTracker.practicedToday);
  const testsThisWeek = Number(habitTracker.testsThisWeek || 0);
  const weeklyXp = Number(habitTracker.weeklyXp || 0);
  const last7Days = Array.isArray(habitTracker.last7Days)
    ? habitTracker.last7Days
    : [];

  const goalPct = Math.min(100, Math.round((testsThisWeek / Math.max(weeklyGoal, 1)) * 100));
  const goalReached = testsThisWeek >= weeklyGoal;

  const handleSelectGoal = (val) => {
    setWeeklyGoal(val);
    try {
      window.localStorage.setItem(GOAL_STORAGE_KEY, String(val));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-700 dark:bg-slate-800">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-center">
        {/* Left: Streak Status */}
        <div className="lg:col-span-4 flex items-start gap-3">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
              practicedToday
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                : currentStreak > 0
                ? "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300"
                : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
            }`}
          >
            <Flame size={24} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {currentStreak > 0
                  ? `${currentStreak}-Day Streak`
                  : "Start Your Streak"}
              </h2>
              {bestStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  <Trophy size={11} className="text-amber-500" />
                  Best {bestStreak}d
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
              {practicedToday ? (
                <span className="text-emerald-700 font-semibold dark:text-emerald-400">
                  Today&apos;s streak is safe ✓ Keep going!
                </span>
              ) : currentStreak > 0 ? (
                <span className="text-amber-700 font-semibold dark:text-amber-300">
                  Aaj 1 test dekar apna {currentStreak}-day streak bachayein!
                </span>
              ) : (
                "Roz sirf 1 test dene se exam accuracy aur speed dono badhti hai."
              )}
            </p>
          </div>
        </div>

        {/* Center: Last 7 Days Visual Strip */}
        <div className="lg:col-span-4">
          <div className="flex items-center justify-between gap-1.5 rounded-xl bg-slate-50 px-3 py-2.5 border border-slate-100 dark:bg-slate-900/50 dark:border-slate-700">
            {last7Days.map((day) => (
              <div
                key={day.dateKey}
                title={`${day.label}: ${day.testsCount || 0} test(s)`}
                className="flex flex-col items-center gap-1"
              >
                <span
                  className={`text-[10px] font-bold uppercase ${
                    day.isToday
                      ? "text-[#0E4B68] dark:text-cyan-300"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {day.label}
                </span>
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${
                    day.practiced
                      ? "bg-emerald-500 text-white shadow-xs"
                      : day.isToday
                      ? "border-2 border-dashed border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                      : "bg-slate-200/80 text-slate-400 dark:bg-slate-700 dark:text-slate-500"
                  }`}
                >
                  {day.practiced ? <Check size={14} strokeWidth={3} /> : day.isToday ? "•" : ""}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Weekly Goal Progress + XP + Quick CTA */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <Target size={14} className="text-[#0891B2]" />
              <span>
                Weekly Goal: {testsThisWeek}/{weeklyGoal} Tests
              </span>
            </div>
            <div className="flex items-center gap-1">
              {GOAL_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectGoal(opt)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition ${
                    weeklyGoal === opt
                      ? "bg-[#0E4B68] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden dark:bg-slate-700">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                goalReached
                  ? "bg-emerald-500"
                  : "bg-gradient-to-r from-[#0E4B68] to-[#06B6D4]"
              }`}
              style={{ width: `${goalPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <Zap size={13} />
              {weeklyXp} Weekly XP
              {goalReached ? " • Goal Hit! 🎉" : ""}
            </span>

            {!practicedToday && onStartPractice && (
              <button
                type="button"
                onClick={onStartPractice}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0E4B68] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0B162C] transition"
              >
                Practice Today
                <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HabitStreakCard;
