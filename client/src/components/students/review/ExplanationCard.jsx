import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Lightbulb, ChevronDown, ChevronUp } from "lucide-react";
import RichQuestionContent from "../../common/RichQuestionContent";

function ExplanationCard({ explanation = "", questionKey }) {
  const [isOpen, setIsOpen] = useState(false);

  // Auto-collapse whenever the student moves to another question
  useEffect(() => {
    setIsOpen(false);
  }, [questionKey]);

  const hasExplanation =
    typeof explanation === "string" && explanation.trim().length > 0;

  return (
    <section className="overflow-hidden rounded-xl border border-amber-200/80 bg-amber-50/40 transition-all">
      {/* Clickable Accordion Header */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 bg-gradient-to-r from-amber-50 via-amber-50/90 to-yellow-50 px-4 py-3 text-left transition hover:from-amber-100/80 hover:to-yellow-100/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600"
            aria-hidden="true"
          >
            <Lightbulb size={17} />
          </span>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 sm:text-base">
              Explanation
            </h3>
            <p className="truncate text-xs text-slate-600">
              {isOpen
                ? "Solution & Ranker's Point"
                : "Click to view solution & Ranker's Point"}
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300/80 bg-white/90 px-3 py-1 text-xs font-semibold text-amber-800 shadow-xs">
          {isOpen ? (
            <>
              <span>Hide</span>
              <ChevronUp size={14} />
            </>
          ) : (
            <>
              <span>View Explanation</span>
              <ChevronDown size={14} />
            </>
          )}
        </span>
      </button>

      {/* Expandable Content */}
      {isOpen && (
        <div className="border-t border-amber-200/70 p-3 sm:p-4">
          {hasExplanation ? (
            <div className="rounded-lg border border-amber-100 bg-white px-4 py-3.5 text-sm leading-7 text-slate-700 sm:text-[15px]">
              <RichQuestionContent content={explanation.trim()} autoBullets />
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center">
              <p className="text-sm text-slate-500">
                No explanation is available for this question.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

ExplanationCard.propTypes = {
  explanation: PropTypes.string,
  questionKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
};

export default ExplanationCard;
