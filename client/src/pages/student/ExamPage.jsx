import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import { toast } from "sonner";

import SubmitModal from "../../components/students/exam/SubmitModal";
import QuestionCard from "../../components/students/exam/QuestionCard";
import QuestionPalette from "../../components/students/exam/QuestionPalette";
import ExamNavigation from "../../components/students/exam/ExamNavigation";
import { Languages, Maximize2, Send, ShieldCheck, X } from "lucide-react";
import ExamHeader from "../../components/students/exam/ExamHeader";
import AntiCheatWarningModal from "../../components/students/exam/AntiCheatWarningModal";
import studentExamService from "../../services/studentExamService";
import {
  fetchExamQuestions,
  saveAnswer,
  submitExam,
  updateExamProgress,
} from "../../redux/studentExam/examThunk";

import {
  saveSelectedAnswer,
  clearSelectedAnswer,
  setCurrentQuestion,
  markVisited,
  toggleReviewQuestion,
  advanceToSection,
  updateSectionRemainingSeconds,
  updateRemainingTime,
  resetExam,
} from "../../redux/studentExam/examSlice";
const EMPTY_ANSWERS = {};
const MAX_TAB_WARNINGS = 3;
function ExamPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const profilePreferredExam = useSelector((state) => state.studentProfile?.profile?.preferredExam || "");
  const [selectedLanguage, setSelectedLanguage] = useState(
    () => location.state?.language || getDefaultExamLanguage(profilePreferredExam)
  );
  const hasAutoLangAppliedRef = useRef(Boolean(location.state?.language));
  // const { attemptId } = useParams();
  const { attemptId: routeAttemptId } =
    useParams();

  const [isSubmitModalOpen, setIsSubmitModalOpen] =
    useState(false);

  const [isPaletteOpen, setIsPaletteOpen] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const submittingRef = useRef(false);
  const [pausing, setPausing] = useState(false);
  const pausingRef = useRef(false);
  const liveRemainingRef = useRef(0);
  const latestProgressRef = useRef({
    currentQuestionIndex: 0,
    visitedQuestions: [],
    reviewQuestions: [],
  });
  const [warningCount, setWarningCount] = useState(0);
  const [isWarningModalOpen, setIsWarningModalOpen] = useState(false);
  const [isAutoSubmittingCheat, setIsAutoSubmittingCheat] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullscreenPrompt, setShowFullscreenPrompt] = useState(true);

  const warningCountRef = useRef(0);
  const lastViolationTimeRef = useRef(0);
  const lastShortcutToastRef = useRef(0);
  const ignoringBlurUntilRef = useRef(0);
  const handleAutoSubmitRef = useRef(null);
  const isExamHydratedRef = useRef(false);
  const questionStartTimeRef = useRef(null);
  const questionStoredTimeRef = useRef(0);

  // Serialize exam writes because saveAnswer(),
  // saveCurrentQuestionTime(), and updateExamProgress()
  // all update the same attempt progress.
  const serverWriteQueueRef = useRef(
    Promise.resolve()
  );

  const enqueueServerWrite = useCallback(
    (operation) => {
      const next =
        serverWriteQueueRef.current
          .catch(() => undefined)
          .then(operation);

      serverWriteQueueRef.current =
        next.catch(() => undefined);

      return next;
    },
    []
  );

  const [currentQuestionTime, setCurrentQuestionTime] =
    useState(0);
  const [confidenceMap, setConfidenceMap] = useState({});
  const initialTotalTimeRef = useRef(0);
  const [initialTotalTime, setInitialTotalTime] = useState(0);
  const [elapsedExamSeconds, setElapsedExamSeconds] = useState(0);
  const getCurrentQuestionTimeSpent =
    useCallback(() => {
      if (!questionStartTimeRef.current) {
        return 0;
      }

      const timeSpent = Math.floor(
        (Date.now() -
          questionStartTimeRef.current) /
          1000
      );

      return Math.max(timeSpent, 0);
    }, []);
  const {
    title,
    subject,
    questions,
    currentQuestionIndex,
    selectedAnswers,
    visitedQuestions,
    reviewQuestions,
    remainingTime,
    sectionalTiming,
    sections,
    currentSectionIndex,
    sectionRemainingSeconds,
    loading,
    error,
  } = useSelector(
    (state) => state.studentExam
  );

  useEffect(() => {
    if (hasAutoLangAppliedRef.current) return;
    const def = getDefaultExamLanguage(profilePreferredExam, title);
    if (def === "hindi") {
      setSelectedLanguage("hindi");
      hasAutoLangAppliedRef.current = true;
    }
  }, [profilePreferredExam, title]);

  const isSectionalMode =
    Boolean(sectionalTiming) && Array.isArray(sections) && sections.length > 1;
  const activeSection = isSectionalMode
    ? sections[currentSectionIndex] || sections[0]
    : null;
  const sectionStartIndex = activeSection ? activeSection.startIndex : 0;
  const sectionEndIndex = activeSection
    ? activeSection.endIndex
    : Math.max(0, (Array.isArray(questions) ? questions.length : 1) - 1);

  const liveSectionRemainingRef = useRef(sectionRemainingSeconds);
  const currentSectionIndexRef = useRef(currentSectionIndex);
  const sectionAdvancingRef = useRef(false);

  useEffect(() => {
    liveSectionRemainingRef.current = sectionRemainingSeconds;
  }, [sectionRemainingSeconds]);

  useEffect(() => {
    currentSectionIndexRef.current = currentSectionIndex;
    sectionAdvancingRef.current = false;
  }, [currentSectionIndex]);

  const activeAttemptId =
    routeAttemptId;

  // RANKPE_OFFLINE_ANSWER_QUEUE_V1: Local persistence + 250ms debounce + auto-retry on 4G drops
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine === false
  );
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [syncingOffline, setSyncingOffline] = useState(false);
  const answerDebounceTimersRef = useRef({});
  const pendingDebouncedPayloadsRef = useRef({});
  const flushingOfflineRef = useRef(false);

  const getOfflineQueueKey = useCallback(
    (id) => (id ? `rankpe:offline-answer-queue:${id}` : null),
    []
  );

  const readOfflineQueue = useCallback(
    (id) => {
      const key = getOfflineQueueKey(id);
      if (!key) return {};
      try {
        const raw = window.localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    },
    [getOfflineQueueKey]
  );

  const writeOfflineQueue = useCallback(
    (id, queueObj) => {
      const key = getOfflineQueueKey(id);
      if (!key) return;
      const entries = Object.keys(queueObj || {});
      try {
        if (entries.length === 0) {
          window.localStorage.removeItem(key);
        } else {
          window.localStorage.setItem(key, JSON.stringify(queueObj));
        }
      } catch {
        // Ignore storage quota errors safely
      }
      setPendingOfflineCount(entries.length);
    },
    [getOfflineQueueKey]
  );

  const queueOfflineAnswer = useCallback(
    (id, payload) => {
      if (!id || !payload?.questionId) return;
      const current = readOfflineQueue(id);
      current[String(payload.questionId)] = payload;
      writeOfflineQueue(id, current);
    },
    [readOfflineQueue, writeOfflineQueue]
  );

  const isLikelyNetworkError = (err) => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
    const msg = String(err?.message || err || "").toLowerCase();
    return (
      msg.includes("network") ||
      msg.includes("timeout") ||
      msg.includes("failed to fetch") ||
      msg.includes("err_internet") ||
      msg.includes("econn")
    );
  };

  const flushOfflineAnswerQueue = useCallback(
    async ({ silent = false } = {}) => {
      if (!activeAttemptId || flushingOfflineRef.current) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;

      const queue = readOfflineQueue(activeAttemptId);
      const qIds = Object.keys(queue);
      if (qIds.length === 0) {
        setPendingOfflineCount(0);
        return;
      }

      flushingOfflineRef.current = true;
      setSyncingOffline(true);
      let syncedCount = 0;

      try {
        for (const qId of qIds) {
          const payload = queue[qId];
          try {
            await enqueueServerWrite(() =>
              dispatch(
                saveAnswer({
                  attemptId: activeAttemptId,
                  payload,
                })
              ).unwrap()
            );
            delete queue[qId];
            syncedCount += 1;
            writeOfflineQueue(activeAttemptId, queue);
          } catch (err) {
            if (isLikelyNetworkError(err)) {
              break;
            }
            // Non-network server rejection: drop stale entry to avoid infinite retry
            delete queue[qId];
            writeOfflineQueue(activeAttemptId, queue);
          }
        }
        if (syncedCount > 0 && !silent) {
          toast.success(`Synced ${syncedCount} offline answer${syncedCount > 1 ? "s" : ""}!`);
        }
      } finally {
        flushingOfflineRef.current = false;
        setSyncingOffline(false);
      }
    },
    [activeAttemptId, dispatch, enqueueServerWrite, readOfflineQueue, writeOfflineQueue]
  );

  const flushPendingDebouncedAnswers = useCallback(async () => {
    const timers = answerDebounceTimersRef.current;
    const payloads = pendingDebouncedPayloadsRef.current;
    const qIds = Object.keys(payloads);
    if (qIds.length === 0) return;

    for (const qId of qIds) {
      if (timers[qId]) {
        clearTimeout(timers[qId]);
        delete timers[qId];
      }
      const entry = payloads[qId];
      delete payloads[qId];
      if (!entry) continue;

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        queueOfflineAnswer(entry.attemptId, entry.payload);
        continue;
      }

      try {
        await enqueueServerWrite(() =>
          dispatch(
            saveAnswer({
              attemptId: entry.attemptId,
              payload: entry.payload,
            })
          ).unwrap()
        );
      } catch (err) {
        if (isLikelyNetworkError(err)) {
          queueOfflineAnswer(entry.attemptId, entry.payload);
        }
      }
    }
  }, [dispatch, enqueueServerWrite, queueOfflineAnswer]);

  useEffect(() => {
    if (!activeAttemptId) return;
    const existing = readOfflineQueue(activeAttemptId);
    const count = Object.keys(existing).length;
    setPendingOfflineCount(count);
    if (count > 0 && (typeof navigator === "undefined" || navigator.onLine !== false)) {
      flushOfflineAnswerQueue({ silent: true });
    }
  }, [activeAttemptId, readOfflineQueue, flushOfflineAnswerQueue]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      flushPendingDebouncedAnswers().then(() => flushOfflineAnswerQueue());
    };
    const handleOffline = () => {
      setIsOffline(true);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const retryInterval = setInterval(() => {
      if (typeof navigator !== "undefined" && navigator.onLine !== false) {
        flushOfflineAnswerQueue({ silent: true });
      }
    }, 8000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(retryInterval);
      Object.values(answerDebounceTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, [flushOfflineAnswerQueue, flushPendingDebouncedAnswers]);

  const examQuestions = useMemo(
    () =>
      Array.isArray(questions)
        ? questions
        : [],
    [questions]
  );

  useEffect(() => {
    if (remainingTime > 0 && initialTotalTimeRef.current === 0) {
      initialTotalTimeRef.current = remainingTime;
      liveRemainingRef.current = remainingTime;
      const t = setTimeout(() => setInitialTotalTime(remainingTime), 0);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [remainingTime]);

  useEffect(() => {
    if (initialTotalTimeRef.current > 0) {
      liveRemainingRef.current = Math.max(
        0,
        initialTotalTimeRef.current - elapsedExamSeconds
      );
    }
  }, [elapsedExamSeconds]);

  useEffect(() => {
    latestProgressRef.current = {
      currentQuestionIndex,
      visitedQuestions: Array.isArray(visitedQuestions)
        ? visitedQuestions
        : Object.keys(visitedQuestions || {}),
      reviewQuestions: Array.isArray(reviewQuestions)
        ? reviewQuestions
        : Object.keys(reviewQuestions || {}),
      ...(isSectionalMode
        ? {
            currentSectionIndex,
            sectionRemainingSeconds: liveSectionRemainingRef.current,
          }
        : {}),
    };
  }, [
    currentQuestionIndex,
    visitedQuestions,
    reviewQuestions,
    isSectionalMode,
    currentSectionIndex,
  ]);

  useEffect(() => {
    if (!examQuestions.length) return;
    const intervalId = setInterval(() => {
      setElapsedExamSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(intervalId);
  }, [examQuestions.length]);

  // SSC 2026 Sectional Countdown Engine: strict auto-lock & auto-advance at 00:00
  useEffect(() => {
    if (!isSectionalMode || !activeSection || !examQuestions.length) {
      return undefined;
    }

    const tick = setInterval(() => {
      if (submittingRef.current || pausingRef.current || sectionAdvancingRef.current) {
        return;
      }

      const cur = Number(liveSectionRemainingRef.current);
      if (!Number.isFinite(cur)) return;

      const nextSecRem = Math.max(0, cur - 1);
      liveSectionRemainingRef.current = nextSecRem;
      dispatch(updateSectionRemainingSeconds(nextSecRem));

      const upcomingTotal = sections
        .slice(currentSectionIndexRef.current + 1)
        .reduce((sum, s) => sum + Math.max(60, Number(s.durationMinutes || 15) * 60), 0);
      const nextTotalRem = nextSecRem + upcomingTotal;
      liveRemainingRef.current = nextTotalRem;
      dispatch(updateRemainingTime(nextTotalRem));

      if (nextSecRem === 0) {
        sectionAdvancingRef.current = true;
        const nextIdx = currentSectionIndexRef.current + 1;

        if (nextIdx < sections.length) {
          const nextSection = sections[nextIdx];
          const nextSectionDurationSec = Math.max(
            60,
            Number(nextSection?.durationMinutes || 15) * 60
          );

          dispatch(advanceToSection(nextIdx));

          // Immediately persist section lock on backend
          if (activeAttemptId) {
            const snap = latestProgressRef.current;
            studentExamService
              .updateExamProgress(activeAttemptId, {
                currentQuestionIndex: nextSection.startIndex,
                visitedQuestions: snap.visitedQuestions || [],
                reviewQuestions: snap.reviewQuestions || [],
                remainingSeconds:
                  nextSectionDurationSec +
                  sections
                    .slice(nextIdx + 1)
                    .reduce(
                      (sum, s) => sum + Math.max(60, Number(s.durationMinutes || 15) * 60),
                      0
                    ),
                currentSectionIndex: nextIdx,
                sectionRemainingSeconds: nextSectionDurationSec,
              })
              .catch(() => {});
          }

          toast.info(
            `Section locked! Moving to ${nextSection.name} (${nextSection.durationMinutes} min).`
          );
        } else {
          toast.info("Final section time up! Submitting your exam...");
          handleAutoSubmitRef.current?.();
        }
      }
    }, 1000);

    return () => clearInterval(tick);
  }, [
    isSectionalMode,
    activeSection,
    examQuestions.length,
    sections,
    activeAttemptId,
    dispatch,
  ]);

  useEffect(() => {
    if (!activeAttemptId || !examQuestions.length) return;

    const saveCheckpoint = (isPaused = false) => {
      if (submittingRef.current || liveRemainingRef.current <= 0) return;
      const snap = latestProgressRef.current;
      studentExamService
        .updateExamProgress(activeAttemptId, {
          currentQuestionIndex: snap.currentQuestionIndex,
          visitedQuestions: snap.visitedQuestions,
          reviewQuestions: snap.reviewQuestions,
          remainingSeconds: liveRemainingRef.current,
          ...(isSectionalMode
            ? {
                currentSectionIndex: currentSectionIndexRef.current,
                sectionRemainingSeconds: liveSectionRemainingRef.current,
              }
            : {}),
          isPaused,
        })
        .catch(() => {});
    };

    const checkpointTimer = setInterval(() => {
      saveCheckpoint(false);
    }, 15000);

    const handlePageHide = () => {
      saveCheckpoint(true);
    };

    window.addEventListener("pagehide", handlePageHide);

    return () => {
      clearInterval(checkpointTimer);
      window.removeEventListener("pagehide", handlePageHide);
      if (!submittingRef.current && !pausingRef.current) {
        saveCheckpoint(true);
      }
    };
  }, [activeAttemptId, examQuestions.length]);

  const answers =
    selectedAnswers &&
    typeof selectedAnswers === "object"
      ? selectedAnswers
      : EMPTY_ANSWERS;

  const answeredQuestions =
    Object.values(answers).filter(
      (answer) => answer !== null && answer !== undefined
    ).length;

  const totalExamSeconds = initialTotalTime || remainingTime || 0;
  const idealSecondsPerQuestion =
    examQuestions.length > 0 && totalExamSeconds > 0
      ? totalExamSeconds / examQuestions.length
      : 45;

  const paceInfo = useMemo(() => {
    if (!examQuestions.length || totalExamSeconds <= 0 || elapsedExamSeconds < 15) {
      return {
        label: "On Track",
        sublabel: `Ideal ~${Math.round(idealSecondsPerQuestion)}s/Q`,
        tooltip: `Ideal pace is ~${Math.round(idealSecondsPerQuestion)} seconds per question.`,
        badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
      };
    }

    const expectedAnswered = Math.floor(
      elapsedExamSeconds / Math.max(10, idealSecondsPerQuestion)
    );
    const deltaQ = answeredQuestions - expectedAnswered;
    const deltaMin = Math.max(
      1,
      Math.round((Math.abs(deltaQ) * idealSecondsPerQuestion) / 60)
    );

    if (deltaQ >= 2) {
      return {
        label: `Fast Pace (+${deltaMin}m)`,
        sublabel: `Ahead by ${deltaQ} Qs`,
        tooltip: `Great speed! You are ${deltaQ} questions ahead of ideal pace.`,
        badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    }
    if (deltaQ <= -2) {
      return {
        label: `Behind (-${deltaMin}m)`,
        sublabel: `Speed up • ${Math.round(idealSecondsPerQuestion)}s/Q`,
        tooltip: `You are ${Math.abs(deltaQ)} questions behind ideal pace. Skip long questions and return later.`,
        badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
      };
    }
    return {
      label: "On Track",
      sublabel: `Ideal ~${Math.round(idealSecondsPerQuestion)}s/Q`,
      tooltip: `Perfect steady pace (~${Math.round(idealSecondsPerQuestion)}s/Q).`,
      badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
    };
  }, [
    examQuestions.length,
    totalExamSeconds,
    elapsedExamSeconds,
    idealSecondsPerQuestion,
    answeredQuestions,
  ]);

  const handleConfidenceChange = (nextLevel) => {
    if (!currentQuestionId) return;
    setConfidenceMap((prev) => ({
      ...prev,
      [currentQuestionId]: nextLevel,
    }));
    const existingOpt = answers[currentQuestionId];
    if (existingOpt && activeAttemptId) {
      enqueueServerWrite(() =>
        dispatch(
          saveAnswer({
            attemptId: activeAttemptId,
            payload: {
              questionId: currentQuestionId,
              selectedAnswer: existingOpt,
              currentQuestionIndex,
              timeSpent: 0,
              confidence: nextLevel,
            },
          })
        ).unwrap()
      ).catch(() => {});
    }
  };

  const currentQuestion =
    examQuestions[
      currentQuestionIndex
    ] || null;

  const hasHindiOption = Boolean(
    currentQuestion &&
      (currentQuestion.questionHindi ||
        currentQuestion.optionAHindi ||
        currentQuestion.optionBHindi ||
        currentQuestion.optionCHindi ||
        currentQuestion.optionDHindi)
  );

  const currentQuestionForCard =
    currentQuestion
      ? {
          ...currentQuestion,

          questionText:
            selectedLanguage === "hindi" &&
            currentQuestion.questionHindi
              ? currentQuestion.questionHindi
              : currentQuestion.questionText,

          options: [
            {
              value: "A",
              text:
                selectedLanguage === "hindi" &&
                currentQuestion.optionAHindi
                  ? currentQuestion.optionAHindi
                  : currentQuestion.optionA,
            },
            {
              value: "B",
              text:
                selectedLanguage === "hindi" &&
                currentQuestion.optionBHindi
                  ? currentQuestion.optionBHindi
                  : currentQuestion.optionB,
            },
            {
              value: "C",
              text:
                selectedLanguage === "hindi" &&
                currentQuestion.optionCHindi
                  ? currentQuestion.optionCHindi
                  : currentQuestion.optionC,
            },
            {
              value: "D",
              text:
                selectedLanguage === "hindi" &&
                currentQuestion.optionDHindi
                  ? currentQuestion.optionDHindi
                  : currentQuestion.optionD,
            },
          ],
        }
      : null;

  const currentQuestionId =
    currentQuestion?.questionId || null;

  useEffect(() => {
    if (!currentQuestionId || !activeAttemptId) {
      questionStartTimeRef.current = null;
      questionStoredTimeRef.current = 0;

      return undefined;
    }

    const storageKey =
      `testveda:question-time:${activeAttemptId}:${currentQuestionId}`;

    const storedTime = Number(
      window.localStorage.getItem(storageKey)
    );

    const baseTime =
      Number.isFinite(storedTime) && storedTime >= 0
        ? Math.floor(storedTime)
        : 0;

    questionStoredTimeRef.current = baseTime;
    questionStartTimeRef.current = Date.now();

    const updateQuestionTime = () => {
      const elapsed = Math.max(
        0,
        Math.floor(
          (Date.now() -
            questionStartTimeRef.current) /
            1000
        )
      );

      const totalTime =
        questionStoredTimeRef.current +
        elapsed;

      setCurrentQuestionTime(totalTime);

      window.localStorage.setItem(
        storageKey,
        String(totalTime)
      );
    };

    const interval = setInterval(
      updateQuestionTime,
      1000
    );

    return () => {
      clearInterval(interval);

      updateQuestionTime();

      questionStartTimeRef.current = null;
    };
  }, [
    currentQuestionId,
    activeAttemptId,
  ]);

  useEffect(() => {
    if (!routeAttemptId) {
      toast.error(
        "Invalid exam attempt."
      );

      navigate(
        "/student/exams",
        {
          replace: true,
        }
      );

      return;
    }

    isExamHydratedRef.current = false;

    dispatch(resetExam());

    dispatch(
      fetchExamQuestions(
        routeAttemptId
      )
    )
      .unwrap()
      .then(() => {
        isExamHydratedRef.current = true;
      })
      .catch(() => {
        isExamHydratedRef.current = false;
      });
  }, [
    dispatch,
    routeAttemptId,
    navigate,
  ]);

  useEffect(() => {
    if (!currentQuestionId) {
      return;
    }

    dispatch(
      markVisited(
        currentQuestionId
      )
    );
  }, [
    dispatch,
    currentQuestionId,
  ]);

  useEffect(() => {
    if (!isExamHydratedRef.current) {
      return;
    }

    if (!activeAttemptId) {
      return;
    }

    if (
      !Number.isInteger(
        currentQuestionIndex
      )
    ) {
      return;
    }

    const progressPayload = {
      attemptId: activeAttemptId,

      currentQuestionIndex,

      visitedQuestions:
        Array.isArray(visitedQuestions)
          ? visitedQuestions
          : Object.keys(visitedQuestions || {}),

      reviewQuestions:
        Array.isArray(reviewQuestions)
          ? reviewQuestions
          : Object.keys(reviewQuestions || {}),
      ...(liveRemainingRef.current > 0
        ? { remainingSeconds: liveRemainingRef.current }
        : {}),
      ...(isSectionalMode
        ? {
            currentSectionIndex: currentSectionIndexRef.current,
            sectionRemainingSeconds: liveSectionRemainingRef.current,
          }
        : {}),
    };

    const timer = setTimeout(() => {
      enqueueServerWrite(() =>
        dispatch(
          updateExamProgress(
            progressPayload
          )
        ).unwrap()
      ).catch((error) => {
        console.error(
          "Progress save failed:",
          error
        );
      });
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [
    dispatch,
    enqueueServerWrite,
    activeAttemptId,
    currentQuestionIndex,
    visitedQuestions,
    reviewQuestions,
  ]);

  const handleOptionSelect = useCallback(
    async (selectedOption) => {
      const timeSpent = Math.max(
        0,
        Math.floor(
          (Date.now() -
            questionStartTimeRef.current) /
            1000
        )
      );

      if (!currentQuestionId || !activeAttemptId) {
        return;
      }

      const validAnswers = ["A", "B", "C", "D"];

      if (
        selectedOption !== null &&
        !validAnswers.includes(selectedOption)
      ) {
        toast.error("Invalid answer selected.");
        return;
      }

      if (selectedOption === null) {
        dispatch(
          clearSelectedAnswer({
            questionId: currentQuestionId,
          })
        );
      } else {
        dispatch(
          saveSelectedAnswer({
            questionId: currentQuestionId,
            answer: selectedOption,
          })
        );
      }

      try {
        const totalQuestionTime =
          questionStoredTimeRef.current +
          timeSpent;

        questionStoredTimeRef.current =
          totalQuestionTime;

        window.localStorage.setItem(
          `testveda:question-time:${activeAttemptId}:${currentQuestionId}`,
          String(totalQuestionTime)
        );

        setCurrentQuestionTime(
          totalQuestionTime
        );

        questionStartTimeRef.current =
          Date.now();

        const qIdSnapshot = currentQuestionId;
        const qIdxSnapshot = currentQuestionIndex;
        const confSnapshot = confidenceMap[qIdSnapshot] || "SURE";
        const answerPayload = {
          questionId: qIdSnapshot,
          selectedAnswer: selectedOption,
          currentQuestionIndex: qIdxSnapshot,
          timeSpent: totalQuestionTime,
          confidence: confSnapshot,
        };

        // If offline right now, buffer immediately in localStorage without failing UI
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          queueOfflineAnswer(activeAttemptId, answerPayload);
          return;
        }

        // Debounce rapid clicks on the same question (250ms) while keeping UI instant
        const key = String(qIdSnapshot);
        if (answerDebounceTimersRef.current[key]) {
          clearTimeout(answerDebounceTimersRef.current[key]);
        }
        pendingDebouncedPayloadsRef.current[key] = {
          attemptId: activeAttemptId,
          payload: answerPayload,
        };

        answerDebounceTimersRef.current[key] = setTimeout(async () => {
          delete answerDebounceTimersRef.current[key];
          const entry = pendingDebouncedPayloadsRef.current[key];
          delete pendingDebouncedPayloadsRef.current[key];
          if (!entry) return;

          if (typeof navigator !== "undefined" && navigator.onLine === false) {
            queueOfflineAnswer(entry.attemptId, entry.payload);
            return;
          }

          try {
            await enqueueServerWrite(() =>
              dispatch(
                saveAnswer({
                  attemptId: entry.attemptId,
                  payload: entry.payload,
                })
              ).unwrap()
            );
          } catch (error) {
            if (isLikelyNetworkError(error)) {
              queueOfflineAnswer(entry.attemptId, entry.payload);
              return;
            }
            console.error("Save answer failed:", error);
            toast.error(error || "Failed to save your answer.");
            dispatch(fetchExamQuestions(entry.attemptId));
          }
        }, 250);
      } catch (error) {
        console.error("Save answer failed:", error);
        toast.error(error || "Failed to save your answer.");
      }
    },
    [
      dispatch,
      enqueueServerWrite,
      currentQuestionId,
      activeAttemptId,
      currentQuestionIndex,
      confidenceMap,
      queueOfflineAnswer,
    ]
  );

  const saveCurrentQuestionTime =
    useCallback((options = {}) => {
      const { force = false } = options;
      const currentQuestion =
        examQuestions[currentQuestionIndex];

      if (!currentQuestion || !activeAttemptId) {
        return Promise.resolve();
      }

      const questionId =
        currentQuestion.questionId ||
        currentQuestion._id;

      if (!questionId) {
        return Promise.resolve();
      }

      const storageKey =
        `testveda:question-time:${activeAttemptId}:${questionId}`;

      const elapsed = Math.max(
        0,
        getCurrentQuestionTimeSpent()
      );

      if (!force && elapsed < 1) {
        return Promise.resolve();
      }

      const timeSpent =
        questionStoredTimeRef.current +
        elapsed;

      questionStoredTimeRef.current =
        timeSpent;

      window.localStorage.setItem(
        storageKey,
        String(timeSpent)
      );

      setCurrentQuestionTime(
        timeSpent
      );

      questionStartTimeRef.current =
        Date.now();

      const answerSnapshot = answers[questionId] ?? null;
      const indexSnapshot = currentQuestionIndex;

      return enqueueServerWrite(() =>
        studentExamService.saveAnswer(
          activeAttemptId,
          {
            questionId,
            selectedAnswer: answerSnapshot,
            currentQuestionIndex: indexSnapshot,
            timeSpent,
          }
        )
      ).catch((error) => {
        console.error(
          "Failed to save question time:",
          error
        );
      });
    }, [
      activeAttemptId,
      examQuestions,
      currentQuestionIndex,
      answers,
      getCurrentQuestionTimeSpent,
      enqueueServerWrite,
    ]);

  const handlePrevious =
    useCallback(() => {
      const minIdx = isSectionalMode ? sectionStartIndex : 0;
      if (currentQuestionIndex <= minIdx) {
        return;
      }

      saveCurrentQuestionTime();

      dispatch(
        setCurrentQuestion(
          currentQuestionIndex - 1
        )
      );
    }, [
      dispatch,
      currentQuestionIndex,
      isSectionalMode,
      sectionStartIndex,
      saveCurrentQuestionTime,
    ]);

  const handleNext =
    useCallback(() => {
      const maxIdx = isSectionalMode
        ? sectionEndIndex
        : examQuestions.length - 1;
      if (currentQuestionIndex >= maxIdx) {
        return;
      }

      saveCurrentQuestionTime();

      dispatch(
        setCurrentQuestion(
          currentQuestionIndex + 1
        )
      );
    }, [
      dispatch,
      currentQuestionIndex,
      examQuestions.length,
      isSectionalMode,
      sectionEndIndex,
      saveCurrentQuestionTime,
    ]);

  const handleQuestionClick =
    useCallback(
      (index) => {
        const minIdx = isSectionalMode ? sectionStartIndex : 0;
        const maxIdx = isSectionalMode
          ? sectionEndIndex
          : examQuestions.length - 1;
        if (
          index < minIdx ||
          index > maxIdx ||
          index === currentQuestionIndex
        ) {
          return;
        }

        saveCurrentQuestionTime();

        dispatch(
          setCurrentQuestion(index)
        );
      },
      [
        dispatch,
        examQuestions.length,
        currentQuestionIndex,
        isSectionalMode,
        sectionStartIndex,
        sectionEndIndex,
        saveCurrentQuestionTime,
      ]
    );

  const handleToggleReview =
    useCallback(() => {
      if (!currentQuestionId) {
        return;
      }

      dispatch(
        toggleReviewQuestion(
          currentQuestionId
        )
      );
    }, [
      dispatch,
      currentQuestionId,
    ]);

  const handleOpenSubmitModal =
    useCallback(() => {
      if (
        submitting ||
        submittingRef.current
      ) {
        return;
      }

      setIsSubmitModalOpen(true);
    }, [submitting]);

  const handleCloseSubmitModal =
    useCallback(() => {
      if (submitting) {
        return;
      }

      setIsSubmitModalOpen(false);
    }, [submitting]);

  const handlePauseExam = useCallback(async () => {
    if (!activeAttemptId || submittingRef.current || pausingRef.current) {
      return;
    }

    pausingRef.current = true;
    setPausing(true);

    try {
      await saveCurrentQuestionTime({ force: true });
      await serverWriteQueueRef.current;

      const snap = latestProgressRef.current;
      await studentExamService.updateExamProgress(activeAttemptId, {
        currentQuestionIndex: snap.currentQuestionIndex,
        visitedQuestions: snap.visitedQuestions,
        reviewQuestions: snap.reviewQuestions,
        remainingSeconds: liveRemainingRef.current,
        ...(isSectionalMode
          ? {
              currentSectionIndex: currentSectionIndexRef.current,
              sectionRemainingSeconds: liveSectionRemainingRef.current,
            }
          : {}),
        isPaused: true,
      });

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      toast.success("Test paused! You can resume anytime from where you left off.");
      navigate("/student/mock-tests", { replace: true });
    } catch (err) {
      console.error("Pause failed:", err);
      toast.error("Could not pause right now. Please try again.");
      pausingRef.current = false;
      setPausing(false);
    }
  }, [activeAttemptId, navigate, saveCurrentQuestionTime]);

  const handleSubmitExam =
    useCallback(async () => {
      if (
        !activeAttemptId ||
        submittingRef.current
      ) {
        return;
      }

      submittingRef.current = true;
      setSubmitting(true);

      try {
        await flushPendingDebouncedAnswers();
        await flushOfflineAnswerQueue({ silent: true });
        await saveCurrentQuestionTime({ force: true });
        await serverWriteQueueRef.current;

        await dispatch(
          submitExam(
            activeAttemptId
          )
        ).unwrap();

        setIsSubmitModalOpen(false);
        window.sessionStorage.removeItem(`testveda:exam-warnings:${activeAttemptId}`);
        writeOfflineQueue(activeAttemptId, {});
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }

        navigate(
          `/student/result/${activeAttemptId}`,
          {
            replace: true,
          }
        );
      } catch (error) {
        console.error(
          "Submit failed:",
          error
        );

        toast.error(
          error ||
            "Failed to submit exam. Please try again."
        );
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    }, [
      dispatch,
      activeAttemptId,
      navigate,
      saveCurrentQuestionTime,
    ]);

  const handleAutoSubmit =
    useCallback(async () => {
      if (
        !activeAttemptId ||
        submittingRef.current
      ) {
        return;
      }

      submittingRef.current = true;
      setSubmitting(true);

      try {
        await flushPendingDebouncedAnswers();
        await flushOfflineAnswerQueue({ silent: true });
        await saveCurrentQuestionTime({ force: true });
        await serverWriteQueueRef.current;

        await dispatch(
          submitExam(
            activeAttemptId
          )
        ).unwrap();

        window.sessionStorage.removeItem(`testveda:exam-warnings:${activeAttemptId}`);
        writeOfflineQueue(activeAttemptId, {});
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }

        navigate(
          `/student/result/${activeAttemptId}`,
          {
            replace: true,
          }
        );
      } catch (error) {
        console.error(
          "Auto submit failed:",
          error
        );

        toast.error(
          error ||
            "Exam could not be submitted automatically."
        );
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    }, [
      dispatch,
      activeAttemptId,
      navigate,
      saveCurrentQuestionTime,
    ]);

  useEffect(() => {
    handleAutoSubmitRef.current = handleAutoSubmit;
  }, [handleAutoSubmit]);

  const isExamActive = Boolean(
    !loading &&
      !error &&
      activeAttemptId &&
      examQuestions.length > 0 &&
      !submitting
  );

  useEffect(() => {
    if (!activeAttemptId) return;
    const saved = Number(
      window.sessionStorage.getItem(`testveda:exam-warnings:${activeAttemptId}`)
    );
    const validSaved =
      Number.isFinite(saved) && saved > 0
        ? Math.min(Math.floor(saved), MAX_TAB_WARNINGS)
        : 0;
    warningCountRef.current = validSaved;
    const t = setTimeout(() => setWarningCount(validSaved), 0);
    return () => clearTimeout(t);
  }, [activeAttemptId]);

  const supportsFullscreen =
    typeof document !== "undefined" &&
    Boolean(
      document.fullscreenEnabled ||
        document.documentElement?.requestFullscreen
    );

  const handleToggleFullscreen = useCallback(() => {
    if (!supportsFullscreen) return;
    ignoringBlurUntilRef.current = Date.now() + 1000;

    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => {
          setShowFullscreenPrompt(false);
        })
        .catch(() => {
          toast.info("Fullscreen mode is not supported on this browser.");
        });
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, [supportsFullscreen]);

  const handleReturnToExam = useCallback(() => {
    setIsWarningModalOpen(false);
    if (supportsFullscreen && !document.fullscreenElement) {
      ignoringBlurUntilRef.current = Date.now() + 1000;
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }, [supportsFullscreen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        setShowFullscreenPrompt(false);
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!isExamActive) return undefined;

    let blurTimer = null;

    const recordViolation = () => {
      if (submittingRef.current) return;

      const now = Date.now();
      if (now - lastViolationTimeRef.current < 1500) {
        return;
      }
      lastViolationTimeRef.current = now;

      const nextCount = Math.min(
        warningCountRef.current + 1,
        MAX_TAB_WARNINGS
      );
      warningCountRef.current = nextCount;
      setWarningCount(nextCount);

      if (activeAttemptId) {
        window.sessionStorage.setItem(
          `testveda:exam-warnings:${activeAttemptId}`,
          String(nextCount)
        );
      }

      setIsWarningModalOpen(true);

      if (nextCount >= MAX_TAB_WARNINGS) {
        setIsAutoSubmittingCheat(true);
        toast.error(
          `Maximum warnings (${MAX_TAB_WARNINGS}/${MAX_TAB_WARNINGS}) reached. Auto-submitting your exam...`
        );
        if (typeof handleAutoSubmitRef.current === "function") {
          handleAutoSubmitRef.current();
        }
      } else {
        toast.warning(
          `Warning ${nextCount}/${MAX_TAB_WARNINGS}: Tab switching is not allowed during the exam.`
        );
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation();
      }
    };

    const handleWindowBlur = () => {
      if (Date.now() < ignoringBlurUntilRef.current) return;
      blurTimer = setTimeout(() => {
        if (!document.hasFocus() && !document.hidden) {
          recordViolation();
        }
      }, 250);
    };

    const handleWindowFocus = () => {
      if (blurTimer) {
        clearTimeout(blurTimer);
        blurTimer = null;
      }
    };

    const notifyBlockedAction = () => {
      const now = Date.now();
      if (now - lastShortcutToastRef.current > 2500) {
        lastShortcutToastRef.current = now;
        toast.warning("Copy, paste, and right-click are disabled during the exam.");
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      notifyBlockedAction();
    };

    const handleClipboard = (e) => {
      e.preventDefault();
      notifyBlockedAction();
    };

    const handleKeyDown = (e) => {
      const key = e.key?.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      const isBlockedShortcut =
        e.key === "F12" ||
        (ctrlOrMeta && ["c", "v", "x", "a", "u", "s", "p"].includes(key)) ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key));

      if (isBlockedShortcut) {
        e.preventDefault();
        notifyBlockedAction();
      }
    };

    const handleBeforeUnload = (e) => {
      if (submittingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleClipboard);
    document.addEventListener("cut", handleClipboard);
    document.addEventListener("paste", handleClipboard);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      if (blurTimer) clearTimeout(blurTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleClipboard);
      document.removeEventListener("cut", handleClipboard);
      document.removeEventListener("paste", handleClipboard);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isExamActive, activeAttemptId]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div
          className="text-center"
          role="status"
          aria-live="polite"
        >
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />

          <h2 className="mt-5 text-xl font-semibold text-slate-700">
            Loading Exam...
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Please wait while your exam is loaded.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">

          <h2 className="text-xl font-bold text-red-600">
            Unable to Load Exam
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/student/exams",
                {
                  replace: true,
                }
              )
            }
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Back to Exams
          </button>

        </div>
      </div>
    );
  }

  if (!examQuestions.length) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">

          <h2 className="text-xl font-bold text-slate-700">
            No Questions Found
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Questions are not available for this exam.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/student/exams",
                {
                  replace: true,
                }
              )
            }
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Back to Exams
          </button>

        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">

          <h2 className="text-xl font-bold text-red-600">
            Invalid Question
          </h2>

          <p className="mt-3 text-sm text-slate-600">
            The current question could not be loaded.
          </p>

          <button
            type="button"
            onClick={() =>
              dispatch(
                fetchExamQuestions(
                  activeAttemptId
                )
              )
            }
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Reload Exam
          </button>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen select-none bg-gray-100 p-3 sm:p-5 lg:p-6">

      <ExamHeader
        title={title}
        subject={subject}
        remainingTime={
          remainingTime
        }
        answeredQuestions={
          answeredQuestions
        }
        totalQuestions={
          examQuestions.length
        }
        onTimeUp={
          handleAutoSubmit
        }
        onOpenPalette={() =>
          setIsPaletteOpen(true)
        }
        warningCount={warningCount}
        maxWarnings={MAX_TAB_WARNINGS}
        isFullscreen={isFullscreen}
        onToggleFullscreen={
          supportsFullscreen ? handleToggleFullscreen : undefined
        }
        paceInfo={paceInfo}
        onPauseExam={handlePauseExam}
        pausing={pausing}
        sectionalTiming={isSectionalMode}
        sections={sections}
        currentSectionIndex={currentSectionIndex}
        sectionRemainingSeconds={sectionRemainingSeconds}
      />

      {(isOffline || pendingOfflineCount > 0) && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 sm:text-sm"
        >
          <span>
            {isOffline
              ? `Internet disconnected — ${pendingOfflineCount} answer${pendingOfflineCount === 1 ? "" : "s"} saved safely on your device. Auto-sync will run as soon as you reconnect.`
              : syncingOffline
              ? `Reconnected! Syncing ${pendingOfflineCount} saved answer${pendingOfflineCount === 1 ? "" : "s"}...`
              : `${pendingOfflineCount} saved answer${pendingOfflineCount === 1 ? "" : "s"} waiting to sync.`}
          </span>
          {!isOffline && pendingOfflineCount > 0 && !syncingOffline && (
            <button
              type="button"
              onClick={() => flushOfflineAnswerQueue()}
              className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Sync Now
            </button>
          )}
        </div>
      )}

      {supportsFullscreen && !isFullscreen && showFullscreenPrompt && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900 sm:text-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="shrink-0 text-blue-600" />
            <span>
              Anti-cheat active: Avoid switching tabs (max {MAX_TAB_WARNINGS} warnings). Use Fullscreen for best exam experience.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <Maximize2 size={13} />
              Enter Fullscreen
            </button>
            <button
              type="button"
              onClick={() => setShowFullscreenPrompt(false)}
              aria-label="Dismiss fullscreen banner"
              className="rounded-lg p-1 text-blue-700 transition hover:bg-blue-100"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Live Language Switcher (English / Hindi) */}
      {hasHindiOption && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-xs">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 sm:text-sm">
            <Languages size={16} className="text-blue-600" />
            Question Language:
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setSelectedLanguage("english")}
              className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
                selectedLanguage === "english"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setSelectedLanguage("hindi")}
              className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
                selectedLanguage === "hindi"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-4">

        <div className="lg:col-span-3">
          <QuestionCard
            question={
              currentQuestionForCard
            }
            questionNumber={
              currentQuestionIndex + 1
            }
            totalQuestions={
              examQuestions.length
            }
            selectedAnswer={
              answers[
                currentQuestionId
              ]
            }
            questionTime={
              currentQuestionTime
            }
            idealSecondsPerQuestion={
              idealSecondsPerQuestion
            }
            confidence={
              confidenceMap[currentQuestionId] || "SURE"
            }
            onConfidenceChange={
              handleConfidenceChange
            }
            onOptionSelect={
              handleOptionSelect
            }
          />

          <div className="mt-4">
            <ExamNavigation
              currentQuestionIndex={
                currentQuestionIndex
              }
              totalQuestions={
                examQuestions.length
              }
              isFirstQuestion={
                currentQuestionIndex <= (isSectionalMode ? sectionStartIndex : 0)
              }
              isLastQuestion={
                currentQuestionIndex >=
                (isSectionalMode ? sectionEndIndex : examQuestions.length - 1)
              }
              isMarkedForReview={
                Array.isArray(reviewQuestions)
                  ? reviewQuestions.some(
                      (id) =>
                        id?.toString() ===
                        currentQuestionId?.toString()
                    )
                  : Boolean(
                      reviewQuestions?.[
                        currentQuestionId
                      ]
                    )
              }
              onPrevious={
                handlePrevious
              }
              onNext={handleNext}
              onToggleReview={
                handleToggleReview
              }
              loading={submitting}
            />
          </div>

          <div className="mt-3 lg:hidden">
            <button
              type="button"
              onClick={handleOpenSubmitModal}
              disabled={submitting}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              <span>{submitting ? "Submitting..." : "Submit Exam"}</span>
            </button>
          </div>
        </div>

        <div className="hidden lg:block">
          <QuestionPalette
            questions={
              examQuestions
            }
            currentQuestionIndex={
              currentQuestionIndex
            }
            visitedQuestions={
              visitedQuestions
            }
            selectedAnswers={
              answers
            }
            reviewQuestions={
              reviewQuestions
            }
            onQuestionClick={
              handleQuestionClick
            }
            sectionStartIndex={isSectionalMode ? sectionStartIndex : 0}
            sectionEndIndex={isSectionalMode ? sectionEndIndex : null}
            sectionLabel={activeSection?.name || ""}
          />

          <button
            type="button"
            onClick={handleOpenSubmitModal}
            disabled={submitting}
            className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={16} />
            <span>{submitting ? "Submitting..." : "Submit Exam"}</span>
          </button>
        </div>

      </div>

      {isPaletteOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setIsPaletteOpen(false)}
        >
          <div
            className="h-full w-full max-w-xs overflow-y-auto bg-slate-50 p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <QuestionPalette
              questions={examQuestions}
              currentQuestionIndex={currentQuestionIndex}
              visitedQuestions={visitedQuestions}
              selectedAnswers={answers}
              reviewQuestions={reviewQuestions}
              onQuestionClick={handleQuestionClick}
              onClose={() => setIsPaletteOpen(false)}
              sectionStartIndex={isSectionalMode ? sectionStartIndex : 0}
              sectionEndIndex={isSectionalMode ? sectionEndIndex : null}
              sectionLabel={activeSection?.name || ""}
            />
            <button
              type="button"
              onClick={() => {
                setIsPaletteOpen(false);
                handleOpenSubmitModal();
              }}
              disabled={submitting}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              <span>{submitting ? "Submitting..." : "Submit Exam"}</span>
            </button>
          </div>
        </div>
      )}

      <SubmitModal
        isOpen={
          isSubmitModalOpen
        }
        onClose={
          handleCloseSubmitModal
        }
        onConfirm={
          handleSubmitExam
        }
        answeredQuestions={
          answeredQuestions
        }
        totalQuestions={
          examQuestions.length
        }
        loading={submitting}
      />

      <AntiCheatWarningModal
        isOpen={isWarningModalOpen}
        warningCount={warningCount}
        maxWarnings={MAX_TAB_WARNINGS}
        isAutoSubmitting={isAutoSubmittingCheat}
        onReturnToExam={handleReturnToExam}
      />

    </div>
  );
}

export default ExamPage;
