const ExcelJS = require("exceljs");
const { loadWorkbookSafely, prependRowImages } = require("../utils/safeExcelLoader");
const multer = require("multer");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");
const { normalizeTargetExam: canonicalNormalizeTargetExam } = require("../utils/examAlias");
const { resolveMarkingWithFallback } = require("../utils/examMarkingScheme");
const { successResponse } = require("../utils/response");
const Question = require("../models/Question");
const Test = require("../models/Test");
const TestSnapshot = require("../models/TestSnapshot");

// Multer memory storage (max 15 MB Excel file)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok =
      file.originalname.toLowerCase().endsWith(".xlsx") ||
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (!ok) {
      return cb(new ApiError(400, "Only .xlsx Excel files are allowed."));
    }
    cb(null, true);
  },
});

exports.uploadExcelMiddleware = upload.single("file");

const cellToText = (val) => {
  if (val === null || val === undefined) return "";
  if (typeof val === "object") {
    if (Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text || "").join("").trim();
    }
    if (val.result !== undefined && val.result !== null) {
      return String(val.result).trim();
    }
    if (val.text !== undefined && val.text !== null) {
      return String(val.text).trim();
    }
  }
  return String(val).trim();
};

const normalizeDifficulty = (val) => {
  const s = cellToText(val).toLowerCase();
  if (s === "easy") return "Easy";
  if (s === "hard") return "Hard";
  return "Medium";
};

const normalizeAnswer = (val) => {
  const s = cellToText(val).toUpperCase().replace(/^OPTION\s*/i, "").trim();
  if (["A", "B", "C", "D"].includes(s)) return s;
  return "";
};

const normalizeKey = (h) =>
  cellToText(h)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const normalizeTargetExam = (raw) => {
  const s = cellToText(raw);
  if (!s) return "";
  return canonicalNormalizeTargetExam(s);
};

const escapeRegex = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * POST /api/tests/bulk-auto-split
 * Uploads a single 19-column RankPe Excel (.xlsx) and automatically splits
 * questions into multiple Mock Tests (e.g. 500 Qs / 100 = 5 Mock Tests).
 * Automatically normalizes targetExam (e.g. "RRB NTPC CBT-1..." -> "Railway - NTPC").
 */

function parseCustomSectionDurations(raw) {
  if (!raw) return [];
  return String(raw)
    .split(/[,\s]+/)
    .map((v) => parseInt(v.trim(), 10))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 180);
}

/**
 * Groups a mock test's questions by subject into contiguous ordered sections
 * for SSC 2026 Sectional Timing (e.g., 4 sections x 25 Qs x 15 min = 60 min).
 */
function buildSectionsFromChunk(chunk, defaultSectionMinutes = 15, customDurationsRaw = "") {
  const safeDefaultMin = Math.max(1, Math.min(180, parseInt(defaultSectionMinutes, 10) || 15));
  const customDurations = parseCustomSectionDurations(customDurationsRaw);

  // Preserve first-appearance subject order and keep each subject's questions contiguous
  const subjectOrder = [];
  const buckets = new Map();
  for (const q of chunk) {
    const subj = String(q.subject || "General").trim() || "General";
    const key = subj.toLowerCase();
    if (!buckets.has(key)) {
      buckets.set(key, { label: subj, items: [] });
      subjectOrder.push(key);
    }
    buckets.get(key).items.push(q);
  }

  const orderedChunk = [];
  const sections = [];
  let cursor = 0;

  subjectOrder.forEach((key, idx) => {
    const bucket = buckets.get(key);
    const count = bucket.items.length;
    const durationMinutes =
      customDurations[idx] !== undefined ? customDurations[idx] : safeDefaultMin;
    orderedChunk.push(...bucket.items);
    sections.push({
      name: bucket.label,
      subject: bucket.label,
      startIndex: cursor,
      endIndex: cursor + count - 1,
      questionCount: count,
      durationMinutes,
    });
    cursor += count;
  });

  const totalDurationMinutes = sections.reduce((sum, s) => sum + s.durationMinutes, 0);
  return { orderedChunk, sections, totalDurationMinutes };
}

exports.bulkAutoSplitMocks = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, "Please upload an Excel (.xlsx) file.");
  }

  const baseTitle = cellToText(req.body.baseTitle || "Mock Test");
  const questionsPerMock = Math.max(
    1,
    Math.min(300, parseInt(req.body.questionsPerMock, 10) || 100)
  );
  const startNumber = Math.max(1, parseInt(req.body.startNumber, 10) || 1);
  const duration = Math.max(1, Math.min(360, parseInt(req.body.duration, 10) || 90));
  const subjectOverride = cellToText(req.body.subject);
  const targetExamOverride = normalizeTargetExam(req.body.targetExam);
  const description = cellToText(req.body.description);
  const autoPublish =
    String(req.body.autoPublish ?? "true").toLowerCase() !== "false";
  const mockFormat = cellToText(req.body.mockFormat);
  const sectionalTimingRequested =
    String(req.body.sectionalTiming ?? "false").toLowerCase() === "true";
  const sectionDuration = Math.max(
    1,
    Math.min(180, parseInt(req.body.sectionDuration, 10) || 15)
  );
  const sectionDurationsRaw = cellToText(req.body.sectionDurations);

  let workbook;
  let rowImages = new Map();
  try {
    const loaded = await loadWorkbookSafely(req.file.buffer);
    workbook = loaded.workbook;
    rowImages = loaded.rowImages;
  } catch (err) {
    const msg = String(err?.message || "");
    throw new ApiError(400, `Could not read Excel file: ${msg}`);
  }

  const ws = workbook.worksheets[0];
  if (!ws || ws.rowCount < 2) {
    throw new ApiError(400, "Excel sheet is empty or missing data rows.");
  }

  const headerMap = {};
  ws.getRow(1).eachCell((cell, colNumber) => {
    const key = normalizeKey(cell.value);
    if (key) headerMap[key] = colNumber;
  });

  const getVal = (row, aliases) => {
    for (const a of aliases) {
      const col = headerMap[a];
      if (col) return cellToText(row.getCell(col).value);
    }
    return "";
  };

  const parsedQuestions = [];
  const skippedRows = [];

  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const qEn = getVal(row, ["question", "questionen", "questionenglish"]);
    const qHi = getVal(row, ["questionhindi", "questionhi"]);

    if (!qEn && !qHi) continue;

    const optionA = getVal(row, ["optiona", "opta"]);
    const optionB = getVal(row, ["optionb", "optb"]);
    const optionC = getVal(row, ["optionc", "optc"]);
    const optionD = getVal(row, ["optiond", "optd"]);

    const optionAHindi = getVal(row, ["optionahindi", "optionahi"]) || optionA;
    const optionBHindi = getVal(row, ["optionbhindi", "optionbhi"]) || optionB;
    const optionCHindi = getVal(row, ["optionchindi", "optionchi"]) || optionC;
    const optionDHindi = getVal(row, ["optiondhindi", "optiondhi"]) || optionD;

    const correctAnswer = normalizeAnswer(
      getVal(row, ["correctanswer", "correctoption", "answer", "correct"])
    );

    const imgUrlCol = getVal(row, ["imageurl", "chartimage", "questionimage", "diimage"]);
    const rowImgs = [
      ...(rowImages.get(r) || []),
      ...(imgUrlCol && /^https?:\/\//i.test(imgUrlCol) ? [imgUrlCol] : []),
    ];
    const finalQEn = prependRowImages(qEn || qHi, rowImgs);
    const finalQHi = prependRowImages(qHi || qEn, rowImgs);

    if (!finalQEn || !optionA || !optionB || !optionC || !optionD || !correctAnswer) {
      skippedRows.push(r);
      continue;
    }

    const rowSubject =
      subjectOverride || getVal(row, ["subject"]) || "General";
    const rowChapter = getVal(row, ["chapter", "topic"]) || "Mixed Full Syllabus";
    const rowTargetExam =
      targetExamOverride ||
      normalizeTargetExam(getVal(row, ["targetexam", "exam"]));
    const rawMarksVal = getVal(row, ["marks", "mark"]);
    const rawNegVal = getVal(row, ["negativemarks", "negative", "negmark"]);
    const resolvedMarking = resolveMarkingWithFallback({
      rawMarks: rawMarksVal,
      rawNegative: rawNegVal,
      targetExam: rowTargetExam,
      subject: rowSubject,
      title: baseTitle,
    });
    const marks =
      Number.isFinite(resolvedMarking.marks) && resolvedMarking.marks >= 1
        ? resolvedMarking.marks
        : 1;
    const negativeMarks =
      Number.isFinite(resolvedMarking.negativeMarks) && resolvedMarking.negativeMarks >= 0
        ? resolvedMarking.negativeMarks
        : 0;

    const doc = {
      subject: rowSubject,
      chapter: rowChapter,
      difficulty: normalizeDifficulty(getVal(row, ["difficulty", "level"])),
      question: finalQEn,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      explanation: getVal(row, ["explanation", "solution", "explanationen"]),
      questionHindi: finalQHi,
      optionAHindi,
      optionBHindi,
      optionCHindi,
      optionDHindi,
      explanationHindi: getVal(row, ["explanationhindi", "solutionhindi", "explanationhi"]),
      marks,
      negativeMarks,
      createdBy: req.user?._id,
    };

    if (rowTargetExam && Question.schema.path("targetExam")) {
      doc.targetExam = rowTargetExam;
    }

    parsedQuestions.push(doc);
  }

  if (parsedQuestions.length === 0) {
    throw new ApiError(
      400,
      "No valid questions found in Excel. Please use the standard 19-column RankPe template."
    );
  }

  const insertedQuestions = await Question.insertMany(parsedQuestions, {
    ordered: true,
  });

  const chunks = [];
  for (let i = 0; i < insertedQuestions.length; i += questionsPerMock) {
    chunks.push(insertedQuestions.slice(i, i + questionsPerMock));
  }

  const createdTests = [];
  const startTime = new Date();
  const endTime = new Date("2030-12-31T23:59:59.000Z");

  for (let idx = 0; idx < chunks.length; idx++) {
    const rawChunk = chunks[idx];
    let chunk = rawChunk;
    let sections = [];
    let effectiveDuration = duration;
    let effectiveSectionalTiming = false;

    if (sectionalTimingRequested) {
      const built = buildSectionsFromChunk(
        rawChunk,
        sectionDuration,
        sectionDurationsRaw
      );
      chunk = built.orderedChunk;
      if (built.sections.length > 1) {
        sections = built.sections;
        effectiveDuration = built.totalDurationMinutes;
        effectiveSectionalTiming = true;
      }
    }

    const mockNum = startNumber + idx;
    const totalMarks = chunk.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);
    const chunkSubject = subjectOverride || chunk[0].subject || "General";
    const chunkTargetExam =
      targetExamOverride ||
      normalizeTargetExam(chunk[0].targetExam || "") ||
      "";

    let title = `${baseTitle} ${mockNum}`.trim();

    // Scope duplicate title check strictly to the SAME targetExam
    // so "Mock Test 1" in Railway - Group D never collides with "Mock Test 1" in SSC - GD
    const dupQuery = {
      title: { $regex: `^${escapeRegex(title)}$`, $options: "i" },
    };
    if (chunkTargetExam) {
      dupQuery.targetExam = {
        $regex: `^${escapeRegex(chunkTargetExam)}$`,
        $options: "i",
      };
    } else {
      dupQuery.targetExam = { $in: ["", null] };
    }

    // v23_NO_TIMESTAMP_DUPLICATES: Prevent accidental double-upload duplicates & auto-number cleanly
    let exists = await Test.findOne(dupQuery).select("_id title questions").lean();
    if (exists) {
      const existingFirstId = (exists.questions || [])[0];
      const existingFirstQ = existingFirstId
        ? await Question.findById(existingFirstId).select("question").lean()
        : null;
      const incomingFirstText = String(chunk[0]?.question || "").trim().slice(0, 120).toLowerCase();
      const existingFirstText = String(existingFirstQ?.question || "").trim().slice(0, 120).toLowerCase();
      if (incomingFirstText && existingFirstText && incomingFirstText === existingFirstText) {
        // Exact duplicate upload (double-click / retry) — clean up newly inserted chunk questions and skip
        await Question.deleteMany({ _id: { $in: chunk.map((q) => q._id) } });
        continue;
      }
      // Different questions with colliding mockNum -> advance to next clean unused mock number
      let nextNum = mockNum + 1;
      while (exists) {
        title = `${baseTitle} ${nextNum}`.trim();
        dupQuery.title = { $regex: `^${escapeRegex(title)}$`, $options: "i" };
        exists = await Test.findOne(dupQuery).select("_id").lean();
        nextNum += 1;
      }
    }

    const testPayload = {
      title,
      subject: chunkSubject,
      description:
        description ||
        `${title} — ${chunk.length} bilingual questions (${totalMarks} marks).`,
      isPaid: false,
      price: 0,
      duration: effectiveDuration,
      sectionalTiming: effectiveSectionalTiming,
      sections,
      questions: chunk.map((q) => q._id),
      totalQuestions: chunk.length,
      totalMarks,
      createdBy: req.user?._id,
      startTime,
      endTime,
      status: autoPublish ? "published" : "draft",
    };

    if (chunkTargetExam && Test.schema.path("targetExam")) {
      testPayload.targetExam = chunkTargetExam;
    }
    if (mockFormat && Test.schema.path("mockFormat")) {
      testPayload.mockFormat = mockFormat;
    }

    const createdTest = await Test.create(testPayload);

    if (autoPublish) {
      const snapPayload = {
        testId: createdTest._id,
        title: createdTest.title,
        subject: createdTest.subject,
        isPaid: createdTest.isPaid,
        price: createdTest.price,
        materials: createdTest.materials || [],
        duration: createdTest.duration,
        sectionalTiming: createdTest.sectionalTiming,
        sections: createdTest.sections || [],
        totalMarks: createdTest.totalMarks,
        totalQuestions: createdTest.totalQuestions,
        startTime: createdTest.startTime,
        endTime: createdTest.endTime,
        questions: chunk.map((q) => ({
          questionId: q._id,
          subject: q.subject,
          chapter: q.chapter,
          difficulty: q.difficulty,
          question: q.question,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          questionHindi: q.questionHindi,
          optionAHindi: q.optionAHindi,
          optionBHindi: q.optionBHindi,
          optionCHindi: q.optionCHindi,
          optionDHindi: q.optionDHindi,
          explanationHindi: q.explanationHindi,
          marks: q.marks,
          negativeMarks: q.negativeMarks || 0,
        })),
      };

      if (chunkTargetExam && TestSnapshot.schema.path("targetExam")) {
        snapPayload.targetExam = chunkTargetExam;
      }

      await TestSnapshot.create(snapPayload);
    }

    createdTests.push({
      _id: createdTest._id,
      title: createdTest.title,
      targetExam: chunkTargetExam || "All Exams",
      totalQuestions: createdTest.totalQuestions,
      totalMarks: createdTest.totalMarks,
      status: createdTest.status,
      duration: createdTest.duration,
      sectionalTiming: createdTest.sectionalTiming,
      sections: createdTest.sections || [],
    });
  }

  return successResponse(
    res,
    201,
    `Successfully imported ${insertedQuestions.length} questions and created ${createdTests.length} mock tests.`,
    {
      totalQuestionsImported: insertedQuestions.length,
      skippedRowsCount: skippedRows.length,
      skippedRows,
      totalTestsCreated: createdTests.length,
      tests: createdTests,
    }
  );
});


// ======================================================
// CLEAN RANDOM 4-DIGIT SUFFIXES "(1234)" PER TARGET EXAM
// POST /api/tests/clean-title-suffixes
// ======================================================
exports.cleanTitleSuffixes = asyncHandler(async (req, res) => {
  const targetExam = String(req.body?.targetExam || "").trim();
  const suffixRegex = /\s*\(\d{4}\)$/;

  const findFilter = { title: { $regex: suffixRegex } };
  if (targetExam) {
    findFilter.targetExam = {
      $regex: `^${escapeRegex(targetExam)}$`,
      $options: "i",
    };
  }

  const candidates = await Test.find(findFilter).sort({ createdAt: 1 }).lean();
  let cleanedCount = 0;
  let skippedCount = 0;
  const updatedTitles = [];

  for (const t of candidates) {
    const cleanTitle = String(t.title || "").replace(suffixRegex, "").trim();
    if (!cleanTitle || cleanTitle === t.title) {
      skippedCount += 1;
      continue;
    }

    const examVal = String(t.targetExam || "").trim();
    const conflictQuery = {
      _id: { $ne: t._id },
      title: { $regex: `^${escapeRegex(cleanTitle)}$`, $options: "i" },
    };
    if (examVal) {
      conflictQuery.targetExam = {
        $regex: `^${escapeRegex(examVal)}$`,
        $options: "i",
      };
    } else {
      conflictQuery.targetExam = { $in: ["", null] };
    }

    const conflict = await Test.findOne(conflictQuery).select("_id").lean();
    if (conflict) {
      skippedCount += 1;
      continue;
    }

    await Test.updateOne({ _id: t._id }, { $set: { title: cleanTitle } });
    await TestSnapshot.updateMany(
      { testId: t._id },
      { $set: { title: cleanTitle } }
    );

    cleanedCount += 1;
    updatedTitles.push({
      id: t._id,
      targetExam: examVal,
      oldTitle: t.title,
      newTitle: cleanTitle,
    });
  }

  return successResponse(
    res,
    200,
    cleanedCount > 0
      ? `Cleaned ${cleanedCount} test title(s) successfully${skippedCount > 0 ? ` (${skippedCount} skipped due to same-exam duplicate)` : ""}.`
      : "No test titles with 4-digit suffixes needed cleaning.",
    { cleanedCount, skippedCount, updatedTitles }
  );
});
