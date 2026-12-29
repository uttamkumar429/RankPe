import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { toast } from "sonner";
import { GitMerge } from "lucide-react";
import api from "../../services/api";

import DashboardLayout from "../../layouts/DashboardLayout";

import QuestionHeader from "../../components/questions/QuestionHeader";
import QuestionFilters from "../../components/questions/QuestionFilters";
import QuestionTable from "../../components/questions/QuestionTable";
import QuestionPagination from "../../components/questions/QuestionPagination";
import DeleteQuestionModal from "../../components/questions/DeleteQuestionModal";
import ImportQuestionsModal from "../../components/questions/ImportQuestionsModal";

import {
  fetchQuestions,
  fetchQuestionMetadata,
  deleteQuestion,
} from "../../redux/adminQuestion/questionThunk";

import {
  setFilters,
  resetFilters,
  setPage,
} from "../../redux/adminQuestion/questionSlice";

import {
  selectQuestions,
  selectQuestionLoading,
  selectQuestionError,
  selectQuestionPagination,
  selectQuestionFilters,
  selectQuestionSubjects,
  selectQuestionChaptersBySubject,
} from "../../redux/adminQuestion/questionSelectors";

function Questions() {
  const dispatch = useDispatch();

  const navigate = useNavigate();


  // ===========================
  // Redux State
  // ===========================

  const questions = useSelector(
    selectQuestions
  );

  const loading = useSelector(
    selectQuestionLoading
  );

  const error = useSelector(
    selectQuestionError
  );

  const pagination = useSelector(
    selectQuestionPagination
  );

  const filters = useSelector(
    selectQuestionFilters
  );
    const subjects = useSelector(
    selectQuestionSubjects
  );

  const chaptersBySubject = useSelector(
    selectQuestionChaptersBySubject
  );

  // ===========================
  // Local State
  // ===========================

  const [selectedQuestion, setSelectedQuestion] =
    useState(null);

  const [isDeleteModalOpen, setDeleteModalOpen] =
    useState(false);

  const [isImportModalOpen, setImportModalOpen] =
    useState(false);

  const [mergeOpen, setMergeOpen] = useState(false);
  const [merging, setMerging] = useState(false);
  const [mergeMetaLoading, setMergeMetaLoading] = useState(false);
  const [mergeMeta, setMergeMeta] = useState({ exams: [], tree: {} });
  const [mergeExam, setMergeExam] = useState("");
  const [mergeSubject, setMergeSubject] = useState("");
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");

  const loadMergeMeta = async () => {
    try {
      setMergeMetaLoading(true);
      const res = await api.get("/questions/merge-metadata");
      const data = res?.data?.data || { exams: [], tree: {} };
      setMergeMeta({
        exams: Array.isArray(data.exams) ? data.exams : [],
        tree: data.tree || {},
      });
    } catch {
      toast.error("Could not load exam-wise chapter list for merge tool.");
    } finally {
      setMergeMetaLoading(false);
    }
  };

  useEffect(() => {
    if (mergeOpen) {
      loadMergeMeta();
    }
  }, [mergeOpen]);

  const mergeSubjectOptions = mergeExam
    ? Object.keys(mergeMeta.tree?.[mergeExam] || {}).sort((a, b) =>
        a.localeCompare(b)
      )
    : [];

  const mergeChapterOptions =
    mergeExam && mergeSubject
      ? mergeMeta.tree?.[mergeExam]?.[mergeSubject] || []
      : [];

  const selectedSourceObj = mergeChapterOptions.find(
    (c) => c.chapter === mergeSource
  );
  const selectedTargetObj = mergeChapterOptions.find(
    (c) => c.chapter === mergeTarget
  );

  const handleMergeChapters = async (e) => {
    e.preventDefault();
    if (!mergeExam || !mergeSubject || !mergeSource || !mergeTarget) {
      toast.error(
        "Please select Exam Preference, Subject, Duplicate Chapter, and Target Chapter."
      );
      return;
    }
    if (mergeSource === mergeTarget) {
      toast.error("Source and Target chapters must be different.");
      return;
    }
    try {
      setMerging(true);
      const res = await api.post("/questions/merge-chapters", {
        targetExam: mergeExam,
        subject: mergeSubject,
        sourceChapter: mergeSource,
        targetChapter: mergeTarget,
      });
      toast.success(res.data?.message || "Chapters merged successfully!");
      setMergeSource("");
      await loadMergeMeta();
      dispatch(fetchQuestionMetadata());
      dispatch(
        fetchQuestions({
          page: 1,
          limit: pagination.limit,
          ...filters,
        })
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to merge chapters.");
    } finally {
      setMerging(false);
    }
  };

  // ===========================
  // Fetch Questions
  // ===========================

  useEffect(() => {
    dispatch(
fetchQuestions({
        page: pagination.page,
        limit: pagination.limit,
        search: filters.search,
        subject: filters.subject,
        chapter: filters.chapter,
        difficulty: filters.difficulty,
        sortBy: filters.sortBy,
        order: filters.order,
      })
    );
  }, [
    dispatch,
    pagination.page,
    pagination.limit,
    filters.search,
    filters.subject,
    filters.chapter,
    filters.difficulty,
    filters.sortBy,
    filters.order,
  ]);

  useEffect(() => {
    dispatch(fetchQuestionMetadata());
  }, [dispatch]);
    // ==========================================
  // Add Question
  // ==========================================

const handleAddQuestion = () => {
  navigate("/admin/questions/create");
};

  // ==========================================
  // Preview Question
  // ==========================================

  const handlePreview = (question) => {
    navigate(`/admin/questions/${question._id}`);
  };

  // ==========================================
  // Edit Question
  // ==========================================

  const handleEdit = (question) => {
    navigate(`/admin/questions/edit/${question._id}`);
  };

  // ==========================================
  // Open Delete Modal
  // ==========================================

  const handleDeleteClick = (question) => {
    setSelectedQuestion(question);
    setDeleteModalOpen(true);
  };

  // ==========================================
  // Close Delete Modal
  // ==========================================

  const handleCloseDeleteModal = () => {
    setDeleteModalOpen(false);
    setSelectedQuestion(null);
  };

  // ==========================================
  // Confirm Delete
  // ==========================================

  const handleDeleteConfirm = async () => {
    if (!selectedQuestion) return;

    try {
      await dispatch(
        deleteQuestion(selectedQuestion._id)
      ).unwrap();

      toast.success(
        "Question deleted successfully."
      );

      handleCloseDeleteModal();

      dispatch(
        fetchQuestions({
          page: pagination.page,
          limit: pagination.limit,
          search: filters.search,
          subject: filters.subject,
          chapter: filters.chapter,
          difficulty: filters.difficulty,
          sortBy: filters.sortBy,
          order: filters.order,
        })
      );

    } catch (error) {
      toast.error(
        error || "Failed to delete question."
      );
    }
  };

    // ==========================
    // Search / Filter
    // ==========================

    const handleFilterChange = (data) => {
      dispatch(setFilters(data));
    };

    // ==========================
    // Reset
    // ==========================

    const handleResetFilters = () => {
      dispatch(resetFilters());
    };

    // ==========================
    // Pagination
    // ==========================

    const handlePageChange = (page) => {
      dispatch(setPage(page));
    };
    return (
      <DashboardLayout>

      <div className="space-y-8">

        {/* ==========================
            Header
        ========================== */}

        <QuestionHeader
          totalQuestions={pagination.total}
          onAddQuestion={handleAddQuestion}
          onImportQuestions={() => setImportModalOpen(true)}
        />

        {/* Merge Duplicate Chapters Tool (Safe — keeps all tests & attempts intact) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <GitMerge size={16} />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Merge Duplicate Chapters
                </h3>
                <p className="text-xs font-medium text-slate-600">
                  Strictly scoped to one Exam + Subject — merges duplicate chapter names safely without touching other exams or Mock Tests.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMergeOpen((v) => !v)}
              className="cursor-pointer rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-extrabold text-amber-900 transition hover:bg-amber-100"
            >
              {mergeOpen ? "Hide" : "Open Merge Tool"}
            </button>
          </div>

          {mergeOpen && (
            <div className="mt-4 space-y-3 border-t border-amber-200/70 pt-4">
              <form
                onSubmit={handleMergeChapters}
                className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5 lg:items-end"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold text-cyan-900">
                    1. Exam Preference *
                  </label>
                  <select
                    value={mergeExam}
                    onChange={(e) => {
                      setMergeExam(e.target.value);
                      setMergeSubject("");
                      setMergeSource("");
                      setMergeTarget("");
                    }}
                    disabled={mergeMetaLoading}
                    className="w-full rounded-xl border border-cyan-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-cyan-600 disabled:bg-slate-100"
                  >
                    <option value="">
                      {mergeMetaLoading ? "Loading exams..." : "Select Exam..."}
                    </option>
                    {mergeMeta.exams.map((ex) => (
                      <option key={ex.targetExam} value={ex.targetExam}>
                        {ex.targetExam} ({ex.totalQuestions} Qs)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    2. Subject *
                  </label>
                  <select
                    value={mergeSubject}
                    onChange={(e) => {
                      setMergeSubject(e.target.value);
                      setMergeSource("");
                      setMergeTarget("");
                    }}
                    disabled={!mergeExam}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-cyan-600 disabled:bg-slate-100"
                  >
                    <option value="">Select Subject...</option>
                    {mergeSubjectOptions.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-rose-700">
                    3. Duplicate Chapter (Move From) *
                  </label>
                  <select
                    value={mergeSource}
                    onChange={(e) => setMergeSource(e.target.value)}
                    disabled={!mergeSubject}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-cyan-600 disabled:bg-slate-100"
                  >
                    <option value="">Select Duplicate Chapter...</option>
                    {mergeChapterOptions.map((ch) => (
                      <option key={`src-${ch.chapter}`} value={ch.chapter}>
                        {ch.chapter} ({ch.count} Qs)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-emerald-700">
                    4. Main Chapter (Merge Into) *
                  </label>
                  <select
                    value={mergeTarget}
                    onChange={(e) => setMergeTarget(e.target.value)}
                    disabled={!mergeSubject}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-cyan-600 disabled:bg-slate-100"
                  >
                    <option value="">Select Target Chapter...</option>
                    {mergeChapterOptions
                      .filter((ch) => ch.chapter !== mergeSource)
                      .map((ch) => (
                        <option key={`dst-${ch.chapter}`} value={ch.chapter}>
                          {ch.chapter} ({ch.count} Qs)
                        </option>
                      ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={
                    merging ||
                    !mergeExam ||
                    !mergeSubject ||
                    !mergeSource ||
                    !mergeTarget ||
                    mergeSource === mergeTarget
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#0E7490] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <GitMerge size={14} />
                  {merging ? "Merging..." : "Merge Chapters"}
                </button>
              </form>

              {mergeExam && mergeSubject && mergeSource && mergeTarget && mergeSource !== mergeTarget && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs font-medium text-emerald-900">
                  <strong>Safe Scope Preview:</strong> Only{" "}
                  <span className="font-bold">{mergeExam}</span> →{" "}
                  <span className="font-bold">{mergeSubject}</span> will be updated. Moving{" "}
                  <span className="font-bold">{selectedSourceObj?.count || 0} Qs</span> from{" "}
                  <span className="font-bold">"{mergeSource}"</span> into{" "}
                  <span className="font-bold">"{mergeTarget}"</span> (new total:{" "}
                  <span className="font-bold">
                    {(selectedSourceObj?.count || 0) + (selectedTargetObj?.count || 0)} Qs
                  </span>
                  ). Other exams remain 100% untouched.
                </div>
              )}
            </div>
          )}
        </div>

        {/* ==========================
            Filters
        ========================== */}

        <QuestionFilters
          filters={filters}
          subjects={subjects}
          chapters={
            filters.subject
              ? chaptersBySubject[
                  filters.subject
                ] || []
              : Object.values(
                  chaptersBySubject
                )
                  .flat()
                  .filter(
                    (chapter, index, array) =>
                      array.indexOf(chapter) === index
                  )
          }
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {/* ==========================
            Questions Table
        ========================== */}

        <QuestionTable
          questions={questions}
          loading={loading}
          error={error}
          onPreview={handlePreview}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />

        {/* ==========================
            Pagination
        ========================== */}

        <QuestionPagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          pageSize={pagination.limit}
          onPageChange={handlePageChange}
        />

        {/* ==========================
            Delete Modal
        ========================== */}

        <DeleteQuestionModal
          isOpen={isDeleteModalOpen}
          question={selectedQuestion}
          loading={loading}
          onClose={handleCloseDeleteModal}
          onConfirm={handleDeleteConfirm}
        />

        <ImportQuestionsModal
          isOpen={isImportModalOpen}
          onClose={() => setImportModalOpen(false)}
          onSuccess={() => {
            dispatch(
              fetchQuestions({
                page: 1,
                limit: pagination.limit,
                search: filters.search,
                subject: filters.subject,
                chapter: filters.chapter,
                difficulty: filters.difficulty,
                sortBy: filters.sortBy,
                order: filters.order,
              })
            );
            dispatch(fetchQuestionMetadata());
          }}
        />

      </div>

    </DashboardLayout>
  );
};


export default Questions;
