import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Eraser,
  Flag,
  Globe,
  LayoutGrid,
  Medal,
  RotateCcw,
  Send,
  TrendingUp,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import pyqService from "../../services/pyqService";
import RichQuestionContent from "../../components/common/RichQuestionContent";

const formatDuration = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const formatScore = (val = 0) => {
  const num = Number(val) || 0;
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
};

function PYQViewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedMode = searchParams.get("mode"); // "solution" | "analysis" | null

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pyq, setPyq] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [mode, setMode] = useState("practice"); // practice | analysis | solution
  const [language, setLanguage] = useState("english");

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [reviewMarked, setReviewMarked] = useState(new Set());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);

  const [savedProgress, setSavedProgress] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [reviewFilter, setReviewFilter] = useState("all");
  const [reviewIdx, setReviewIdx] = useState(0);

  // Auto-hide sidebar during active PYQ Mock Test
  useEffect(() => {
    const isPracticing = mode === "practice";
    window.dispatchEvent(
      new CustomEvent("rankpe:focus-mode", { detail: isPracticing })
    );
    return () => {
      if (isPracticing) {
        window.dispatchEvent(
          new CustomEvent("rankpe:focus-mode", { detail: false })
        );
      }
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "practice") return undefined;
    const timer = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, [mode]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        if (requestedMode === "solution" || requestedMode === "analysis") {
          const revRes = await pyqService.getPYQReview(id);
          if (!active) return;
          const d = revRes.data || {};
          setPyq(d.pyq || null);
          setQuestions(d.questions || []);
          setAnswers(d.answers || {});
          setSavedProgress(d.progress || null);
          setAnalytics(d.analytics || null);
          setElapsedSec(d.progress?.timeTakenSeconds || 0);
          setMode(requestedMode);
        } else {
          const res = await pyqService.getPYQ(id);
          if (!active) return;
          const d = res.data || {};
          setPyq(d);
          setQuestions(d.questions || []);
          setAnswers({});
          setReviewMarked(new Set());
          setCurrentIdx(0);
          setElapsedSec(0);
          setMode("practice");
        }
      } catch (err) {
        toast.error(err?.response?.data?.message || "Could not load PYQ mock test.");
        navigate("/student/pyq", { replace: true });
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, requestedMode, navigate]);

  const isHi = language === "hindi";

  const handleReattempt = () => {
    setAnswers({});
    setReviewMarked(new Set());
    setCurrentIdx(0);
    setElapsedSec(0);
    setReviewFilter("all");
    setReviewIdx(0);
    setMode("practice");
  };

  const handleSubmit = async () => {
    if (submitting) return;
    try {
      setSubmitting(true);
      const res = await pyqService.completePYQ(id, {
        answers,
        timeTakenSeconds: elapsedSec,
      });
      const d = res.data || {};
      setSavedProgress(d.progress || null);
      setAnalytics(d.analytics || null);
      if (d.answers) setAnswers(d.answers);
      setReviewFilter("all");
      setReviewIdx(0);
      setMode("analysis");
      toast.success("PYQ mock test submitted!");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to submit test.");
    } finally {
      setSubmitting(false);
    }
  };

  const reviewItems = useMemo(() => {
    return questions.map((q, idx) => {
      const qid = String(q._id);
      const chosen = answers[qid] || "";
      const correctAns = String(q.correctAnswer || "").toUpperCase();
      let status = "skipped";
      if (chosen) status = chosen === correctAns ? "correct" : "wrong";
      return { ...q, index: idx, chosen, correctAnswer: correctAns, status };
    });
  }, [questions, answers]);

  const filteredReview = useMemo(() => {
    if (reviewFilter === "all") return reviewItems;
    return reviewItems.filter((item) => item.status === reviewFilter);
  }, [reviewItems, reviewFilter]);

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-600 border-t-transparent" />
      </div>
    );
  }

  if (!pyq || questions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-semibold text-slate-600">
          No questions available in this PYQ mock test yet.
        </p>
        <button
          type="button"
          onClick={() => navigate("/student/pyq")}
          className="mt-4 rounded-xl bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] px-4 py-2 text-xs font-bold text-white"
        >
          Back to PYQs
        </button>
      </div>
    );
  }

  // ================= ANALYSIS VIEW =================
  if (mode === "analysis") {
    const p = savedProgress || {};
    const an = analytics || {
      rank: 1,
      totalParticipants: 1,
      averageScore: p.netScore || 0,
      percentile: 100,
      leaderboard: [],
    };
    const leaderboard = an.leaderboard || [];

    return (
      <div className="space-y-5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] p-5 text-white shadow-lg sm:p-6">
          <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <button
                type="button"
                onClick={() => navigate("/student/pyq")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1 text-xs font-bold hover:bg-white/25"
              >
                <ArrowLeft size={13} />
                All PYQs
              </button>
              <h1 className="mt-2.5 text-xl font-extrabold sm:text-2xl">
                {pyq.paperName} — Performance Analysis
              </h1>
              <p className="mt-1 text-xs text-cyan-100">
                {pyq.examName}{pyq.tier ? ` (${pyq.tier})` : ""} • {pyq.year} • Rank #{an.rank} of {an.totalParticipants}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setReviewIdx(0);
                  setMode("solution");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0E4B68] shadow-xs hover:bg-cyan-50"
              >
                <BookOpenCheck size={14} />
                Solutions &amp; Palette
              </button>
              <button
                type="button"
                onClick={handleReattempt}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-amber-600"
              >
                <RotateCcw size={14} />
                Re-Attempt
              </button>
            </div>
          </div>
        </div>

        {/* 5 Core KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-slate-500">Attempted</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {p.attempted ?? 0}/{p.totalQuestions ?? questions.length}
            </p>
          </div>
          <div className="rounded-2xl border border-cyan-200 bg-cyan-50/60 p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-[#0E4B68]">Average Score</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B162C]">
              {formatScore(an.averageScore)}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-emerald-700">Percentile</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-800">
              {an.percentile}%
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-amber-800">Performance</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-900">
              {p.scorePercent ?? 0}%
            </p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-rose-700">Negative Marks</p>
            <p className="mt-1 text-2xl font-extrabold text-rose-800">
              -{formatScore(p.negativeDeduction || 0)}
            </p>
          </div>
        </div>

        {/* Score Breakdown + Leaderboard */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <TrendingUp size={18} className="text-cyan-600" />
              Score Summary
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-xs font-semibold text-slate-500">Net Score</span>
                <p className="text-lg font-extrabold text-slate-900">
                  {formatScore(p.netScore)}/{formatScore(p.maxMarks)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-xs font-semibold text-slate-500">Time Taken</span>
                <p className="text-lg font-extrabold text-slate-900">
                  {formatDuration(p.timeTakenSeconds || 0)}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3">
                <span className="text-xs font-semibold text-emerald-700">Correct</span>
                <p className="text-lg font-extrabold text-emerald-800">{p.correct ?? 0}</p>
              </div>
              <div className="rounded-xl bg-red-50 p-3">
                <span className="text-xs font-semibold text-red-700">Wrong / Skipped</span>
                <p className="text-lg font-extrabold text-red-800">
                  {p.wrong ?? 0} / {p.skipped ?? 0}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Trophy size={18} className="text-amber-500" />
              Live Leaderboard
            </h2>
            <div className="mt-3 max-h-60 space-y-2 overflow-y-auto">
              {leaderboard.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  You are the first student to attempt this PYQ mock!
                </p>
              ) : (
                leaderboard.map((row) => (
                  <div
                    key={row.studentId}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                      row.isCurrentUser
                        ? "border border-cyan-400 bg-cyan-50 text-[#0B162C]"
                        : "bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[11px] font-extrabold shadow-xs">
                        {row.rank <= 3 ? (
                          <Medal size={13} className="text-amber-500" />
                        ) : (
                          row.rank
                        )}
                      </span>
                      <span>
                        {row.name} {row.isCurrentUser ? "(You)" : ""}
                      </span>
                    </div>
                    <span>
                      {formatScore(row.netScore)}/{formatScore(row.maxMarks)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= SOLUTION VIEW =================
  if (mode === "solution") {
    const activeItem = filteredReview[reviewIdx] || filteredReview[0] || reviewItems[0];
    const p = savedProgress || {};
    const an = analytics || { rank: 1, totalParticipants: 1, leaderboard: [] };
    const qText = isHi && activeItem?.questionHindi ? activeItem.questionHindi : activeItem?.question;
    const expText = isHi && activeItem?.explanationHindi ? activeItem.explanationHindi : activeItem?.explanation;
    const opts = activeItem
      ? [
          { key: "A", text: isHi && activeItem.optionAHindi ? activeItem.optionAHindi : activeItem.optionA },
          { key: "B", text: isHi && activeItem.optionBHindi ? activeItem.optionBHindi : activeItem.optionB },
          { key: "C", text: isHi && activeItem.optionCHindi ? activeItem.optionCHindi : activeItem.optionC },
          { key: "D", text: isHi && activeItem.optionDHindi ? activeItem.optionDHindi : activeItem.optionD },
        ]
      : [];

    return (
      <div className="space-y-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] px-5 py-4 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-extrabold sm:text-xl">
                  {pyq.paperName} — Solutions
                </h1>
                <p className="text-xs text-cyan-100">
                  Score: {formatScore(p.netScore)}/{formatScore(p.maxMarks)} • Rank #{an.rank}/{an.totalParticipants}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage((l) => (l === "english" ? "hindi" : "english"))}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25"
                >
                  <Globe size={13} />
                  {isHi ? "English" : "हिंदी"}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("analysis")}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0E4B68]"
                >
                  <BarChart3 size={13} />
                  Analysis
                </button>
                <button
                  type="button"
                  onClick={handleReattempt}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <RotateCcw size={13} />
                  Re-Attempt
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
            {[
              { id: "all", label: `All (${reviewItems.length})` },
              { id: "correct", label: `Correct (${p.correct ?? 0})` },
              { id: "wrong", label: `Wrong (${p.wrong ?? 0})` },
              { id: "skipped", label: `Skipped (${p.skipped ?? 0})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setReviewFilter(f.id);
                  setReviewIdx(0);
                }}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  reviewFilter === f.id
                    ? "bg-gradient-to-r from-[#0B162C] to-[#0891B2] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Question & Explanation */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-8">
            {activeItem ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-cyan-50 px-2.5 py-1 text-xs font-bold text-[#0E4B68]">
                    Question {activeItem.index + 1} of {questions.length}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      activeItem.status === "correct"
                        ? "bg-emerald-100 text-emerald-700"
                        : activeItem.status === "wrong"
                        ? "bg-red-100 text-red-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {activeItem.status.toUpperCase()}
                  </span>
                </div>

                {activeItem.askedInTag && (
                  <div className="mt-3">
                    <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                      Asked in: {activeItem.askedInTag}
                    </span>
                  </div>
                )}

                <div className="mt-3 text-base font-semibold leading-relaxed text-slate-900">
                  <RichQuestionContent content={qText} />
                </div>

                <div className="mt-4 space-y-2.5">
                  {opts.map((opt) => {
                    const isCorrectOpt = opt.key === activeItem.correctAnswer;
                    const isWrongPick = activeItem.chosen === opt.key && !isCorrectOpt;
                    return (
                      <div
                        key={opt.key}
                        className={`flex items-start gap-3 rounded-xl border-2 px-4 py-3 text-sm ${
                          isCorrectOpt
                            ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-950"
                            : isWrongPick
                            ? "border-red-500 bg-red-50 font-semibold text-red-950"
                            : "border-slate-200 bg-slate-50/70 text-slate-700"
                        }`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-bold ring-1 ring-slate-200">
                          {opt.key}
                        </span>
                        <div className="min-w-0 flex-1 pt-0.5">
                          <RichQuestionContent content={opt.text} />
                        </div>
                        {isCorrectOpt && (
                          <CheckCircle2 size={16} className="mt-1 shrink-0 text-emerald-600" />
                        )}
                        {isWrongPick && (
                          <XCircle size={16} className="mt-1 shrink-0 text-red-600" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50/70 p-4 text-sm text-slate-800">
                  <p className="font-bold text-[#0B162C]">
                    Correct Answer: Option {activeItem.correctAnswer}
                  </p>
                  <div className="mt-1.5 leading-relaxed text-slate-700">
                    <RichQuestionContent
                      content={expText || "Detailed solution not available."}
                    />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={reviewIdx === 0}
                    onClick={() => setReviewIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 disabled:opacity-40"
                  >
                    <ArrowLeft size={14} />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={reviewIdx >= filteredReview.length - 1}
                    onClick={() =>
                      setReviewIdx((i) => Math.min(filteredReview.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
                  >
                    Next
                    <ArrowRight size={14} />
                  </button>
                </div>
              </>
            ) : (
              <p className="py-10 text-center text-sm text-slate-500">
                No questions in this filter.
              </p>
            )}
          </div>

          {/* Right: Question Palette */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-4">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
              <LayoutGrid size={15} className="text-cyan-600" />
              Question Palette
            </h3>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {filteredReview.map((item, idx) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setReviewIdx(idx)}
                  className={`flex h-9 items-center justify-center rounded-lg text-xs font-bold transition ${
                    idx === reviewIdx ? "ring-2 ring-[#0B162C] ring-offset-1 " : ""
                  }${
                    item.status === "correct"
                      ? "bg-emerald-500 text-white"
                      : item.status === "wrong"
                      ? "bg-red-500 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {item.index + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= PRACTICE (CBT MOCK TEST) VIEW =================
  const q = questions[currentIdx];
  const qid = String(q._id);
  const chosen = answers[qid] || "";
  const isMarked = reviewMarked.has(qid);
  const questionText = isHi && q.questionHindi ? q.questionHindi : q.question;
  const options = [
    { key: "A", text: isHi && q.optionAHindi ? q.optionAHindi : q.optionA },
    { key: "B", text: isHi && q.optionBHindi ? q.optionBHindi : q.optionB },
    { key: "C", text: isHi && q.optionCHindi ? q.optionCHindi : q.optionC },
    { key: "D", text: isHi && q.optionDHindi ? q.optionDHindi : q.optionD },
  ];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="space-y-4">
      {/* Compact CBT Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#0B162C] px-4 py-3 text-white shadow-md">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/student/pyq")}
            className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
            aria-label="Exit test"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="line-clamp-1 text-sm font-extrabold sm:text-base">
              {pyq.paperName}
            </h1>
            <p className="text-[11px] text-cyan-200">
              {answeredCount}/{questions.length} Answered
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-extrabold text-cyan-300">
            <Clock size={13} />
            {formatDuration(elapsedSec)}
          </span>
          <button
            type="button"
            onClick={() => setLanguage((l) => (l === "english" ? "hindi" : "english"))}
            className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold hover:bg-white/20"
          >
            {isHi ? "EN" : "हिंदी"}
          </button>
          <button
            type="button"
            onClick={() => setMobilePaletteOpen((v) => !v)}
            className="rounded-lg bg-white/10 p-1.5 lg:hidden"
            aria-label="Toggle palette"
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-cyan-400 to-teal-400 px-3 py-1.5 text-xs font-extrabold text-[#0B162C] disabled:opacity-50"
          >
            <Send size={13} />
            {submitting ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Question Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-lg bg-cyan-50 px-2.5 py-1 text-xs font-extrabold text-[#0E4B68]">
              Q{currentIdx + 1} / {questions.length}
            </span>
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
                +{q.marks || 1}
              </span>
              {Number(q.negativeMarks) > 0 && (
                <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-700">
                  -{q.negativeMarks}
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  setReviewMarked((prev) => {
                    const next = new Set(prev);
                    if (next.has(qid)) next.delete(qid);
                    else next.add(qid);
                    return next;
                  })
                }
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold ${
                  isMarked
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <Flag size={12} />
                Review
              </button>
            </div>
          </div>

          <div className="mt-4 text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
            <RichQuestionContent content={questionText} />
          </div>

          <div className="mt-5 space-y-2.5">
            {options.map((opt) => {
              const selected = chosen === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [qid]: opt.key }))
                  }
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm transition sm:text-base ${
                    selected
                      ? "border-cyan-600 bg-cyan-50 font-semibold text-[#0B162C]"
                      : "border-slate-200 bg-white text-slate-800 hover:border-cyan-400"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ring-1 ${
                      selected
                        ? "bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] text-white ring-cyan-600"
                        : "bg-white text-slate-700 ring-slate-200"
                    }`}
                  >
                    {opt.key}
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <RichQuestionContent content={opt.text} />
                  </div>
                </button>
              );
            })}
          </div>

          {chosen && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => {
                    const next = { ...prev };
                    delete next[qid];
                    return next;
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100"
              >
                <Eraser size={13} />
                Clear
              </button>
            </div>
          )}

          <div className="mt-5 flex flex-row flex-nowrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="mr-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-40"
            >
              <ArrowLeft size={15} />
              Previous
            </button>

            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => i + 1)}
                className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] px-5 py-2 text-sm font-bold text-white"
              >
                Next
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                <Send size={15} />
                Submit Test
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <div
          className={`${
            mobilePaletteOpen ? "block" : "hidden"
          } rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:block`}
        >
          <h3 className="text-sm font-extrabold text-slate-900">Question Palette</h3>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {questions.map((item, idx) => {
              const idStr = String(item._id);
              const isAns = Boolean(answers[idStr]);
              const isRev = reviewMarked.has(idStr);
              return (
                <button
                  key={idStr}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setMobilePaletteOpen(false);
                  }}
                  className={`flex h-9 items-center justify-center rounded-lg text-xs font-bold transition ${
                    idx === currentIdx ? "ring-2 ring-[#0B162C] ring-offset-1 " : ""
                  }${
                    isRev
                      ? "bg-amber-500 text-white"
                      : isAns
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PYQViewer;
