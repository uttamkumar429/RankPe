import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Calendar,
  Check,
  ClipboardList,
  Clock,
  Flame,
  Layers,
  Search,
} from "lucide-react";

import pyqService from "../../services/pyqService";

const PYQ_TABS = [
  { id: "full", label: "Full-Length Papers", short: "Full Papers", icon: ClipboardList },
  { id: "subject", label: "Subject-Wise PYQ", short: "Subject-Wise", icon: BookOpen },
  { id: "chapter", label: "Chapter-Wise PYQ", short: "Chapter-Wise", icon: Layers },
  { id: "repeated", label: "Most Repeated / VVI", short: "Most Repeated", icon: Flame },
];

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

const formatScore = (val = 0) => {
  const num = Number(val) || 0;
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
};

const getPyqDraft = (pyqId) => {
  try {
    const raw = window.localStorage.getItem(`rankpe:pyq-draft:${pyqId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.updatedAt && Date.now() - parsed.updatedAt > 7 * 24 * 60 * 60 * 1000) {
      window.localStorage.removeItem(`rankpe:pyq-draft:${pyqId}`);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const formatShiftLabel = (raw, year) => {
  if (!raw) return "";
  let out = String(raw).trim();
  if (year) {
    out = out.replace(new RegExp(`\\b${year}\\b`, "g"), "");
  }
  out = out.replace(/[•·.]\s*S(\d+)\b/gi, " Shift $1");
  out = out.replace(/\bshift\s*[-:]?\s*(\d+)\b/gi, "Shift $1");
  out = out.replace(/\s+/g, " ").replace(/^[•·\-\s]+|[•·\-\s]+$/g, "").trim();
  return out;
};

const getCardTitleAndBadge = (pyq) => {
  const rawTitle = String(pyq.paperName || "").trim();
  let cleanTitle = rawTitle;
  let extractedShift = "";

  const parenMatch = rawTitle.match(/\s*\(([^)]*(?:shift|s\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{4})[^)]*)\)\s*$/i);
  if (parenMatch) {
    extractedShift = parenMatch[1].trim();
    cleanTitle = rawTitle.slice(0, parenMatch.index).trim();
  } else {
    const dashMatch = rawTitle.match(/\s*[-–—|]\s*(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[^$]*)$/i);
    if (dashMatch) {
      extractedShift = dashMatch[1].trim();
      cleanTitle = rawTitle.slice(0, dashMatch.index).trim();
    }
  }

  if (!cleanTitle) cleanTitle = rawTitle;

  const shiftText = formatShiftLabel(pyq.examDateShift || extractedShift, pyq.year);
  const tierNorm = String(pyq.tier || "").trim();
  const titleAlreadyHasTier =
    tierNorm &&
    cleanTitle.toLowerCase().replace(/[-_\s]+/g, "").includes(
      tierNorm.toLowerCase().replace(/[-_\s]+/g, "")
    );

  let baseBadge = "";
  if (pyq.pyqType === "chapter" && pyq.chapter) {
    baseBadge = `${pyq.subject} • ${pyq.year}`;
  } else if (shiftText) {
    baseBadge = `${pyq.year} • ${shiftText}`;
  } else {
    baseBadge = `${pyq.year} • ${pyq.subject}`;
  }

  const topBadge = tierNorm && !titleAlreadyHasTier ? `${tierNorm} • ${baseBadge}` : baseBadge;
  return { displayTitle: cleanTitle, topBadge };
};

function PYQPage() {
  const navigate = useNavigate();

  const [data, setData] = useState({
    preferredExam: "",
    preferenceRequired: false,
    pyqs: [],
  });
  const [activeTab, setActiveTab] = useState("full");
  const [selectedYear, setSelectedYear] = useState("ALL");
  const [selectedTier, setSelectedTier] = useState("ALL");
  const [selectedSubject, setSelectedSubject] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await pyqService.getPYQs({});
      const payload = response.data || {
        preferredExam: "",
        preferenceRequired: false,
        pyqs: [],
      };
      setData(payload);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load PYQ mock tests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const allPyqs = useMemo(
    () =>
      (data.pyqs || []).map((p) => ({
        ...p,
        pyqType: p.pyqType || "full",
      })),
    [data.pyqs]
  );

  // Tab counts
  const tabCounts = useMemo(() => {
    const counts = { full: 0, subject: 0, chapter: 0, repeated: 0 };
    for (const p of allPyqs) {
      const k = counts[p.pyqType] !== undefined ? p.pyqType : "full";
      counts[k] += 1;
    }
    return counts;
  }, [allPyqs]);

  // Papers in active tab
  const tabPyqs = useMemo(
    () => allPyqs.filter((p) => (p.pyqType || "full") === activeTab),
    [allPyqs, activeTab]
  );

  // Dynamic Year & Subject filters for active tab
  const availableYears = useMemo(
    () =>
      Array.from(new Set(tabPyqs.map((p) => p.year).filter(Boolean))).sort(
        (a, b) => b - a
      ),
    [tabPyqs]
  );

  const availableSubjects = useMemo(
    () =>
      Array.from(
        new Set(
          tabPyqs
            .map((p) => String(p.subject || "").trim())
            .filter((s) => s && s.toLowerCase() !== "all subjects")
        )
      ).sort(),
    [tabPyqs]
  );

  // Reset sub-filters when switching tab
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSelectedYear("ALL");
    setSelectedTier("ALL");
    setSelectedSubject("ALL");
  };


  const isSscExam = useMemo(
    () => String(data.preferredExam || "").toUpperCase().startsWith("SSC"),
    [data.preferredExam]
  );

  const availableTiers = useMemo(() => {
    const found = new Set(tabPyqs.map((p) => p.tier).filter(Boolean));
    if (isSscExam) {
      found.add("Tier 1");
      found.add("Tier 2");
    }
    const order = ["Tier 1", "Tier 2", "CBT 1", "CBT 2"];
    return [...found].sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [tabPyqs, isSscExam]);

  const filteredPyqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tabPyqs.filter((p) => {
      if (selectedTier !== "ALL" && String(p.tier || "") !== selectedTier) {
        return false;
      }
      if (selectedYear !== "ALL" && String(p.year) !== String(selectedYear)) {
        return false;
      }
      if (
        selectedSubject !== "ALL" &&
        String(p.subject || "").trim() !== selectedSubject
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.paperName} ${p.tier || ""} ${p.examDateShift || ""} ${p.subject || ""} ${p.chapter || ""} ${p.year || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tabPyqs, selectedTier, selectedYear, selectedSubject, search]);

  return (
    <div className="space-y-5">
      {/* Unified Eye-Safe Midnight Navy -> Ocean Teal Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#133A5A] to-[#0E7490] p-5 text-white shadow-md sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-cyan-100">
              <ClipboardList size={14} />
              All-in-One PYQ Mock Hub
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Previous Year Question Tests
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-100">
              {data.preferredExam
                ? `Practice ${data.preferredExam} shift-wise full papers, subject sets, chapter-wise & most repeated PYQs in real CBT exam mode.`
                : "Set your preferred exam in Profile to attempt PYQ mock tests."}
            </p>
          </div>
          <div className="inline-flex w-fit items-center rounded-xl bg-white/15 px-4 py-2 text-xs font-extrabold text-white backdrop-blur-xs sm:text-sm">
            {allPyqs.length} Total PYQ Test{allPyqs.length === 1 ? "" : "s"}
          </div>
        </div>
      </div>

      {/* Preferred Exam Warning */}
      {data.preferenceRequired && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-800 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
          Please set your preferred exam from{" "}
          <Link className="underline" to="/student/profile">
            Profile
          </Link>{" "}
          first.
        </div>
      )}

      {/* 4-Tab Bar (Full-Length | Subject-Wise | Chapter-Wise | Most Repeated) */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs sm:grid-cols-4 dark:border-slate-700 dark:bg-slate-800">
        {PYQ_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const count = tabCounts[tab.id] || 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                isActive
                  ? "bg-gradient-to-r from-[#0F172A] to-[#0E7490] text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <Icon size={16} className="shrink-0" />
              <span className="truncate">{tab.short}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + Dynamic Year / Subject Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {availableTiers.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setSelectedTier("ALL")}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-extrabold transition ${
                  selectedTier === "ALL"
                    ? "bg-[#0F172A] text-white dark:bg-cyan-500 dark:text-slate-950"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                All Tiers
              </button>
              {availableTiers.map((tr) => (
                <button
                  key={tr}
                  type="button"
                  onClick={() => setSelectedTier(tr)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-extrabold transition ${
                    selectedTier === tr
                      ? "bg-[#0F172A] text-white dark:bg-cyan-500 dark:text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  {tr}
                </button>
              ))}
            </div>
          )}

          {availableYears.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setSelectedYear("ALL")}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  selectedYear === "ALL"
                    ? "bg-[#0E7490] text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                All Years
              </button>
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(String(yr))}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    String(selectedYear) === String(yr)
                      ? "bg-[#0E7490] text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {yr}
                </button>
              ))}
            </>
          )}

          {availableSubjects.length > 0 && (
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-[#0E7490] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Subjects</option>
              {availableSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search paper, shift, chapter..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-[#0E7490] focus:ring-2 focus:ring-cyan-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#0E7490] border-t-transparent" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
          {error}
        </div>
      ) : filteredPyqs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            No {PYQ_TABS.find((t) => t.id === activeTab)?.label} available yet.
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Switch tabs above or check back soon as new PYQ papers are added.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredPyqs.map((pyq) => {
            const done = Boolean(pyq.progress?.completed);
            const draft = getPyqDraft(pyq._id);
            const hasResume = Boolean(draft);
            const qCount = pyq.questionCount ?? pyq.questions?.length ?? 0;
            const maxMk = pyq.progress?.maxMarks || pyq.maxMarks || qCount;
            const duration = Math.max(1, Number(pyq.durationMinutes) || 60);
            const netSc = pyq.progress?.netScore;
            const attemptDate = formatAttemptDate(pyq.progress?.lastAttemptedAt);
            const { displayTitle, topBadge } = getCardTitleAndBadge(pyq);

            if (done) {
              return (
                <div
                  key={pyq._id}
                  className="flex flex-col items-center justify-between rounded-2xl border border-amber-300/90 bg-[#FFFDF2] p-4 text-center shadow-2xs transition-all duration-200 hover:border-amber-400 hover:shadow-md dark:border-amber-600/50 dark:bg-slate-800"
                >
                  <div className="flex w-full flex-col items-center">
                    <span className="max-w-full truncate rounded-md bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                      {topBadge}
                    </span>
                    <h2 className="mt-2 line-clamp-2 text-[15px] font-extrabold leading-snug text-slate-900 dark:text-slate-100">
                      {displayTitle}
                    </h2>
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-200/85 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900 dark:bg-amber-500/25 dark:text-amber-200">
                      <Check size={11} strokeWidth={3} />
                      ATTEMPTED
                    </span>
                    {attemptDate && (
                      <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <Calendar size={12} className="shrink-0 text-slate-400" />
                        <span>{attemptDate}</span>
                      </div>
                    )}
                    <p className="mt-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                      Marks{" "}
                      <span className="font-extrabold text-slate-950 dark:text-white">
                        {formatScore(netSc)}/{formatScore(maxMk)}
                      </span>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {qCount} Qs • {duration} min
                    </p>
                  </div>

                  <div className="mt-3 flex w-full flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/student/pyq/${pyq._id}`)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-amber-600 px-3 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-amber-700"
                    >
                      <span>{hasResume ? `Resume Test (Q${(draft.currentIdx || 0) + 1})` : "Re-attempt"}</span>
                      <ArrowRight size={13} />
                    </button>

                    <div className="flex items-center justify-center gap-4 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/student/pyq/${pyq._id}?mode=solution`)
                        }
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-extrabold text-emerald-700 underline decoration-emerald-400/80 underline-offset-4 transition hover:text-emerald-900 dark:text-emerald-300"
                      >
                        <BookOpenCheck size={13} />
                        <span>Solutions</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/student/pyq/${pyq._id}?mode=analysis`)
                        }
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-extrabold text-[#0E4B68] underline decoration-cyan-500/80 underline-offset-4 transition hover:text-[#0B162C] dark:text-sky-300"
                      >
                        <BarChart3 size={13} />
                        <span>Analysis</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={pyq._id}
                className="flex flex-col items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 text-center shadow-2xs transition-all duration-200 hover:border-[#0E7490] hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex w-full flex-col items-center">
                  <span className="max-w-full truncate rounded-md bg-cyan-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0E4B68] ring-1 ring-cyan-200/70 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30">
                    {topBadge}
                  </span>
                  <h2 className="mt-2 line-clamp-2 text-[15px] font-extrabold leading-snug text-slate-900 dark:text-slate-100">
                    {displayTitle}
                  </h2>
                  {hasResume && (
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      IN PROGRESS • {draft.answeredCount || 0}/{qCount} Answered
                    </span>
                  )}
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                    <span>{qCount} Qs</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} /> {duration} min
                    </span>
                    <span>•</span>
                    <span>{formatScore(maxMk)} Marks</span>
                  </p>
                </div>

                <div className="mt-4 w-full">
                  <button
                    type="button"
                    disabled={qCount === 0}
                    onClick={() => navigate(`/student/pyq/${pyq._id}`)}
                    className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                      hasResume
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600"
                        : "bg-gradient-to-r from-[#0F172A] to-[#0E7490]"
                    }`}
                  >
                    <span>
                      {qCount === 0
                        ? "Coming Soon"
                        : hasResume
                        ? `Resume Test (Q${(draft.currentIdx || 0) + 1})`
                        : "Start Mock Test"}
                    </span>
                    {qCount > 0 && <ArrowRight size={13} />}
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

export default PYQPage;
