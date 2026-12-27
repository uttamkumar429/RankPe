import { Eye } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PropTypes from "prop-types";

function RecentResults({ results = [] }) {
  const navigate = useNavigate();

  const formatDate = (date) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const handleViewResult = (attemptId) => {
    navigate(`/student/result/${attemptId}`);
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors duration-200 dark:border-slate-700 dark:bg-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-6 sm:py-5 dark:border-slate-700">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            Recent Results
          </h2>
          <p className="mt-0.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
            Your latest examination performance.
          </p>
        </div>
      </div>

      {/* Empty State */}
      {results.length === 0 ? (
        <div className="px-4 py-10 text-center sm:px-6 sm:py-12">
          <h3 className="text-base font-bold text-slate-800 sm:text-lg dark:text-slate-100">
            No Results Yet
          </h3>
          <p className="mt-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">
            Your completed examination results will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-700">
            {results.map((result) => (
              <div key={result.attemptId} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <h3 className="break-words text-[15px] font-extrabold leading-snug text-slate-900 dark:text-slate-100">
                      {result.examTitle || "Unknown Exam"}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {result.subject || "General"} • {formatDate(result.submittedAt)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
                    {Number(result.percentage ?? 0).toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Marks:{" "}
                    <span>{result.obtainedMarks ?? 0}</span>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">
                      /{result.totalMarks ?? 0}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => handleViewResult(result.attemptId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#0E7490] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
                  >
                    <Eye size={15} />
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Single-Line Full-Width Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full table-auto">
              <thead className="bg-slate-50 dark:bg-slate-900/60">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3.5 text-left text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    Exam
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-left text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    Subject
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-left text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    Date
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-left text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    Marks
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-left text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    Score
                  </th>
                  <th className="whitespace-nowrap px-5 py-3.5 text-center text-sm font-extrabold text-slate-800 dark:text-slate-200">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {results.map((result) => (
                  <tr
                    key={result.attemptId}
                    className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700/40"
                  >
                    <td
                      title={result.examTitle || "Unknown Exam"}
                      className="max-w-[340px] truncate whitespace-nowrap px-5 py-3.5 text-sm font-bold text-slate-900 lg:max-w-[440px] dark:text-slate-100"
                    >
                      {result.examTitle || "Unknown Exam"}
                    </td>
                    <td
                      title={result.subject || "Unknown Subject"}
                      className="max-w-[180px] truncate whitespace-nowrap px-4 py-3.5 text-sm font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {result.subject || "Unknown Subject"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {formatDate(result.submittedAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-sm">
                      <span className="font-extrabold text-slate-950 dark:text-white">
                        {result.obtainedMarks ?? 0}
                      </span>
                      <span className="font-semibold text-slate-500 dark:text-slate-400">
                        /{result.totalMarks ?? 0}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-sm">
                      <span className="font-extrabold text-slate-900 dark:text-slate-100">
                        {Number(result.percentage ?? 0).toFixed(2)}%
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleViewResult(result.attemptId)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-[#0F172A] to-[#0E7490] px-4 py-2 text-sm font-extrabold text-white shadow-xs transition hover:opacity-95"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

RecentResults.propTypes = {
  results: PropTypes.arrayOf(
    PropTypes.shape({
      attemptId: PropTypes.string.isRequired,
      examTitle: PropTypes.string,
      subject: PropTypes.string,
      obtainedMarks: PropTypes.number,
      totalMarks: PropTypes.number,
      percentage: PropTypes.number,
      submittedAt: PropTypes.string,
    })
  ),
};

RecentResults.defaultProps = {
  results: [],
};

export default RecentResults;
