import { Trophy, TrendingUp, Crown, BarChart3 } from "lucide-react";

const round2 = (n) => {
  const num = Number(n);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
};

function RankBenchmarkStrip({
  rank,
  totalParticipants,
  percentile,
  obtainedMarks = 0,
  totalMarks = 0,
  topperScore,
  averageScore,
}) {
  if (!rank && percentile === undefined && topperScore === undefined) {
    return null;
  }

  const safeRank = Number(rank || 1);
  const safeParticipants = Math.max(Number(totalParticipants || 1), 1);
  const safePercentile = round2(percentile ?? 100);
  const topPercent = Math.max(1, Math.ceil(100 - safePercentile));

  const safeObtained = round2(obtainedMarks);
  const safeTotal = round2(totalMarks);
  const safeTopper = round2(topperScore ?? safeObtained);
  const safeAvg = round2(averageScore ?? safeObtained);

  const gapFromTopper = round2(Math.max(0, safeTopper - safeObtained));
  const diffFromAvg = round2(safeObtained - safeAvg);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Rank */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Your Rank
          </span>
          <Trophy className="w-4 h-4 text-amber-500" />
        </div>
        <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          #{safeRank}
          <span className="text-sm font-medium text-slate-400">
            {" "}
            / {safeParticipants}
          </span>
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {safeRank === 1
            ? "You topped this test!"
            : `Among ${safeParticipants} students`}
        </p>
      </div>

      {/* 2. Percentile */}
      <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/70 to-white p-4 shadow-sm dark:border-cyan-900/50 dark:from-slate-900 dark:to-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#0E4B68] dark:text-cyan-300">
            Percentile
          </span>
          <TrendingUp className="w-4 h-4 text-[#0891B2]" />
        </div>
        <p className="mt-2 text-2xl font-extrabold text-[#0B162C] dark:text-white">
          {safePercentile}%
        </p>
        <p className="mt-1 text-xs font-medium text-[#0E4B68] dark:text-cyan-300">
          Top {topPercent}% performers
        </p>
      </div>

      {/* 3. Topper Score */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Topper Score
          </span>
          <Crown className="w-4 h-4 text-indigo-500" />
        </div>
        <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          {safeTopper}
          {safeTotal > 0 && (
            <span className="text-sm font-medium text-slate-400">
              {" "}
              / {safeTotal}
            </span>
          )}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {gapFromTopper === 0
            ? "Matched Topper Score"
            : `-${gapFromTopper} marks behind topper`}
        </p>
      </div>

      {/* 4. Average Score */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Avg Score
          </span>
          <BarChart3 className="w-4 h-4 text-emerald-600" />
        </div>
        <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          {safeAvg}
          {safeTotal > 0 && (
            <span className="text-sm font-medium text-slate-400">
              {" "}
              / {safeTotal}
            </span>
          )}
        </p>
        <p
          className={`mt-1 text-xs font-semibold ${
            diffFromAvg >= 0
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {diffFromAvg >= 0
            ? `+${diffFromAvg} above average`
            : `${diffFromAvg} below average`}
        </p>
      </div>
    </div>
  );
}

export default RankBenchmarkStrip;
