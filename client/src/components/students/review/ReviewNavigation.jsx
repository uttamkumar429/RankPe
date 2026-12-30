import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import PropTypes from "prop-types";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  selectCurrentQuestionIndex,
  selectQuestions,
} from "../../../redux/studentReview/reviewSelectors";

import { setCurrentQuestion } from "../../../redux/studentReview/reviewSlice";

function ReviewNavigation({ onBack }) {
  const dispatch = useDispatch();
  const currentQuestionIndex = useSelector(selectCurrentQuestionIndex);
  const questions = useSelector(selectQuestions);
  const totalQuestions = questions.length;

  const isFirstQuestion = totalQuestions === 0 || currentQuestionIndex <= 0;
  const isLastQuestion =
    totalQuestions === 0 || currentQuestionIndex >= totalQuestions - 1;

  const handlePrevious = useCallback(() => {
    if (isFirstQuestion) return;
    dispatch(setCurrentQuestion(currentQuestionIndex - 1));
  }, [dispatch, currentQuestionIndex, isFirstQuestion]);

  const handleNext = useCallback(() => {
    if (isLastQuestion) return;
    dispatch(setCurrentQuestion(currentQuestionIndex + 1));
  }, [dispatch, currentQuestionIndex, isLastQuestion]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrevious();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePrevious, handleNext]);

  if (!totalQuestions) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            No review questions available.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft size={16} />
            Back to Results
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Previous */}
        <button
          type="button"
          onClick={handlePrevious}
          disabled={isFirstQuestion}
          aria-label="Previous question"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft size={16} />
          Previous
        </button>

        {/* Subtle Center Counter */}
        <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
          <span className="font-semibold text-slate-700">
            Q {currentQuestionIndex + 1} / {totalQuestions}
          </span>
          <span className="text-slate-300">•</span>
          <span>← / → keys</span>
        </div>

        {/* Back to Results + Next */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft size={15} />
            <span className="hidden sm:inline">Back to Results</span>
            <span className="sm:hidden">Results</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={isLastQuestion}
            aria-label="Next question"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4B68] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0B3B52] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}

ReviewNavigation.propTypes = {
  onBack: PropTypes.func.isRequired,
};

export default ReviewNavigation;
