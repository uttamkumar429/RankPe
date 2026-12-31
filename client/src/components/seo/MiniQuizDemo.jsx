import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";

function MiniQuizDemo({ questions = [], lang = "en", ctaPath = "/register" }) {
  const [selectedMap, setSelectedMap] = useState({});

  if (!questions || questions.length === 0) return null;

  const answeredCount = Object.keys(selectedMap).length;
  const correctCount = questions.reduce(
    (acc, q) => acc + (selectedMap[q.id] === q.correctKey ? 1 : 0),
    0
  );

  const handleSelect = (qId, optKey) => {
    if (selectedMap[qId]) return;
    setSelectedMap((prev) => ({ ...prev, [qId]: optKey }));
  };

  return (
    <section
      id="try-demo-quiz"
      className="mt-7 scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-cyan-800">
            <Sparkles size={14} />
            {lang === "hi" ? "बिना लॉगिन तुरंत अभ्यास करें" : "Zero-Login Live Practice"}
          </span>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
            {lang === "hi"
              ? "अभी यहाँ 3 असली परीक्षा प्रश्न हल करें"
              : "Try 3 Real Exam Questions Right Here"}
          </h2>
          <p className="mt-1 text-sm font-semibold text-slate-600 sm:text-base">
            {lang === "hi"
              ? "किसी भी विकल्प पर क्लिक करें और तुरंत अलग-अलग लाइन में Concept, Ranker's Point और Option Analysis देखें।"
              : "Tap any option to see RankPe's signature multi-line Concept, Ranker's Point & Option Analysis immediately."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {answeredCount > 0 && (
            <span className="rounded-xl bg-[#0B162C] px-3.5 py-2 text-xs font-extrabold text-cyan-300 sm:text-sm">
              {lang === "hi" ? "स्कोर" : "Score"}: {correctCount}/{questions.length}
            </span>
          )}
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedMap({})}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
            >
              <RotateCcw size={14} />
              {lang === "hi" ? "रीसेट" : "Reset"}
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {questions.map((q, index) => {
          const picked = selectedMap[q.id];
          const isAnswered = Boolean(picked);
          const isCorrect = picked === q.correctKey;
          const rankerItems = q.explanation?.rankerPoint?.[lang] || q.explanation?.rankerPoint?.en;
          const rankerList = Array.isArray(rankerItems) ? rankerItems : rankerItems ? [rankerItems] : [];

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-extrabold text-white">
                  Q{index + 1}
                </span>
                <span className="rounded-lg bg-cyan-50 px-2.5 py-1 text-xs font-bold text-cyan-800">
                  {q.examTag}
                </span>
              </div>

              <p className="mt-3 text-base font-extrabold leading-relaxed text-slate-950 sm:text-lg">
                {q.question[lang] || q.question.en}
              </p>

              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((opt) => {
                  let btnStyle =
                    "border-slate-200 bg-white text-slate-800 hover:border-cyan-400 hover:bg-cyan-50/40";
                  if (isAnswered) {
                    if (opt.key === q.correctKey) {
                      btnStyle =
                        "border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-400";
                    } else if (opt.key === picked && !isCorrect) {
                      btnStyle =
                        "border-rose-400 bg-rose-50 text-rose-950 ring-1 ring-rose-300";
                    } else {
                      btnStyle = "border-slate-200 bg-white/60 text-slate-500";
                    }
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelect(q.id, opt.key)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-bold transition sm:text-[15px] ${btnStyle}`}
                    >
                      <span>
                        <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-xs font-black text-slate-800">
                          {opt.key}
                        </span>
                        {opt[lang] || opt.en}
                      </span>
                      {isAnswered && opt.key === q.correctKey && (
                        <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                      )}
                      {isAnswered && opt.key === picked && !isCorrect && (
                        <XCircle size={18} className="shrink-0 text-rose-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && q.explanation && (
                <div className="mt-4 space-y-3 rounded-2xl border border-cyan-200 bg-white p-4 shadow-xs">
                  {/* Concept */}
                  <div className="flex items-start gap-2.5 rounded-xl bg-blue-50/80 p-3.5">
                    <BookOpen size={17} className="mt-0.5 shrink-0 text-blue-700" />
                    <div className="text-sm leading-relaxed text-slate-800">
                      <span className="block font-extrabold text-blue-900">
                        {lang === "hi" ? "व्याख्या (Concept):" : "Concept:"}
                      </span>
                      <span className="mt-1 block font-medium">
                        {q.explanation.concept[lang] || q.explanation.concept.en}
                      </span>
                    </div>
                  </div>

                  {/* Ranker's Point (Multi-Bullet Separate Lines) */}
                  <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 p-3.5">
                    <Lightbulb size={17} className="mt-0.5 shrink-0 text-amber-700" />
                    <div className="text-sm leading-relaxed text-slate-800">
                      <span className="block font-extrabold text-amber-900">
                        Ranker&apos;s Point:
                      </span>
                      <ul className="mt-1.5 space-y-1.5">
                        {rankerList.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2 font-medium">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Option Analysis */}
                  <div className="flex items-start gap-2.5 rounded-xl bg-slate-100/90 p-3.5">
                    <ListChecks size={17} className="mt-0.5 shrink-0 text-slate-700" />
                    <div className="text-sm leading-relaxed text-slate-800">
                      <span className="block font-extrabold text-slate-900">
                        {lang === "hi" ? "Option Analysis (अन्य विकल्प):" : "Option Analysis:"}
                      </span>
                      <span className="mt-1 block font-medium">
                        {q.explanation.optionAnalysis[lang] || q.explanation.optionAnalysis.en}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl bg-[#0B162C] p-4 text-white sm:flex-row sm:items-center sm:px-6">
        <p className="text-sm font-bold text-slate-200 sm:text-base">
          {lang === "hi"
            ? "1,00,000+ द्विभाषी प्रश्नों और फुल-लेंथ फ्री CBT मॉक टेस्ट के लिए अभी जुड़ें।"
            : "Unlock 1,00,000+ bilingual questions & full-length free CBT mocks with Mistake Notebook."}
        </p>
        <Link
          to={ctaPath}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-cyan-400"
        >
          {lang === "hi" ? "फ्री मॉक टेस्ट शुरू करें" : "Start Free Full Mock"}
          <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}

export default MiniQuizDemo;
