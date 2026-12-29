import { useState } from "react";
import { X, Upload, Layers, CheckCircle2, Lock } from "lucide-react";
import api from "../../services/api";
import { toastService } from "../../lib/toast";

const TARGET_EXAM_OPTIONS = [
  "Railway - NTPC",
  "Railway - Group D",
  "Railway - ALP",
  "SSC - CGL",
  "SSC - CHSL",
  "SSC - GD",
  "SSC - MTS",
  "SSC - CPO",
  "SSC - Selection Post",
  "Class 12th (Board Exam)",
  "Class 10th (Board Exam)",
  "Bihar Police",
  "Bihar Police SI",
  "BPSC",
];

function BulkMockImportModal({ isOpen, onClose, onSuccess }) {
  const [file, setFile] = useState(null);
  const [baseTitle, setBaseTitle] = useState("Mock Test");
  const [questionsPerMock, setQuestionsPerMock] = useState("100");
  const [startNumber, setStartNumber] = useState("1");
  const [duration, setDuration] = useState("90");
  const [subject, setSubject] = useState("");
  const [targetExam, setTargetExam] = useState("");
  const [description, setDescription] = useState("");
  const [autoPublish, setAutoPublish] = useState(true);
  const [sectionalTiming, setSectionalTiming] = useState(false);
  const [sectionDuration, setSectionDuration] = useState("15");
  const [sectionDurations, setSectionDurations] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setResult(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toastService.error("Please select an Excel (.xlsx) file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("baseTitle", baseTitle.trim() || "Mock Test");
    formData.append("questionsPerMock", String(questionsPerMock || 100));
    formData.append("startNumber", String(startNumber || 1));
    formData.append("duration", String(duration || 90));
    if (subject.trim()) formData.append("subject", subject.trim());
    if (targetExam.trim()) formData.append("targetExam", targetExam.trim());
    if (description.trim()) formData.append("description", description.trim());
    formData.append("autoPublish", autoPublish ? "true" : "false");
    formData.append("sectionalTiming", sectionalTiming ? "true" : "false");
    if (sectionalTiming) {
      formData.append("sectionDuration", String(sectionDuration || 15));
      if (sectionDurations.trim()) {
        formData.append("sectionDurations", sectionDurations.trim());
      }
    }

    try {
      setSubmitting(true);
      setResult(null);
      const res = await api.post("/tests/bulk-auto-split", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const data = res?.data?.data || res?.data;
      setResult(data);
      toastService.success(
        `Created ${data?.totalTestsCreated || 0} Mock Tests from ${
          data?.totalQuestionsImported || 0
        } questions!`
      );
      if (onSuccess) onSuccess(data);
    } catch (err) {
      toastService.error(
        err?.response?.data?.message || "Bulk auto-split import failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Layers className="text-blue-600" size={22} />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Bulk Auto-Split Mock Import
              </h2>
              <p className="text-xs text-slate-500">
                700 questions upload karo → 100-100 ke 7 Mock Tests apne aap ban jayenge
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Excel File (.xlsx — 19-column RankPe format) *
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center transition hover:border-blue-500 hover:bg-blue-50/40">
              <Upload className="mb-2 text-blue-600" size={24} />
              <span className="text-sm font-medium text-slate-700">
                {file ? file.name : "Click to choose .xlsx file"}
              </span>
              {file && (
                <span className="mt-1 text-xs text-slate-500">
                  {(file.size / 1024).toFixed(1)} KB
                </span>
              )}
              <input
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Base Test Title Prefix *
              </label>
              <input
                type="text"
                value={baseTitle}
                onChange={(e) => setBaseTitle(e.target.value)}
                placeholder="e.g. Railway NTPC CBT 1 Mock Test"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
              <p className="mt-1 text-xs text-slate-500">
                Names will be: <strong>{baseTitle || "Mock Test"} {startNumber || 1}</strong>,{" "}
                <strong>{baseTitle || "Mock Test"} {(parseInt(startNumber, 10) || 1) + 1}</strong>, ...
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Questions Per Mock *
              </label>
              <input
                type="number"
                min="1"
                max="300"
                value={questionsPerMock}
                onChange={(e) => setQuestionsPerMock(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Start Numbering From
              </label>
              <input
                type="number"
                min="1"
                value={startNumber}
                onChange={(e) => setStartNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Duration (Minutes)
              </label>
              <input
                type="number"
                min="1"
                max="360"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Subject Override (Optional)
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Auto-detect from Excel"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Target Exam (Student Mock Tests Filter)
              </label>
              <select
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="">Auto-detect &amp; Normalize from Excel</option>
                {TARGET_EXAM_OPTIONS.map((exam) => (
                  <option key={exam} value={exam}>
                    {exam}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Exact category choose karein taki student portal par sahi exam ke andar turant dikhe.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Description (Optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Leave blank for auto-generated description"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>

          {/* SSC 2026 Sectional Timing Settings */}
          <div className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-4 space-y-3">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={sectionalTiming}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setSectionalTiming(checked);
                  if (checked && duration === "90") {
                    setDuration("60");
                  }
                }}
                className="mt-0.5 h-4 w-4 rounded accent-cyan-700"
              />
              <span className="flex flex-col">
                <span className="inline-flex items-center gap-1.5">
                  <Lock size={14} className="text-cyan-700" />
                  Enable Sectional Timing (SSC 2026 Pattern)
                </span>
                <span className="text-xs font-normal text-slate-600">
                  Har subject section ka alag timer chalega aur time khatam hote hi section auto-lock ho jayega.
                </span>
              </span>
            </label>

            {sectionalTiming && (
              <div className="space-y-3 border-t border-cyan-200/80 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-600">Quick Presets:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionsPerMock("100");
                      setSectionDuration("15");
                      setSectionDurations("");
                      setDuration("60");
                    }}
                    className="rounded-lg border border-cyan-300 bg-white px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
                  >
                    SSC Tier-1 (4 × 15 min)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionsPerMock("150");
                      setSectionDuration("30");
                      setSectionDurations("30,30,40,20,15");
                      setDuration("135");
                    }}
                    className="rounded-lg border border-cyan-300 bg-white px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
                  >
                    SSC CGL Tier-2 (30,30,40,20,15)
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Minutes Per Section (Default)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="180"
                      value={sectionDuration}
                      onChange={(e) => setSectionDuration(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Custom Section Durations (Optional)
                    </label>
                    <input
                      type="text"
                      value={sectionDurations}
                      onChange={(e) => setSectionDurations(e.target.value)}
                      placeholder="e.g. 15,15,15,15 or 30,30,40,20,15"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-200"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">
                  Excel ke <strong>subject</strong> column ke hisaab se har mock ke sections auto-detect honge aur total duration unka sum ban jayega.
                </p>
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={autoPublish}
              onChange={(e) => setAutoPublish(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            <span>Auto-Publish all created Mock Tests immediately</span>
          </label>

          {result && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              <p className="flex items-center gap-2 font-semibold">
                <CheckCircle2 size={18} />
                {result.totalTestsCreated} Mock Tests created ({result.totalQuestionsImported} Qs)
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {(result.tests || []).map((t) => (
                  <li key={t._id}>
                    <strong>{t.title}</strong> [{t.targetExam}] — {t.totalQuestions} Qs ({t.totalMarks} marks, {t.status}
                    {t.sectionalTiming && Array.isArray(t.sections) && t.sections.length > 1
                      ? `, Sectional: ${t.sections.map((s) => `${s.name} ${s.durationMinutes}m`).join(" | ")}`
                      : ""}
                    )
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting || !file}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Importing & Splitting..." : "Auto-Create Mock Tests"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BulkMockImportModal;
