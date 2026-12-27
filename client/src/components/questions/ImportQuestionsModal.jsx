import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import adminQuestionService from "../../services/adminQuestionService";
import { EXAM_PREFERENCE_GROUPS } from "../../constants/examPreferences";

function ImportQuestionsModal({ isOpen, onClose, onSuccess }) {
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [targetExam, setTargetExam] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  const handleClose = () => {
    if (uploading) return;
    setSelectedFile(null);
    setTargetExam("");
    setReplaceExisting(false);
    setResult(null);
    onClose?.();
  };

  const handleDownloadTemplate = async () => {
    try {
      setDownloading(true);
      const response = await adminQuestionService.downloadBulkTemplate();
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "rankpe-questions-template.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Sample Excel template downloaded.");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to download sample template."
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      toast.error("Please select a valid .xlsx Excel file.");
      return;
    }

    setSelectedFile(file);
    setResult(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please choose an Excel (.xlsx) file first.");
      return;
    }

    try {
      setUploading(true);
      setResult(null);

      const response = await adminQuestionService.bulkImportQuestions(
        selectedFile,
        targetExam,
        replaceExisting
      );
      const data = response?.data || {};
      setResult(data);

      if (data.importedCount > 0) {
        toast.success(
          data.deletedCount > 0
            ? `Replaced ${data.deletedCount} old & imported ${data.importedCount} new question(s)!`
            : `${data.importedCount} question(s) imported successfully!`
        );
        onSuccess?.();
      } else {
        toast.error("No valid questions were found to import.");
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Bulk import failed. Please check your file."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-questions-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h2
                id="import-questions-title"
                className="text-lg font-bold text-slate-900 sm:text-xl"
              >
                Bulk Import Questions (Excel)
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                Upload dozens of bilingual questions at once using .xlsx
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={uploading}
            aria-label="Close import modal"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-5 sm:p-6">
          {/* Step 1: Download Template */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
            <p className="text-sm font-semibold text-slate-800">
              Step 1: Download Sample Template
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Use our formatted Excel template with English &amp; Hindi columns,
              marks, negative marks, and difficulty.
            </p>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              disabled={downloading}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-blue-700 shadow-xs ring-1 ring-blue-200 transition hover:bg-blue-50 disabled:opacity-60"
            >
              <Download size={15} />
              {downloading ? "Downloading..." : "Download Template (.xlsx)"}
            </button>
          </div>

          {/* Step 2: Target Exam Selector (Optional Override / Auto-detect) */}
          <div>
            <label
              htmlFor="bulk-import-target-exam"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Step 2: Target Exam (Optional)
            </label>
            <select
              id="bulk-import-target-exam"
              value={targetExam}
              onChange={(e) => setTargetExam(e.target.value)}
              disabled={uploading}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
            >
              <option value="">
                Auto-detect from Excel targetExam column (auto-normalizes RRB NTPC, SSC, etc.)
              </option>
              {EXAM_PREFERENCE_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {(group.options || []).map((exam) => (
                    <option key={exam} value={exam}>
                      {exam}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Leave on Auto-detect if your Excel already has a targetExam column, or pick an exam here to force all imported rows into it.
            </p>
          </div>

          {/* Optional Replace Existing Chapter Questions */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 transition hover:border-amber-300">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              disabled={uploading}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-amber-400 text-amber-600 focus:ring-amber-500"
            />
            <div className="text-xs leading-5">
              <p className="font-bold text-amber-950">
                Replace existing questions in matching chapter(s)
              </p>
              <p className="mt-0.5 text-amber-900/80">
                Deletes old questions in the same Exam + Subject + Chapter before importing. Tick this for <b>Part 1</b> / full chapter replacement, and leave <b>unchecked</b> when uploading <b>Part 2</b>.
              </p>
            </div>
          </label>

          {/* Step 3: Select File */}
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-800">
              Step 3: Upload Filled Excel File
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-blue-400 hover:bg-blue-50/40"
            >
              <Upload size={26} className="text-blue-600" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                {selectedFile
                  ? selectedFile.name
                  : "Click to choose an Excel (.xlsx) file"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                  : "Maximum file size: 5 MB"}
              </p>
            </button>
          </div>

          {/* Import Result Summary */}
          {result && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-green-700">
                  <CheckCircle2 size={16} />
                  Imported: {result.importedCount ?? 0}
                </span>

                {result.deletedCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                    Replaced Old: {result.deletedCount}
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 font-semibold text-red-600">
                  <AlertCircle size={16} />
                  Skipped: {result.failedCount ?? 0}
                </span>
              </div>

              {Array.isArray(result.errors) && result.errors.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded-lg border border-red-200 bg-white p-3 text-xs text-red-600">
                  {result.errors.slice(0, 15).map((item, idx) => (
                    <p key={idx} className="py-0.5">
                      Row {item.row}: {item.reason}
                    </p>
                  ))}
                  {result.errors.length > 15 && (
                    <p className="mt-1 font-semibold">
                      ...and {result.errors.length - 15} more row errors.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 p-5 sm:flex-row sm:justify-end sm:p-6">
          <button
            type="button"
            onClick={handleClose}
            disabled={uploading}
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload size={16} />
            {uploading ? "Importing..." : "Import Questions"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ImportQuestionsModal;
