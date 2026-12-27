import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Calendar,
  Check,
  ClipboardList,
  Search,
} from "lucide-react";

import pyqService from "../../services/pyqService";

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

function PYQPage() {
  const navigate = useNavigate();

  const [data, setData] = useState({
    preferredExam: "",
    preferenceRequired: false,
    pyqs: [],
  });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async (q = "") => {
    setLoading(true);
    setError("");
    try {
      const response = await pyqService.getPYQs(q ? { search: q } : {});
      setData(response.data || { preferredExam: "", preferenceRequired: false, pyqs: [] });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load PYQ mock tests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load("");
  }, []);

  return (
    <div className="space-y-5">
      {/* Midnight Cyan Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#06B6D4] p-5 text-white shadow-lg shadow-cyan-950/20 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyan-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-cyan-100">
              <ClipboardList size={13} />
              Real Exam PYQ Mocks
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Previous Year Question Tests
            </h1>
            <p className="mt-1 text-xs text-cyan-100/90 sm:text-sm">
              {data.preferredExam
                ? `Attempt ${data.preferredExam} past papers as timed CBT mock tests with rank & analysis.`
                : "Set your preferred exam in Profile to attempt PYQ mock tests."}
            </p>
          </div>
          <div className="inline-flex w-fit items-center rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs">
            {data.pyqs.length} Mock Test{data.pyqs.length === 1 ? "" : "s"}
          </div>
        </div>
      </div>

      {/* Preferred Exam Warning */}
      {data.preferenceRequired && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
          Please set your preferred exam from{" "}
          <Link className="font-bold underline" to="/student/profile">
            Profile
          </Link>{" "}
          first.
        </div>
      )}

      {/* Search */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          load(search.trim());
        }}
        className="flex gap-2.5"
      >
        <div className="relative flex-1">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={17}
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search PYQ paper, shift, or subject..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
          />
        </div>
        <button
          type="submit"
          className="cursor-pointer rounded-xl bg-gradient-to-r from-[#0B162C] via-[#0E4B68] to-[#0891B2] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:from-[#0B162C] hover:via-[#0E5A7A] hover:to-[#06B6D4]"
        >
          Search
        </button>
      </form>

      {/* Content */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-cyan-600 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : data.pyqs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No PYQ mock tests available for your preferred exam yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {data.pyqs.map((pyq) => {
            const done = Boolean(pyq.progress?.completed);
            const qCount = pyq.questionCount ?? pyq.questions?.length ?? 0;
            const maxMk = pyq.progress?.maxMarks || pyq.maxMarks || qCount;
            const netSc = pyq.progress?.netScore;
            const attemptDate = formatAttemptDate(pyq.progress?.lastAttemptedAt);

            if (done) {
              return (
                <div
                  key={pyq._id}
                  className="flex flex-col items-center justify-between rounded-2xl border border-amber-300/90 bg-[#FFFDF2] p-4 text-center shadow-2xs transition-all duration-200 hover:border-amber-400 hover:shadow-md"
                >
                  <div className="flex w-full flex-col items-center">
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      {pyq.year} • {pyq.subject}
                    </span>
                    <h2 className="mt-2 line-clamp-2 text-[15px] font-extrabold leading-snug text-slate-900">
                      {pyq.paperName}
                    </h2>
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-200/85 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
                      <Check size={11} strokeWidth={3} />
                      ATTEMPTED
                    </span>
                    {attemptDate && (
                      <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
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
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      {qCount} questions
                    </p>
                  </div>

                  <div className="mt-3 flex w-full flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/student/pyq/${pyq._id}`)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-amber-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700"
                    >
                      <span>Re-attempt</span>
                      <ArrowRight size={13} />
                    </button>

                    <div className="flex items-center justify-center gap-4 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/student/pyq/${pyq._id}?mode=solution`)
                        }
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-bold text-emerald-700 underline decoration-emerald-400/80 underline-offset-4 transition hover:text-emerald-900"
                      >
                        <BookOpenCheck size={12} />
                        <span>Solutions</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/student/pyq/${pyq._id}?mode=analysis`)
                        }
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-bold text-[#0E4B68] underline decoration-cyan-500/80 underline-offset-4 transition hover:text-[#0B162C]"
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
                key={pyq._id}
                className="flex flex-col items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 text-center shadow-2xs transition-all duration-200 hover:border-cyan-500 hover:shadow-md hover:shadow-cyan-500/10"
              >
                <div className="flex w-full flex-col items-center">
                  <span className="rounded-md bg-cyan-50 px-2 py-0.5 text-[10px] font-bold text-[#0E4B68] ring-1 ring-cyan-200/70">
                    {pyq.year} • {pyq.subject}
                  </span>
                  <h2 className="mt-2 line-clamp-2 text-[15px] font-extrabold leading-snug text-slate-900">
                    {pyq.paperName}
                  </h2>
                  <p className="mt-1.5 text-xs font-medium text-slate-500">
                    {qCount} questions • {formatScore(maxMk)} marks
                  </p>
                </div>

                <div className="mt-4 w-full">
                  <button
                    type="button"
                    disabled={qCount === 0}
                    onClick={() => navigate(`/student/pyq/${pyq._id}`)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-[#0E5A7A] to-[#06B6D4] px-3 py-2 text-xs font-bold text-white shadow-xs shadow-cyan-600/20 transition hover:from-[#0B162C] hover:to-[#0891B2] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>{qCount === 0 ? "Coming Soon" : "Start Mock Test"}</span>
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
