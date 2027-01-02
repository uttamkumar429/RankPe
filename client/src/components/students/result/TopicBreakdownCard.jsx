import { Target, AlertTriangle, ArrowRight, BookOpenCheck } from "lucide-react";

const getBarColor = (accuracy) => {
  if (accuracy >= 75) return "bg-emerald-500";
  if (accuracy >= 50) return "bg-amber-500";
  return "bg-rose-500";
};

const getBadgeClass = (accuracy) => {
  if (accuracy >= 75) {
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
  }
  if (accuracy >= 50) {
    return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
  }
  return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
};

function TopicBreakdownCard({
  subjectBreakdown = [],
  weakChapters = [],
  onPracticeWeakChapters,
  onOpenMistakeNotebook,
}) {
  const subjects = Array.isArray(subjectBreakdown) ? subjectBreakdown : [];
  const weak = Array.isArray(weakChapters) ? weakChapters : [];

  if (subjects.length === 0 && weak.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-6 dark:border-slate-800 dark:bg-slate-900">
      {/* Subject-wise Accuracy Breakdown */}
      {subjects.length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-[#0891B2]" />
                Subject-wise Performance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Har subject me aapki accuracy aur question split
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {subjects.map((item) => {
              const acc = Math.max(0, Math.min(100, Number(item.accuracy || 0)));
              return (
                <div
                  key={item.subject}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {item.subject}
                    </span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-emerald-700 font-semibold dark:text-emerald-400">
                        ✓ {item.correct}
                      </span>
                      <span className="text-rose-600 font-semibold dark:text-rose-400">
                        ✗ {item.wrong}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Skip {item.skipped}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${getBadgeClass(acc)}`}
                      >
                        {acc}% Acc
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full transition-all ${getBarColor(acc)}`}
                      style={{ width: `${acc}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Weak Chapters + Direct Practice CTA */}
      {weak.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 sm:p-5 dark:border-rose-900/50 dark:bg-rose-950/20">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-rose-950 dark:text-rose-200">
                  Weak Chapters to Fix First (&lt; 60% Accuracy)
                </h3>
                <p className="text-xs text-rose-800/80 dark:text-rose-300/80 mt-0.5">
                  In chapters ki chapter-wise practice karke agle mock me 10–15 marks aasani se badhayein.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {weak.map((ch) => (
              <div
                key={`${ch.subject}-${ch.chapter}`}
                className="flex items-center justify-between gap-2 rounded-xl bg-white border border-rose-100 px-3.5 py-2.5 dark:bg-slate-900 dark:border-rose-900/40"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {ch.chapter}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {ch.subject} • {ch.correct}/{ch.total} correct ({ch.wrong} wrong)
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 shrink-0 dark:bg-rose-950/70 dark:text-rose-300">
                  {ch.accuracy}%
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {onPracticeWeakChapters && (
              <button
                type="button"
                onClick={onPracticeWeakChapters}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E4B68] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B162C] transition"
              >
                Practice Weak Chapters
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {onOpenMistakeNotebook && (
              <button
                type="button"
                onClick={onOpenMistakeNotebook}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <BookOpenCheck className="w-4 h-4 text-[#0891B2]" />
                Open Mistake Notebook
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default TopicBreakdownCard;
