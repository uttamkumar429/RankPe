import { useEffect, useMemo, useState , useRef } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  Bookmark,
  Calendar,
  Check,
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
import { getDefaultExamLanguage } from "../../utils/examLanguage";
import RichQuestionContent from "../../components/common/RichQuestionContent";
import {
  BSEB_STREAM_OPTIONS,
  getSavedBsebStream,
  isClass12Board,
  matchesBsebStream,
  saveBsebStream,
} from "../../utils/bsebStream";
import {
  getSubExamConfig,
  matchesSubExamPill,
  resolveGoalHub,
} from "../../constants/examPreferences";

const formatDuration = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const HIDDEN_CLASS10_SUBJECTS = new Set(["science", "social science"]);
const isHiddenSubjectForExam = (exam = "", subj = "") => {
  if (!/\b(10|10th|tenth|matric)\b/i.test(String(exam || ""))) return false;
  return HIDDEN_CLASS10_SUBJECTS.has(String(subj || "").trim().toLowerCase());
};

const formatScore = (val = 0) => {
  const num = Number(val) || 0;
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
};

// v26 Preserve-on-Refresh: keeps student on exact screen, question, answers & timer after F5
const CHAPTER_SESSION_STORAGE_KEY = "rankpe_chapter_state_v1";
const readSavedChapterSession = () => {
  try {
    const raw = sessionStorage.getItem(CHAPTER_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
};
function ChapterTestsPage() {
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [preferredExam, setPreferredExam] = useState("");
  const [loading, setLoading] = useState(true);
  const [initialSession] = useState(() => readSavedChapterSession());
  const [selectedSubject, setSelectedSubject] = useState(() => initialSession?.selectedSubject || "All");
  const [subExamFilter, setSubExamFilter] = useState(() => initialSession?.subExamFilter || "ALL");
  const [selectedStream, setSelectedStream] = useState(() => getSavedBsebStream());
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState(() => initialSession?.language || "english");

  // View modes: browse | chapter-tests | practice | solution | analysis
  const [mode, setMode] = useState(() => {
    const m = initialSession?.mode || "browse";
    if (m === "browse") return "browse";
    if (m === "chapter-tests") return initialSession?.activeChapter ? "chapter-tests" : "browse";
    return initialSession?.activeChapter && Array.isArray(initialSession?.questions) && initialSession.questions.length > 0 ? m : "browse";
  });
  const [activeChapter, setActiveChapter] = useState(() => initialSession?.activeChapter || null);
  const [activeTestNumber, setActiveTestNumber] = useState(() => initialSession?.activeTestNumber || 1);
  const [questions, setQuestions] = useState(() => Array.isArray(initialSession?.questions) ? initialSession.questions : []);
  const [currentIdx, setCurrentIdx] = useState(() => Number(initialSession?.currentIdx) || 0);
  const [answers, setAnswers] = useState(() => (initialSession?.answers && typeof initialSession.answers === "object" ? initialSession.answers : {}));
  const [reviewMarked, setReviewMarked] = useState(() => new Set(Array.isArray(initialSession?.reviewMarked) ? initialSession.reviewMarked : []));
  const [bookmarkedSet, setBookmarkedSet] = useState(() => new Set(Array.isArray(initialSession?.bookmarkedSet) ? initialSession.bookmarkedSet : []));
  const [elapsedSec, setElapsedSec] = useState(() => Number(initialSession?.elapsedSec) || 0);
  const [starting, setStarting] = useState(false);
  const [loadingReview, setLoadingReview] = useState(false);
  // RANKPE_V27_REVIEW_CACHE: Instant 0ms Solution/Analysis re-open cache
  const reviewCacheRef = useRef(new Map());
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);

  // Solution & Analysis state
  const [analytics, setAnalytics] = useState(() => initialSession?.analytics || null);
  const [savedProgress, setSavedProgress] = useState(() => initialSession?.savedProgress || null);
  const [reviewFilter, setReviewFilter] = useState(() => initialSession?.reviewFilter || "all"); // all | wrong | skipped | correct
  const [reviewIdx, setReviewIdx] = useState(() => Number(initialSession?.reviewIdx) || 0);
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
          if (!initialSession?.language) {
            setLanguage(getDefaultExamLanguage(res.preferredExam || ""));
          }
        }
      } catch {
        toast.error("Failed to load chapter tests.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    const onGoalChanged = () => {
      try { sessionStorage.removeItem(CHAPTER_SESSION_STORAGE_KEY); } catch {}
      setSelectedSubject("All");
      setSubExamFilter("ALL");
      setSearch("");
      setMode("browse");
      load();
    };
    window.addEventListener("rankpe:exam-changed", onGoalChanged);
    return () => {
      active = false;
      window.removeEventListener("rankpe:exam-changed", onGoalChanged);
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

  // Persist current view, active test, answers & timer so F5 refresh stays at exact same spot
  useEffect(() => {
    try {
      const payload = {
        mode,
        selectedSubject,
        subExamFilter,
        language,
        activeChapter,
        activeTestNumber,
        currentIdx,
        answers,
        reviewMarked: [...reviewMarked],
        bookmarkedSet: [...bookmarkedSet],
        elapsedSec,
        analytics,
        savedProgress,
        reviewFilter,
        reviewIdx,
        questions: mode === "browse" || mode === "chapter-tests" ? [] : questions,
      };
      sessionStorage.setItem(CHAPTER_SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    mode,
    selectedSubject,
    subExamFilter,
    language,
    activeChapter,
    activeTestNumber,
    questions,
    currentIdx,
    answers,
    reviewMarked,
    bookmarkedSet,
    elapsedSec,
    analytics,
    savedProgress,
    reviewFilter,
    reviewIdx,
  ]);

    // Stopwatch while practicing
  useEffect(() => {
    if (mode !== "practice") return undefined;
    const id = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [mode]);

  const displayGoalHub = resolveGoalHub(preferredExam) || preferredExam;
  const subExamConfig = useMemo(
    () => getSubExamConfig(preferredExam),
    [preferredExam]
  );
  const showStreamFilter = isClass12Board(preferredExam);

  const handleStreamChange = (val) => {
    setSelectedStream(val);
    setSelectedSubject("All");
    saveBsebStream(val);
  };

  const chapterMatchesSubExam = (item, pill) => {
    if (!pill) return true;
    if (item.isCommon) return true;
    const tags = Array.isArray(item.targetExams) ? item.targetExams : [];
    if (tags.length === 0) return true;
    return tags.some((t) => matchesSubExamPill(pill, t));
  };

  const FULL_EXAM_BADGE_LABELS = {
    CGL: "SSC CGL",
    CHSL: "SSC CHSL",
    MTS: "SSC MTS",
    GD: "SSC GD",
    CPO: "SSC CPO",
    STENO: "SSC Steno",
    SELECTION_POST: "SSC Selection Post",
    SSC_JE: "SSC JE",
    NTPC: "RRB NTPC",
    GROUP_D: "Group D",
    ALP: "ALP",
    TECH_GR1: "Tech Grade 1",
    TECH_GR3: "Tech Grade 3",
    RPF_CONSTABLE: "RPF Constable",
    RPF_SI: "RPF SI",
    RPF: "RRB RPF",
    STATION_MASTER: "Station Master",
    RRB_JE: "RRB JE",
    IBPS: "IBPS",
    SBI: "SBI",
    RBI: "RBI",
    POLICE: "Bihar Police",
    DAROGA: "Bihar Daroga",
    BSSC: "BSSC",
    CIVIL_COURT: "Civil Court",
  };

  const getFullPillLabel = (pill) =>
    FULL_EXAM_BADGE_LABELS[pill?.id] || pill?.label || "";

  const getChapterExamBadges = (item) => {
    if (!subExamConfig) {
      return item.targetExam ? [item.targetExam] : [];
    }
    if (subExamFilter !== "ALL") {
      const activePill = subExamConfig.pills.find((p) => p.id === subExamFilter);
      if (activePill) return [getFullPillLabel(activePill)];
    }
    const tags = Array.isArray(item.targetExams) && item.targetExams.length
      ? item.targetExams
      : item.targetExam
      ? [item.targetExam]
      : [];
    const matched = [];
    subExamConfig.pills.forEach((pill) => {
      if (tags.some((t) => matchesSubExamPill(pill, t))) {
        matched.push(getFullPillLabel(pill));
      }
    });
    return matched;
  };

  const subExamCounts = useMemo(() => {
    if (!subExamConfig) return {};
    const visibleAll = chapters.filter(
      (item) => !isHiddenSubjectForExam(preferredExam, item.subject)
    );
    const map = { ALL: visibleAll.length };
    subExamConfig.pills.forEach((pill) => {
      map[pill.id] = visibleAll.filter((item) =>
        chapterMatchesSubExam(item, pill)
      ).length;
    });
    return map;
  }, [chapters, subExamConfig, preferredExam]);

  const subExamScopedChapters = useMemo(() => {
    const visible = chapters.filter(
      (item) => !isHiddenSubjectForExam(preferredExam, item.subject)
    );
    if (!subExamConfig || subExamFilter === "ALL") return visible;
    const pill = subExamConfig.pills.find((p) => p.id === subExamFilter);
    if (!pill) return visible;
    return visible.filter((item) => chapterMatchesSubExam(item, pill));
  }, [chapters, subExamConfig, subExamFilter, preferredExam]);

  const streamSubjects = useMemo(() => {
    const baseSubjects =
      subExamConfig && subExamFilter !== "ALL"
        ? Array.from(
            new Set(subExamScopedChapters.map((c) => c.subject).filter(Boolean))
          ).sort((a, b) => a.localeCompare(b))
        : subjects.filter(
            (subj) => !isHiddenSubjectForExam(preferredExam, subj)
          );
    if (!showStreamFilter || selectedStream === "All") return baseSubjects;
    return baseSubjects.filter((subj) => matchesBsebStream(selectedStream, subj));
  }, [
    subjects,
    subExamConfig,
    subExamFilter,
    subExamScopedChapters,
    showStreamFilter,
    selectedStream,
    preferredExam,
  ]);

  const filteredChapters = useMemo(() => {
    return subExamScopedChapters.filter((item) => {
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
  }, [
    subExamScopedChapters,
    selectedSubject,
    search,
    showStreamFilter,
    selectedStream,
  ]);

  const handleOpenChapterTests = (chapterItem) => {
    setActiveChapter(chapterItem);
    setMode("chapter-tests");
  };

  const formatAttemptDate = (dateVal) => {
    if (!dateVal) return "";
    const dt = new Date(dateVal);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getActiveExamContext = (chapterItem) => {
    if (subExamFilter && subExamFilter !== "ALL") {
      return FULL_EXAM_BADGE_LABELS[subExamFilter] || subExamFilter;
    }
    return preferredExam || chapterItem?.targetExam || "";
  };

  const handleStartPractice = async (
    chapterItem,
    testNum = 1,
    preferredLang = null
  ) => {
    if (preferredLang === "english" || preferredLang === "hindi") {
      setLanguage(preferredLang);
    }
    try {
      setStarting(true);
      const data = await studentHubService.getChapterQuestions({
        subject: chapterItem.subject,
        chapter: chapterItem.chapter,
        targetExam: chapterItem.targetExam,
        activeExam: getActiveExamContext(chapterItem),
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

    const reviewCacheKey = `${chapterItem.targetExam || ""}||${chapterItem.subject || ""}||${chapterItem.chapter || ""}||${testNum}`;
    const cachedReview = reviewCacheRef.current.get(reviewCacheKey);
    if (cachedReview && cachedReview.questions?.length) {
      setActiveChapter(chapterItem);
      setActiveTestNumber(testNum);
      setQuestions(cachedReview.questions);
      setAnswers(cachedReview.answers || {});
      setBookmarkedSet(new Set(cachedReview.bookmarkedIds || []));
      setSavedProgress(cachedReview.progress || fallbackProgress || null);
      setAnalytics(cachedReview.analytics || null);
      setElapsedSec(cachedReview.progress?.timeTakenSeconds || 0);
      setReviewFilter("all");
      setReviewIdx(0);
      setMobileReviewPaletteOpen(false);
      setMode(targetMode);
      return;
    }

    try {
      setLoadingReview(true);
      let data = null;

      try {
        data = await studentHubService.getChapterTestReview({
          subject: chapterItem.subject,
          chapter: chapterItem.chapter,
          targetExam: chapterItem.targetExam,
          activeExam: getActiveExamContext(chapterItem),
          testNumber: testNum,
        });
      } catch {
        // Fallback: load test questions + card progress so Solution/Analysis still open
        const qData = await studentHubService.getChapterQuestions({
          subject: chapterItem.subject,
          chapter: chapterItem.chapter,
          targetExam: chapterItem.targetExam,
          activeExam: getActiveExamContext(chapterItem),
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
      reviewCacheRef.current.set(reviewCacheKey, data);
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
        targetExam: activeChapter.targetExam,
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
      const finishCacheKey = `${activeChapter.targetExam || ""}||${activeChapter.subject || ""}||${activeChapter.chapter || ""}||${activeTestNumber}`;
      reviewCacheRef.current.set(finishCacheKey, {
        questions,
        answers,
        bookmarkedIds: Array.from(bookmarkedSet || []),
        progress: saved?.progress || null,
        analytics: saved?.analytics || null,
      });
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
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#0891B2] px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-cyan-900/20 transition hover:from-[#0B162C] hover:via-[#0E5A7A] hover:to-[#06B6D4]"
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
          <div className="bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] px-5 py-4 text-white sm:px-6">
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

                <div className="mt-4 text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
                  <RichQuestionContent content={reviewQText} />
                </div>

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
                        <div className="min-w-0 flex-1 pt-0.5"><RichQuestionContent content={opt.text} /></div>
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
                  <div className="mt-1.5 leading-relaxed text-slate-700">
                    <RichQuestionContent
                      content={
                        reviewExp ||
                        "Detailed solution not available for this question."
                      }
                      autoBullets
                    />
                  </div>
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
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] p-5 text-white shadow-lg shadow-cyan-950/20 sm:p-6">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-300/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-teal-400/20 blur-3xl" />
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
              className="relative z-10 inline-flex w-fit items-center gap-1.5 rounded-xl bg-white/95 px-3.5 py-2 text-xs font-bold text-[#0E4B68] shadow-sm transition hover:bg-white sm:text-sm"
            >
              <Globe size={15} />
              {language === "hindi" ? "हिंदी Mode" : "English Mode"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {testList.map((testItem) => {
            const done = Boolean(testItem.progress?.completed);
            const netSc = testItem.progress?.netScore;
            const maxMk = testItem.progress?.maxMarks || testItem.questionCount;
            const attemptDate = formatAttemptDate(
              testItem.progress?.lastAttemptedAt || testItem.progress?.updatedAt
            );

            if (done) {
              return (
                <div
                  key={testItem.testNumber}
                  className="flex flex-col items-center justify-between rounded-2xl border border-amber-300/90 bg-[#FFFDF2] px-3.5 py-4 text-center shadow-2xs transition-all duration-200 hover:border-amber-400 hover:shadow-md"
                >
                  <div className="flex w-full flex-col items-center">
                    <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                      Test {testItem.testNumber}
                    </h3>

                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-200/85 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
                      <Check size={11} strokeWidth={3} />
                      ATTEMPTED
                    </span>

                    {attemptDate && (
                      <div className="mt-2.5 inline-flex items-center justify-center gap-1 text-[11px] font-medium text-slate-600">
                        <Calendar size={11} className="shrink-0 text-slate-400" />
                        <span>{attemptDate}</span>
                      </div>
                    )}

                    <p className="mt-0.5 text-xs font-medium text-slate-700">
                      Marks{" "}
                      <span className="font-extrabold text-slate-900">
                        {formatScore(netSc)}/{formatScore(maxMk)}
                      </span>
                    </p>

                    <p className="mt-2 text-xs font-medium text-slate-500">
                      {testItem.questionCount} questions
                    </p>
                  </div>

                  <div className="mt-3.5 flex w-full flex-col items-center gap-2.5">
                    <button
                      type="button"
                      disabled={starting || loadingReview}
                      onClick={() =>
                        handleStartPractice(activeChapter, testItem.testNumber)
                      }
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-amber-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700 disabled:opacity-50"
                    >
                      <span>Re-attempt</span>
                      <ArrowRight size={13} />
                    </button>

                    <div className="flex items-center justify-center gap-3.5 pt-0.5">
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
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-bold text-emerald-700 underline decoration-emerald-400/80 underline-offset-4 transition hover:text-emerald-900 hover:decoration-emerald-700 disabled:opacity-50"
                      >
                        <BookOpenCheck size={12} />
                        <span>Solutions</span>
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
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-bold text-indigo-700 underline decoration-indigo-400/80 underline-offset-4 transition hover:text-indigo-900 hover:decoration-indigo-700 disabled:opacity-50"
                      >
                        <BarChart3 size={12} />
                        <span>Analysis</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={testItem.testNumber}
                className="flex flex-col items-center justify-between rounded-2xl border border-slate-200/90 bg-slate-50/80 px-3.5 py-5 text-center transition-all duration-200 hover:border-cyan-500 hover:bg-white hover:shadow-md hover:shadow-cyan-500/10"
              >
                <div className="flex w-full flex-col items-center">
                  <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                    Test {testItem.testNumber}
                  </h3>

                  <p className="mt-1.5 text-xs font-medium text-slate-500">
                    {testItem.questionCount} questions
                  </p>
                </div>

                <div className="mt-4 w-full">
                  <button
                    type="button"
                    disabled={starting}
                    onClick={() =>
                      handleStartPractice(activeChapter, testItem.testNumber)
                    }
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] px-3 py-2 text-xs font-bold text-white shadow-xs shadow-cyan-600/20 transition hover:from-[#0B162C] hover:to-[#0891B2] disabled:opacity-50"
                  >
                    <span>Start Test</span>
                    <ArrowRight size={13} />
                  </button>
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

            <div className="mt-4 text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
              <RichQuestionContent content={questionText} />
            </div>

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
                    <div className="min-w-0 flex-1 pt-0.5"><RichQuestionContent content={opt.text} /></div>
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
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] p-6 text-white shadow-lg shadow-cyan-950/20 sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-cyan-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/4 h-40 w-40 rounded-full bg-teal-400/20 blur-3xl" />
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
                  Your Exam Goal: {displayGoalHub}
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

      {/* Multi-Exam Hub Sub-Exam Type Switch Pills */}
      {subExamConfig && !loading && (
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Exam:
          </span>
          <button
            type="button"
            onClick={() => {
              setSubExamFilter("ALL");
              setSelectedSubject("All");
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
              subExamFilter === "ALL"
                ? "bg-gradient-to-r from-[#0B162C] to-[#0E7490] text-white shadow-xs"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-800"
            }`}
          >
            <span>{subExamConfig.allLabel}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                subExamFilter === "ALL"
                  ? "bg-white/20 text-white"
                  : "bg-slate-200/80 text-slate-700"
              }`}
            >
              {subExamCounts.ALL ?? 0}
            </span>
          </button>
          {subExamConfig.pills.map((pill) => {
            const active = subExamFilter === pill.id;
            const cnt = subExamCounts[pill.id] ?? 0;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setSubExamFilter(pill.id);
                  setSelectedSubject("All");
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-gradient-to-r from-[#0B162C] to-[#0E7490] text-white shadow-xs"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-800"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-200/80 text-slate-600"
                  }`}
                >
                  {cnt}
                </span>
              </button>
            );
          })}
        </div>
      )}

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
                  ? "bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#0891B2] text-white shadow-sm shadow-cyan-900/20"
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filteredChapters.map((item) => {
            const totalTests = item.testCount || 1;
            const doneTests = item.completedTestCount || 0;
            const completionPct = Math.round((doneTests / totalTests) * 100);
            const examBadges = getChapterExamBadges(item);

            return (
              <div
                key={`${item.targetExam || ""}-${item.subject}-${item.chapter}`}
                className={`group flex flex-col overflow-hidden rounded-xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  item.allCompleted
                    ? "border-emerald-400/90 bg-white shadow-xs"
                    : doneTests > 0
                    ? "border-amber-300/90 bg-white shadow-xs"
                    : "border-slate-200/90 bg-white shadow-xs hover:border-cyan-500/80"
                }`}
              >
                {/* Top Tinted Metadata Header Strip */}
                <div
                  className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${
                    item.allCompleted
                      ? "border-emerald-100 bg-emerald-50/60"
                      : doneTests > 0
                      ? "border-amber-100 bg-amber-50/50"
                      : "border-slate-100 bg-slate-50/80"
                  }`}
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-1">
                    {examBadges.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-cyan-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-cyan-900 ring-1 ring-cyan-200/80"
                      >
                        {tag}
                      </span>
                    ))}
                    {item.allCompleted ? (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100/90 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 size={10} />
                        Done
                      </span>
                    ) : doneTests > 0 ? (
                      <span className="inline-flex items-center rounded-md bg-amber-100/90 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        {doneTests}/{totalTests}
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[11px] font-bold tabular-nums text-slate-600">
                    {item.totalQuestions} Qs
                  </span>
                </div>

                {/* Vertically & Horizontally Centered Chapter Title */}
                <div className="flex min-h-[58px] flex-1 items-center justify-center px-3 py-2.5">
                  <h3 className="line-clamp-2 text-center text-[13.5px] font-bold leading-snug text-slate-900 transition-colors group-hover:text-cyan-900">
                    {item.chapter}
                  </h3>
                </div>

                {/* Bottom Anchored Difficulty Strip + CTA (Always Aligned Across Every Row) */}
                <div className="space-y-2 px-3 pb-3">
                  <div className="grid w-full grid-cols-3 divide-x divide-slate-200/80 rounded-lg border border-slate-200/80 bg-slate-50/70 py-1.5 text-center">
                    <div className="flex items-center justify-center gap-1 px-1 text-[10px] font-medium whitespace-nowrap tabular-nums text-emerald-700">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>Easy</span>
                      <strong className="font-bold">{item.easyCount || 0}</strong>
                    </div>
                    <div className="flex items-center justify-center gap-1 px-1 text-[10px] font-medium whitespace-nowrap tabular-nums text-amber-700">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>Med</span>
                      <strong className="font-bold">{item.mediumCount || 0}</strong>
                    </div>
                    <div className="flex items-center justify-center gap-1 px-1 text-[10px] font-medium whitespace-nowrap tabular-nums text-rose-700">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                      <span>Hard</span>
                      <strong className="font-bold">{item.hardCount || 0}</strong>
                    </div>
                  </div>

                  {doneTests > 0 && (
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-slate-600">
                        <span>Progress</span>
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
                    className={`inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold text-white shadow-xs transition disabled:opacity-50 ${
                      item.allCompleted
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#0891B2] hover:from-[#0B162C] hover:via-[#0E5A7A] hover:to-[#06B6D4]"
                    }`}
                  >
                    <Layers size={13} />
                    {totalTests > 1 ? `View ${totalTests} Tests` : "Open Test"}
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
