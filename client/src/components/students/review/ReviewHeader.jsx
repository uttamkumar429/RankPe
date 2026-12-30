import PropTypes from "prop-types";

import {
  BookOpen,
  CalendarDays,
  Clock3,
  Trophy,
  CheckCircle2,
  XCircle,
  CircleDashed,
  MinusCircle,
  ListChecks,
} from "lucide-react";

function ReviewHeader({ review }) {
  const {
    examTitle,
    subject,
    obtainedMarks,
    negativeMarksDeducted,
    totalMarks,
    percentage,
    status,
    submittedAt,
    timeTaken,
    questions = [],
  } = review;

  // ======================================
  // QUESTION STATISTICS
  // ======================================

  const totalQuestions = questions.length;

  const correctAnswers = questions.filter(
    (question) => question.isCorrect === true
  ).length;

  const wrongAnswers = questions.filter(
    (question) =>
      question.selectedAnswer &&
      question.isCorrect === false
  ).length;

  const skippedAnswers = questions.filter(
    (question) => !question.selectedAnswer
  ).length;

  const totalNegativeMarks = Number(
    (
      negativeMarksDeducted ??
      questions.reduce(
        (sum, q) => sum + Number(q.negativeMarksAwarded || 0),
        0
      )
    ).toFixed(2)
  );

  const isPassed = status?.toLowerCase() === "pass";

  const formatTime = (seconds = 0) => {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const hrs = Math.floor(safeSeconds / 3600);
    const mins = Math.floor((safeSeconds % 3600) / 60);
    const secs = safeSeconds % 60;

    if (hrs > 0) {
      return `${hrs}h ${mins}m ${secs}s`;
    }
    return `${mins}m ${secs}s`;
  };

  const formattedSubmittedAt = submittedAt
    ? new Date(submittedAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

  const formattedObtained = Number.isFinite(Number(obtainedMarks))
    ? Number(Number(obtainedMarks).toFixed(2))
    : 0;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
      {/* ======================================
          COMPACT DASHBOARD-MATCHED TOP BAR
      ====================================== */}
      <div className="bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#0891B2] px-4 py-2.5 text-white sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Title + Inline Meta */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="inline-flex items-center rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-100">
                Exam Review
              </span>
              <h1 className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
                {examTitle}
              </h1>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-[11px] text-cyan-100/90 sm:text-xs">
              {subject && (
                <span className="inline-flex items-center gap-1">
                  <BookOpen size={13} className="shrink-0 opacity-85" />
                  <span className="truncate">{subject}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={13} className="shrink-0 opacity-85" />
                <span>{formattedSubmittedAt}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock3 size={13} className="shrink-0 opacity-85" />
                <span>{formatTime(timeTaken)}</span>
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-white/95">
                <ListChecks size={13} className="shrink-0 opacity-85" />
                <span>{totalQuestions} Qs</span>
              </span>
            </div>
          </div>

          {/* Compact Result Pill */}
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold tracking-wider shadow-sm ${
              isPassed
                ? "bg-emerald-500 text-white"
                : "bg-rose-500 text-white"
            }`}
          >
            <Trophy size={14} className="shrink-0" />
            <span>{isPassed ? "PASS" : "FAIL"}</span>
          </div>
        </div>
      </div>

      {/* ======================================
          COMPACT SINGLE-ROW METRICS STRIP
      ====================================== */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-50/70 p-2 sm:grid-cols-6 sm:gap-2 sm:px-3 sm:py-2">
        <StatPill
          title="Score"
          value={`${formattedObtained}/${totalMarks}`}
          valueClass="text-slate-900"
        />

        <StatPill
          title="Percentage"
          value={`${Number(percentage ?? 0).toFixed(2)}%`}
          valueClass="text-[#0E4B68]"
        />

        <StatPill
          title="Correct"
          value={correctAnswers}
          valueClass="text-emerald-600"
          icon={<CheckCircle2 className="text-emerald-600" size={13} />}
        />

        <StatPill
          title="Wrong"
          value={wrongAnswers}
          valueClass="text-rose-600"
          icon={<XCircle className="text-rose-600" size={13} />}
        />

        <StatPill
          title="Skipped"
          value={skippedAnswers}
          valueClass="text-slate-600"
          icon={<CircleDashed className="text-slate-400" size={13} />}
        />

        <StatPill
          title="Negative"
          value={totalNegativeMarks > 0 ? `-${totalNegativeMarks}` : "0"}
          valueClass="text-amber-600"
          icon={<MinusCircle className="text-amber-500" size={13} />}
        />
      </div>
    </section>
  );
}

// ======================================
// COMPACT STAT PILL
// ======================================

function StatPill({ title, value, icon, valueClass = "text-slate-900" }) {
  return (
    <div className="flex flex-col justify-between rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
      <div className="flex items-center justify-between gap-1">
        <span className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          {title}
        </span>
        {icon}
      </div>
      <p
        className={`mt-0.5 whitespace-nowrap text-sm font-bold tabular-nums leading-tight sm:text-base ${valueClass}`}
      >
        {value}
      </p>
    </div>
  );
}

// ======================================
// PROP TYPES
// ======================================

StatPill.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  icon: PropTypes.node,
  valueClass: PropTypes.string,
};

ReviewHeader.propTypes = {
  review: PropTypes.shape({
    examTitle: PropTypes.string.isRequired,
    subject: PropTypes.string,
    obtainedMarks: PropTypes.number.isRequired,
    negativeMarksDeducted: PropTypes.number,
    totalMarks: PropTypes.number.isRequired,
    percentage: PropTypes.number.isRequired,
    status: PropTypes.string.isRequired,
    submittedAt: PropTypes.string,
    timeTaken: PropTypes.number,
    questions: PropTypes.array.isRequired,
  }).isRequired,
};

export default ReviewHeader;
