const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");
const { successResponse } = require("../utils/response");

const Question = require("../models/Question");
const ExamAttempt = require("../models/ExamAttempt");
const Test = require("../models/Test");
const TestSnapshot = require("../models/TestSnapshot");
const Profile = require("../models/Profile");
const User = require("../models/User");
const CurrentAffair = require("../models/CurrentAffair");
const { notifyStudentsByExams } = require("../services/notification.service");
const BookmarkedQuestion = require("../models/BookmarkedQuestion");
const StudentAnswer = require("../models/StudentAnswer");
const MistakeRecord = require("../models/MistakeRecord");
const ChapterProgress = require("../models/ChapterProgress");
const { buildTargetExamFilter, normalizeTargetExam, getExamCategoryGroup } = require("../utils/examAlias");
const { resolveExamMarkingScheme } = require("../utils/examMarkingScheme");

// =====================================
// 1. CHAPTER TESTS (TOPIC-WISE PRACTICE)
// =====================================

const escapeExamRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getStudentPreferredExam = async (studentId) => {
  const profile = await Profile.findOne({ userId: studentId })
    .select("preferredExam")
    .lean();
  return String(profile?.preferredExam || "").trim();
};

const CHAPTER_TEST_SET_SIZE = 25;

// Canonical subject groups so duplicate official variants NEVER appear as separate tabs
// (e.g. "Mathematical Abilities" + "Quantitative Aptitude" + "Mathematics" -> "Mathematics")
const SUBJECT_ALIAS_GROUPS = [
  {
    canonical: "Mathematics",
    patterns: [
      /^elementary\s*math(ematics|s)?$/i,
      /^math(ematics|ematical\s*abilities|s)?$/i,
      /^quantitative\s*aptitude$/i,
      /^numerical\s*(and|&)\s*mathematical\s*ability$/i,
      /^quant$/i,
    ],
  },
  {
    canonical: "English",
    patterns: [
      /^english$/i,
      /^english\s*language$/i,
      /^english\s*comprehension$/i,
      /^english\s*language\s*(&|and)\s*comprehension$/i,
      /^general\s*english$/i,
    ],
  },
  {
    canonical: "Reasoning",
    patterns: [
      /^reasoning$/i,
      /^general\s*intelligence$/i,
      /^general\s*intelligence\s*(&|and)\s*reasoning$/i,
      /^reasoning\s*(&|and)\s*general\s*intelligence$/i,
      /^reasoning\s*ability$/i,
    ],
  },
  {
    canonical: "General Awareness",
    patterns: [
      /^general\s*awareness$/i,
      /^general\s*knowledge$/i,
      /^general\s*knowledge\s*(&|and)\s*general\s*awareness$/i,
      /^general\s*awareness\s*(&|and)\s*general\s*knowledge$/i,
      /^gk$/i,
      /^ga$/i,
    ],
  },
  {
    canonical: "Computer",
    patterns: [
      /^computer$/i,
      /^computer\s*knowledge$/i,
      /^computer\s*proficiency$/i,
      /^basics?\s*of\s*computers?(\s*(&|and)\s*applications?)?$/i,
    ],
  },
];

const normalizeChapterSubject = (raw = "") => {
  const s = String(raw || "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  for (const group of SUBJECT_ALIAS_GROUPS) {
    if (group.patterns.some((re) => re.test(s))) {
      return group.canonical;
    }
  }
  return s;
};

const buildSubjectMatchFilter = (subject = "") => {
  const clean = normalizeChapterSubject(subject);
  const group = SUBJECT_ALIAS_GROUPS.find((g) => g.canonical === clean);
  if (group) {
    return { $in: group.patterns };
  }
  return clean;
};

// Permanently exclude questions that belong to Full-Length Mock Tests / Test Series
// so uploading a Mock Test Excel NEVER leaks random 15-25 Q fragments into Chapter Tests.
// v26_MOCK_ID_CACHE: 5-minute RAM cache + in-flight dedup (eliminates 30,000-ID Atlas scan per click)
const MOCK_QID_CACHE_TTL_MS = 5 * 60 * 1000;
let mockQidCache = { ids: null, idSet: null, expiresAt: 0, inflight: null };

const getMockTestQuestionIds = async () => {
  const now = Date.now();
  if (mockQidCache.ids && now < mockQidCache.expiresAt) {
    return mockQidCache.ids;
  }
  if (mockQidCache.inflight) {
    return mockQidCache.inflight;
  }
  mockQidCache.inflight = (async () => {
    try {
      const [testQIds, snapQIds] = await Promise.all([
        Test.distinct("questions"),
        TestSnapshot.distinct("questions.questionId"),
      ]);
      const seen = new Set();
      const merged = [];
      for (const id of [...(testQIds || []), ...(snapQIds || [])]) {
        if (!id) continue;
        const key = String(id);
        if (!seen.has(key) && mongoose.Types.ObjectId.isValid(key)) {
          seen.add(key);
          merged.push(new mongoose.Types.ObjectId(key));
        }
      }
      mockQidCache = {
        ids: merged,
        idSet: seen,
        expiresAt: Date.now() + MOCK_QID_CACHE_TTL_MS,
        inflight: null,
      };
      return merged;
    } catch (err) {
      mockQidCache.inflight = null;
      throw err;
    }
  })();
  return mockQidCache.inflight;
};

// Deterministic partitioning of a chapter's questions into Test 1, Test 2, Test 3...
// - <= 34 Qs -> 1 test (Test 1 with all Qs)
// - >= 35 Qs -> chunks of 25 Qs; if final remainder < 10 Qs, merge into last set
const buildChapterTestRanges = (totalQuestions = 0, setSize = CHAPTER_TEST_SET_SIZE) => {
  const total = Math.max(0, Number(totalQuestions) || 0);
  if (total === 0) return [];
  if (total < setSize + 10) {
    return [{ testNumber: 1, skip: 0, count: total }];
  }

  const ranges = [];
  let offset = 0;
  let num = 1;
  while (offset < total) {
    const remaining = total - offset;
    if (remaining < setSize + 10) {
      ranges.push({ testNumber: num, skip: offset, count: remaining });
      break;
    }
    ranges.push({ testNumber: num, skip: offset, count: setSize });
    offset += setSize;
    num += 1;
  }
  return ranges;
};


const escapeRegexLiteral = (str = "") =>
  String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Strict single-bucket exam filter so SSC CGL/CHSL questions never mix with SSC GD
// and Railway Group D/ALP/Technician questions never mix with NTPC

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

const RAILWAY_CORE_4_EXAMS = [
  "Railway - Group D",
  "Railway - ALP",
  "Railway - Technician Grade III",
  "Railway - Technician Grade I Signal",
];

const isRailwayCore4Chapter = (targetExam = "") => {
  const s = String(targetExam || "").trim();
  return /group\s*d/i.test(s) && (/\balp\b/i.test(s) || /tech(?:nician)?/i.test(s));
};
const isCommonSSCChapter = (targetExam = "") =>
  /^ssc\s*(exams?|common|all)$/i.test(String(targetExam || "").trim());

// [v31] Dynamic 2026 official exam-wise marking scheme for ALL shared Chapter Tests & Review
const resolveDynamicMarkingScheme = (activeExam = "", subject = "") => {
  const raw = String(activeExam || "").trim();
  if (!raw) return null;
  const scheme = resolveExamMarkingScheme({ targetExam: raw, subject });
  if (!scheme || scheme.isDefault) return null;
  return {
    exam: normalizeTargetExam(raw) || raw,
    marks: scheme.marks,
    negativeMarks: scheme.negativeMarks,
    label: scheme.label,
  };
};

const applyDynamicMarkingToQuestions = (
  questions = [],
  chapterTargetExam = "",
  activeExam = "",
  preferredExam = "",
  subject = ""
) => {
  if (!Array.isArray(questions) || questions.length === 0) {
    return { questions, markingScheme: null };
  }
  const examContext =
    String(activeExam || "").trim() ||
    String(chapterTargetExam || "").trim() ||
    String(preferredExam || "").trim();
  if (!examContext) {
    return { questions, markingScheme: null };
  }
  let primaryScheme = null;
  const updated = questions.map((q) => {
    const scheme = resolveDynamicMarkingScheme(examContext, q?.subject || subject || "");
    if (!scheme) return q;
    if (!primaryScheme) primaryScheme = scheme;
    return {
      ...q,
      marks: scheme.marks,
      negativeMarks: scheme.negativeMarks,
    };
  });
  return { questions: updated, markingScheme: primaryScheme };
};

const buildExactChapterExamFilter = (requestedTargetExam, preferredExam) => {
  const cleanReq = String(requestedTargetExam || "").trim();
  if (!cleanReq) {
    return buildTargetExamFilter(preferredExam);
  }
  const normReq = normalizeTargetExam(cleanReq);
  const candidates = Array.from(new Set([cleanReq, normReq].filter(Boolean)));
  if (candidates.length === 1) {
    return new RegExp(`^${escapeRegexLiteral(candidates[0])}$`, "i");
  }
  return {
    $in: candidates.map((c) => new RegExp(`^${escapeRegexLiteral(c)}$`, "i")),
  };
};

// RANKPE_V36_CHAPTER_CATALOG_CACHE: 3-minute per-exam RAM cache (eliminates 5s $nin MongoDB scans)
const CHAPTER_CATALOG_TTL_MS = 3 * 60 * 1000;
const chapterCatalogCache = new Map();

const getCachedRawChapters = async (preferredExam, examFilter, excludedMockQuestionIds) => {
  const cacheKey = String(preferredExam || "").trim().toLowerCase();
  const cached = chapterCatalogCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.rawChapters;
  }

  const excludedSet =
    (typeof mockQidCache !== "undefined" && mockQidCache.idSet) ||
    new Set(excludedMockQuestionIds.map((id) => String(id)));

  // Lightweight index-backed lean scan (NO 30,000-element $nin in MongoDB!)
  const docs = await Question.find({
    $or: [{ targetExam: examFilter }, { visibleInExams: examFilter }],
    subject: { $exists: true, $ne: "" },
    chapter: { $exists: true, $ne: "" },
  })
    .select("_id targetExam subject chapter difficulty visibleInExams")
    .lean();

  const groupMap = new Map();
  for (let i = 0; i < docs.length; i++) {
    const d = docs[i];
    if (excludedSet.has(String(d._id))) continue;
    const tExam = String(d.targetExam || "");
    const subj = String(d.subject || "");
    const chap = String(d.chapter || "");
    const gKey = `${tExam}||${subj}||${chap}`;
    let entry = groupMap.get(gKey);
    if (!entry) {
      entry = {
        targetExam: tExam,
        subject: subj,
        chapter: chap,
        totalQuestions: 0,
        visibleInExamsSets: [],
        easyCount: 0,
        mediumCount: 0,
        hardCount: 0,
      };
      groupMap.set(gKey, entry);
    }
    entry.totalQuestions += 1;
    if (d.difficulty === "Easy") entry.easyCount += 1;
    else if (d.difficulty === "Medium") entry.mediumCount += 1;
    else if (d.difficulty === "Hard") entry.hardCount += 1;
    if (Array.isArray(d.visibleInExams) && d.visibleInExams.length > 0 && entry.visibleInExamsSets.length === 0) {
      entry.visibleInExamsSets.push(d.visibleInExams);
    }
  }

  const rawChapters = Array.from(groupMap.values());
  chapterCatalogCache.set(cacheKey, {
    rawChapters,
    expiresAt: Date.now() + CHAPTER_CATALOG_TTL_MS,
  });
  return rawChapters;
};

exports.getChapters = asyncHandler(async (req, res) => {
  const preferredExam = await getStudentPreferredExam(req.user._id);

  // Strict exam-preference filtering: if no exam preference is set, return empty
  if (!preferredExam) {
    return successResponse(res, 200, "Chapters fetched successfully.", {
      preferredExam: "",
      subjects: [],
      chapters: [],
    });
  }

  const examFilter = buildTargetExamFilter(preferredExam);
  const excludedMockQuestionIds = await getMockTestQuestionIds();
  const rawChapters = await getCachedRawChapters(
    preferredExam,
    examFilter,
    excludedMockQuestionIds
  );

  // Merge normalized subjects (e.g. "Elementary Mathematics" -> "Mathematics") ONLY within the SAME targetExam
  // Never merge SSC GD (226 Qs) with SSC CGL & CHSL (300 Qs) or NTPC with Group D/ALP/Technician
  const mergedMap = new Map();
  for (const row of rawChapters) {
    const normExam = normalizeTargetExam(row.targetExam || "") || String(row.targetExam || "").trim();
    const normSubj = normalizeChapterSubject(row.subject);
    const cleanChap = String(row.chapter || "").trim();
    if (!normSubj || !cleanChap) continue;
    const key = `${normExam.toLowerCase()}|||${normSubj.toLowerCase()}|||${cleanChap.toLowerCase()}`;
    const rowVisibleExams = Array.from(
      new Set(
        (Array.isArray(row.visibleInExamsSets) ? row.visibleInExamsSets : [])
          .flat()
          .map((e) => normalizeTargetExam(String(e || "").trim()) || String(e || "").trim())
          .filter(Boolean)
      )
    );
    const existing = mergedMap.get(key);

    if (!existing) {
      mergedMap.set(key, {
        targetExam: normExam,
        subject: normSubj,
        chapter: cleanChap,
        totalQuestions: row.totalQuestions || 0,
        easyCount: row.easyCount || 0,
        mediumCount: row.mediumCount || 0,
        hardCount: row.hardCount || 0,
        visibleInExams: [...rowVisibleExams],
      });
    } else {
      existing.totalQuestions += row.totalQuestions || 0;
      existing.easyCount += row.easyCount || 0;
      existing.mediumCount += row.mediumCount || 0;
      existing.hardCount += row.hardCount || 0;
      if (rowVisibleExams.length > 0) {
        existing.visibleInExams = Array.from(new Set([...(existing.visibleInExams || []), ...rowVisibleExams]));
      }
    }
  }

  const chapters = Array.from(mergedMap.values())
    .filter((ch) => ch.totalQuestions >= 15)
    .map((ch) => ({
      targetExam: ch.targetExam,
      targetExams: Array.isArray(ch.visibleInExams) && ch.visibleInExams.length > 0
        ? ch.visibleInExams
        : isRailwayCore4Chapter(ch.targetExam)
        ? RAILWAY_CORE_4_EXAMS
        : isCommonSSCChapter(ch.targetExam)
        ? SSC_COMMON_NON_GD_EXAMS
        : ch.targetExam
        ? [ch.targetExam]
        : [],
      isCommon: false,
      subject: ch.subject,
      chapter: ch.chapter,
      totalQuestions: ch.totalQuestions,
      easyCount: ch.easyCount,
      mediumCount: ch.mediumCount,
      hardCount: ch.hardCount,
    }))
    .sort((a, b) => {
      const s = a.subject.localeCompare(b.subject);
      if (s !== 0) return s;
      const c = a.chapter.localeCompare(b.chapter);
      return c !== 0 ? c : (a.targetExam || "").localeCompare(b.targetExam || "");
    });

  const progressDocs = await ChapterProgress.find({
    student: req.user._id,
    targetExam: examFilter,
  }).lean();

  const progressMap = new Map();
  for (const doc of progressDocs) {
    const testNum = Number(doc.testNumber) || 1;
    const normDocSubj = normalizeChapterSubject(doc.subject || "");
    const key = `${normDocSubj.toLowerCase()}|||${String(
      doc.chapter || ""
    )
      .trim()
      .toLowerCase()}|||${testNum}`;
    const totQ = doc.totalQuestions || 0;
    const cPct =
      typeof doc.correctPercent === "number" && (doc.correctPercent > 0 || (doc.correct || 0) === 0)
        ? doc.correctPercent
        : totQ > 0
        ? Math.round(((doc.correct || 0) / totQ) * 100)
        : 0;
    const wPct =
      typeof doc.wrongPercent === "number" && (doc.wrongPercent > 0 || (doc.wrong || 0) === 0)
        ? doc.wrongPercent
        : totQ > 0
        ? Math.round(((doc.wrong || 0) / totQ) * 100)
        : 0;

    progressMap.set(key, {
      completed: true,
      testNumber: testNum,
      totalQuestions: totQ,
      correct: doc.correct || 0,
      wrong: doc.wrong || 0,
      skipped: doc.skipped || 0,
      accuracy: doc.accuracy || cPct,
      correctPercent: cPct,
      wrongPercent: wPct,
      netScore: typeof doc.netScore === "number" ? Number(doc.netScore.toFixed(2)) : doc.correct || 0,
      maxMarks: doc.maxMarks || totQ,
      negativeDeduction: typeof doc.negativeDeduction === "number" ? Number(doc.negativeDeduction.toFixed(2)) : 0,
      attemptsCount: doc.attemptsCount || 1,
      lastAttemptedAt: doc.lastAttemptedAt || doc.updatedAt || doc.createdAt,
    });
  }

  const enrichedChapters = chapters.map((ch) => {
    const baseKey = `${String(ch.subject || "").trim().toLowerCase()}|||${String(
      ch.chapter || ""
    )
      .trim()
      .toLowerCase()}`;

    const ranges = buildChapterTestRanges(ch.totalQuestions);
    const tests = ranges.map((r) => {
      const prog = progressMap.get(`${baseKey}|||${r.testNumber}`) || null;
      return {
        testNumber: r.testNumber,
        label: `Test ${r.testNumber}`,
        questionCount: r.count,
        progress: prog,
      };
    });

    const completedTestCount = tests.filter((t) => t.progress?.completed).length;
    const testCount = tests.length;
    const firstProgress = tests[0]?.progress || null;

    return {
      ...ch,
      testCount,
      completedTestCount,
      allCompleted: testCount > 0 && completedTestCount >= testCount,
      tests,
      progress: firstProgress,
    };
  });

  const subjects = [
    ...new Set(enrichedChapters.map((c) => c.subject).filter(Boolean)),
  ];

  return successResponse(res, 200, "Chapters fetched successfully.", {
    preferredExam,
    subjects,
    chapters: enrichedChapters,
  });
});


// v20 Tech-Lead Resilient Chapter Question Loader
// Guarantees that any chapter card returned by getChapters() ALWAYS loads its questions
// without ever failing due to hyphen/spacing/targetExam/subject string differences.
const findChapterQuestionsResilient = async ({
  requestedTargetExam,
  preferredExam,
  subject,
  chapter,
  excludedMockQuestionIds = [],
}) => {
  const cleanChapter = String(chapter || "").trim();
  const chapterRegex = new RegExp("^\\s*" + escapeRegexLiteral(cleanChapter) + "\\s*$", "i");
  const excludedSet = mockQidCache.idSet || new Set(excludedMockQuestionIds.map((id) => String(id)));

  const exactExamFilter = buildExactChapterExamFilter(requestedTargetExam, preferredExam);
  const hubExamFilter = preferredExam ? buildTargetExamFilter(preferredExam) : exactExamFilter;
  const subjectFilter = buildSubjectMatchFilter(subject);

  // Fetch only lightweight _id list via index, exclude mock IDs in RAM (<1ms), return primary-key $in
  const resolveCleanIds = async (baseQuery) => {
    const docs = await Question.find(baseQuery).select("_id").sort({ createdAt: 1, _id: 1 }).lean();
    if (!docs || docs.length === 0) return [];
    return docs
      .filter((d) => !excludedSet.has(String(d._id)))
      .map((d) => d._id);
  };

  // Tier 1: Exact/variant targetExam OR visibleInExams + normalized subject + chapter
  let cleanIds = await resolveCleanIds({
    $or: [{ targetExam: exactExamFilter }, { visibleInExams: exactExamFilter }],
    subject: subjectFilter,
    chapter: chapterRegex,
  });
  if (cleanIds.length > 0) {
    return { matchQuery: { _id: { $in: cleanIds } }, totalCount: cleanIds.length };
  }

  // Tier 2: Hub exam filter + normalized subject + chapter
  if (hubExamFilter) {
    cleanIds = await resolveCleanIds({
      $or: [{ targetExam: hubExamFilter }, { visibleInExams: hubExamFilter }],
      subject: subjectFilter,
      chapter: chapterRegex,
    });
    if (cleanIds.length > 0) {
      return { matchQuery: { _id: { $in: cleanIds } }, totalCount: cleanIds.length };
    }

    // Tier 3: Hub exam filter + chapter only
    cleanIds = await resolveCleanIds({
      $or: [{ targetExam: hubExamFilter }, { visibleInExams: hubExamFilter }],
      chapter: chapterRegex,
    });
    if (cleanIds.length > 0) {
      return { matchQuery: { _id: { $in: cleanIds } }, totalCount: cleanIds.length };
    }
  }

  return { matchQuery: { _id: { $in: [] } }, totalCount: 0 };
};

exports.getChapterPracticeQuestions = asyncHandler(async (req, res) => {
  const { subject, chapter, targetExam: requestedTargetExam, activeExam, testNumber = 1, limit } = req.query;

  if (!subject || !chapter) {
    throw new ApiError(400, "Subject and chapter are required.");
  }

  const preferredExam = await getStudentPreferredExam(req.user._id);
  if (!preferredExam) {
    throw new ApiError(400, "Please set your Exam Preference in your Profile first.");
  }

  const excludedMockQuestionIds = await getMockTestQuestionIds();
  const { matchQuery, totalCount } = await findChapterQuestionsResilient({
    requestedTargetExam,
    preferredExam,
    subject,
    chapter,
    excludedMockQuestionIds,
  });
  const ranges = buildChapterTestRanges(totalCount);
  const requestedTestNum = Math.max(1, Number(testNumber) || 1);
  const activeRange =
    ranges.find((r) => r.testNumber === requestedTestNum) ||
    ranges[0] || { testNumber: 1, skip: 0, count: Math.min(Math.max(Number(limit) || 25, 5), 50) };

  const questions = await Question.find(matchQuery)
    .sort({ createdAt: 1, _id: 1 })
    .skip(activeRange.skip)
    .limit(activeRange.count)
    .select(
      "subject chapter difficulty question optionA optionB optionC optionD correctAnswer explanation questionHindi optionAHindi optionBHindi optionCHindi optionDHindi explanationHindi marks negativeMarks"
    )
    .lean();

  const questionIds = questions.map((q) => q._id);
  const bookmarks = await BookmarkedQuestion.find({
    student: req.user._id,
    question: { $in: questionIds },
  })
    .select("question")
    .lean();

  const bookmarkedIds = new Set(bookmarks.map((b) => String(b.question)));

  const { questions: markedQuestions, markingScheme } = applyDynamicMarkingToQuestions(
    questions,
    requestedTargetExam,
    activeExam,
    preferredExam,
    subject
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
  });
});

// Compute real Rank, Percentile, Average Score, and Top Leaderboard for a specific Chapter Test
const buildTestNumberQuery = (testNumber) => {
  const num = Math.max(1, parseInt(testNumber, 10) || 1);
  if (num === 1) {
    return { $or: [{ testNumber: 1 }, { testNumber: { $exists: false } }] };
  }
  return { testNumber: num };
};

const computeChapterTestAnalytics = async ({
  examFilter,
  subject,
  chapter,
  testNumber,
  studentId,
}) => {
  try {
    // RANKPE_V27_CHAPTER_SPEED: Lightweight projection + cap for fast analytics
    const allDocs = await ChapterProgress.find({
      targetExam: examFilter,
      subject: buildSubjectMatchFilter(subject),
      chapter,
      ...buildTestNumberQuery(testNumber),
    })
      .select("student netScore maxMarks totalQuestions scorePercent accuracy correctPercent timeTakenSeconds correct")
      .populate("student", "fullName name")
      .sort({ netScore: -1, accuracy: -1, timeTakenSeconds: 1, updatedAt: 1 })
      .limit(500)
      .lean();

    const totalParticipants = allDocs.length;
    if (totalParticipants === 0) {
      return {
        rank: 1,
        totalParticipants: 1,
        averageScore: 0,
        percentile: 100,
        leaderboard: [],
      };
    }

    let sumScore = 0;
    let myRank = totalParticipants;
    const studentIdStr = String(studentId);

    const leaderboard = allDocs.map((doc, idx) => {
      const score =
        typeof doc.netScore === "number"
          ? Number(doc.netScore.toFixed(2))
          : Number(doc.correct || 0);
      sumScore += score;
      const rank = idx + 1;
      const docStudentId = String(doc.student?._id || doc.student || "");
      const isCurrentUser = docStudentId === studentIdStr;
      if (isCurrentUser) {
        myRank = rank;
      }
      const maxMk = doc.maxMarks || doc.totalQuestions || 0;
      const perfPct =
        typeof doc.scorePercent === "number"
          ? doc.scorePercent
          : maxMk > 0
          ? Math.max(0, Math.round((score / maxMk) * 100))
          : doc.accuracy || 0;

      return {
        rank,
        studentId: docStudentId,
        name: doc.student?.fullName || doc.student?.name || "Student",
        netScore: score,
        maxMarks: maxMk,
        performancePercent: perfPct,
        correctPercent: doc.correctPercent ?? doc.accuracy ?? 0,
        timeTakenSeconds: doc.timeTakenSeconds || 0,
        isCurrentUser,
      };
    });

    const averageScore = Number((sumScore / totalParticipants).toFixed(2));
    const percentile =
      totalParticipants <= 1
        ? 100
        : Number(
            (((totalParticipants - myRank + 1) / totalParticipants) * 100).toFixed(1)
          );

    return {
      rank: myRank,
      totalParticipants,
      averageScore,
      percentile,
      leaderboard: leaderboard.slice(0, 20),
    };
  } catch (err) {
    console.error("computeChapterTestAnalytics fallback:", err?.message || err);
    return {
      rank: 1,
      totalParticipants: 1,
      averageScore: 0,
      percentile: 100,
      leaderboard: [],
    };
  }
};

exports.completeChapterPractice = asyncHandler(async (req, res) => {
  const {
    subject,
    chapter,
    testNumber = 1,
    totalQuestions = 0,
    correct = 0,
    wrong = 0,
    skipped = 0,
    netScore,
    maxMarks,
    negativeDeduction = 0,
    timeTakenSeconds = 0,
    answers = {},
    wrongQuestions = [],
  } = req.body || {};

  const cleanSubject = normalizeChapterSubject(subject);
  const cleanChapter = String(chapter || "").trim();
  const cleanTestNumber = Math.max(1, Number(testNumber) || 1);

  if (!cleanSubject || !cleanChapter) {
    throw new ApiError(400, "Subject and chapter are required.");
  }

  await ChapterProgress.ensureMultiTestIndex();

  const preferredExam = await getStudentPreferredExam(req.user._id);
  const requestedExam = String(req.body?.targetExam || "").trim();
  const targetExam =
    normalizeTargetExam(requestedExam || preferredExam) || "General";
  const examFilter = buildExactChapterExamFilter(requestedExam, preferredExam || targetExam);

  const safeTotal = Math.max(0, Number(totalQuestions) || 0);
  const safeCorrect = Math.max(0, Number(correct) || 0);
  const safeWrong = Math.max(0, Number(wrong) || 0);
  const safeSkipped = Math.max(0, Number(skipped) || 0);
  const safeAttempted = safeCorrect + safeWrong;
  const correctPercent =
    safeTotal > 0 ? Math.round((safeCorrect / safeTotal) * 100) : 0;
  const wrongPercent =
    safeTotal > 0 ? Math.round((safeWrong / safeTotal) * 100) : 0;
  const safeMaxMarks = Math.max(0, Number(maxMarks) || safeTotal);
  const safeNegDeduction = Math.max(0, Number(Number(negativeDeduction || 0).toFixed(2)));
  const safeNetScore =
    netScore !== undefined && Number.isFinite(Number(netScore))
      ? Number(Number(netScore).toFixed(2))
      : Number((safeCorrect - safeNegDeduction).toFixed(2));
  const scorePercent =
    safeMaxMarks > 0
      ? Number(((safeNetScore / safeMaxMarks) * 100).toFixed(1))
      : 0;
  const safeTime = Math.max(0, Math.round(Number(timeTakenSeconds) || 0));

  // Sanitize answers map
  const cleanAnswers = {};
  if (answers && typeof answers === "object") {
    for (const [k, v] of Object.entries(answers)) {
      const opt = String(v || "").trim().toUpperCase();
      if (k && ["A", "B", "C", "D"].includes(opt)) {
        cleanAnswers[String(k)] = opt;
      }
    }
  }

  const progressDoc = await ChapterProgress.findOneAndUpdate(
    {
      student: req.user._id,
      targetExam,
      subject: cleanSubject,
      chapter: cleanChapter,
      testNumber: cleanTestNumber,
    },
    {
      $set: {
        totalQuestions: safeTotal,
        attempted: safeAttempted,
        correct: safeCorrect,
        wrong: safeWrong,
        skipped: safeSkipped,
        accuracy: correctPercent,
        correctPercent,
        wrongPercent,
        scorePercent,
        netScore: safeNetScore,
        maxMarks: safeMaxMarks,
        negativeDeduction: safeNegDeduction,
        timeTakenSeconds: safeTime,
        answers: cleanAnswers,
        lastAttemptedAt: new Date(),
      },
      $inc: { attemptsCount: 1 },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();

  // RANKPE_V27_CHAPTER_SPEED: Log mistakes in background so Submit returns immediately
  let mistakesSavedCount = 0;
  if (Array.isArray(wrongQuestions) && wrongQuestions.length > 0) {
    const uniqueItems = new Map();
    for (const item of wrongQuestions) {
      const qId = String(item?.questionId || "").trim();
      if (!qId || !mongoose.Types.ObjectId.isValid(qId)) continue;
      uniqueItems.set(qId, item?.selectedAnswer || null);
    }
    const qIds = [...uniqueItems.keys()];
    mistakesSavedCount = qIds.length;
    if (qIds.length > 0) {
      const studentObjId = req.user._id;
      setImmediate(async () => {
        try {
          const questionDocs = await Question.find({ _id: { $in: qIds } })
            .select("_id subject chapter difficulty")
            .lean();
          const qMetaMap = new Map(questionDocs.map((q) => [String(q._id), q]));
          const now = new Date();
          const bulkOps = [];
          for (const [qId, selectedAnswer] of uniqueItems.entries()) {
            const q = qMetaMap.get(qId);
            if (!q) continue;
            bulkOps.push({
              updateOne: {
                filter: { student: studentObjId, question: q._id },
                update: {
                  $set: {
                    subject: q.subject || cleanSubject,
                    chapter: q.chapter || cleanChapter,
                    difficulty: q.difficulty || "Medium",
                    sourceType: "CHAPTER_TEST",
                    lastSelectedAnswer: selectedAnswer,
                    status: "ACTIVE",
                    correctStreak: 0,
                    lastWrongAt: now,
                  },
                  $inc: { wrongCount: 1 },
                },
                upsert: true,
              },
            });
          }
          if (bulkOps.length > 0) {
            await MistakeRecord.bulkWrite(bulkOps, { ordered: false });
          }
        } catch (bgErr) {
          console.error("Background MistakeRecord log error:", bgErr?.message || bgErr);
        }
      });
    }
  }

  const analytics = await computeChapterTestAnalytics({
    examFilter,
    subject: cleanSubject,
    chapter: cleanChapter,
    testNumber: cleanTestNumber,
    studentId: req.user._id,
  });

  return successResponse(res, 200, "Chapter progress saved successfully.", {
    progress: {
      completed: true,
      testNumber: cleanTestNumber,
      totalQuestions: progressDoc.totalQuestions,
      attempted: progressDoc.attempted,
      correct: progressDoc.correct,
      wrong: progressDoc.wrong,
      skipped: progressDoc.skipped,
      accuracy: progressDoc.accuracy,
      correctPercent: progressDoc.correctPercent,
      wrongPercent: progressDoc.wrongPercent,
      scorePercent: progressDoc.scorePercent,
      netScore: progressDoc.netScore,
      maxMarks: progressDoc.maxMarks,
      negativeDeduction: progressDoc.negativeDeduction,
      timeTakenSeconds: progressDoc.timeTakenSeconds,
      attemptsCount: progressDoc.attemptsCount,
      lastAttemptedAt: progressDoc.lastAttemptedAt,
    },
    analytics,
    mistakesSavedCount,
  });
});

exports.getChapterTestReview = asyncHandler(async (req, res) => {
  const { subject, chapter, targetExam: requestedTargetExam, activeExam, testNumber = 1 } = req.query;
  const cleanSubject = normalizeChapterSubject(subject);
  const cleanChapter = String(chapter || "").trim();
  const cleanTestNumber = Math.max(1, Number(testNumber) || 1);

  if (!cleanSubject || !cleanChapter) {
    throw new ApiError(400, "Subject and chapter are required.");
  }

  const preferredExam = await getStudentPreferredExam(req.user._id);
  if (!preferredExam) {
    throw new ApiError(400, "Please set your Exam Preference in your Profile first.");
  }

  const examFilter = buildExactChapterExamFilter(requestedTargetExam, preferredExam);
  const excludedMockQuestionIds = await getMockTestQuestionIds();
  let matchQuery;
  let totalCount;

  if (typeof findChapterQuestionsResilient === "function") {
    // RANKPE_V36_REVIEW_RESILIENT_FIX
    const resolved = await findChapterQuestionsResilient({
      requestedTargetExam,
      preferredExam,
      subject: cleanSubject,
      chapter: cleanChapter,
      excludedMockQuestionIds,
    });
    matchQuery = resolved.matchQuery;
    totalCount = resolved.totalCount;
  } else {
    const excludedSet = new Set(excludedMockQuestionIds.map((id) => String(id)));
    const rawDocs = await Question.find({
      $or: [{ targetExam: examFilter }, { visibleInExams: examFilter }],
      subject: buildSubjectMatchFilter(cleanSubject),
      chapter: cleanChapter,
    })
      .select("_id")
      .lean();
    const cleanIds = rawDocs.filter((d) => !excludedSet.has(String(d._id))).map((d) => d._id);
    matchQuery = { _id: { $in: cleanIds } };
    totalCount = cleanIds.length;
  }

  const ranges = buildChapterTestRanges(totalCount);
  const activeRange =
    ranges.find((r) => r.testNumber === cleanTestNumber) || ranges[0];

  // RANKPE_V27_CHAPTER_SPEED: Parallelize Questions + Progress + Analytics
  const [questions, progressDoc, analytics] = await Promise.all([
    activeRange
      ? Question.find(matchQuery)
          .sort({ createdAt: 1, _id: 1 })
          .skip(activeRange.skip)
          .limit(activeRange.count)
          .select(
            "subject chapter difficulty question optionA optionB optionC optionD correctAnswer explanation questionHindi optionAHindi optionBHindi optionCHindi optionDHindi explanationHindi marks negativeMarks"
          )
          .lean()
      : Promise.resolve([]),
    ChapterProgress.findOne({
      student: req.user._id,
      targetExam: examFilter,
      subject: cleanSubject,
      chapter: cleanChapter,
      ...buildTestNumberQuery(cleanTestNumber),
    })
      .sort({ updatedAt: -1 })
      .lean(),
    computeChapterTestAnalytics({
      examFilter,
      subject: cleanSubject,
      chapter: cleanChapter,
      testNumber: cleanTestNumber,
      studentId: req.user._id,
    }),
  ]);

  const questionIds = questions.map((q) => q._id);
  const bookmarks = questionIds.length
    ? await BookmarkedQuestion.find({
        student: req.user._id,
        question: { $in: questionIds },
      })
        .select("question")
        .lean()
    : [];

  const bookmarkedIds = bookmarks.map((b) => String(b.question));

  // Convert saved answers map/object to plain object
  const savedAnswers =
    progressDoc?.answers && typeof progressDoc.answers === "object"
      ? progressDoc.answers instanceof Map
        ? Object.fromEntries(progressDoc.answers)
        : progressDoc.answers
      : {};

  // [v31] Apply dynamic 2026 marking to review questions
  const { questions: markedReviewQuestions, markingScheme: reviewMarkingScheme } = applyDynamicMarkingToQuestions(
    questions,
    requestedTargetExam,
    activeExam,
    preferredExam,
    cleanSubject
  );

  return successResponse(res, 200, "Chapter test review loaded.", {
    subject: cleanSubject,
    chapter: cleanChapter,
    testNumber: cleanTestNumber,
    questions: markedReviewQuestions,
    markingScheme: reviewMarkingScheme,
    answers: savedAnswers,
    bookmarkedIds,
    progress: progressDoc
      ? {
          completed: true,
          testNumber: cleanTestNumber,
          totalQuestions: progressDoc.totalQuestions,
          attempted:
            progressDoc.attempted ??
            (progressDoc.correct || 0) + (progressDoc.wrong || 0),
          correct: progressDoc.correct || 0,
          wrong: progressDoc.wrong || 0,
          skipped: progressDoc.skipped || 0,
          correctPercent: progressDoc.correctPercent ?? progressDoc.accuracy ?? 0,
          wrongPercent: progressDoc.wrongPercent ?? 0,
          scorePercent:
            progressDoc.scorePercent ??
            (progressDoc.maxMarks > 0
              ? Number(
                  (((progressDoc.netScore || 0) / progressDoc.maxMarks) * 100).toFixed(1)
                )
              : 0),
          netScore: progressDoc.netScore ?? progressDoc.correct ?? 0,
          maxMarks: progressDoc.maxMarks || progressDoc.totalQuestions || questions.length,
          negativeDeduction: progressDoc.negativeDeduction || 0,
          timeTakenSeconds: progressDoc.timeTakenSeconds || 0,
        }
      : null,
    analytics,
  });
});

// =====================================

exports.getCurrentAffairs = asyncHandler(async (req, res) => {
  const { category = "", search = "" } = req.query;

  const filter = {};
  if (category && category !== "All") {
    filter.category = category;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { title: regex },
      { summary: regex },
      { titleHindi: regex },
      { summaryHindi: regex },
    ];
  }

  const items = await CurrentAffair.find(filter)
    .sort({ date: -1, createdAt: -1 })
    .limit(100)
    .lean();

  return successResponse(res, 200, "Current affairs fetched successfully.", {
    items,
  });
});

exports.createCurrentAffair = asyncHandler(async (req, res) => {
  const {
    title = "",
    titleHindi = "",
    summary = "",
    summaryHindi = "",
    category = "National",
    date,
    quizQuestion = "",
    quizQuestionHindi = "",
    quizOptions = [],
    quizOptionsHindi = [],
    quizAnswerIndex = 0,
    quizExplanation = "",
    quizExplanationHindi = "",
  } = req.body;

  const cleanTitleEn = String(title || "").trim();
  const cleanTitleHi = String(titleHindi || "").trim();
  const cleanSummaryEn = String(summary || "").trim();
  const cleanSummaryHi = String(summaryHindi || "").trim();

  if ((!cleanTitleEn && !cleanTitleHi) || (!cleanSummaryEn && !cleanSummaryHi)) {
    throw new ApiError(
      400,
      "Title and summary are required (in English and/or Hindi)."
    );
  }

  const cleanedOptions = Array.isArray(quizOptions)
    ? quizOptions.map((o) => String(o || "").trim()).filter(Boolean)
    : [];

  const cleanedOptionsHi = Array.isArray(quizOptionsHindi)
    ? quizOptionsHindi.map((o) => String(o || "").trim()).filter(Boolean)
    : [];

  const doc = await CurrentAffair.create({
    title: cleanTitleEn || cleanTitleHi,
    titleHindi: cleanTitleHi,
    summary: cleanSummaryEn || cleanSummaryHi,
    summaryHindi: cleanSummaryHi,
    category,
    date: date ? new Date(date) : new Date(),
    quizQuestion: String(quizQuestion || "").trim(),
    quizQuestionHindi: String(quizQuestionHindi || "").trim(),
    quizOptions: cleanedOptions.length === 4 ? cleanedOptions : [],
    quizOptionsHindi: cleanedOptionsHi.length === 4 ? cleanedOptionsHi : [],
    quizAnswerIndex: Number(quizAnswerIndex) || 0,
    quizExplanation: String(quizExplanation || "").trim(),
    quizExplanationHindi: String(quizExplanationHindi || "").trim(),
    createdBy: req.user._id,
  });

  notifyStudentsByExams({
    examCategories: ["ALL"],
    type: "CURRENT_AFFAIR",
    priority: "NORMAL",
    title: `Current Affairs (${category}): ${doc.title}`,
    message: doc.titleHindi
      ? `${doc.titleHindi} — Read in English & हिंदी with Quick Quiz.`
      : "New daily current affairs digest published. Tap to read & practice quiz.",
    relatedId: doc._id,
    relatedModel: "CurrentAffair",
    actionUrl: "/student/current-affairs",
  }).catch((err) =>
    console.error("Current affair auto-notification failed:", err?.message || err)
  );

  return successResponse(res, 201, "Current affair published successfully.", doc);
});


const CURRENT_AFFAIR_CATEGORIES = [
  "National",
  "International",
  "Bihar",
  "Economy",
  "Sports",
  "Science & Tech",
  "Polity",
  "Awards",
];

const CATEGORY_ALIASES = {
  national: "National",
  india: "National",
  international: "International",
  world: "International",
  global: "International",
  bihar: "Bihar",
  "bihar special": "Bihar",
  economy: "Economy",
  economic: "Economy",
  finance: "Economy",
  banking: "Economy",
  sports: "Sports",
  sport: "Sports",
  "science & tech": "Science & Tech",
  "science and tech": "Science & Tech",
  "science & technology": "Science & Tech",
  "science and technology": "Science & Tech",
  science: "Science & Tech",
  tech: "Science & Tech",
  technology: "Science & Tech",
  polity: "Polity",
  politics: "Polity",
  constitution: "Polity",
  governance: "Polity",
  awards: "Awards",
  award: "Awards",
  honours: "Awards",
  honors: "Awards",
  "awards & honours": "Awards",
};

const CA_TEMPLATE_COLUMNS = [
  { header: "category", key: "category", width: 16 },
  { header: "date", key: "date", width: 14 },
  { header: "title", key: "title", width: 38 },
  { header: "titleHindi", key: "titleHindi", width: 38 },
  { header: "summary", key: "summary", width: 52 },
  { header: "summaryHindi", key: "summaryHindi", width: 52 },
  { header: "quizQuestion", key: "quizQuestion", width: 40 },
  { header: "optionA", key: "optionA", width: 22 },
  { header: "optionB", key: "optionB", width: 22 },
  { header: "optionC", key: "optionC", width: 22 },
  { header: "optionD", key: "optionD", width: 22 },
  { header: "quizExplanation", key: "quizExplanation", width: 38 },
  { header: "quizQuestionHindi", key: "quizQuestionHindi", width: 40 },
  { header: "optionAHindi", key: "optionAHindi", width: 22 },
  { header: "optionBHindi", key: "optionBHindi", width: 22 },
  { header: "optionCHindi", key: "optionCHindi", width: 22 },
  { header: "optionDHindi", key: "optionDHindi", width: 22 },
  { header: "quizExplanationHindi", key: "quizExplanationHindi", width: 38 },
  { header: "correctAnswer", key: "correctAnswer", width: 15 },
];

const normalizeCaHeader = (value = "") =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_\-]+/g, "");

const CA_HEADER_MAP = {
  category: "category",
  topic: "category",
  date: "date",
  title: "title",
  headline: "title",
  titleenglish: "title",
  headlineenglish: "title",
  titlehindi: "titleHindi",
  headlinehindi: "titleHindi",
  summary: "summary",
  keypoints: "summary",
  summaryenglish: "summary",
  summaryhindi: "summaryHindi",
  keypointshindi: "summaryHindi",
  quizquestion: "quizQuestion",
  question: "quizQuestion",
  quizquestionenglish: "quizQuestion",
  optiona: "optionA",
  opta: "optionA",
  optionb: "optionB",
  optb: "optionB",
  optionc: "optionC",
  optc: "optionC",
  optiond: "optionD",
  optd: "optionD",
  quizexplanation: "quizExplanation",
  explanation: "quizExplanation",
  quizquestionhindi: "quizQuestionHindi",
  questionhindi: "quizQuestionHindi",
  optionahindi: "optionAHindi",
  optahindi: "optionAHindi",
  optionbhindi: "optionBHindi",
  optbhindi: "optionBHindi",
  optionchindi: "optionCHindi",
  optchindi: "optionCHindi",
  optiondhindi: "optionDHindi",
  optdhindi: "optionDHindi",
  quizexplanationhindi: "quizExplanationHindi",
  explanationhindi: "quizExplanationHindi",
  correctanswer: "correctAnswer",
  correctoption: "correctAnswer",
  answer: "correctAnswer",
  quizanswerindex: "correctAnswer",
};

const extractCellValue = (cellValue) => {
  if (cellValue === null || cellValue === undefined) return "";
  if (cellValue instanceof Date) return cellValue;
  if (typeof cellValue === "object") {
    if (Array.isArray(cellValue.richText)) {
      return cellValue.richText.map((part) => part.text || "").join("").trim();
    }
    if (cellValue.result !== undefined) return extractCellValue(cellValue.result);
    if (cellValue.text !== undefined) return String(cellValue.text).trim();
    return "";
  }
  return String(cellValue).trim();
};

const parseCaDate = (raw) => {
  if (!raw) return new Date();
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;

  const str = String(raw).trim();
  if (!str) return new Date();

  // Excel serial date number
  if (/^\d{4,6}(\.\d+)?$/.test(str)) {
    const serial = Number(str);
    if (serial > 20000 && serial < 80000) {
      const utcMs = Math.round((serial - 25569) * 86400 * 1000);
      const dt = new Date(utcMs);
      if (!Number.isNaN(dt.getTime())) return dt;
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\-/](\d{1,2})[\-/](\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    const dt = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  // YYYY-MM-DD or ISO
  const ymdMatch = str.match(/^(\d{4})[\-/](\d{1,2})[\-/](\d{1,2})$/);
  if (ymdMatch) {
    const [, yyyy, mm, dd] = ymdMatch;
    const dt = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const parseAnswerIndex = (raw) => {
  if (raw === null || raw === undefined || String(raw).trim() === "") return 0;
  const val = String(raw).trim().toUpperCase().replace(/^OPTION\s*/, "");
  if (val === "A" || val === "0") return 0;
  if (val === "B" || val === "1") return 1;
  if (val === "C" || val === "2") return 2;
  if (val === "D" || val === "3") return 3;
  // Support 1-based numeric only when explicitly 4 (1/2/3 ambiguous with 0-based; treat "1"-"4" only via A-D or 0-3)
  if (val === "4") return 3;
  return null;
};

exports.downloadCurrentAffairsTemplate = asyncHandler(async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TestVeda";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("CurrentAffairs", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.columns = CA_TEMPLATE_COLUMNS;

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1D4ED8" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  headerRow.height = 28;

  const sampleRows = [
    {
      category: "National",
      date: new Date().toISOString().slice(0, 10),
      title: "RBI keeps Repo Rate unchanged at 6.5%",
      titleHindi: "RBI ने रेपो रेट को 6.5% पर अपरिवर्तित रखा",
      summary:
        "The Monetary Policy Committee (MPC) maintained the repo rate at 6.5% to balance inflation control and economic growth.",
      summaryHindi:
        "मौद्रिक नीति समिति (MPC) ने महंगाई नियंत्रण और आर्थिक वृद्धि में संतुलन बनाए रखने के लिए रेपो रेट को 6.5% पर बरकरार रखा।",
      quizQuestion: "Who chairs the Monetary Policy Committee (MPC) of India?",
      optionA: "RBI Governor",
      optionB: "Finance Minister",
      optionC: "Prime Minister",
      optionD: "SEBI Chairman",
      quizExplanation: "The RBI Governor is the ex-officio Chairperson of the 6-member MPC.",
      quizQuestionHindi: "भारत की मौद्रिक नीति समिति (MPC) की अध्यक्षता कौन करता है?",
      optionAHindi: "RBI गवर्नर",
      optionBHindi: "वित्त मंत्री",
      optionCHindi: "प्रधानमंत्री",
      optionDHindi: "SEBI अध्यक्ष",
      quizExplanationHindi: "RBI गवर्नर 6-सदस्यीय MPC के पदेन अध्यक्ष होते हैं।",
      correctAnswer: "A",
    },
    {
      category: "Bihar",
      date: new Date().toISOString().slice(0, 10),
      title: "Bihar launches new solar energy expansion drive",
      titleHindi: "बिहार में नई सौर ऊर्जा विस्तार योजना की शुरुआत",
      summary:
        "State government approved additional rooftop solar subsidies for schools and rural households across districts.",
      summaryHindi:
        "राज्य सरकार ने सभी जिलों के स्कूलों और ग्रामीण घरों के लिए अतिरिक्त रूफटॉप सोलर सब्सिडी को मंजूरी दी।",
      quizQuestion: "Which scheme promotes rooftop solar panels for Indian households?",
      optionA: "PM Surya Ghar",
      optionB: "PM Kisan",
      optionC: "PM Ujjwala",
      optionD: "PM Awaas",
      quizExplanation: "PM Surya Ghar: Muft Bijli Yojana supports rooftop solar installation.",
      quizQuestionHindi: "भारतीय घरों के लिए रूफटॉप सोलर पैनल को कौन सी योजना बढ़ावा देती है?",
      optionAHindi: "पीएम सूर्य घर",
      optionBHindi: "पीएम किसान",
      optionCHindi: "पीएम उज्ज्वला",
      optionDHindi: "पीएम आवास",
      quizExplanationHindi: "पीएम सूर्य घर: मुफ्त बिजली योजना रूफटॉप सोलर लगाने में सहायता देती है।",
      correctAnswer: "A",
    },
  ];

  sampleRows.forEach((row) => {
    const added = sheet.addRow(row);
    added.alignment = { vertical: "top", wrapText: true };
  });

  const infoSheet = workbook.addWorksheet("Instructions");
  infoSheet.columns = [
    { header: "Field", key: "field", width: 24 },
    { header: "Required?", key: "required", width: 18 },
    { header: "Notes / Accepted Values", key: "notes", width: 70 },
  ];
  infoSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  infoSheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F172A" },
  };
  infoSheet.addRows([
    {
      field: "category",
      required: "Optional",
      notes: `Default: National. Allowed: ${CURRENT_AFFAIR_CATEGORIES.join(", ")}`,
    },
    {
      field: "date",
      required: "Optional",
      notes: "Format: YYYY-MM-DD or DD-MM-YYYY. Default: Today.",
    },
    {
      field: "title / titleHindi",
      required: "At least one",
      notes: "Headline in English and/or Hindi. Fill both for bilingual display.",
    },
    {
      field: "summary / summaryHindi",
      required: "At least one",
      notes: "Summary / key exam points in English and/or Hindi.",
    },
    {
      field: "quizQuestion & optionA-D",
      required: "Optional",
      notes: "If filling English quiz options, provide all 4 (optionA to optionD).",
    },
    {
      field: "quizQuestionHindi & optionAHindi-DHindi",
      required: "Optional",
      notes: "If filling Hindi quiz options, provide all 4 (optionAHindi to optionDHindi).",
    },
    {
      field: "correctAnswer",
      required: "Optional",
      notes: "Applies to both languages. Accepted: A, B, C, D (or Option A/B/C/D). Default: A.",
    },
  ]);

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="testveda-current-affairs-template.xlsx"'
  );

  await workbook.xlsx.write(res);
  res.end();
});

exports.bulkImportCurrentAffairs = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, "Please upload an Excel (.xlsx) file.");
  }

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(req.file.buffer);
  } catch (err) {
    throw new ApiError(400, "Invalid Excel file. Please upload a valid .xlsx file.");
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new ApiError(400, "Excel file has no sheets.");
  }

  const headerRow = worksheet.getRow(1);
  const colToField = {};
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const normalized = normalizeCaHeader(extractCellValue(cell.value));
    if (CA_HEADER_MAP[normalized]) {
      colToField[colNumber] = CA_HEADER_MAP[normalized];
    }
  });

  const mappedFields = new Set(Object.values(colToField));
  if (
    (!mappedFields.has("title") && !mappedFields.has("titleHindi")) ||
    (!mappedFields.has("summary") && !mappedFields.has("summaryHindi"))
  ) {
    throw new ApiError(
      400,
      "Required columns missing. Please include title/titleHindi and summary/summaryHindi columns (use the downloadable template)."
    );
  }

  const docsToInsert = [];
  const errors = [];
  let totalRows = 0;
  let skippedRows = 0;

  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;

    const record = {};
    let hasAnyValue = false;

    Object.entries(colToField).forEach(([colNum, field]) => {
      const val = extractCellValue(row.getCell(Number(colNum)).value);
      record[field] = val;
      if (val !== "" && val !== null && val !== undefined) {
        hasAnyValue = true;
      }
    });

    if (!hasAnyValue) {
      skippedRows += 1;
      return;
    }

    totalRows += 1;

    const cleanTitleEn = String(record.title || "").trim();
    const cleanTitleHi = String(record.titleHindi || "").trim();
    const cleanSummaryEn = String(record.summary || "").trim();
    const cleanSummaryHi = String(record.summaryHindi || "").trim();

    if (!cleanTitleEn && !cleanTitleHi) {
      errors.push({ row: rowNumber, message: "Missing title and titleHindi." });
      return;
    }
    if (!cleanSummaryEn && !cleanSummaryHi) {
      errors.push({ row: rowNumber, message: "Missing summary and summaryHindi." });
      return;
    }

    const rawCat = String(record.category || "").trim();
    let resolvedCategory = "National";
    if (rawCat) {
      const alias = CATEGORY_ALIASES[rawCat.toLowerCase()];
      const exact = CURRENT_AFFAIR_CATEGORIES.find(
        (c) => c.toLowerCase() === rawCat.toLowerCase()
      );
      if (exact) {
        resolvedCategory = exact;
      } else if (alias) {
        resolvedCategory = alias;
      } else {
        errors.push({
          row: rowNumber,
          message: `Invalid category "${rawCat}". Use one of: ${CURRENT_AFFAIR_CATEGORIES.join(", ")}.`,
        });
        return;
      }
    }

    const parsedDate = parseCaDate(record.date);
    if (!parsedDate) {
      errors.push({
        row: rowNumber,
        message: `Invalid date "${record.date}". Use YYYY-MM-DD or DD-MM-YYYY.`,
      });
      return;
    }

    const quizOptions = [
      record.optionA,
      record.optionB,
      record.optionC,
      record.optionD,
    ]
      .map((s) => String(s || "").trim())
      .filter(Boolean);

    const quizOptionsHindi = [
      record.optionAHindi,
      record.optionBHindi,
      record.optionCHindi,
      record.optionDHindi,
    ]
      .map((s) => String(s || "").trim())
      .filter(Boolean);

    if (quizOptions.length > 0 && quizOptions.length !== 4) {
      errors.push({
        row: rowNumber,
        message: "English quiz requires all 4 options (optionA to optionD) or leave all empty.",
      });
      return;
    }

    if (quizOptionsHindi.length > 0 && quizOptionsHindi.length !== 4) {
      errors.push({
        row: rowNumber,
        message: "Hindi quiz requires all 4 options (optionAHindi to optionDHindi) or leave all empty.",
      });
      return;
    }

    const answerIndex = parseAnswerIndex(record.correctAnswer);
    if (answerIndex === null) {
      errors.push({
        row: rowNumber,
        message: `Invalid correctAnswer "${record.correctAnswer}". Use A, B, C, or D.`,
      });
      return;
    }

    docsToInsert.push({
      title: (cleanTitleEn || cleanTitleHi).slice(0, 250),
      titleHindi: cleanTitleHi.slice(0, 250),
      summary: (cleanSummaryEn || cleanSummaryHi).slice(0, 2500),
      summaryHindi: cleanSummaryHi.slice(0, 2500),
      category: resolvedCategory,
      date: parsedDate,
      quizQuestion: String(record.quizQuestion || "").trim(),
      quizQuestionHindi: String(record.quizQuestionHindi || "").trim(),
      quizOptions,
      quizOptionsHindi,
      quizAnswerIndex: answerIndex,
      quizExplanation: String(record.quizExplanation || "").trim(),
      quizExplanationHindi: String(record.quizExplanationHindi || "").trim(),
      createdBy: req.user._id,
    });
  });

  if (docsToInsert.length === 0) {
    throw new ApiError(
      400,
      errors.length > 0
        ? `No rows could be imported. First error (Row ${errors[0].row}): ${errors[0].message}`
        : "No valid current affairs rows found in the Excel file."
    );
  }

  const inserted = await CurrentAffair.insertMany(docsToInsert, {
    ordered: false,
  });

  const importedCount = inserted.length;

  notifyStudentsByExams({
    examCategories: ["ALL"],
    type: "CURRENT_AFFAIR",
    priority: "NORMAL",
    title:
      importedCount === 1
        ? `Current Affairs (${inserted[0].category}): ${inserted[0].title}`
        : `${importedCount} New Current Affairs Updates Published`,
    message:
      importedCount === 1
        ? inserted[0].titleHindi || "New current affairs update published. Tap to read."
        : "New daily bilingual current affairs & quizzes are live. Tap to read & practice.",
    relatedId: inserted[0]._id,
    relatedModel: "CurrentAffair",
    actionUrl: "/student/current-affairs",
  }).catch((err) =>
    console.error("Bulk current affair notification failed:", err?.message || err)
  );

  return successResponse(
    res,
    201,
    `${importedCount} current affair${importedCount === 1 ? "" : "s"} imported successfully.`,
    {
      totalRows,
      importedCount,
      failedCount: errors.length,
      skippedRows,
      errors: errors.slice(0, 25),
    }
  );
});

exports.deleteCurrentAffair = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid current affair ID.");
  }

  const deleted = await CurrentAffair.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, "Current affair not found.");
  }

  return successResponse(res, 200, "Current affair deleted successfully.");
});

// =====================================
// 3. LIVE LEADERBOARD
// =====================================

exports.getLeaderboard = asyncHandler(async (req, res) => {
  const { snapshotId = "" } = req.query;
  const currentStudentId = req.user._id.toString();

  // List available published tests for filter dropdown
  const availableTests = await TestSnapshot.find({})
    .select("_id title subject totalMarks")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  let rankedRows = [];

  if (snapshotId && mongoose.isValidObjectId(snapshotId)) {
    const attempts = await ExamAttempt.find({
      testSnapshot: snapshotId,
      status: "SUBMITTED",
    })
      .select("student obtainedMarks totalMarks percentage timeTaken submittedAt")
      .sort({ obtainedMarks: -1, timeTaken: 1, submittedAt: 1 })
      .lean();

    const studentIds = attempts.map((a) => a.student);
    const [users, profiles] = await Promise.all([
      User.find({
        _id: { $in: studentIds },
        role: "student",
        isBlocked: { $ne: true },
      })
        .select("_id fullName")
        .lean(),
      Profile.find({ userId: { $in: studentIds } })
        .select("userId profilePhoto preferredExam")
        .lean(),
    ]);

    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    // Exclude orphaned attempts from deleted/non-existent or blocked accounts
    rankedRows = attempts
      .filter((a) => userMap.has(a.student.toString()))
      .map((a, idx) => {
        const sid = a.student.toString();
        const u = userMap.get(sid);
        const p = profileMap.get(sid);
        return {
          rank: idx + 1,
          studentId: sid,
          fullName: u.fullName,
          profilePhoto: p?.profilePhoto || "",
          preferredExam: p?.preferredExam || "",
          testsTaken: 1,
          obtainedMarks: Number(a.obtainedMarks || 0),
          totalMarks: Number(a.totalMarks || 0),
          percentage: Number(Number(a.percentage || 0).toFixed(2)),
          timeTaken: Number(a.timeTaken || 0),
          isCurrentUser: sid === currentStudentId,
        };
      });
  } else {
    // Overall Leaderboard across all submitted exams
    const aggregated = await ExamAttempt.aggregate([
      { $match: { status: "SUBMITTED" } },
      {
        $group: {
          _id: "$student",
          testsTaken: { $sum: 1 },
          obtainedMarks: { $sum: "$obtainedMarks" },
          totalMarks: { $sum: "$totalMarks" },
          avgPercentage: { $avg: "$percentage" },
          timeTaken: { $sum: "$timeTaken" },
        },
      },
      {
        $sort: {
          avgPercentage: -1,
          testsTaken: -1,
          obtainedMarks: -1,
          timeTaken: 1,
        },
      },
    ]);

    const studentIds = aggregated.map((a) => a._id);
    const [users, profiles] = await Promise.all([
      User.find({
        _id: { $in: studentIds },
        role: "student",
        isBlocked: { $ne: true },
      })
        .select("_id fullName")
        .lean(),
      Profile.find({ userId: { $in: studentIds } })
        .select("userId profilePhoto preferredExam")
        .lean(),
    ]);

    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    // Exclude orphaned attempts from deleted/non-existent or blocked accounts
    rankedRows = aggregated
      .filter((row) => userMap.has(row._id.toString()))
      .map((row, idx) => {
        const sid = row._id.toString();
        const u = userMap.get(sid);
        const p = profileMap.get(sid);
        return {
          rank: idx + 1,
          studentId: sid,
          fullName: u.fullName,
          profilePhoto: p?.profilePhoto || "",
          preferredExam: p?.preferredExam || "",
          testsTaken: row.testsTaken,
          obtainedMarks: Number(Number(row.obtainedMarks || 0).toFixed(2)),
          totalMarks: Number(Number(row.totalMarks || 0).toFixed(2)),
          percentage: Number(Number(row.avgPercentage || 0).toFixed(2)),
          timeTaken: Number(row.timeTaken || 0),
          isCurrentUser: sid === currentStudentId,
        };
      });
  }

  const currentUserEntry =
    rankedRows.find((r) => r.isCurrentUser) || null;

  return successResponse(res, 200, "Leaderboard fetched successfully.", {
    mode: snapshotId ? "test" : "overall",
    totalParticipants: rankedRows.length,
    leaderboard: rankedRows.slice(0, 30),
    currentUserEntry,
    availableTests,
  });
});

// =====================================
// 4. BOOKMARKED / SAVED QUESTIONS
// =====================================

exports.getBookmarks = asyncHandler(async (req, res) => {
  const bookmarks = await BookmarkedQuestion.find({
    student: req.user._id,
  })
    .populate({
      path: "questionId",
      select:
        "subject chapter difficulty question optionA optionB optionC optionD correctAnswer explanation questionHindi optionAHindi optionBHindi optionCHindi optionDHindi explanationHindi marks negativeMarks",
    })
    .sort({ createdAt: -1 })
    .lean();

  const items = bookmarks
    .filter((b) => b.questionId)
    .map((b) => ({
      bookmarkId: b._id,
      savedAt: b.createdAt,
      ...b.questionId,
    }));

  return successResponse(res, 200, "Saved questions fetched successfully.", {
    total: items.length,
    items,
  });
});

exports.toggleBookmark = asyncHandler(async (req, res) => {
  const { questionId } = req.body;
  if (!questionId || !mongoose.isValidObjectId(questionId)) {
    throw new ApiError(400, "Valid questionId is required.");
  }

  const existing = await BookmarkedQuestion.findOne({
    student: req.user._id,
    questionId,
  });

  if (existing) {
    await existing.deleteOne();
    return successResponse(res, 200, "Question removed from saved list.", {
      bookmarked: false,
      questionId,
    });
  }

  await BookmarkedQuestion.create({
    student: req.user._id,
    questionId,
  });

  return successResponse(res, 201, "Question saved for revision.", {
    bookmarked: true,
    questionId,
  });
});


// =====================================
// 5. AUTO MISTAKE NOTEBOOK
// =====================================

const MASTER_STREAK_TARGET = 2;

const buildSnapshotQuestionMap = async (attempts) => {
  const snapshotIds = [
    ...new Set(
      attempts
        .map((a) => (a.testSnapshot ? String(a.testSnapshot) : ""))
        .filter(Boolean)
    ),
  ];
  const map = new Map();
  if (snapshotIds.length === 0) return map;

  const snapshots = await TestSnapshot.find({ _id: { $in: snapshotIds } })
    .select("_id title subject questions")
    .lean();

  for (const snap of snapshots) {
    for (const q of snap.questions || []) {
      const qid = q.questionId ? String(q.questionId) : "";
      if (!qid) continue;
      map.set(qid, {
        questionId: q.questionId,
        subject: q.subject || snap.subject || "General",
        chapter: q.chapter || "General",
        difficulty: q.difficulty || "Medium",
        question: q.question || "",
        optionA: q.optionA || "",
        optionB: q.optionB || "",
        optionC: q.optionC || "",
        optionD: q.optionD || "",
        correctAnswer: q.correctAnswer || "",
        explanation: q.explanation || "",
        questionHindi: q.questionHindi || "",
        optionAHindi: q.optionAHindi || "",
        optionBHindi: q.optionBHindi || "",
        optionCHindi: q.optionCHindi || "",
        optionDHindi: q.optionDHindi || "",
        explanationHindi: q.explanationHindi || "",
      });
    }
  }
  return map;
};

const syncStudentMistakesFromAttempts = async (studentId) => {
  const attempts = await ExamAttempt.find({
    student: studentId,
    status: "SUBMITTED",
  })
    .select("_id testSnapshot submittedAt")
    .sort({ submittedAt: -1 })
    .lean();

  if (attempts.length === 0) return new Map();

  const attemptIds = attempts.map((a) => a._id);
  const attemptDateMap = new Map(
    attempts.map((a) => [String(a._id), a.submittedAt || new Date()])
  );

  const [wrongOrSkippedAnswers, snapQMap, existingRecords] = await Promise.all([
    StudentAnswer.find({
      attempt: { $in: attemptIds },
      $or: [{ isCorrect: false }, { selectedAnswer: null }],
    })
      .select("attempt questionId selectedAnswer isCorrect answeredAt createdAt")
      .lean(),
    buildSnapshotQuestionMap(attempts),
    MistakeRecord.find({ student: studentId })
      .select("questionId lastAttemptId wrongCount skippedCount status correctStreak")
      .lean(),
  ]);

  if (wrongOrSkippedAnswers.length === 0) return snapQMap;

  const existingByQid = new Map(
    existingRecords.map((r) => [String(r.questionId), r])
  );

  // Aggregate per questionId across un-synced attempts
  const agg = new Map();
  for (const ans of wrongOrSkippedAnswers) {
    const qid = String(ans.questionId);
    const attemptIdStr = String(ans.attempt);
    const existing = existingByQid.get(qid);

    // If this exact attempt was already synced as the lastAttemptId, skip re-counting it
    if (existing && existing.lastAttemptId && String(existing.lastAttemptId) === attemptIdStr) {
      continue;
    }

    const qMeta = snapQMap.get(qid);
    const isSkipped = !ans.selectedAnswer;
    const practicedAt = ans.answeredAt || attemptDateMap.get(attemptIdStr) || ans.createdAt || new Date();

    if (!agg.has(qid)) {
      agg.set(qid, {
        questionId: ans.questionId,
        subject: qMeta?.subject || "General",
        chapter: qMeta?.chapter || "General",
        difficulty: qMeta?.difficulty || "Medium",
        wrongAdd: isSkipped ? 0 : 1,
        skippedAdd: isSkipped ? 1 : 0,
        lastSelectedAnswer: ans.selectedAnswer || null,
        lastAttemptId: ans.attempt,
        lastPracticedAt: practicedAt,
        isNew: !existing,
      });
    } else {
      const curr = agg.get(qid);
      if (isSkipped) curr.skippedAdd += 1;
      else curr.wrongAdd += 1;
      if (new Date(practicedAt) >= new Date(curr.lastPracticedAt)) {
        curr.lastSelectedAnswer = ans.selectedAnswer || null;
        curr.lastAttemptId = ans.attempt;
        curr.lastPracticedAt = practicedAt;
      }
    }
  }

  const bulkOps = [];
  for (const [qid, item] of agg.entries()) {
    const existing = existingByQid.get(qid);
    if (!existing) {
      bulkOps.push({
        updateOne: {
          filter: { student: studentId, questionId: item.questionId },
          update: {
            $setOnInsert: {
              student: studentId,
              questionId: item.questionId,
              subject: item.subject,
              chapter: item.chapter,
              difficulty: item.difficulty,
              sourceType: "MOCK_TEST",
              wrongCount: item.wrongAdd,
              skippedCount: item.skippedAdd,
              correctStreak: 0,
              status: "ACTIVE",
              lastSelectedAnswer: item.lastSelectedAnswer,
              lastAttemptId: item.lastAttemptId,
              lastPracticedAt: item.lastPracticedAt,
              masteredAt: null,
            },
          },
          upsert: true,
        },
      });
    }
  }

  if (bulkOps.length > 0) {
    await MistakeRecord.bulkWrite(bulkOps, { ordered: false });
  }

  return snapQMap;
};

exports.getMistakes = asyncHandler(async (req, res) => {
  const studentId = req.user._id;
  const { subject = "", chapter = "", status = "ALL" } = req.query;

  // Auto-sync any wrong/skipped questions from submitted mock tests
  const snapQMap = await syncStudentMistakesFromAttempts(studentId);

  const allRecords = await MistakeRecord.find({ student: studentId })
    .sort({ status: 1, wrongCount: -1, lastPracticedAt: -1 })
    .lean();

  const questionIds = allRecords.map((r) => r.questionId);
  const [liveQuestions, bookmarks] = await Promise.all([
    Question.find({ _id: { $in: questionIds } })
      .select(
        "subject chapter difficulty question optionA optionB optionC optionD correctAnswer explanation questionHindi optionAHindi optionBHindi optionCHindi optionDHindi explanationHindi"
      )
      .lean(),
    BookmarkedQuestion.find({
      student: studentId,
      questionId: { $in: questionIds },
    })
      .select("questionId")
      .lean(),
  ]);

  const liveQMap = new Map(liveQuestions.map((q) => [String(q._id), q]));
  const bookmarkedSet = new Set(bookmarks.map((b) => String(b.questionId)));

  const enriched = allRecords
    .map((rec) => {
      const qid = String(rec.questionId);
      const qData = liveQMap.get(qid) || snapQMap.get(qid);
      if (!qData) return null;

      return {
        mistakeId: rec._id,
        questionId: rec.questionId,
        subject: qData.subject || rec.subject || "General",
        chapter: qData.chapter || rec.chapter || "General",
        difficulty: qData.difficulty || rec.difficulty || "Medium",
        question: qData.question || "",
        optionA: qData.optionA || "",
        optionB: qData.optionB || "",
        optionC: qData.optionC || "",
        optionD: qData.optionD || "",
        correctAnswer: qData.correctAnswer || "",
        explanation: qData.explanation || "",
        questionHindi: qData.questionHindi || "",
        optionAHindi: qData.optionAHindi || "",
        optionBHindi: qData.optionBHindi || "",
        optionCHindi: qData.optionCHindi || "",
        optionDHindi: qData.optionDHindi || "",
        explanationHindi: qData.explanationHindi || "",
        sourceType: rec.sourceType,
        wrongCount: rec.wrongCount,
        skippedCount: rec.skippedCount,
        correctStreak: rec.correctStreak,
        streakTarget: MASTER_STREAK_TARGET,
        status: rec.status,
        lastSelectedAnswer: rec.lastSelectedAnswer,
        lastPracticedAt: rec.lastPracticedAt,
        masteredAt: rec.masteredAt,
        isBookmarked: bookmarkedSet.has(qid),
      };
    })
    .filter(Boolean);

  // Summary across all records
  const activeCount = enriched.filter((x) => x.status === "ACTIVE").length;
  const masteredCount = enriched.filter((x) => x.status === "MASTERED").length;
  const totalTracked = enriched.length;
  const clearedPercentage =
    totalTracked > 0 ? Math.round((masteredCount / totalTracked) * 100) : 0;

  // Grouped subject & chapter breakdown
  const chapterMap = new Map();
  for (const item of enriched) {
    const key = `${item.subject}|||${item.chapter}`;
    if (!chapterMap.has(key)) {
      chapterMap.set(key, {
        subject: item.subject,
        chapter: item.chapter,
        activeCount: 0,
        masteredCount: 0,
        totalCount: 0,
      });
    }
    const entry = chapterMap.get(key);
    entry.totalCount += 1;
    if (item.status === "ACTIVE") entry.activeCount += 1;
    else entry.masteredCount += 1;
  }

  const chapters = [...chapterMap.values()].sort(
    (a, b) => b.activeCount - a.activeCount || a.subject.localeCompare(b.subject)
  );
  const subjects = [...new Set(enriched.map((x) => x.subject).filter(Boolean))].sort();

  // Apply optional query filters
  let filtered = enriched;
  if (status === "ACTIVE" || status === "MASTERED") {
    filtered = filtered.filter((x) => x.status === status);
  }
  if (subject && subject !== "All") {
    filtered = filtered.filter((x) => x.subject === String(subject).trim());
  }
  if (chapter && chapter !== "All") {
    filtered = filtered.filter((x) => x.chapter === String(chapter).trim());
  }

  return successResponse(res, 200, "Mistake notebook fetched successfully.", {
    summary: {
      activeCount,
      masteredCount,
      totalTracked,
      clearedPercentage,
      streakTarget: MASTER_STREAK_TARGET,
    },
    subjects,
    chapters,
    items: filtered,
  });
});

exports.logMistakeAttempt = asyncHandler(async (req, res) => {
  const { questionId, selectedAnswer = null, sourceType = "CHAPTER_TEST" } = req.body;
  if (!questionId || !mongoose.isValidObjectId(questionId)) {
    throw new ApiError(400, "Valid questionId is required.");
  }

  const q = await Question.findById(questionId)
    .select("subject chapter difficulty")
    .lean();
  const isSkipped = !selectedAnswer;

  const doc = await MistakeRecord.findOneAndUpdate(
    { student: req.user._id, questionId },
    {
      $setOnInsert: {
        student: req.user._id,
        questionId,
        subject: q?.subject || "General",
        chapter: q?.chapter || "General",
        difficulty: q?.difficulty || "Medium",
        sourceType,
      },
      $inc: isSkipped ? { skippedCount: 1 } : { wrongCount: 1 },
      $set: {
        correctStreak: 0,
        status: "ACTIVE",
        lastSelectedAnswer: selectedAnswer || null,
        lastPracticedAt: new Date(),
        masteredAt: null,
      },
    },
    { upsert: true, new: true }
  );

  return successResponse(res, 200, "Mistake logged in notebook.", {
    record: doc,
  });
});

exports.submitMistakeReview = asyncHandler(async (req, res) => {
  const { questionId, selectedAnswer, isCorrect } = req.body;
  if (!questionId || !mongoose.isValidObjectId(questionId)) {
    throw new ApiError(400, "Valid questionId is required.");
  }

  const existing = await MistakeRecord.findOne({
    student: req.user._id,
    questionId,
  });

  if (!existing) {
    throw new ApiError(404, "Mistake record not found.");
  }

  let masteredNow = false;
  if (isCorrect) {
    existing.correctStreak = (existing.correctStreak || 0) + 1;
    if (existing.correctStreak >= MASTER_STREAK_TARGET) {
      masteredNow = existing.status !== "MASTERED";
      existing.status = "MASTERED";
      existing.masteredAt = new Date();
    }
  } else {
    existing.correctStreak = 0;
    existing.wrongCount = (existing.wrongCount || 0) + 1;
    existing.status = "ACTIVE";
    existing.masteredAt = null;
  }

  existing.lastSelectedAnswer = selectedAnswer || null;
  existing.lastPracticedAt = new Date();
  await existing.save();

  return successResponse(
    res,
    200,
    masteredNow
      ? "Question mastered and cleared from active mistakes!"
      : isCorrect
      ? `Great! Streak ${existing.correctStreak}/${MASTER_STREAK_TARGET}.`
      : "Streak reset — added back for revision.",
    {
      questionId: existing.questionId,
      correctStreak: existing.correctStreak,
      streakTarget: MASTER_STREAK_TARGET,
      status: existing.status,
      masteredNow,
      wrongCount: existing.wrongCount,
    }
  );
});

exports.toggleMistakeStatus = asyncHandler(async (req, res) => {
  const { questionId } = req.params;
  if (!questionId || !mongoose.isValidObjectId(questionId)) {
    throw new ApiError(400, "Valid questionId is required.");
  }

  const record = await MistakeRecord.findOne({
    student: req.user._id,
    questionId,
  });

  if (!record) {
    throw new ApiError(404, "Mistake record not found.");
  }

  if (record.status === "ACTIVE") {
    record.status = "MASTERED";
    record.correctStreak = MASTER_STREAK_TARGET;
    record.masteredAt = new Date();
  } else {
    record.status = "ACTIVE";
    record.correctStreak = 0;
    record.masteredAt = null;
  }

  record.lastPracticedAt = new Date();
  await record.save();

  return successResponse(res, 200, "Mistake status updated.", {
    questionId: record.questionId,
    status: record.status,
    correctStreak: record.correctStreak,
    masteredAt: record.masteredAt,
  });
});
