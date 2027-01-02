import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  FileCheck2,
  Search,
  Clock,
  BookOpen,
  Award,
  Lock,
  PlayCircle,
  RotateCcw,
  Sparkles,
  CalendarClock,
  CheckCircle2,
  Crown,
  Trophy,
  BookOpenCheck,
} from "lucide-react";

import { fetchAvailableExams } from "../../redux/studentExam/examThunk";
import { fetchProfile } from "../../redux/studentProfile/profileThunk";
import {
  BSEB_STREAM_OPTIONS,
  detectBsebStreamTag,
  getSavedBsebStream,
  isClass12Board,
  matchesBsebStream,
  saveBsebStream,
} from "../../utils/bsebStream";
import {
  selectAvailableExams,
  selectExamLoading,
} from "../../redux/studentExam/examSelectors";
import paymentService from "../../services/paymentService";
import {
  getSubExamConfig,
  matchesSubExamPill,
  resolveGoalHub,
} from "../../constants/examPreferences";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const makeMockPaymentId = () => `mock_payment_${Date.now()}`;

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Unable to load Razorpay checkout."));
    document.body.appendChild(script);
  });

const LENGTH_TABS = [
  { id: "ALL", label: "All Mocks" },
  { id: "FULL_LENGTH", label: "Full Length" },
  { id: "HALF_LENGTH", label: "Half Length" },
  { id: "SECTIONAL", label: "Sectional" },
];

const MOCK_TYPE_META = {
  FULL_LENGTH: {
    label: "Full Length",
    cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  HALF_LENGTH: {
    label: "Half Length",
    cls: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  SECTIONAL: {
    label: "Sectional",
    cls: "bg-purple-50 text-purple-700 border-purple-200",
  },
  GENERAL: {
    label: "Practice Mock",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  },
};


const ALP_TRADE_DEFS = [
  { id: "ELECTRICIAN", label: "Electrician", pattern: /\belectrician\b/i },
  { id: "FITTER", label: "Fitter", pattern: /\bfitter\b/i },
  { id: "ELECTRONICS_MECHANIC", label: "Electronics Mechanic", pattern: /\belectronics?\s*mechanic\b/i },
  { id: "MECHANIC_DIESEL", label: "Mechanic Diesel", pattern: /\b(mechanic\s*diesel|diesel\s*mechanic)\b/i },
  { id: "WIREMAN", label: "Wireman", pattern: /\bwireman\b/i },
  { id: "HEAT_ENGINE", label: "Heat Engine", pattern: /\bheat\s*engine\b/i },
  { id: "MACHINIST", label: "Machinist", pattern: /\bmachinist\b/i },
  { id: "RAC_MECHANIC", label: "RAC Mechanic", pattern: /\b(rac\s*mechanic|refrigeration(\s*&|\s*and)?\s*air\s*conditioning)\b/i },
  { id: "MMV", label: "Motor Vehicle (MMV)", pattern: /\b(mechanic\s*motor\s*vehicle|\bmmv\b)\b/i },
  { id: "TURNER", label: "Turner", pattern: /\bturner\b/i },
  { id: "WELDER", label: "Welder", pattern: /\bwelder\b/i },
  { id: "INSTRUMENT_MECHANIC", label: "Instrument Mechanic", pattern: /\binstrument\s*mechanic\b/i },
  { id: "ARMATURE_WINDER", label: "Armature & Coil Winder", pattern: /\barmature\b/i },
  { id: "TRACTOR_MECHANIC", label: "Tractor Mechanic", pattern: /\btractor\s*mechanic\b/i },
];

const detectAlpTrade = (exam = {}) => {
  const hay = `${exam.title || ""} ${exam.subject || ""} ${exam.description || ""}`;
  for (const def of ALP_TRADE_DEFS) {
    if (def.pattern.test(hay)) return def;
  }
  return null;
};

const detectMockStage = (exam = {}) => {
  const hay = `${exam.title || ""} ${exam.description || ""} ${exam.stage || ""} ${exam.tier || ""}`;
  if (/\bcbt\s*[-–]?\s*1\b/i.test(hay)) return "CBT_1";
  if (/\bcbt\s*[-–]?\s*2\b/i.test(hay)) {
    if (/\bpart\s*[-–]?\s*b\b/i.test(hay) || /\btrade\s*test\b/i.test(hay) || detectAlpTrade(exam)) {
      return "CBT_2_PART_B";
    }
    if (/\bpart\s*[-–]?\s*a\b/i.test(hay)) {
      return "CBT_2_PART_A";
    }
    return "CBT_2";
  }
  if (/\bpart\s*[-–]?\s*b\b/i.test(hay) && detectAlpTrade(exam)) return "CBT_2_PART_B";
  if (/\btier\s*[-–]?\s*1\b/i.test(hay)) return "TIER_1";
  if (/\btier\s*[-–]?\s*2\b/i.test(hay)) return "TIER_2";
  if (/\bpaper\s*[-–]?\s*(?:2|ii)\b/i.test(hay)) return "PAPER_2";
  if (/\bpaper\s*[-–]?\s*(?:1|i)\b/i.test(hay)) return "PAPER_1";
  return "";
};

const ALLOWED_MOCK_TYPES = new Set(["FULL_LENGTH", "HALF_LENGTH", "SECTIONAL"]);

const SUBJECT_DISPLAY_ORDER = [
  "Mathematics",
  "Hindi",
  "Sanskrit",
  "Social Science",
  "Science",
  "English",
];

const normalizeSubjectName = (raw = "") => {
  const s = String(raw || "").trim();
  const low = s.toLowerCase();
  if (low === "math" || low === "maths" || low === "mathematics") {
    return "Mathematics";
  }
  return s;
};

const formatRemainingBadge = (seconds) => {
  if (seconds === null || seconds === undefined || !Number.isFinite(Number(seconds))) {
    return "";
  }
  const total = Math.max(0, Math.floor(Number(seconds)));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  if (mins > 0) return `${mins}m ${secs}s left`;
  return `${secs}s left`;
};

const isMixedExam = (exam = {}) => {
  const mt = String(exam.mockType || "FULL_LENGTH").toUpperCase();
  if (!ALLOWED_MOCK_TYPES.has(mt)) return true;
  const subj = String(exam.subject || "").toLowerCase();
  const title = String(exam.title || "").toLowerCase();
  return subj.startsWith("mixed") || /mix(ed)?\s*test/.test(title);
};

function MockTestsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const rawExams = useSelector(selectAvailableExams);
  const exams = useMemo(() => (Array.isArray(rawExams) ? rawExams : []), [rawExams]);
  const profile = useSelector((state) => state.studentProfile?.profile);
  const loading = useSelector(selectExamLoading);

  const [lengthFilter, setLengthFilter] = useState("ALL");
  const [subExamFilter, setSubExamFilter] = useState("ALL");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [tradeFilter, setTradeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedStream, setSelectedStream] = useState(() => getSavedBsebStream());
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [paymentExamId, setPaymentExamId] = useState(null);

  useEffect(() => {
    dispatch(fetchAvailableExams());
    if (!profile) {
      dispatch(fetchProfile());
    }
  }, [dispatch, profile]);

  useEffect(() => {
    const onGoalChanged = () => {
      setSubExamFilter("ALL");
      setStageFilter("ALL");
    setTradeFilter("ALL");
      setTradeFilter("ALL");
      setSelectedSubject("All");
      dispatch(fetchAvailableExams());
    };
    window.addEventListener("rankpe:exam-changed", onGoalChanged);
    return () => window.removeEventListener("rankpe:exam-changed", onGoalChanged);
  }, [dispatch]);

  const preferredExam = profile?.preferredExam || "";
  const displayGoalHub = resolveGoalHub(preferredExam) || preferredExam;
  const subExamConfig = useMemo(
    () => getSubExamConfig(preferredExam),
    [preferredExam]
  );
  const showStreamFilter = isClass12Board(preferredExam);

  const handleStreamChange = (val) => {
    setSelectedStream(val);
    setSelectedSubject("All");
    setStageFilter("ALL");
    setTradeFilter("ALL");
    saveBsebStream(val);
  };

  // Paid tests live exclusively in Test Series; Mock Tests shows FREE mocks only.
  const freeMocks = useMemo(
    () =>
      exams.filter((exam) => {
        if (exam.isPaid || exam.inTestSeries) return false;
        if (isMixedExam(exam)) return false;
        if (showStreamFilter) {
          return matchesBsebStream(
            selectedStream,
            exam.subject,
            exam.title,
            exam.description
          );
        }
        return true;
      }),
    [exams, showStreamFilter, selectedStream]
  );

  const subExamCounts = useMemo(() => {
    if (!subExamConfig) return {};
    const map = { ALL: freeMocks.length };
    subExamConfig.pills.forEach((pill) => {
      map[pill.id] = freeMocks.filter((exam) =>
        matchesSubExamPill(pill, exam.targetExam, exam.title, exam.description)
      ).length;
    });
    return map;
  }, [freeMocks, subExamConfig]);

  const subExamScopedMocks = useMemo(() => {
    if (!subExamConfig || subExamFilter === "ALL") return freeMocks;
    const pill = subExamConfig.pills.find((p) => p.id === subExamFilter);
    if (!pill) return freeMocks;
    return freeMocks.filter((exam) =>
      matchesSubExamPill(pill, exam.targetExam, exam.title, exam.description)
    );
  }, [freeMocks, subExamConfig, subExamFilter]);

  const stageTabs = useMemo(() => {
    const lowExam = preferredExam.toLowerCase();
    const isRailway = lowExam.includes("railway") || lowExam.includes("ntpc") || lowExam.includes("alp");
    const isSscTiered =
      lowExam.includes("ssc") || lowExam.includes("cgl") || lowExam.includes("chsl") || lowExam.includes("cpo") || lowExam.includes("je");

    const stageCounts = {
      CBT_1: 0,
      CBT_2: 0,
      CBT_2_PART_A: 0,
      CBT_2_PART_B: 0,
      TIER_1: 0,
      TIER_2: 0,
      PAPER_1: 0,
      PAPER_2: 0,
    };
    subExamScopedMocks.forEach((e) => {
      const st = detectMockStage(e);
      if (st && st in stageCounts) stageCounts[st] += 1;
    });

    const hasAlpParts = stageCounts.CBT_2_PART_A > 0 || stageCounts.CBT_2_PART_B > 0;
    const totalCbt2 = stageCounts.CBT_2 + stageCounts.CBT_2_PART_A + stageCounts.CBT_2_PART_B;

    if (isRailway && (stageCounts.CBT_1 > 0 || totalCbt2 > 0)) {
      if (hasAlpParts) {
        const tabs = [
          { id: "ALL", label: "All Stages", count: subExamScopedMocks.length },
          { id: "CBT_1", label: "CBT 1", count: stageCounts.CBT_1 },
          { id: "CBT_2_PART_A", label: "CBT 2 Part A", count: stageCounts.CBT_2_PART_A + stageCounts.CBT_2 },
          { id: "CBT_2_PART_B", label: "CBT 2 Part B (Trade)", count: stageCounts.CBT_2_PART_B },
        ];
        return { label: "Exam Stage:", tabs };
      }
      return {
        label: "Exam Stage:",
        tabs: [
          { id: "ALL", label: "All Stages", count: subExamScopedMocks.length },
          { id: "CBT_1", label: "CBT 1", count: stageCounts.CBT_1 },
          { id: "CBT_2", label: "CBT 2", count: stageCounts.CBT_2 },
        ],
      };
    }

    if (isSscTiered && (stageCounts.TIER_1 > 0 || stageCounts.TIER_2 > 0)) {
      return {
        label: "Exam Tier:",
        tabs: [
          { id: "ALL", label: "All Tiers", count: subExamScopedMocks.length },
          { id: "TIER_1", label: "Tier 1", count: stageCounts.TIER_1 },
          { id: "TIER_2", label: "Tier 2", count: stageCounts.TIER_2 },
        ],
      };
    }

    if (isSscTiered && (stageCounts.PAPER_1 > 0 || stageCounts.PAPER_2 > 0)) {
      return {
        label: "Exam Paper:",
        tabs: [
          { id: "ALL", label: "All Papers", count: subExamScopedMocks.length },
          { id: "PAPER_1", label: "Paper 1", count: stageCounts.PAPER_1 },
          { id: "PAPER_2", label: "Paper 2", count: stageCounts.PAPER_2 },
        ],
      };
    }

    return null;
  }, [subExamScopedMocks, preferredExam]);

  const stageScopedMocks = useMemo(() => {
    if (!stageTabs || stageFilter === "ALL") return subExamScopedMocks;
    if (stageFilter === "CBT_2_PART_A") {
      return subExamScopedMocks.filter((exam) => {
        const st = detectMockStage(exam);
        return st === "CBT_2_PART_A" || st === "CBT_2";
      });
    }
    return subExamScopedMocks.filter((exam) => detectMockStage(exam) === stageFilter);
  }, [subExamScopedMocks, stageTabs, stageFilter]);

  const tradeTabs = useMemo(() => {
    const countsByTrade = {};
    let totalTradeTests = 0;
    stageScopedMocks.forEach((exam) => {
      const tr = detectAlpTrade(exam);
      if (tr) {
        countsByTrade[tr.id] = (countsByTrade[tr.id] || 0) + 1;
        totalTradeTests += 1;
      }
    });
    if (totalTradeTests === 0) return null;

    const pills = ALP_TRADE_DEFS.filter((def) => countsByTrade[def.id] > 0).map((def) => ({
      id: def.id,
      label: def.label,
      count: countsByTrade[def.id],
    }));

    return {
      total: stageFilter === "CBT_2_PART_B" ? stageScopedMocks.length : totalTradeTests,
      pills,
    };
  }, [stageScopedMocks, stageFilter]);

  const tradeScopedMocks = useMemo(() => {
    if (!tradeTabs || tradeFilter === "ALL") return stageScopedMocks;
    return stageScopedMocks.filter((exam) => detectAlpTrade(exam)?.id === tradeFilter);
  }, [stageScopedMocks, tradeTabs, tradeFilter]);

  const subjectOptions = useMemo(() => {
    const uniq = new Set();
    tradeScopedMocks.forEach((e) => {
      const s = normalizeSubjectName(e.subject);
      if (s) uniq.add(s);
    });
    return Array.from(uniq).sort((a, b) => {
      const ia = SUBJECT_DISPLAY_ORDER.indexOf(a);
      const ib = SUBJECT_DISPLAY_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [tradeScopedMocks]);

  const subjectScopedMocks = useMemo(() => {
    if (selectedSubject === "All") return tradeScopedMocks;
    return tradeScopedMocks.filter(
      (exam) => normalizeSubjectName(exam.subject) === selectedSubject
    );
  }, [tradeScopedMocks, selectedSubject]);

  const counts = useMemo(() => {
    const c = {
      ALL: subjectScopedMocks.length,
      FULL_LENGTH: 0,
      HALF_LENGTH: 0,
      SECTIONAL: 0,
    };
    subjectScopedMocks.forEach((e) => {
      const mt = e.mockType || "FULL_LENGTH";
      if (mt in c) c[mt] += 1;
    });
    return c;
  }, [subjectScopedMocks]);

  const filteredMocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjectScopedMocks.filter((exam) => {
      const mt = exam.mockType || "FULL_LENGTH";
      if (lengthFilter !== "ALL" && mt !== lengthFilter) return false;
      if (q) {
        const hay = `${exam.title} ${exam.subject} ${exam.targetExam || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subjectScopedMocks, lengthFilter, search]);

  const handleStartOrUnlock = async (exam) => {
    if (!exam?._id) return;
    if (exam.isAttempted && exam.attemptId) {
      navigate(`/student/result/${exam.attemptId}`);
      return;
    }

    if (exam.inProgressAttemptId) {
      navigate(`/student/exam/${exam.inProgressAttemptId}`);
      return;
    }

    if (!exam.isPaid || exam.isPurchased) {
      if (exam.status !== "ACTIVE") {
        toast.info(
          exam.status === "UPCOMING"
            ? "This mock test is scheduled for a future time."
            : "This mock test window has ended."
        );
        return;
      }
      navigate("/student/exam/instructions", { state: { exam } });
      return;
    }

    if (paymentExamId) return;

    try {
      setPaymentExamId(exam._id);
      const response = await paymentService.createOrder(exam._id);
      const data = response?.data;

      if (data?.alreadyPaid) {
        navigate("/student/exam/instructions", {
          state: { exam: { ...exam, isPurchased: true } },
        });
        return;
      }

      if (data?.mock) {
        await paymentService.verify({
          snapshotId: exam._id,
          razorpay_order_id: data.orderId,
          razorpay_payment_id: makeMockPaymentId(),
          razorpay_signature: "mock_signature",
        });
        toast.success("Payment successful! Mock test unlocked.");
        dispatch(fetchAvailableExams());
        navigate("/student/exam/instructions", {
          state: { exam: { ...exam, isPurchased: true } },
        });
        return;
      }

      if (!data?.keyId || !data?.orderId) {
        throw new Error("Payment order could not be created.");
      }

      await loadRazorpay();

      await new Promise((resolve, reject) => {
        const checkout = new window.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency || "INR",
          name: "TestVeda",
          description: exam.title,
          order_id: data.orderId,
          handler: async (paymentResponse) => {
            try {
              await paymentService.verify({
                snapshotId: exam._id,
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              });
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: {
            ondismiss: () => reject(new Error("Payment was cancelled.")),
          },
          theme: { color: "#2563eb" },
        });
        checkout.on("payment.failed", () =>
          reject(new Error("Payment failed. Please try again."))
        );
        checkout.open();
      });

      toast.success("Payment successful! Mock test unlocked.");
      dispatch(fetchAvailableExams());
      navigate("/student/exam/instructions", {
        state: { exam: { ...exam, isPurchased: true } },
      });
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Payment could not be completed."
      );
    } finally {
      setPaymentExamId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 pb-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] p-4 text-white shadow-md shadow-cyan-950/20 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-xs">
              <FileCheck2 size={14} />
              <span>Full Length &amp; Half Length Mock Tests</span>
            </div>
            <h1 className="text-xl font-bold sm:text-2xl">Mock Tests</h1>
            <p className="max-w-xl text-xs text-blue-100 sm:text-sm">
              Practice 100% free exam-oriented Full Length, Half Length and Sectional mock tests — or explore exclusive paid bundles in Test Series.
            </p>
          </div>

          <div className="w-full max-w-md">
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SSC CGL, Railway, Bihar Police, Full Mock..."
                className="w-full rounded-xl border-0 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-white/60 sm:text-sm"
              />
            </div>
          </div>
        </div>

        {/* Length Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {LENGTH_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLengthFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                lengthFilter === tab.id
                  ? "bg-white text-blue-700 shadow-xs"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  lengthFilter === tab.id
                    ? "bg-blue-100 text-blue-700"
                    : "bg-white/20 text-white"
                }`}
              >
                {counts[tab.id] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter Row: Free Badge + Target Exam + Stage/Tier Tabs + Subject-Wise Tabs */}
      <div className="space-y-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              100% Free Mock Tests
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {preferredExam ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-cyan-200">
                  <Sparkles size={12} /> {displayGoalHub}
                </span>
                {showStreamFilter && (
                  <select
                    value={selectedStream}
                    onChange={(e) => handleStreamChange(e.target.value)}
                    aria-label="Select 12th Board Stream"
                    className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    {BSEB_STREAM_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => navigate("/student/profile")}
                  className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  Change Exam
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/student/profile")}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600"
              >
                Set Exam Preference
              </button>
            )}
          </div>
        </div>

        {/* Multi-Exam Hub Sub-Exam Filter Pills */}
        {subExamConfig && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Exam:
            </span>
            <button
              type="button"
              onClick={() => {
                setSubExamFilter("ALL");
                setStageFilter("ALL");
    setTradeFilter("ALL");
      setTradeFilter("ALL");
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
                    setStageFilter("ALL");
    setTradeFilter("ALL");
      setTradeFilter("ALL");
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

        {/* CBT 1 / CBT 2 (Railway) or Tier 1 / Tier 2 (SSC) Filter */}
        {stageTabs && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {stageTabs.label}
            </span>
            {stageTabs.tabs.map((tab) => {
              const active = stageFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStageFilter(tab.id);
                    setTradeFilter("ALL");
                    setSelectedSubject("All");
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#0891B2] text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* ALP CBT 2 Part B Trade-Wise Filter Pills */}
        {tradeTabs && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Trade:
            </span>
            <button
              type="button"
              onClick={() => {
                setTradeFilter("ALL");
                setSelectedSubject("All");
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                tradeFilter === "ALL"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "border border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-100"
              }`}
            >
              <span>All Trades</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  tradeFilter === "ALL"
                    ? "bg-white/20 text-white"
                    : "bg-white text-amber-800"
                }`}
              >
                {tradeTabs.total}
              </span>
            </button>
            {tradeTabs.pills.map((tr) => {
              const active = tradeFilter === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => {
                    setTradeFilter(tr.id);
                    setSelectedSubject("All");
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-amber-600 text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
                  }`}
                >
                  <span>{tr.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    {tr.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/\b(10|10th|12|12th|board)\b/i.test(preferredExam) && subjectOptions.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Subject:
            </span>
            {["All", ...subjectOptions].map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedSubject === subj
                    ? "bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#0891B2] text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {subj === "All" ? "All Subjects" : subj}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mock Tests Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white p-3.5"
            />
          ))}
        </div>
      ) : filteredMocks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FileCheck2 size={40} className="mx-auto text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            {preferredExam
              ? `No mock tests available for ${preferredExam} yet`
              : "Set your Exam Preference first"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {preferredExam
              ? `Only mock tests for ${preferredExam} are shown here. Try clearing filters or check back soon.`
              : "Select your target exam in Profile to see exam-specific mock tests."}
          </p>
          <button
            type="button"
            onClick={() => navigate("/student/profile")}
            className="mt-4 rounded-xl bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] px-4 py-2 text-xs font-bold text-white hover:from-[#0B162C] hover:to-[#0891B2]"
          >
            {preferredExam ? "Change Exam Preference" : "Set Exam Preference"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredMocks.map((exam) => {
            const mtMeta =
              MOCK_TYPE_META[exam.mockType || "FULL_LENGTH"] ||
              MOCK_TYPE_META.FULL_LENGTH;
            const isLocked = exam.isPaid && !exam.isPurchased;
            const isBusy = paymentExamId === exam._id;

            return (
              <div
                key={exam._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${mtMeta.cls}`}
                      >
                        {mtMeta.label}
                      </span>
                      {exam.targetExam && (
                        <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                          {exam.targetExam}
                        </span>
                      )}
                      {showStreamFilter && (() => {
                        const sTag = detectBsebStreamTag(
                          exam.subject,
                          exam.title,
                          exam.description
                        );
                        if (sTag === "All") return null;
                        return (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {sTag === "Common" ? "All Streams" : sTag}
                          </span>
                        );
                      })()}
                    </div>

                    {exam.isAttempted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 size={10} /> DONE
                      </span>
                    ) : !exam.isPaid ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        FREE
                      </span>
                    ) : exam.isPurchased ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 size={11} /> UNLOCKED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        <Crown size={11} /> ₹{exam.price}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 text-sm font-bold leading-snug text-slate-900 line-clamp-2">
                    {exam.title}
                  </h3>

                  {/* Compact Single-Row Stats */}
                  <div className="mt-2.5 flex items-center justify-between gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen size={12} className="text-blue-600" />
                      {exam.totalQuestions || 0} Qs
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1">
                      <Award size={12} className="text-indigo-600" />
                      {exam.totalMarks || 0} Marks
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} className="text-cyan-600" />
                      {exam.duration || 0}m
                    </span>
                  </div>
                </div>

                {/* Action Button */}
                <div className="mt-3">
                  {exam.isAttempted && exam.attemptId ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                        <span>
                          Score: {exam.obtainedMarks ?? 0}/
                          {exam.attemptTotalMarks || exam.totalMarks || 0}
                        </span>
                        <span>{exam.percentage ?? 0}%</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/student/result/${exam.attemptId}`)}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-[11px] font-bold text-white shadow-xs transition hover:bg-emerald-700"
                        >
                          <Trophy size={13} />
                          <span>Analysis</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/student/result/${exam.attemptId}/review`)
                          }
                          className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] px-2.5 py-2 text-[11px] font-bold text-white shadow-xs transition hover:from-[#0B162C] hover:to-[#0891B2]"
                        >
                          <BookOpenCheck size={13} />
                          <span>Solutions</span>
                        </button>
                      </div>
                    </div>
                  ) : exam.status === "UPCOMING" ? (
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-700">
                      <CalendarClock size={14} />
                      <span>
                        Starts{" "}
                        {new Date(exam.startTime).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </div>
                  ) : exam.status === "EXPIRED" ? (
                    <div className="rounded-xl bg-slate-100 px-4 py-2.5 text-center text-xs font-semibold text-slate-500">
                      Test Window Ended
                    </div>
                  ) : isLocked ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStartOrUnlock(exam)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-600 disabled:opacity-60"
                    >
                      <Lock size={15} />
                      <span>
                        {isBusy ? "Processing..." : `Unlock Mock (₹${exam.price})`}
                      </span>
                    </button>
                  ) : exam.inProgressAttemptId ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                        <span>Paused • {exam.inProgressAnsweredCount || 0}/{exam.totalQuestions} done</span>
                        <span>{formatRemainingBadge(exam.inProgressRemainingSeconds)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartOrUnlock(exam)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600"
                      >
                        <RotateCcw size={14} />
                        <span>Resume Mock Test</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartOrUnlock(exam)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:from-[#0B162C] hover:to-[#0891B2]"
                    >
                      <PlayCircle size={14} />
                      <span>Start Mock Test</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

export default MockTestsPage;
