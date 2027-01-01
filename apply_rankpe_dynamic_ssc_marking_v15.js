/**
 * RankPe v15 Patch — Master Common SSC Bank (Excluding SSC GD) + Dynamic Exam-Wise Marking Scheme
 *
 * What this patch does:
 * 1. server/utils/examAlias.js:
 *    - Recognizes "SSC Common" / "SSC Exams" / "All SSC" cleanly as canonical "SSC Exams".
 * 2. server/controllers/studentHub.controller.js:
 *    - Common SSC chapters (targetExam = "SSC Exams" / "SSC Common") automatically appear under
 *      SSC CGL, CHSL, MTS, CPO, Steno, Selection Post, and JE — and are STRICTLY EXCLUDED from SSC GD.
 *    - Dynamically applies official exam-wise marking when practicing or reviewing Common SSC chapters:
 *        * SSC MTS                         -> +3 / -1
 *        * SSC CGL / CHSL / Selection Post -> +2 / -0.50
 *        * SSC CPO / Steno / JE            -> +1 / -0.25
 * 3. client/src/services/studentHubService.js & client/src/pages/student/ChapterTestsPage.jsx:
 *    - Sends the currently selected sub-exam pill (activeExam) when starting or reviewing a Chapter Test
 *      so the backend serves the exact exam's positive & negative marking automatically.
 *
 * USAGE (Run from C:\Users\HP\student-class-test-system):
 *   node apply_rankpe_dynamic_ssc_marking_v15.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();

function patchExamAlias() {
  const filePath = path.join(ROOT, "server", "utils", "examAlias.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("ssc\\s*common")) {
    console.log("[SKIP] server/utils/examAlias.js already recognizes SSC Common.");
    return;
  }

  const target = 'hubPatterns: [/^ssc\\s*exams?$/i, /^all\\s*ssc$/i],';
  if (!code.includes(target)) {
    throw new Error("Could not locate SSC hubPatterns in server/utils/examAlias.js");
  }

  code = code.replace(
    target,
    'hubPatterns: [/^ssc\\s*exams?$/i, /^all\\s*ssc$/i, /^ssc\\s*common$/i],'
  );
  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched server/utils/examAlias.js");
}

function patchStudentHubController() {
  const filePath = path.join(ROOT, "server", "controllers", "studentHub.controller.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("resolveDynamicMarkingScheme")) {
    console.log("[SKIP] server/controllers/studentHub.controller.js already patched with v15.");
    return;
  }

  // 1. Add helper constants & functions right before buildExactChapterExamFilter
  const helperBlock = `
// Common SSC chapters (uploaded once under targetExam = "SSC Exams" / "SSC Common")
// Shared across all SSC exams EXCEPT SSC GD (which has its own dedicated chapter bank)
const SSC_COMMON_NON_GD_EXAMS = [
  "SSC - CGL",
  "SSC - CHSL",
  "SSC - MTS",
  "SSC - CPO",
  "SSC - Steno",
  "SSC - Selection Post",
  "SSC - JE",
];

const isCommonSSCChapter = (targetExam = "") =>
  /^ssc\\s*(exams?|common|all)$/i.test(String(targetExam || "").trim());

// Dynamic exam-wise official marking scheme for shared/common SSC Chapter Tests
const resolveDynamicMarkingScheme = (activeExam = "") => {
  const raw = String(activeExam || "").trim();
  if (!raw) return null;
  const low = raw.toLowerCase();

  if (/\\bmts\\b/.test(low)) {
    return { exam: "SSC - MTS", marks: 3, negativeMarks: 1 };
  }
  if (/\\b(cgl|chsl)\\b/.test(low) || /selection[\\s_\\-]*post/.test(low)) {
    return { exam: normalizeTargetExam(raw) || raw, marks: 2, negativeMarks: 0.5 };
  }
  if (/\\b(cpo|steno|stenographer|je)\\b/.test(low) || /ssc[\\s_\\-]*je/.test(low)) {
    return { exam: normalizeTargetExam(raw) || raw, marks: 1, negativeMarks: 0.25 };
  }
  return null;
};

const applyDynamicMarkingToQuestions = (questions = [], chapterTargetExam = "", activeExam = "", preferredExam = "") => {
  if (!Array.isArray(questions) || questions.length === 0) {
    return { questions, markingScheme: null };
  }
  if (!isCommonSSCChapter(chapterTargetExam)) {
    return { questions, markingScheme: null };
  }
  const examContext = String(activeExam || "").trim() || String(preferredExam || "").trim();
  const scheme = resolveDynamicMarkingScheme(examContext);
  if (!scheme) {
    return { questions, markingScheme: null };
  }
  const updated = questions.map((q) => ({
    ...q,
    marks: scheme.marks,
    negativeMarks: scheme.negativeMarks,
  }));
  return { questions: updated, markingScheme: scheme };
};

`;

  const anchor1 = "const buildExactChapterExamFilter =";
  if (!code.includes(anchor1)) {
    throw new Error("Could not find buildExactChapterExamFilter in studentHub.controller.js");
  }
  code = code.replace(anchor1, helperBlock + anchor1);

  // 2. Map Common SSC chapters in getChapters to SSC_COMMON_NON_GD_EXAMS (strictly excluding GD)
  const targetExamsAnchor = `      targetExam: ch.targetExam,
      targetExams: ch.targetExam ? [ch.targetExam] : [],
      isCommon: false,`;
  if (!code.includes(targetExamsAnchor)) {
    throw new Error("Could not find chapter targetExams mapping in getChapters.");
  }
  code = code.replace(
    targetExamsAnchor,
    `      targetExam: ch.targetExam,
      targetExams: isCommonSSCChapter(ch.targetExam)
        ? SSC_COMMON_NON_GD_EXAMS
        : ch.targetExam
        ? [ch.targetExam]
        : [],
      isCommon: false,`
  );

  // 3. Apply dynamic marking in getChapterPracticeQuestions
  const practiceQueryAnchor =
    "const { subject, chapter, targetExam: requestedTargetExam, testNumber = 1, limit } = req.query;";
  if (!code.includes(practiceQueryAnchor)) {
    throw new Error("Could not find req.query destructuring in getChapterPracticeQuestions.");
  }
  code = code.replace(
    practiceQueryAnchor,
    "const { subject, chapter, targetExam: requestedTargetExam, activeExam, testNumber = 1, limit } = req.query;"
  );

  const practiceReturnAnchor = `  return successResponse(res, 200, "Chapter practice questions loaded.", {
    subject,
    chapter,
    testNumber: activeRange.testNumber,
    totalTests: ranges.length || 1,
    total: questions.length,
    questions,
    bookmarkedIds: [...bookmarkedIds],
  });`;
  if (!code.includes(practiceReturnAnchor)) {
    throw new Error("Could not find return block in getChapterPracticeQuestions.");
  }
  code = code.replace(
    practiceReturnAnchor,
    `  const { questions: markedQuestions, markingScheme } = applyDynamicMarkingToQuestions(
    questions,
    requestedTargetExam,
    activeExam,
    preferredExam
  );

  return successResponse(res, 200, "Chapter practice questions loaded.", {
    subject,
    chapter,
    testNumber: activeRange.testNumber,
    totalTests: ranges.length || 1,
    total: markedQuestions.length,
    questions: markedQuestions,
    markingScheme,
    bookmarkedIds: [...bookmarkedIds],
  });`
  );

  // 4. Apply dynamic marking in getChapterTestReview
  const reviewQueryAnchor =
    "const { subject, chapter, targetExam: requestedTargetExam, testNumber = 1 } = req.query;";
  if (!code.includes(reviewQueryAnchor)) {
    throw new Error("Could not find req.query destructuring in getChapterTestReview.");
  }
  code = code.replace(
    reviewQueryAnchor,
    "const { subject, chapter, targetExam: requestedTargetExam, activeExam, testNumber = 1 } = req.query;"
  );

  const reviewAssignAnchor = `  const questionIds = questions.map((q) => q._id);`;
  const reviewIdx = code.lastIndexOf(reviewAssignAnchor);
  if (reviewIdx === -1) {
    throw new Error("Could not find questionIds in getChapterTestReview.");
  }
  const beforeReview = code.slice(0, reviewIdx);
  const afterReview = code.slice(reviewIdx);
  code =
    beforeReview +
    `  const { questions: markedReviewQuestions } = applyDynamicMarkingToQuestions(
    questions,
    requestedTargetExam,
    activeExam,
    preferredExam
  );
  questions.splice(0, questions.length, ...markedReviewQuestions);

` +
    afterReview;

  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched server/controllers/studentHub.controller.js");
}

function patchStudentHubService() {
  const filePath = path.join(ROOT, "client", "src", "services", "studentHubService.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("activeExam")) {
    console.log("[SKIP] client/src/services/studentHubService.js already passes activeExam.");
    return;
  }

  code = code.replace(
    "getChapterQuestions: async ({ subject, chapter, targetExam, testNumber = 1, limit }) => {",
    "getChapterQuestions: async ({ subject, chapter, targetExam, activeExam, testNumber = 1, limit }) => {"
  );
  code = code.replace(
    "        ...(targetExam ? { targetExam } : {}),\n        ...(limit ? { limit } : {}),",
    "        ...(targetExam ? { targetExam } : {}),\n        ...(activeExam ? { activeExam } : {}),\n        ...(limit ? { limit } : {}),"
  );

  code = code.replace(
    "getChapterTestReview: async ({ subject, chapter, targetExam, testNumber = 1 }) => {",
    "getChapterTestReview: async ({ subject, chapter, targetExam, activeExam, testNumber = 1 }) => {"
  );
  code = code.replace(
    "        ...(targetExam ? { targetExam } : {}),\n      },",
    "        ...(targetExam ? { targetExam } : {}),\n        ...(activeExam ? { activeExam } : {}),\n      },"
  );

  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched client/src/services/studentHubService.js");
}

function patchChapterTestsPage() {
  const filePath = path.join(ROOT, "client", "src", "pages", "student", "ChapterTestsPage.jsx");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("getActiveExamContext")) {
    console.log("[SKIP] client/src/pages/student/ChapterTestsPage.jsx already passes activeExam.");
    return;
  }

  const helperAnchor = "  const handleStartPractice = async (";
  if (!code.includes(helperAnchor)) {
    throw new Error("Could not find handleStartPractice in ChapterTestsPage.jsx");
  }

  const helperFn = `  const getActiveExamContext = (chapterItem) => {
    if (subExamFilter && subExamFilter !== "ALL") {
      return FULL_EXAM_BADGE_LABELS[subExamFilter] || subExamFilter;
    }
    return preferredExam || chapterItem?.targetExam || "";
  };

`;

  code = code.replace(helperAnchor, helperFn + helperAnchor);

  // Pass activeExam in handleStartPractice
  code = code.replace(
    `      const data = await studentHubService.getChapterQuestions({
        subject: chapterItem.subject,
        chapter: chapterItem.chapter,
        targetExam: chapterItem.targetExam,
        testNumber: testNum,
      });`,
    `      const data = await studentHubService.getChapterQuestions({
        subject: chapterItem.subject,
        chapter: chapterItem.chapter,
        targetExam: chapterItem.targetExam,
        activeExam: getActiveExamContext(chapterItem),
        testNumber: testNum,
      });`
  );

  // Pass activeExam in handleOpenReviewMode (both primary & fallback calls)
  code = code.replace(
    `        data = await studentHubService.getChapterTestReview({
          subject: chapterItem.subject,
          chapter: chapterItem.chapter,
          targetExam: chapterItem.targetExam,
          testNumber: testNum,
        });`,
    `        data = await studentHubService.getChapterTestReview({
          subject: chapterItem.subject,
          chapter: chapterItem.chapter,
          targetExam: chapterItem.targetExam,
          activeExam: getActiveExamContext(chapterItem),
          testNumber: testNum,
        });`
  );

  code = code.replace(
    `        const qData = await studentHubService.getChapterQuestions({
          subject: chapterItem.subject,
          chapter: chapterItem.chapter,
          targetExam: chapterItem.targetExam,
          testNumber: testNum,
        });`,
    `        const qData = await studentHubService.getChapterQuestions({
          subject: chapterItem.subject,
          chapter: chapterItem.chapter,
          targetExam: chapterItem.targetExam,
          activeExam: getActiveExamContext(chapterItem),
          testNumber: testNum,
        });`
  );

  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched client/src/pages/student/ChapterTestsPage.jsx");
}

try {
  patchExamAlias();
  patchStudentHubController();
  patchStudentHubService();
  patchChapterTestsPage();
  console.log("\nALL v15 DYNAMIC SSC MARKING PATCHES APPLIED SUCCESSFULLY!");
} catch (err) {
  console.error("v15 patch failed:", err.message);
  process.exit(1);
}