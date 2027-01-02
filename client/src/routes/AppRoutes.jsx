import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
const LandingPage = lazy(() => import("../pages/LandingPage"));
const PublicExamSeoPage = lazy(() => import("../pages/PublicExamSeoPage"));
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("../pages/auth/RegisterPage"));
const VerifyOtpPage = lazy(() => import("../pages/auth/VerifyOtpPage"));
const ForgotPasswordPage = lazy(() => import("../pages/auth/ForgotPasswordPage"));
const PrivacyPolicyPage = lazy(() => import("../pages/legal/PrivacyPolicyPage"));
const TermsPage = lazy(() => import("../pages/legal/TermsPage"));
const RefundPolicyPage = lazy(() => import("../pages/legal/RefundPolicyPage"));
const ContactUsPage = lazy(() => import("../pages/legal/ContactUsPage"));
const AdminDashboard = lazy(() => import("../pages/admin/AdminDashboard"));
const Students = lazy(() => import("../pages/admin/Students"));
const Exams = lazy(() => import("../pages/admin/Exams"));
const Tests = lazy(() => import("../pages/admin/Tests"));
const Results = lazy(() => import("../pages/admin/Results"));
const Reports = lazy(() => import("../pages/admin/Reports"));
const Settings = lazy(() => import("../pages/admin/Settings"));
const Announcements = lazy(() => import("../pages/admin/Announcements"));
const CreateAnnouncement = lazy(() => import("../pages/admin/CreateAnnouncement"));
const EditAnnouncement = lazy(() => import("../pages/admin/EditAnnouncement"));
const Notifications = lazy(() => import("../pages/student/Notifications"));
const StudentLayout = lazy(() => import("../layouts/StudentLayout"));
const StudentDashboard = lazy(() => import("../pages/student/StudentDashboard"));
const StudentExams = lazy(() => import("../pages/student/StudentExams"));
const ExamInstructions = lazy(() => import("../pages/student/ExamInstructions"));
const Questions = lazy(() => import("../pages/admin/Questions"));
const CreateQuestion = lazy(() => import("../pages/admin/CreateQuestion"));
const EditQuestion = lazy(() => import("../pages/admin/EditQuestion"));
const QuestionDetails = lazy(() => import("../pages/admin/QuestionDetails"));
const CreateTest = lazy(() => import("../pages/admin/CreateTest"));
const TestDetails = lazy(() => import("../pages/admin/TestDetails"));
const EditTest = lazy(() => import("../pages/admin/EditTest"));
const ProfilePage = lazy(() => import("../pages/student/ProfilePage"));
const StudentSettings = lazy(() => import("../pages/student/StudentSettings"));
const ResultPage = lazy(() => import("../pages/student/ResultPage"));
const ResultHistory = lazy(() => import("../pages/student/ResultHistory"));
const ExamPage = lazy(() => import("../pages/student/ExamPage"));
const ReviewAnswersPage = lazy(() => import("../pages/student/ReviewAnswersPage"));
import RoleProtectedRoute from "./RoleProtectedRoute";
const StudentStudyMaterials = lazy(() => import("../pages/student/StudyMaterials"));
const StudyMaterialViewer = lazy(() => import("../pages/student/StudyMaterialViewer"));
const AdminStudyMaterials = lazy(() => import("../pages/admin/StudyMaterials"));
const SubscriptionPage = lazy(() => import("../pages/student/SubscriptionPage"));
const PYQ = lazy(() => import("../pages/admin/PYQ"));
const PYQPage = lazy(() => import("../pages/student/PYQPage"));
const PYQViewer = lazy(() => import("../pages/student/PYQViewer"));
const ChapterTestsPage = lazy(() => import("../pages/student/ChapterTestsPage"));
const CurrentAffairsPage = lazy(() => import("../pages/student/CurrentAffairsPage"));
const LeaderboardPage = lazy(() => import("../pages/student/LeaderboardPage"));
const SavedQuestionsPage = lazy(() => import("../pages/student/SavedQuestionsPage"));
const MistakeNotebookPage = lazy(() => import("../pages/student/MistakeNotebookPage"));
const AdminCurrentAffairs = lazy(() => import("../pages/admin/AdminCurrentAffairs"));
const HelpCentrePage = lazy(() => import("../pages/student/HelpCentrePage"));
const AdminSupportTickets = lazy(() => import("../pages/admin/AdminSupportTickets"));
const MockTestsPage = lazy(() => import("../pages/student/MockTestsPage"));
const TestSeriesPage = lazy(() => import("../pages/student/TestSeriesPage"));
const TestSeriesDetailPage = lazy(() => import("../pages/student/TestSeriesDetailPage"));
const AdminTestSeries = lazy(() => import("../pages/admin/AdminTestSeries"));
const AdminCoupons = lazy(() => import("../pages/admin/AdminCoupons")); // RANKPE_PHASE2_1_ADMIN_COUPONS_ROUTE
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));


function RouteFallback() {
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-slate-50"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
        <span className="text-sm font-medium text-slate-600">Loading RankPe...</span>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />

      {/* Public Crawlable SEO Exam Landing Pages (Zero Login Required) */}
      <Route path="/free-mock-test" element={<PublicExamSeoPage slug="free-mock-test" />} />
      <Route path="/free-test-series" element={<PublicExamSeoPage slug="free-test-series" />} />
      <Route path="/upsc-mock-test" element={<PublicExamSeoPage slug="upsc-mock-test" />} />
      <Route path="/bpsc-mock-test" element={<PublicExamSeoPage slug="bpsc-mock-test" />} />
      <Route path="/bihar-police-daroga-bssc-mock-test" element={<PublicExamSeoPage slug="bihar-police-daroga-bssc-mock-test" />} />
      <Route path="/ssc-cgl-mock-test" element={<PublicExamSeoPage slug="ssc-cgl-mock-test" />} />
      <Route path="/ssc-chsl-mock-test" element={<PublicExamSeoPage slug="ssc-chsl-mock-test" />} />
      <Route path="/ssc-gd-mock-test" element={<PublicExamSeoPage slug="ssc-gd-mock-test" />} />
      <Route path="/ssc-mts-cpo-steno-mock-test" element={<PublicExamSeoPage slug="ssc-mts-cpo-steno-mock-test" />} />
      <Route path="/rrb-ntpc-mock-test" element={<PublicExamSeoPage slug="rrb-ntpc-mock-test" />} />
      <Route path="/rrb-group-d-mock-test" element={<PublicExamSeoPage slug="rrb-group-d-mock-test" />} />
      <Route path="/rrb-alp-technician-mock-test" element={<PublicExamSeoPage slug="rrb-alp-technician-mock-test" />} />
      <Route path="/bihar-board-class-12-mock-test" element={<PublicExamSeoPage slug="bihar-board-class-12-mock-test" />} />
      <Route path="/bihar-board-class-10-mock-test" element={<PublicExamSeoPage slug="bihar-board-class-10-mock-test" />} />


      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-otp" element={<VerifyOtpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Public Legal & Policy Routes (Razorpay KYC Compliant) */}
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/terms-and-conditions" element={<TermsPage />} />
      <Route path="/refund-policy" element={<RefundPolicyPage />} />
      <Route path="/contact" element={<ContactUsPage />} />
      <Route path="/contact-us" element={<ContactUsPage />} />

      {/* Protected Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/questions"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <Questions />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/questions/create"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <CreateQuestion />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/questions/edit/:id"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <EditQuestion />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/questions/:id"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <QuestionDetails />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/tests/create"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <CreateTest />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/tests/:id"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <TestDetails />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/tests/:id/edit"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <EditTest />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/pyq"
        element={
          <RoleProtectedRoute allowedRoles={["admin", "superAdmin"]}>
            <PYQ />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/study-materials"
        element={
          <RoleProtectedRoute allowedRoles={["admin", "superAdmin"]}>
            <AdminStudyMaterials />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/test-series"
        element={
          <RoleProtectedRoute allowedRoles={["admin", "superAdmin"]}>
            <AdminTestSeries />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/coupons"
        element={
          <RoleProtectedRoute allowedRoles={["admin", "superAdmin"]}>
            <AdminCoupons />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/support"
        element={
          <RoleProtectedRoute allowedRoles={["admin", "superAdmin"]}>
            <AdminSupportTickets />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/current-affairs"
        element={
          <RoleProtectedRoute allowedRoles={["admin", "superAdmin"]}>
            <AdminCurrentAffairs />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <Students />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/exams"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <Exams />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/tests"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <Tests />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/results"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <Results />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <Reports />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <Settings />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/announcements"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <Announcements />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/announcements/create"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <CreateAnnouncement />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/announcements/:id/edit"
        element={
          <RoleProtectedRoute allowedRoles={["admin"]}>
            <EditAnnouncement />
          </RoleProtectedRoute>
        }
      />

      {/* Protected Student Routes */}
      <Route
        path="/student"
        element={
          <RoleProtectedRoute allowedRoles={["student"]}>
            <StudentLayout />
          </RoleProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<StudentSettings />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="study-materials" element={<StudentStudyMaterials />} />
        <Route path="pyq" element={<PYQPage />} />
        <Route path="pyq/:id" element={<PYQViewer />} />
        <Route path="study-materials/:id" element={<StudyMaterialViewer />} />
        <Route path="exams" element={<StudentExams />} />
        <Route path="mock-tests" element={<MockTestsPage />} />
        <Route path="test-series" element={<TestSeriesPage />} />
        <Route path="test-series/:id" element={<TestSeriesDetailPage />} />
        <Route path="chapter-tests" element={<ChapterTestsPage />} />
        <Route path="current-affairs" element={<CurrentAffairsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="bookmarks" element={<SavedQuestionsPage />} />
        <Route path="mistake-notebook" element={<MistakeNotebookPage />} />
        <Route path="help" element={<HelpCentrePage />} />
        <Route path="exam/instructions" element={<ExamInstructions />} />
        <Route path="exam/:attemptId" element={<ExamPage />} />
        <Route path="subscription" element={<SubscriptionPage />} />
        <Route path="result/:attemptId" element={<ResultPage />} />
        <Route path="results/history" element={<ResultHistory />} />
        <Route path="result/:attemptId/review" element={<ReviewAnswersPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
  );
}

export default AppRoutes;
