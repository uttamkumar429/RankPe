import {
  useCallback,
  useEffect,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";

import TestToolbar from "../../components/tests/TestToolbar";
import TestTable from "../../components/tests/TestTable";
import TestSkeleton from "../../components/tests/TestSkeleton";
import TestEmpty from "../../components/tests/TestEmpty";
import Pagination from "../../components/common/Pagination";
import BulkMockImportModal from "../../components/tests/BulkMockImportModal";

import {
  fetchTests,
  deleteTest,
  publishTest,
} from "../../redux/adminTest/testThunk";

import {
  selectTests,
  selectTestLoading,
  selectTestError,
  selectTestFilters,
  selectTestPagination,
} from "../../redux/adminTest/testSelectors";

import {
  setFilters,
  setPage,
} from "../../redux/adminTest/testSlice";

import { toastService } from "../../lib/toast";
import api from "../../services/api";

function Tests() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [cleaningTitles, setCleaningTitles] = useState(false);

  const tests = useSelector(selectTests);
  const availableExams = useSelector(
    (state) => state.adminTest?.availableExams || []
  );

  const loading = useSelector(selectTestLoading);

  const error = useSelector(selectTestError);

  const filters = useSelector(selectTestFilters);

  const pagination = useSelector(
    selectTestPagination
  );
  useEffect(() => {
  const statusFromUrl =
    searchParams.get("status");

if (
  statusFromUrl === "published" ||
  statusFromUrl === "draft" ||
  statusFromUrl === "archived" ||
  statusFromUrl === "completed"
) {
    if (filters.status !== statusFromUrl) {
      dispatch(
        setFilters({
          status: statusFromUrl,
        })
      );
    }
  }
}, [
  dispatch,
  searchParams,
  filters.status,
]);
    // ============================
  // Test Fetch Parameters
  // ============================

const getFetchParams = useCallback(
  () => ({
    page: pagination.page,
    limit: pagination.limit,
    search: filters.search,
    targetExam: filters.targetExam,
    subject: filters.subject,
    status: filters.status,
    sort: filters.sort,
  }),
  [
    pagination.page,
    pagination.limit,
    filters.search,
    filters.targetExam,
    filters.subject,
    filters.status,
    filters.sort,
  ]
);

  const handleCleanTitleSuffixes = async () => {
    const scopeLabel = filters.targetExam || "All Exams";
    const ok = window.confirm(
      `Remove random 4-digit suffixes like "(4195)" from test titles in ${scopeLabel}? (Safe: keeps all questions, attempts & results intact.)`
    );
    if (!ok) return;
    try {
      setCleaningTitles(true);
      const res = await api.post("/tests/clean-title-suffixes", {
        targetExam: filters.targetExam || "",
      });
      toastService.success(
        res?.data?.message || "Test titles cleaned successfully."
      );
      dispatch(fetchTests(getFetchParams()));
    } catch (err) {
      toastService.error(
        err?.response?.data?.message || "Failed to clean test titles."
      );
    } finally {
      setCleaningTitles(false);
    }
  };

  // ============================
  // Fetch Tests
  // ============================

useEffect(() => {
  dispatch(
    fetchTests(
      getFetchParams()
    )
  );
}, [
  dispatch,
  getFetchParams,
]);

  // ============================
  // Search / Filter
  // ============================

  const handleFilterChange = (
    values
  ) => {
    dispatch(setFilters(values));
  };

  // ============================
  // Pagination
  // ============================

  const handlePageChange = (
    page
  ) => {
    dispatch(setPage(page));
  };

  // ============================
  // View
  // ============================

  const handleView = (test) => {
    navigate(
      `/admin/tests/${test._id}`
    );
  };

  // ============================
  // Edit
  // ============================

  const handleEdit = (test) => {
    navigate(
      `/admin/tests/${test._id}/edit`
    );
  };

  // ============================
  // Delete
  // ============================

  const handleDelete = async (
    test
  ) => {
    const confirmDelete =
      window.confirm(
        "Delete this test?"
      );

    if (!confirmDelete) {
      return;
    }

    try {
      await dispatch(
        deleteTest(test._id)
      ).unwrap();

      toastService.success(
        "Test deleted successfully."
      );

      // --------------------------------
      // Refetch current page so that:
      // - pagination stays consistent
      // - filters remain applied
      // - sorting remains applied
      // --------------------------------

      dispatch(
        fetchTests(
          getFetchParams()
        )
      );
    } catch (error) {
      toastService.error(
        error ||
          "Failed to delete test."
      );
    }
  };

  // ============================
  // Publish
  // ============================

  const handlePublish =
    async (test) => {
      const confirmPublish =
        window.confirm(
          "Publish this test?"
        );

      if (!confirmPublish) {
        return;
      }

      try {
        await dispatch(
          publishTest(test._id)
        ).unwrap();

        toastService.success(
          "Test published successfully."
        );

        // --------------------------------
        // Refresh list from server
        // --------------------------------

        dispatch(
          fetchTests(
            getFetchParams()
          )
        );
      } catch (error) {
        toastService.error(
          error ||
            "Failed to publish test."
        );
      }
    };

  return (
    <DashboardLayout>
      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={handlePageChange}
      />

      <div className="space-y-6">

        <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCleanTitleSuffixes}
            disabled={cleaningTitles}
            className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
          >
            {cleaningTitles
              ? "Cleaning Titles..."
              : filters.targetExam
              ? `Clean "(xxxx)" Suffixes (${filters.targetExam})`
              : 'Clean "(xxxx)" Title Suffixes'}
          </button>

          <button
            type="button"
            onClick={() => setShowBulkModal(true)}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Bulk Auto-Split Mock Import
          </button>
        </div>

        <TestToolbar
          filters={filters}
          availableExams={availableExams}
          onFilterChange={
            handleFilterChange
          }
        />

        {loading && (
          <TestSkeleton />
        )}

        {!loading &&
          error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-600">
              {error}
            </div>
          )}

        {!loading &&
          !error &&
          tests.length === 0 && (
            <TestEmpty />
          )}

        {!loading &&
          !error &&
          tests.length >
            0 && (
            <TestTable
              tests={tests}
              onView={
                handleView
              }
              onEdit={
                handleEdit
              }
              onPublish={
                handlePublish
              }
              onDelete={
                handleDelete
              }
            />
          )}

      </div>

          <BulkMockImportModal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        onSuccess={() => dispatch(fetchTests(getFetchParams()))}
      />

    </DashboardLayout>
  );
}

export default Tests;