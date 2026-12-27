import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eraser,
  Flag,
  Globe,
  Layers,
  LayoutGrid,
  Medal,
  Play,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import studentHubService from "../../services/studentHubService";
import {
  BSEB_STREAM_OPTIONS,
  getSavedBsebStream,
  isClass12Board,
  matchesBsebStream,
  saveBsebStream,
} from "../../utils/bsebStream";

const formatDuration = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const formatScore = (val = 0) => {
  const num = Number(val) || 0;
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
};

function ChapterTestsPage() {
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [preferredExam, setPreferredExam] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedStream, setSelectedStream] = useState(() => getSavedBsebStream());
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("english");

  // View modes: browse | chapter-tests | practice | solution | analysis
  const [mode, setMode] = useState("browse");
  const [activeChapter, setActiveChapter] = useState(null);
  const [activeTestNumber, setActiveTestNumber] = useState(1);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [reviewMarked, setReviewMarked] = useState(new Set());
  const [bookmarkedSet, setBookmarkedSet] = useState(new Set());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [starting, setStarting] = useState(false);
  const [loadingReview, setLoadingReview] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);

  // Solution & Analysis state
  const [analytics, setAnalytics] = useState(null);
  const [savedProgress, setSavedProgress] = useState(null);
  const [reviewFilter, setReviewFilter] = useState("all"); // all | wrong | skipped | correct
  const [reviewIdx, setReviewIdx] = useState(0);
  const [mobileReviewPaletteOpen, setMobileReviewPaletteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await studentHubService.getChapters();
        if (active) {
          setPreferredExam(res.preferredExam || "");
          setSubjects(res.subjects || []);
          setChapters(res.chapters || []);
        }
      } catch {
        toast.error("Failed to load chapter tests.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  // Auto-hide left sidebar & topbar while actively solving a Chapter Test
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

  // Stopwatch while practicing
  useEffect(() => {
    if (mode !== "practice") return undefined;
    const id = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [mode]);

  const showStreamFilter = isClass12Board(preferredExam);

  const handleStreamChange = (val) => {
    setSelectedStream(val);
    setSelectedSubject("All");
    saveBsebStream(val);
  };

  const streamSubjects = useMemo(() => {
    if (!showStreamFilter || selectedStream === "All") return subjects;
    return subjects.filter((subj) => matchesBsebStream(selectedStream, subj));
  }, [subjects, showStreamFilter, selectedStream]);

  const filteredChapters = useMemo(() => {
    return chapters.filter((item) => {
      if (
        showStreamFilter &&
        !matchesBsebStream(selectedStream, item.subject, item.chapter)
      ) {
        return false;
      }
      const matchSubject =
        selectedSubject === "All" || item.subject === selectedSubject;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.chapter.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      return matchSubject && matchSearch;
    });
  }, [chapters, selectedSubject, search, showStreamFilter, selectedStream]);

  const handleOpenChapterTests = (chapterItem) => {
    setActiveChapter(chapterItem);
    setMode("chapter-tests");
  };

  const handleStartPractice = async (chapterItem, testNum = 1) => {
    try {
      setStarting(true);
      const data = await studentHubService.getChapterQuestions({
        subject: chapterItem.subject,
        chapter: chapterItem.chapter,
        testNumber: testNum,
      });

      if (!data.questions?.length) {
        toast.info("No questions available for this test yet.");
        return;
      }

      setActiveChapter(chapterItem);
      setActiveTestNumber(data.testNumber || testNum);
      setQuestions(data.questions);
      setBookmarkedSet(new Set(data.bookmarkedIds || []));
      setAnswers({});
      setReviewMarked(new Set());
      setAnalytics(null);
      setSavedProgress(null);
      setCurrentIdx(0);
      setElapsedSec(0);
      setMobilePaletteOpen(false);
      setReviewFilter("all");
      setReviewIdx(0);
      setMode("practice");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Could not load chapter test questions. Please try again.";
      toast.error(msg);
    } finally {
      setStarting(false);
    }
  };

  // Load saved Solution or Analysis directly from MongoDB for any completed Test
  // Includes automatic fallback to chapter questions + saved card progress if review endpoint is unavailable
  const handleOpenReviewMode = async (chapterItem, testOrNum, targetMode) => {
    const testNum =
      typeof testOrNum === "object" && testOrNum !== null
        ? testOrNum.testNumber || 1
        : Number(testOrNum) || 1;
    const fallbackProgress =
      typeof testOrNum === "object" && testOrNum !== null
        ? testOrNum.progress || null
        : null;

    try {
      setLoadingReview(true);
      let data = null;

      try {
        data = await studentHubService.getChapterTestReview({
          subject: chapterItem.subject,
          chapter: chapterItem.chapter,
          testNumber: testNum,
        });
      } catch {
        // Fallback: load test questions + card progress so Solution/Analysis still open
        const qData = await studentHubService.getChapterQuestions({
          subject: chapterItem.subject,
          chapter: chapterItem.chapter,
          testNumber: testNum,
        });
        if (qData?.questions?.length) {
          const p = fallbackProgress || {};
          const net =
            typeof p.netScore === "number"
              ? p.netScore
              : Number(p.correct || 0);
          data = {
            questions: qData.questions,
            answers: {},
            bookmarkedIds: qData.bookmarkedIds || [],
            progress: fallbackProgress,
            analytics: {
              rank: 1,
              totalParticipants: 1,
              averageScore: Number(net.toFixed ? net.toFixed(2) : net),
              percentile: 100,
              leaderboard: [],
            },
          };
        }
      }

      if (!data || !data.questions?.length) {
        toast.info("No questions found for this test yet.");
        return;
      }

      setActiveChapter(chapterItem);
      setActiveTestNumber(testNum);
      setQuestions(data.questions);
      setAnswers(data.answers || {});
      setBookmarkedSet(new Set(data.bookmarkedIds || []));
      setSavedProgress(data.progress || fallbackProgress || null);
      setAnalytics(data.analytics || null);
      setElapsedSec(data.progress?.timeTakenSeconds || 0);
      setReviewFilter("all");
      setReviewIdx(0);
      setMobileReviewPaletteOpen(false);
      setMode(targetMode);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Could not load test details right now. Please try again.";
      toast.error(msg);
    } finally {
      setLoadingReview(false);
    }
  };

  // Real CBT Mock behavior: select & change answer before submitting
  const handleSelectOption = (questionId, optKey) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optKey }));
  };

  const handleClearOption = (questionId) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const handleToggleMarkReview = (questionId) => {
    setReviewMarked((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const handleToggleBookmark = async (questionId) => {
    try {
      const res = await studentHubService.toggleBookmark(questionId);
      setBookmarkedSet((prev) => {
        const next = new Set(prev);
        if (res?.bookmarked) next.add(questionId);
        else next.delete(questionId);
        return next;
      });
      toast.success(
        res?.bookmarked
          ? "Saved to your Bookmarked Questions!"
          : "Removed from Saved Questions."
      );
    } catch {
      toast.error("Could not update bookmark.");
    }
  };

  // Real exam evaluation with negative marking
  const evaluation = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let positiveMarks = 0;
    let negativeDeduction = 0;
    let maxMarks = 0;
    const wrongQuestions = [];

    const evaluatedList = questions.map((q, index) => {
      const qMarks = Number(q.marks) > 0 ? Number(q.marks) : 1;
      const qNeg = Number(q.negativeMarks) > 0 ? Number(q.negativeMarks) : 0;
      maxMarks += qMarks;

      const chosen = answers[q._id] || null;
      let status = "skipped";
      if (chosen) {
        if (chosen === q.correctAnswer) {
          status = "correct";
          correct += 1;
          positiveMarks += qMarks;
        } else {
          status = "wrong";
          wrong += 1;
          negativeDeduction += qNeg;
          wrongQuestions.push({
            questionId: q._id,
            selectedAnswer: chosen,
          });
        }
      }
      return {
        ...q,
        index,
        chosen,
        status,
        qMarks,
        qNeg,
      };
    });

    const total = questions.length;
    const attempted = correct + wrong;
    const skipped = total - attempted;
    const netScore = Number((positiveMarks - negativeDeduction).toFixed(2));
    const safeNeg = Number(negativeDeduction.toFixed(2));
    const safeMax = Number(maxMarks.toFixed(2));
    const correctPercent = total > 0 ? Math.round((correct / total) * 100) : 0;
    const wrongPercent = total > 0 ? Math.round((wrong / total) * 100) : 0;
    const skippedPercent =
      total > 0 ? Math.max(0, 100 - correctPercent - wrongPercent) : 0;
    const performancePercent =
      safeMax > 0 ? Number(((netScore / safeMax) * 100).toFixed(1)) : 0;

    return {
      total,
      attempted,
      correct,
      wrong,
      skipped,
      positiveMarks: Number(positiveMarks.toFixed(2)),
      negativeDeduction: safeNeg,
      maxMarks: safeMax,
      netScore,
      correctPercent,
      wrongPercent,
      skippedPercent,
      performancePercent,
      wrongQuestions,
      evaluatedList,
    };
  }, [questions, answers]);

  const handleFinishPractice = async () => {
    setReviewFilter(evaluation.wrong > 0 ? "wrong" : "all");
    setReviewIdx(0);
    setMobileReviewPaletteOpen(false);
    setMode("analysis");

    if (!activeChapter || questions.length === 0) return;

    try {
      const saved = await studentHubService.completeChapterTest({
        subject: activeChapter.subject,
        chapter: activeChapter.chapter,
        testNumber: activeTestNumber,
        totalQuestions: evaluation.total,
        correct: evaluation.correct,
        wrong: evaluation.wrong,
        skipped: evaluation.skipped,
        netScore: evaluation.netScore,
        maxMarks: evaluation.maxMarks,
        negativeDeduction: evaluation.negativeDeduction,
        timeTakenSeconds: elapsedSec,
        answers,
        wrongQuestions: evaluation.wrongQuestions,
      });

      if (saved?.analytics) {
        setAnalytics(saved.analytics);
      }
      if (saved?.progress) {
        setSavedProgress(saved.progress);
        const updateChapterObj = (ch) => {
          const updatedTests = (
            ch.tests || [
              {
                testNumber: 1,
                label: "Test 1",
                questionCount: ch.totalQuestions,
                progress: ch.progress,
              },
            ]
          ).map((t) =>
            t.testNumber === activeTestNumber
              ? { ...t, progress: saved.progress }
              : t
          );
          const completedTestCount = updatedTests.filter(
            (t) => t.progress?.completed
          ).length;
          return {
            ...ch,
            tests: updatedTests,
            testCount: updatedTests.length,
            completedTestCount,
            allCompleted:
              updatedTests.length > 0 &&
              completedTestCount >= updatedTests.length,
            progress: updatedTests[0]?.progress || ch.progress,
          };
        };

        setChapters((prev) =>
          prev.map((ch) =>
            ch.subject === activeChapter.subject &&
            ch.chapter === activeChapter.chapter
              ? updateChapterObj(ch)
              : ch
          )
        );
        setActiveChapter((prev) =>
          prev &&
          prev.subject === activeChapter.subject &&
          prev.chapter === activeChapter.chapter
            ? updateChapterObj(prev)
            : prev
        );
      }

      if (saved?.mistakesSavedCount > 0) {
        toast.info(
          `${saved.mistakesSavedCount} wrong question${
            saved.mistakesSavedCount > 1 ? "s" : ""
          } saved to Revision Hub (${activeChapter.subject}).`
        );
      }
    } catch {
      // Non-blocking
    }
  };

  // Filtered list for Solution Review
  const filteredReviewItems = useMemo(() => {
    if (reviewFilter === "all") return evaluation.evaluatedList;
    return evaluation.evaluatedList.filter((item) => item.status === reviewFilter);
  }, [evaluation.evaluatedList, reviewFilter]);

  const activeReviewItem =
    filteredReviewItems[reviewIdx] || filteredReviewItems[0] || null;

  // Resolve effective stats (live evaluation if answers exist, fallback to savedProgress for legacy attempts without saved answer map)
  const hasSavedAnswers = Object.keys(answers).length > 0;
  const stats = useMemo(() => {
    if (hasSavedAnswers || !savedProgress) {
      return evaluation;
    }
    const total = savedProgress.totalQuestions || evaluation.total;
    const correct = savedProgress.correct || 0;
    const wrong = savedProgress.wrong || 0;
    const skipped = savedProgress.skipped ?? Math.max(0, total - correct - wrong);
    const attempted = savedProgress.attempted ?? correct + wrong;
    const maxMarks = savedProgress.maxMarks || total;
    const netScore = savedProgress.netScore ?? correct;
    const negativeDeduction = savedProgress.negativeDeduction || 0;
    const correctPercent = savedProgress.correctPercent ?? (total > 0 ? Math.round((correct / total) * 100) : 0);
    const wrongPercent = savedProgress.wrongPercent ?? (total > 0 ? Math.round((wrong / total) * 100) : 0);
    const skippedPercent = Math.max(0, 100 - correctPercent - wrongPercent);
    const performancePercent =
      savedProgress.scorePercent ??
      (maxMarks > 0 ? Number(((netScore / maxMarks) * 100).toFixed(1)) : 0);
    return {
      ...evaluation,
      total,
      attempted,
      correct,
      wrong,
      skipped,
      maxMarks,
      netScore,
      negativeDeduction,
      correctPercent,
      wrongPercent,
      skippedPercent,
      performancePercent,
    };
  }, [hasSavedAnswers, savedProgress, evaluation]);

  // =====================================
  // ANALYSIS VIEW (Attempted, Average, Percentile, Performance %, Negative Marks)
  // =====================================
  if (mode === "analysis") {
    const avgScore = analytics?.averageScore ?? stats.netScore;
    const percentile = analytics?.percentile ?? 100;
    const rank = analytics?.rank ?? 1;
    const totalParticipants = analytics?.totalParticipants ?? 1;

    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-blue-700 px-5 py-5 text-white sm:px-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                  <BarChart3 size={24} />
                </div>
                <div>
                  <h1 className="text-xl font-bold sm:text-2xl">
                    Test {activeTestNumber} — Performance Analysis
                  </h1>
                  <p className="text-xs text-blue-100 sm:text-sm">
                    {activeChapter?.subject} • Rank #{rank} of {totalParticipants} • Time:{" "}
                    {formatDuration(elapsedSec)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReviewFilter(stats.wrong > 0 ? "wrong" : "all");
                    setReviewIdx(0);
                    setMode("solution");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-blue-700 shadow-xs transition hover:bg-blue-50"
                >
                  <BookOpenCheck size={14} />
                  Solution &amp; Leaderboard
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleStartPractice(activeChapter, activeTestNumber)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-600"
                >
                  <RotateCcw size={14} />
                  Re-Attempt
                </button>
                <button
                  type="button"
                  onClick={() => setMode("chapter-tests")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <ArrowLeft size={14} />
                  Back to Tests
                </button>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            {/* 5 Core Analysis KPIs Requested */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-center">
                <p className="text-xs font-semibold text-blue-700">
                  Questions Attempted
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-blue-950">
                  {stats.attempted}
                  <span className="text-sm font-semibold text-blue-600">
                    /{stats.total}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-blue-700">
                  Skipped: {stats.skipped}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <p className="text-xs font-semibold text-slate-600">
                  Average Score
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {formatScore(avgScore)}
                  <span className="text-sm font-semibold text-slate-500">
                    /{formatScore(stats.maxMarks)}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  Your Score: {formatScore(stats.netScore)}
                </p>
              </div>

              <div className="rounded-xl border border-purple-100 bg-purple-50/70 p-4 text-center">
                <p className="text-xs font-semibold text-purple-700">
                  Percentile
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-purple-950">
                  {percentile}%
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-purple-700">
                  Rank #{rank} / {totalParticipants}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 text-center">
                <p className="text-xs font-semibold text-emerald-700">
                  Performance %
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-emerald-950">
                  {stats.performancePercent}%
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                  {stats.correctPercent}% Correct
                </p>
              </div>

              <div className="col-span-2 rounded-xl border border-red-100 bg-red-50/70 p-4 text-center sm:col-span-1">
                <p className="text-xs font-semibold text-red-700">
                  Negative Marks
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-red-900">
                  -{formatScore(stats.negativeDeduction)}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-red-700">
                  {stats.wrong} Wrong ({stats.wrongPercent}%)
                </p>
              </div>
            </div>

            {/* Visual Performance Progress Bar */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp size={14} className="text-blue-600" />
                  Accuracy &amp; Negative Marking Breakdown
                </span>
                <span>
                  <span className="text-emerald-700">
                    {stats.correctPercent}% Correct
                  </span>{" "}
                  •{" "}
                  <span className="text-red-600">
                    {stats.wrongPercent}% Wrong
                  </span>{" "}
                  •{" "}
                  <span className="text-slate-500">
                    {stats.skippedPercent}% Skipped
                  </span>
                </span>
              </div>
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  style={{ width: `${stats.correctPercent}%` }}
                  className="bg-emerald-500 transition-all duration-300"
                />
                <div
                  style={{ width: `${stats.wrongPercent}%` }}
                  className="bg-red-500 transition-all duration-300"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Net Score:{" "}
                  <strong className="text-slate-900">
                    {formatScore(stats.netScore)} / {formatScore(stats.maxMarks)}
                  </strong>
                </span>
                <span>
                  Class Average:{" "}
                  <strong className="text-slate-900">
                    {formatScore(avgScore)} / {formatScore(stats.maxMarks)}
                  </strong>
                </span>
                <span>
                  Status:{" "}
                  <strong
                    className={
                      stats.netScore >= avgScore
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }
                  >
                    {stats.netScore >= avgScore
                      ? "Above Average"
                      : "Needs Practice"}
                  </strong>
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setReviewFilter(stats.wrong > 0 ? "wrong" : "all");
                  setReviewIdx(0);
                  setMode("solution");
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700"
              >
                <BookOpenCheck size={16} />
                Open Solution, Question Palette &amp; Leaderboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =====================================
  // SOLUTION VIEW (Question Palette + Wrong/Skipped/Score/Negative/Total Performance + Leaderboard)
  // =====================================
  if (mode === "solution") {
    const isHi = language === "hindi";
    const rank = analytics?.rank ?? 1;
    const totalParticipants = analytics?.totalParticipants ?? 1;
    const leaderboard = analytics?.leaderboard || [];

    const reviewQText = activeReviewItem
      ? isHi && activeReviewItem.questionHindi
        ? activeReviewItem.questionHindi
        : activeReviewItem.question
      : "";
    const reviewExp = activeReviewItem
      ? isHi && activeReviewItem.explanationHindi
        ? activeReviewItem.explanationHindi
        : activeReviewItem.explanation
      : "";

    const reviewOptions = activeReviewItem
      ? [
          {
            key: "A",
            text:
              isHi && activeReviewItem.optionAHindi
                ? activeReviewItem.optionAHindi
                : activeReviewItem.optionA,
          },
          {
            key: "B",
            text:
              isHi && activeReviewItem.optionBHindi
                ? activeReviewItem.optionBHindi
                : activeReviewItem.optionB,
          },
          {
            key: "C",
            text:
              isHi && activeReviewItem.optionCHindi
                ? activeReviewItem.optionCHindi
                : activeReviewItem.optionC,
          },
          {
            key: "D",
            text:
              isHi && activeReviewItem.optionDHindi
                ? activeReviewItem.optionDHindi
                : activeReviewItem.optionD,
          },
        ]
      : [];

    const handleJumpFromPalette = (originalIndex) => {
      const idxInCurrent = filteredReviewItems.findIndex(
        (item) => item.index === originalIndex
      );
      if (idxInCurrent !== -1) {
        setReviewIdx(idxInCurrent);
      } else {
        setReviewFilter("all");
        setReviewIdx(originalIndex);
      }
      setMobileReviewPaletteOpen(false);
    };

    return (
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Solution Top Summary Strip (Score, Negative, Wrong, Skipped, Total Performance, Rank) */}
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-4 text-white sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <BookOpenCheck size={22} />
                </div>
                <div>
                  <h1 className="text-lg font-bold sm:text-xl">
                    Test {activeTestNumber} — Solutions &amp; Leaderboard
                  </h1>
                  <p className="text-xs text-blue-100">
                    {activeChapter?.subject} • Rank #{rank}/{totalParticipants} • Time:{" "}
                    {formatDuration(elapsedSec)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLanguage((prev) =>
                      prev === "english" ? "hindi" : "english"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25"
                >
                  <Globe size={14} />
                  {isHi ? "English" : "हिंदी"}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("analysis")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-xs transition hover:bg-indigo-50"
                >
                  <BarChart3 size={14} />
                  Analysis
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleStartPractice(activeChapter, activeTestNumber)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-600"
                >
                  <RotateCcw size={14} />
                  Re-Attempt
                </button>
                <button
                  type="button"
                  onClick={() => setMode("chapter-tests")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <ArrowLeft size={14} />
                  Back
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-4 sm:grid-cols-6 sm:p-5">
            <div className="rounded-xl bg-indigo-50 p-3 text-center">
              <p className="text-[11px] font-semibold text-indigo-700">Score</p>
              <p className="mt-0.5 text-lg font-extrabold text-indigo-950">
                {formatScore(stats.netScore)}/{formatScore(stats.maxMarks)}
              </p>
            </div>
            <div className="rounded-xl bg-red-50 p-3 text-center">
              <p className="text-[11px] font-semibold text-red-700">Negative</p>
              <p className="mt-0.5 text-lg font-extrabold text-red-900">
                -{formatScore(stats.negativeDeduction)}
              </p>
            </div>
            <div className="rounded-xl bg-rose-50 p-3 text-center">
              <p className="text-[11px] font-semibold text-rose-700">Wrong</p>
              <p className="mt-0.5 text-lg font-extrabold text-rose-900">
                {stats.wrong}
              </p>
            </div>
            <div className="rounded-xl bg-slate-100 p-3 text-center">
              <p className="text-[11px] font-semibold text-slate-600">Skipped</p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                {stats.skipped}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-center">
              <p className="text-[11px] font-semibold text-emerald-700">Performance</p>
              <p className="mt-0.5 text-lg font-extrabold text-emerald-900">
                {stats.performancePercent}%
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-center">
              <p className="text-[11px] font-semibold text-amber-800">Rank</p>
              <p className="mt-0.5 text-lg font-extrabold text-amber-950">
                #{rank}/{totalParticipants}
              </p>
            </div>
          </div>
        </div>

        {/* Filter Bar + Mobile Question Palette Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow-xs ring-1 ring-slate-200">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: `All (${evaluation.total})` },
              { id: "wrong", label: `Wrong (${evaluation.wrong})` },
              { id: "skipped", label: `Skipped (${evaluation.skipped})` },
              { id: "correct", label: `Correct (${evaluation.correct})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setReviewFilter(tab.id);
                  setReviewIdx(0);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  reviewFilter === tab.id
                    ? tab.id === "wrong"
                      ? "bg-red-600 text-white"
                      : tab.id === "correct"
                      ? "bg-emerald-600 text-white"
                      : "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMobileReviewPaletteOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 lg:hidden"
          >
            <LayoutGrid size={14} />
            Question Palette
            {mobileReviewPaletteOpen ? (
              <ChevronUp size={14} />
            ) : (
              <ChevronDown size={14} />
            )}
          </button>
        </div>

        {/* Mobile Collapsible Review Palette */}
        {mobileReviewPaletteOpen && (
          <div className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200 lg:hidden">
            <div className="grid grid-cols-7 gap-2 sm:grid-cols-10">
              {evaluation.evaluatedList.map((item) => {
                const isCurrent = activeReviewItem?.index === item.index;
                const tileClass =
                  item.status === "correct"
                    ? "bg-emerald-500 text-white"
                    : item.status === "wrong"
                    ? "bg-red-500 text-white"
                    : "bg-slate-200 text-slate-700";
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleJumpFromPalette(item.index)}
                    className={`flex h-9 w-full items-center justify-center rounded-lg text-xs font-bold transition ${tileClass} ${
                      isCurrent ? "ring-2 ring-blue-600 ring-offset-2" : ""
                    }`}
                  >
                    {item.index + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Side-by-Side Solution Workspace */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Question + Options + Detailed Solution */}
          <div className="space-y-4 lg:col-span-8">
            {activeReviewItem ? (
              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                      Q{activeReviewItem.index + 1}
                    </span>
                    {activeReviewItem.status === "correct" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <CheckCircle2 size={13} />
                        Correct (+{formatScore(activeReviewItem.qMarks)})
                      </span>
                    )}
                    {activeReviewItem.status === "wrong" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 ring-1 ring-red-200">
                        <XCircle size={13} />
                        Wrong (
                        {activeReviewItem.qNeg > 0
                          ? `-${formatScore(activeReviewItem.qNeg)}`
                          : "0"}
                        )
                      </span>
                    )}
                    {activeReviewItem.status === "skipped" && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                        Skipped (0)
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(activeReviewItem._id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      bookmarkedSet.has(activeReviewItem._id)
                        ? "bg-amber-50 text-amber-700 ring-1 ring-amber-300"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Bookmark
                      size={14}
                      fill={
                        bookmarkedSet.has(activeReviewItem._id)
                          ? "currentColor"
                          : "none"
                      }
                    />
                    {bookmarkedSet.has(activeReviewItem._id) ? "Saved" : "Save"}
                  </button>
                </div>

                <p className="mt-4 whitespace-pre-line text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
                  {reviewQText}
                </p>

                <div className="mt-4 space-y-2.5">
                  {reviewOptions.map((opt) => {
                    const isCorrectOpt =
                      opt.key === activeReviewItem.correctAnswer;
                    const isUserWrongOpt =
                      activeReviewItem.chosen === opt.key && !isCorrectOpt;

                    let optClass =
                      "border-slate-200 bg-slate-50/70 text-slate-700";
                    if (isCorrectOpt) {
                      optClass =
                        "border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold";
                    } else if (isUserWrongOpt) {
                      optClass =
                        "border-red-500 bg-red-50 text-red-950 font-semibold";
                    }

                    return (
                      <div
                        key={opt.key}
                        className={`flex items-start gap-3 rounded-xl border-2 px-4 py-3 text-sm sm:text-base ${optClass}`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-bold text-slate-700 shadow-xs ring-1 ring-slate-200">
                          {opt.key}
                        </span>
                        <span className="flex-1 pt-0.5">{opt.text}</span>
                        {isCorrectOpt && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                            <CheckCircle2 size={12} />
                            Correct
                          </span>
                        )}
                        {isUserWrongOpt && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                            <XCircle size={12} />
                            Your Answer
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/80 p-4 text-sm text-slate-800">
                  <p className="font-bold text-blue-900">
                    Correct Answer: Option {activeReviewItem.correctAnswer}
                  </p>
                  <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-700">
                    {reviewExp ||
                      "Detailed solution not available for this question."}
                  </p>
                </div>

                <div className="mt-5 flex flex-row flex-nowrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={reviewIdx === 0}
                    onClick={() => setReviewIdx((i) => Math.max(0, i - 1))}
                    className="mr-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowLeft size={15} />
                    <span>Previous</span>
                  </button>

                  <span className="text-xs font-semibold text-slate-500">
                    {reviewIdx + 1} / {filteredReviewItems.length}
                  </span>

                  <button
                    type="button"
                    disabled={reviewIdx >= filteredReviewItems.length - 1}
                    onClick={() =>
                      setReviewIdx((i) =>
                        Math.min(filteredReviewItems.length - 1, i + 1)
                      )
                    }
                    className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-white p-10 text-center shadow-xs ring-1 ring-slate-200">
                <CheckCircle2 size={36} className="mx-auto text-emerald-500" />
                <p className="mt-2 text-base font-bold text-slate-800">
                  No questions in this filter!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReviewFilter("all");
                    setReviewIdx(0);
                  }}
                  className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
                >
                  Show All Questions
                </button>
              </div>
            )}

            {/* Test Leaderboard Card inside Solution View */}
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Medal size={18} className="text-amber-500" />
                  <h3 className="text-base font-bold text-slate-900">
                    Test {activeTestNumber} Leaderboard
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  <Users size={12} />
                  {totalParticipants} Student{totalParticipants > 1 ? "s" : ""}
                </span>
              </div>

              {leaderboard.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Leaderboard rankings will appear as students submit this test.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                        <th className="py-2 pr-2">Rank</th>
                        <th className="py-2 pr-2">Student</th>
                        <th className="py-2 pr-2 text-right">Score</th>
                        <th className="py-2 text-right">Performance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {leaderboard.map((row) => (
                        <tr
                          key={`${row.rank}-${row.studentId}`}
                          className={
                            row.isCurrentUser
                              ? "bg-blue-50/80 font-bold text-blue-950"
                              : "text-slate-700"
                          }
                        >
                          <td className="py-2.5 pr-2 font-extrabold">
                            #{row.rank}
                          </td>
                          <td className="py-2.5 pr-2">
                            {row.name}
                            {row.isCurrentUser && (
                              <span className="ml-1.5 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                You
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-2 text-right font-bold">
                            {formatScore(row.netScore)}/{formatScore(row.maxMarks)}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-emerald-700">
                            {row.performancePercent}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right: Desktop Sticky Question Palette */}
          <div className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Question Palette
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  Click for solution
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-500" />
                  Correct ({evaluation.correct})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-red-500" />
                  Wrong ({evaluation.wrong})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-slate-300" />
                  Skipped ({evaluation.skipped})
                </span>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2">
                {evaluation.evaluatedList.map((item) => {
                  const isCurrent = activeReviewItem?.index === item.index;
                  const tileClass =
                    item.status === "correct"
                      ? "bg-emerald-500 text-white hover:bg-emerald-600"
                      : item.status === "wrong"
                      ? "bg-red-500 text-white hover:bg-red-600"
                      : "bg-slate-200 text-slate-700 hover:bg-slate-300";
                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => handleJumpFromPalette(item.index)}
                      className={`flex h-10 items-center justify-center rounded-xl text-xs font-bold transition ${tileClass} ${
                        isCurrent ? "ring-2 ring-blue-600 ring-offset-2" : ""
                      }`}
                    >
                      {item.index + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =====================================
  // CHAPTER TESTS LIST VIEW (ONLY Test 1, Test 2, Test 3, Test 4 — NO chapter name on test cards!)
  // =====================================
  if (mode === "chapter-tests" && activeChapter) {
    const testList =
      activeChapter.tests && activeChapter.tests.length > 0
        ? activeChapter.tests
        : [
            {
              testNumber: 1,
              label: "Test 1",
              questionCount: activeChapter.totalQuestions || 0,
              progress: activeChapter.progress || null,
            },
          ];

    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 p-5 text-white shadow-sm sm:p-6">
          <button
            type="button"
            onClick={() => setMode("browse")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <ArrowLeft size={14} />
            All Chapters
          </button>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center rounded-lg bg-white/15 px-2.5 py-0.5 text-xs font-semibold">
                {activeChapter.subject}
              </span>
              <h1 className="mt-2 text-xl font-bold sm:text-2xl">
                {activeChapter.chapter}
              </h1>
              <p className="mt-1 text-xs text-blue-100 sm:text-sm">
                {testList.length} Test{testList.length > 1 ? "s" : ""} •{" "}
                {activeChapter.totalQuestions} Total Questions •{" "}
                {activeChapter.completedTestCount || 0}/{testList.length}{" "}
                Completed
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setLanguage((prev) =>
                  prev === "english" ? "hindi" : "english"
                )
              }
              className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 shadow-xs transition hover:bg-blue-50 sm:text-sm"
            >
              <Globe size={15} />
              {language === "hindi" ? "हिंदी Mode" : "English Mode"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {testList.map((testItem) => {
            const done = Boolean(testItem.progress?.completed);
            const cPct =
              testItem.progress?.correctPercent ??
              testItem.progress?.accuracy ??
              0;
            const wPct = testItem.progress?.wrongPercent ?? 0;
            const netSc = testItem.progress?.netScore;
            const maxMk = testItem.progress?.maxMarks || testItem.questionCount;

            return (
              <div
                key={testItem.testNumber}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                  done
                    ? "border-emerald-400/90 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-white shadow-sm shadow-emerald-100"
                    : "border-blue-200/80 bg-gradient-to-br from-white via-blue-50/35 to-indigo-50/45 shadow-xs hover:border-blue-400"
                }`}
              >
                {/* Top Color Accent Strip: Emerald for Attempted, Blue-Indigo for Unattempted */}
                <div
                  className={`h-1.5 w-full ${
                    done
                      ? "bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400"
                      : "bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400"
                  }`}
                />

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold shadow-xs ${
                            done
                              ? "bg-emerald-600 text-white"
                              : "bg-blue-100 text-blue-700 ring-1 ring-blue-200"
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 size={18} />
                          ) : (
                            testItem.testNumber
                          )}
                        </span>
                        <div>
                          <h3
                            className={`text-lg font-extrabold tracking-tight ${
                              done ? "text-emerald-950" : "text-slate-900"
                            }`}
                          >
                            Test {testItem.testNumber}
                          </h3>
                          <p
                            className={`text-xs font-semibold ${
                              done ? "text-emerald-700/80" : "text-slate-500"
                            }`}
                          >
                            {testItem.questionCount} Questions • CBT Mock
                          </p>
                        </div>
                      </div>

                      {done ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                          <CheckCircle2 size={12} />
                          Attempted
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                          New
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {/* Progress Level Bar with Negative Marking */}
                    {done ? (
                      <div className="rounded-xl border border-emerald-200/80 bg-white/90 p-3 shadow-2xs">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-700">
                            Score:{" "}
                            <span className="text-emerald-700">
                              {formatScore(netSc)}/{formatScore(maxMk)}
                            </span>
                          </span>
                          <span className="text-emerald-700">
                            {cPct}% Correct
                          </span>
                        </div>

                        <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                          <div
                            style={{ width: `${cPct}%` }}
                            className="bg-emerald-500 transition-all duration-300"
                          />
                          <div
                            style={{ width: `${wPct}%` }}
                            className="bg-red-500 transition-all duration-300"
                          />
                        </div>

                        <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                          <span className="text-red-600">{wPct}% Wrong</span>
                          {testItem.progress?.negativeDeduction > 0 && (
                            <span className="text-rose-600">
                              -{formatScore(testItem.progress.negativeDeduction)}{" "}
                              -ve
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-blue-200/80 bg-white/70 px-3 py-2.5 text-xs font-medium text-slate-600">
                        Attempt this test to unlock score, solution &amp; rank analysis.
                      </div>
                    )}

                    {done ? (
                      <div className="flex flex-col items-start gap-2.5 pt-0.5">
                        <button
                          type="button"
                          disabled={starting || loadingReview}
                          onClick={() =>
                            handleStartPractice(
                              activeChapter,
                              testItem.testNumber
                            )
                          }
                          className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <RotateCcw size={13} />
                          Re-Attempt
                        </button>

                        <div className="flex flex-wrap items-center gap-5 pl-0.5">
                          <button
                            type="button"
                            disabled={starting || loadingReview}
                            onClick={() =>
                              handleOpenReviewMode(
                                activeChapter,
                                testItem,
                                "solution"
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-bold text-blue-700 underline decoration-blue-400 decoration-2 underline-offset-4 transition hover:text-blue-900 hover:decoration-blue-700 disabled:opacity-50"
                          >
                            <BookOpenCheck size={13} />
                            Solution
                          </button>

                          <button
                            type="button"
                            disabled={starting || loadingReview}
                            onClick={() =>
                              handleOpenReviewMode(
                                activeChapter,
                                testItem,
                                "analysis"
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-bold text-indigo-700 underline decoration-indigo-400 decoration-2 underline-offset-4 transition hover:text-indigo-900 hover:decoration-indigo-700 disabled:opacity-50"
                          >
                            <BarChart3 size={13} />
                            Analysis
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={starting}
                        onClick={() =>
                          handleStartPractice(activeChapter, testItem.testNumber)
                        }
                        className="inline-flex w-fit items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
                      >
                        <Play size={14} />
                        Start Test {testItem.testNumber}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =====================================
  // ACTIVE CHAPTER MOCK TEST VIEW (Real CBT Mode + Full Width + Question Palette)
  // =====================================
  if (mode === "practice" && questions.length > 0) {
    const q = questions[currentIdx];
    const chosen = answers[q._id];
    const isHi = language === "hindi";
    const questionText = isHi && q.questionHindi ? q.questionHindi : q.question;
    const isBookmarked = bookmarkedSet.has(q._id);
    const isMarkedReview = reviewMarked.has(q._id);
    const qMarks = Number(q.marks) > 0 ? Number(q.marks) : 1;
    const qNeg = Number(q.negativeMarks) > 0 ? Number(q.negativeMarks) : 0;
    const answeredCount = Object.keys(answers).length;

    const options = [
      { key: "A", text: isHi && q.optionAHindi ? q.optionAHindi : q.optionA },
      { key: "B", text: isHi && q.optionBHindi ? q.optionBHindi : q.optionB },
      { key: "C", text: isHi && q.optionCHindi ? q.optionCHindi : q.optionC },
      { key: "D", text: isHi && q.optionDHindi ? q.optionDHindi : q.optionD },
    ];

    return (
      <div className="mx-auto max-w-6xl space-y-3">
        {/* Compact Top Exam Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 shadow-sm ring-1 ring-slate-200 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMode("chapter-tests")}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100"
              aria-label="Back to chapter tests"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                Test {activeTestNumber}
              </h2>
              <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
                Q{currentIdx + 1}/{questions.length} • Answered:{" "}
                {answeredCount}/{questions.length} • +{formatScore(qMarks)} / -
                {formatScore(qNeg)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700">
              <Clock size={13} />
              {formatDuration(elapsedSec)}
            </span>

            <button
              type="button"
              onClick={() =>
                setLanguage((prev) =>
                  prev === "english" ? "hindi" : "english"
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Globe size={13} />
              {isHi ? "EN" : "हिंदी"}
            </button>

            <button
              type="button"
              onClick={() => setMobilePaletteOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 lg:hidden"
            >
              <LayoutGrid size={13} />
              Map
            </button>

            <button
              type="button"
              onClick={handleFinishPractice}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <Send size={13} />
              Submit
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Question Palette */}
        {mobilePaletteOpen && (
          <div className="rounded-xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200 lg:hidden">
            <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-10">
              {questions.map((item, idx) => {
                const isAns = Boolean(answers[item._id]);
                const isRev = reviewMarked.has(item._id);
                const cls = isRev
                  ? "bg-purple-600 text-white"
                  : isAns
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-100 text-slate-700";
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setMobilePaletteOpen(false);
                    }}
                    className={`flex h-8 items-center justify-center rounded-lg text-xs font-bold ${cls} ${
                      idx === currentIdx
                        ? "ring-2 ring-blue-600 ring-offset-1"
                        : ""
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main CBT Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  Question {currentIdx + 1}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                  {q.difficulty || "Medium"}
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                  +{formatScore(qMarks)}
                </span>
                {qNeg > 0 && (
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">
                    -{formatScore(qNeg)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleMarkReview(q._id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    isMarkedReview
                      ? "bg-purple-100 text-purple-800 ring-1 ring-purple-300"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <Flag size={13} />
                  {isMarkedReview ? "Marked" : "Review"}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleBookmark(q._id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    isBookmarked
                      ? "bg-amber-50 text-amber-700 ring-1 ring-amber-300"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <Bookmark
                    size={13}
                    fill={isBookmarked ? "currentColor" : "none"}
                  />
                  {isBookmarked ? "Saved" : "Save"}
                </button>
              </div>
            </div>

            <p className="mt-4 whitespace-pre-line text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
              {questionText}
            </p>

            <div className="mt-5 space-y-2.5">
              {options.map((opt) => {
                const isSelected = chosen === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleSelectOption(q._id, opt.key)}
                    className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm transition sm:text-base ${
                      isSelected
                        ? "border-blue-600 bg-blue-50 font-semibold text-blue-950"
                        : "border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold shadow-xs ring-1 ${
                        isSelected
                          ? "bg-blue-600 text-white ring-blue-600"
                          : "bg-white text-slate-700 ring-slate-200"
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span className="flex-1 pt-0.5">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {chosen && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleClearOption(q._id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <Eraser size={13} />
                  Clear Response
                </button>
              </div>
            )}

            <div className="mt-6 flex flex-row flex-nowrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="mr-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 sm:px-4"
              >
                <ArrowLeft size={16} />
                <span>Previous</span>
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 sm:px-5"
                >
                  <span>Save &amp; Next</span>
                  <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishPractice}
                  className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:px-5"
                >
                  <span>Submit Test</span>
                  <Trophy size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Desktop Right Question Palette */}
          <div className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Question Palette
                </h3>
                <span className="text-xs font-semibold text-blue-700">
                  {answeredCount}/{questions.length} Answered
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-500" />
                  Answered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-purple-600" />
                  Review
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-slate-200" />
                  Unanswered
                </span>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2">
                {questions.map((item, idx) => {
                  const isAns = Boolean(answers[item._id]);
                  const isRev = reviewMarked.has(item._id);
                  const cls = isRev
                    ? "bg-purple-600 text-white hover:bg-purple-700"
                    : isAns
                    ? "bg-emerald-500 text-white hover:bg-emerald-600"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200";
                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`flex h-10 items-center justify-center rounded-xl text-xs font-bold transition ${cls} ${
                        idx === currentIdx
                          ? "ring-2 ring-blue-600 ring-offset-2"
                          : ""
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleFinishPractice}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                <Send size={15} />
                Submit &amp; View Analysis
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =====================================
  // BROWSE CHAPTERS VIEW (Front page shows Chapter Names)
  // =====================================
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sparkles size={13} />
              Chapter-Wise CBT Mock Tests
            </span>
            <h1 className="mt-2.5 text-2xl font-bold sm:text-3xl">
              Chapter Tests
            </h1>
            <p className="mt-1 text-sm text-blue-100">
              Attempt real exam-style chapter tests with negative marking,
              analysis, solutions, and live leaderboard rank.
            </p>
            {preferredExam && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25">
                  Your Exam Preference: {preferredExam}
                </div>
                {showStreamFilter && (
                  <select
                    value={selectedStream}
                    onChange={(e) => handleStreamChange(e.target.value)}
                    aria-label="Select 12th Board Stream"
                    className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-amber-300"
                  >
                    {BSEB_STREAM_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setLanguage((prev) =>
                  prev === "english" ? "hindi" : "english"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 shadow-xs transition hover:bg-blue-50 sm:text-sm"
            >
              <Globe size={15} />
              {language === "hindi" ? "हिंदी Mode" : "English Mode"}
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["All", ...streamSubjects].map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                selectedSubject === subj
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chapter..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Chapters Grid */}
      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : filteredChapters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Layers size={36} className="mx-auto text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-700">
            No Chapters Found
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Try changing the subject filter or ask your admin to add questions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredChapters.map((item) => {
            const totalTests = item.testCount || 1;
            const doneTests = item.completedTestCount || 0;
            const completionPct = Math.round((doneTests / totalTests) * 100);

            return (
              <div
                key={`${item.subject}-${item.chapter}`}
                className={`flex flex-col justify-between rounded-2xl border-2 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  item.allCompleted
                    ? "border-emerald-400/90 bg-gradient-to-br from-emerald-50/80 via-teal-50/40 to-white shadow-xs"
                    : doneTests > 0
                    ? "border-amber-300/90 bg-gradient-to-br from-amber-50/50 via-white to-white shadow-xs"
                    : "border-slate-200 bg-white shadow-xs hover:border-blue-400"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        {item.subject}
                      </span>
                      <span className="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700">
                        {totalTests} {totalTests > 1 ? "Tests" : "Test"}
                      </span>
                      {item.allCompleted ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                          <CheckCircle2 size={12} />
                          Completed
                        </span>
                      ) : doneTests > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
                          {doneTests}/{totalTests} Done
                        </span>
                      ) : null}
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-slate-500">
                      {item.totalQuestions} Qs
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-slate-900">
                    {item.chapter}
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium">
                    {item.easyCount > 0 && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                        Easy: {item.easyCount}
                      </span>
                    )}
                    {item.mediumCount > 0 && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-700">
                        Medium: {item.mediumCount}
                      </span>
                    )}
                    {item.hardCount > 0 && (
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-red-700">
                        Hard: {item.hardCount}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {doneTests > 0 && (
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                        <span>Chapter Progress</span>
                        <span>{completionPct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          style={{ width: `${completionPct}%` }}
                          className="h-full rounded-full bg-emerald-500"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={starting}
                    onClick={() => handleOpenChapterTests(item)}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${
                      item.allCompleted
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-blue-600 hover:bg-blue-700"
                    }`}
                  >
                    <Layers size={15} />
                    {totalTests > 1
                      ? `View ${totalTests} Tests`
                      : item.allCompleted
                      ? "Open Test"
                      : "Open Chapter Test"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ChapterTestsPage;
