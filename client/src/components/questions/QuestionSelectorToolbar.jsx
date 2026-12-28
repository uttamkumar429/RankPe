import { useState } from "react";
import {
  Search,
  CheckSquare,
  Square,
  ListChecks,
} from "lucide-react";

const QUICK_PRESETS = [25, 50, 75, 100];

function QuestionSelectorToolbar({
  search,
  onSearchChange,
  subject,
  onSubjectChange,
  difficulty,
  onDifficultyChange,
  subjects = [],
  loadedCount = 0,
  onSelectAll,
  onSelectTopN,
  onClearSelection,
}) {
  const [topCount, setTopCount] = useState("75");

  const applyTopN = (value = topCount) => {
    const parsed = parseInt(value, 10);

    if (!Number.isFinite(parsed) || parsed <= 0 || !onSelectTopN) {
      return;
    }

    setTopCount(String(parsed));
    onSelectTopN(parsed);
  };

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="grid gap-4 lg:grid-cols-4">
        {/* =================================
            Search
        ================================= */}

        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) =>
              onSearchChange(
                event.target.value
              )
            }
            placeholder="Search question..."
            className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
        </div>

        {/* =================================
            Subject
        ================================= */}

        <select
          value={subject}
          onChange={(event) =>
            onSubjectChange(
              event.target.value
            )
          }
          className="rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        >
          <option value="">
            All Subjects
          </option>

          {subjects.map((item) => (
            <option
              key={item}
              value={item}
            >
              {item}
            </option>
          ))}
        </select>

        {/* =================================
            Difficulty
        ================================= */}

        <select
          value={difficulty}
          onChange={(event) =>
            onDifficultyChange(
              event.target.value
            )
          }
          className="rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        >
          <option value="">
            All Difficulty
          </option>

          <option value="Easy">
            Easy
          </option>

          <option value="Medium">
            Medium
          </option>

          <option value="Hard">
            Hard
          </option>
        </select>

        {/* =================================
            Selection Actions
        ================================= */}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            title="Select all currently loaded questions"
            onClick={onSelectAll}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckSquare size={18} />
            Select Page
          </button>

          <button
            type="button"
            title="Clear all selected questions"
            onClick={onClearSelection}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <Square size={18} />
            Clear
          </button>
        </div>
      </div>

      {/* =================================
          Quick Select Latest N Questions
      ================================= */}

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <ListChecks size={18} className="text-blue-600" />
          Select Latest:
        </span>

        <input
          type="number"
          min="1"
          max={loadedCount > 0 ? loadedCount : 500}
          value={topCount}
          onChange={(event) => setTopCount(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              applyTopN();
            }
          }}
          placeholder="75"
          className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />

        <button
          type="button"
          disabled={!loadedCount}
          onClick={() => applyTopN()}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Select Top {topCount || "N"}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={!loadedCount}
              onClick={() => applyTopN(preset)}
              className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Top {preset}
            </button>
          ))}
        </div>

        {loadedCount > 0 && parseInt(topCount, 10) > loadedCount && (
          <span className="text-xs text-amber-600">
            Currently {loadedCount} loaded — click &quot;Load More Questions&quot; below to select more.
          </span>
        )}
      </div>
    </section>
  );
}

export default QuestionSelectorToolbar;
