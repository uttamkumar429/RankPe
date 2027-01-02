const mongoose = require("mongoose");
const { normalizeTargetExam, buildTargetExamFilter } = require("../utils/examAlias");
const { resolveMarkingWithFallback } = require("../utils/examMarkingScheme");
const ExcelJS = require("exceljs");
const { loadWorkbookSafely, prependRowImages } = require("../utils/safeExcelLoader");
const Question = require("../models/Question");

const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");

const {
  successResponse,
} = require("../utils/response");

const {
  createQuestion: createQuestionService,
  getAllQuestions: getAllQuestionsService,
  getQuestionMetadata: getQuestionMetadataService,
  getQuestionById: getQuestionByIdService,
  updateQuestion: updateQuestionService,
  deleteQuestion: deleteQuestionService,
} = require("../services/question.service");

// ======================================
// VALIDATE MONGODB OBJECT ID
// ======================================

const validateQuestionId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(
      400,
      "Invalid question ID."
    );
  }

  return id;
};

// ======================================
// CREATE QUESTION
// ======================================

exports.createQuestion = asyncHandler(
  async (req, res) => {
    const question =
      await createQuestionService({
        ...req.body,
        createdBy: req.user._id,
      });

    return successResponse(
      res,
      201,
      "Question created successfully.",
      question
    );
  }
);

// ======================================
// GET ALL QUESTIONS
// ======================================

exports.getAllQuestions = asyncHandler(
  async (req, res) => {
    const page =
      Number(req.query.page) || 1;

    const limit =
      Number(req.query.limit) || 10;

    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : "";

    const targetExam =
      typeof req.query.targetExam === "string"
        ? req.query.targetExam
        : "";

    const subject =
      typeof req.query.subject === "string"
        ? req.query.subject
        : "";

    const chapter =
      typeof req.query.chapter === "string"
        ? req.query.chapter
        : "";

    const difficulty =
      typeof req.query.difficulty === "string"
        ? req.query.difficulty
        : "";

    const sortBy =
      typeof req.query.sortBy === "string"
        ? req.query.sortBy
        : "createdAt";

    const order =
      req.query.order === "asc"
        ? "asc"
        : "desc";

    const result =
      await getAllQuestionsService(
        page,
        limit,
        search,
        targetExam,
        subject,
        chapter,
        difficulty,
        sortBy,
        order
      );

    return successResponse(
      res,
      200,
      "Questions fetched successfully.",
      result
    );
  }
);
// ======================================
// GET QUESTION FILTER METADATA
// ======================================

exports.getQuestionMetadata = asyncHandler(
  async (req, res) => {
    const metadata =
      await getQuestionMetadataService();

    return successResponse(
      res,
      200,
      "Question metadata fetched successfully.",
      metadata
    );
  }
);

// ======================================
// GET QUESTION BY ID
// ======================================

exports.getQuestionById = asyncHandler(
  async (req, res) => {
    const questionId =
      validateQuestionId(
        req.params.id
      );

    const question =
      await getQuestionByIdService(
        questionId
      );

    if (!question) {
      throw new ApiError(
        404,
        "Question not found."
      );
    }

    return successResponse(
      res,
      200,
      "Question fetched successfully.",
      question
    );
  }
);

// ======================================
// UPDATE QUESTION
// ======================================

exports.updateQuestion = asyncHandler(
  async (req, res) => {
    const questionId =
      validateQuestionId(
        req.params.id
      );

    const question =
      await updateQuestionService(
        questionId,
        req.body
      );

    if (!question) {
      throw new ApiError(
        404,
        "Question not found."
      );
    }

    return successResponse(
      res,
      200,
      "Question updated successfully.",
      question
    );
  }
);

// ======================================
// DELETE QUESTION
// ======================================

exports.deleteQuestion = asyncHandler(
  async (req, res) => {
    const questionId =
      validateQuestionId(
        req.params.id
      );

    const question =
      await deleteQuestionService(
        questionId
      );

    if (!question) {
      throw new ApiError(
        404,
        "Question not found."
      );
    }

    return successResponse(
      res,
      200,
      "Question deleted successfully."
    );
  }
);

// ======================================
// DOWNLOAD BULK IMPORT EXCEL TEMPLATE
// ======================================

exports.downloadBulkTemplate = asyncHandler(async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Questions");

  sheet.columns = [
    { header: "targetExam", key: "targetExam", width: 24 },
    { header: "subject", key: "subject", width: 16 },
    { header: "chapter", key: "chapter", width: 20 },
    { header: "difficulty", key: "difficulty", width: 12 },
    { header: "question", key: "question", width: 42 },
    { header: "optionA", key: "optionA", width: 18 },
    { header: "optionB", key: "optionB", width: 18 },
    { header: "optionC", key: "optionC", width: 18 },
    { header: "optionD", key: "optionD", width: 18 },
    { header: "correctAnswer", key: "correctAnswer", width: 15 },
    { header: "marks", key: "marks", width: 10 },
    { header: "negativeMarks", key: "negativeMarks", width: 15 },
    { header: "explanation", key: "explanation", width: 32 },
    { header: "questionHindi", key: "questionHindi", width: 42 },
    { header: "optionAHindi", key: "optionAHindi", width: 18 },
    { header: "optionBHindi", key: "optionBHindi", width: 18 },
    { header: "optionCHindi", key: "optionCHindi", width: 18 },
    { header: "optionDHindi", key: "optionDHindi", width: 18 },
    { header: "explanationHindi", key: "explanationHindi", width: 32 },
  ];

  sheet.getRow(1).font = { bold: true };

  sheet.addRow({
    targetExam: "Class 10th (Board Exam)",
    subject: "Physics",
    chapter: "Magnetism",
    difficulty: "Medium",
    question: "What is the SI unit of magnetic field?",
    optionA: "Tesla",
    optionB: "Weber",
    optionC: "Henry",
    optionD: "Volt",
    correctAnswer: "A",
    marks: 4,
    negativeMarks: 1,
    explanation: "The SI unit of magnetic field is Tesla.",
    questionHindi: "चुंबकीय क्षेत्र की SI इकाई क्या है?",
    optionAHindi: "टेस्ला",
    optionBHindi: "वेबर",
    optionCHindi: "हेनरी",
    optionDHindi: "वोल्ट",
    explanationHindi: "चुंबकीय क्षेत्र की SI इकाई टेस्ला है।",
  });

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="testveda-questions-template.xlsx"'
  );

  await workbook.xlsx.write(res);
  res.end();
});

// ======================================
// BULK IMPORT QUESTIONS FROM EXCEL
// ======================================

const cellToText = (val) => {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && val.text !== undefined) {
    return String(val.text).trim();
  }
  if (typeof val === "object" && Array.isArray(val.richText)) {
    return val.richText.map((r) => r.text || "").join("").trim();
  }
  return String(val).trim();
};

exports.bulkImportQuestions = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, "Please upload an Excel (.xlsx) file.");
  }

  const { workbook, rowImages } = await loadWorkbookSafely(req.file.buffer);

  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount < 2) {
    throw new ApiError(400, "Excel sheet is empty or has no question rows.");
  }

  const headers = {};
  sheet.getRow(1).eachCell((cell, colNumber) => {
    const key = cellToText(cell.value).toLowerCase();
    if (key) headers[key] = colNumber;
  });

  const getField = (row, name) => {
    const col = headers[name.toLowerCase()];
    if (!col) return "";
    return cellToText(row.getCell(col).value);
  };

  // v22: Optional Multi-Exam visibility array from Admin Upload Checkboxes
  let parsedVisibleInExams = [];
  try {
    const rawVis = req.body?.visibleInExams;
    if (Array.isArray(rawVis)) {
      parsedVisibleInExams = rawVis;
    } else if (typeof rawVis === "string" && rawVis.trim()) {
      const trimmed = rawVis.trim();
      parsedVisibleInExams = trimmed.startsWith("[") ? JSON.parse(trimmed) : trimmed.split(",");
    }
  } catch {
    parsedVisibleInExams = [];
  }
  parsedVisibleInExams = Array.from(
    new Set(
      parsedVisibleInExams
        .map((e) => normalizeTargetExam(String(e || "").trim()) || String(e || "").trim())
        .filter(Boolean)
    )
  );

  const validDocs = [];
  const errors = [];

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
    const row = sheet.getRow(rowNumber);

    const overrideExam = String(req.body?.targetExam || "").trim();
    const rawTargetExam = overrideExam || getField(row, "targetExam");
    const targetExam = normalizeTargetExam(rawTargetExam);
    // CLASS10_CIVICS_NORMALIZE_V35: Rename Political Science -> Civics ONLY for Class 10th (Class 12th untouched)
    const rawSubject = getField(row, "subject");
    const subject =
      /\b(class\s*10|10th)\b/i.test(targetExam) && /^political\s*science$/i.test(rawSubject.trim())
        ? "Civics"
        : rawSubject;
    const chapter = getField(row, "chapter");
    const rawDifficulty = getField(row, "difficulty") || "Medium";
    const rawQuestionText = getField(row, "question");
    const imgCol = getField(row, "imageUrl") || getField(row, "chartImage");
    const rowImgs = [
      ...(rowImages.get(rowNumber) || []),
      ...(imgCol && /^https?:\/\//i.test(imgCol) ? [imgCol] : []),
    ];
    const question = prependRowImages(rawQuestionText, rowImgs);
    const optionA = getField(row, "optionA");
    const optionB = getField(row, "optionB");
    const optionC = getField(row, "optionC");
    const optionD = getField(row, "optionD");
    const correctAnswer = getField(row, "correctAnswer").toUpperCase();
    const rawMarks = getField(row, "marks");
    const rawNegative = getField(row, "negativeMarks");
    const explanation = getField(row, "explanation");

    // Fallback to English if Hindi columns were left empty so partial sheets still import cleanly
    const rawQuestionHi = getField(row, "questionHindi");
    const questionHindi = rawQuestionHi ? prependRowImages(rawQuestionHi, rowImgs) : question;
    const optionAHindi = getField(row, "optionAHindi") || optionA;
    const optionBHindi = getField(row, "optionBHindi") || optionB;
    const optionCHindi = getField(row, "optionCHindi") || optionC;
    const optionDHindi = getField(row, "optionDHindi") || optionD;
    const explanationHindi = getField(row, "explanationHindi") || explanation;

    // Skip completely empty trailing rows
    if (!subject && !chapter && !question && !optionA) {
      continue;
    }

    if (!subject || !chapter || !question || !optionA || !optionB || !optionC || !optionD) {
      errors.push({
        row: rowNumber,
        reason: "Missing required fields (subject, chapter, question, or options A-D).",
      });
      continue;
    }

    if (!["A", "B", "C", "D"].includes(correctAnswer)) {
      errors.push({
        row: rowNumber,
        reason: "correctAnswer must be A, B, C, or D.",
      });
      continue;
    }

    const difficultyMap = { easy: "Easy", medium: "Medium", hard: "Hard" };
    const difficulty = difficultyMap[rawDifficulty.toLowerCase()];
    if (!difficulty) {
      errors.push({
        row: rowNumber,
        reason: "difficulty must be Easy, Medium, or Hard.",
      });
      continue;
    }

    const { marks, negativeMarks } = resolveMarkingWithFallback({
      rawMarks,
      rawNegative,
      targetExam,
      subject,
      title: chapter,
    });

    if (!Number.isFinite(marks) || marks < 1 || marks > 100) {
      errors.push({
        row: rowNumber,
        reason: "marks must be a number between 1 and 100.",
      });
      continue;
    }

    if (!Number.isFinite(negativeMarks) || negativeMarks < 0 || negativeMarks > 100) {
      errors.push({
        row: rowNumber,
        reason: "negativeMarks must be a number between 0 and 100.",
      });
      continue;
    }

    validDocs.push({
      targetExam: targetExam || parsedVisibleInExams[0] || "",
      visibleInExams: parsedVisibleInExams,
      subject,
      chapter,
      difficulty,
      question,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      explanation,
      questionHindi,
      optionAHindi,
      optionBHindi,
      optionCHindi,
      optionDHindi,
      explanationHindi,
      marks,
      negativeMarks,
      createdBy: req.user._id,
    });
  }

  const replaceExisting =
    String(req.body?.replaceExisting || "").trim().toLowerCase() === "true";

  let deletedCount = 0;
  let importedCount = 0;

  if (validDocs.length > 0) {
    if (replaceExisting) {
      const uniqueChapters = new Map();
      for (const doc of validDocs) {
        const exam = String(doc.targetExam || "").trim();
        const subj = String(doc.subject || "").trim();
        const chap = String(doc.chapter || "").trim();
        if (exam && subj && chap) {
          const key = `${exam.toLowerCase()}|||${subj.toLowerCase()}|||${chap.toLowerCase()}`;
          if (!uniqueChapters.has(key)) {
            uniqueChapters.set(key, { targetExam: exam, subject: subj, chapter: chap });
          }
        }
      }

      for (const { targetExam: ex, subject: sub, chapter: ch } of uniqueChapters.values()) {
        const delRes = await Question.deleteMany({
          targetExam: buildTargetExamFilter(ex),
          subject: sub,
          chapter: ch,
        });
        deletedCount += delRes?.deletedCount || 0;
      }
    }

    const inserted = await Question.insertMany(validDocs, { ordered: false });
    importedCount = inserted.length;
  }

  return successResponse(
    res,
    201,
    replaceExisting && deletedCount > 0
      ? `Replaced ${deletedCount} old question(s) and imported ${importedCount} new question(s).`
      : `Imported ${importedCount} question(s).`,
    {
      importedCount,
      deletedCount,
      failedCount: errors.length,
      errors,
    }
  );
});

// ======================================
// EXAM-SCOPED CHAPTER MERGE METADATA (Exam -> Subject -> Chapters + Counts)
// ======================================
exports.getMergeMetadata = asyncHandler(async (req, res) => {
  const rows = await Question.aggregate([
    {
      $match: {
        targetExam: { $exists: true, $ne: "" },
        subject: { $exists: true, $ne: "" },
        chapter: { $exists: true, $ne: "" },
      },
    },
    {
      $group: {
        _id: {
          targetExam: "$targetExam",
          subject: "$subject",
          chapter: "$chapter",
        },
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        targetExam: "$_id.targetExam",
        subject: "$_id.subject",
        chapter: "$_id.chapter",
        count: 1,
      },
    },
    { $sort: { targetExam: 1, subject: 1, chapter: 1 } },
  ]);

  const tree = {};
  const examTotals = {};

  for (const row of rows) {
    const exam = String(row.targetExam || "").trim();
    const subj = String(row.subject || "").trim();
    const chap = String(row.chapter || "").trim();
    if (!exam || !subj || !chap) continue;

    if (!tree[exam]) tree[exam] = {};
    if (!tree[exam][subj]) tree[exam][subj] = [];
    tree[exam][subj].push({ chapter: chap, count: row.count || 0 });
    examTotals[exam] = (examTotals[exam] || 0) + (row.count || 0);
  }

  const exams = Object.keys(tree)
    .sort((a, b) => a.localeCompare(b))
    .map((exam) => ({
      targetExam: exam,
      totalQuestions: examTotals[exam] || 0,
      subjectCount: Object.keys(tree[exam]).length,
    }));

  return successResponse(res, 200, "Merge metadata fetched successfully.", {
    exams,
    tree,
  });
});

// ======================================
// MERGE DUPLICATE CHAPTERS (STRICTLY EXAM + SUBJECT SCOPED, SAFE FOR ALL TESTS)
// ======================================
exports.mergeChapters = asyncHandler(async (req, res) => {
  const targetExam = String(req.body?.targetExam || "").trim();
  const subject = String(req.body?.subject || "").trim();
  const targetChapter = String(req.body?.targetChapter || "").trim();

  const rawSources = Array.isArray(req.body?.sourceChapters)
    ? req.body.sourceChapters
    : [req.body?.sourceChapter];
  const sourceChapters = Array.from(
    new Set(
      rawSources
        .map((c) => String(c || "").trim())
        .filter((c) => c && c !== targetChapter)
    )
  );

  if (!targetExam || !subject || sourceChapters.length === 0 || !targetChapter) {
    throw new ApiError(
      400,
      "Exam Preference, Subject, Source Chapter, and Target Chapter are all required."
    );
  }

  // Strictly match ONLY the exact selected targetExam (never cross-contaminate other exams)
  const escapeExact = (val) =>
    String(val).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exactExamRegex = new RegExp(`^${escapeExact(targetExam)}$`, "i");

  const filter = {
    targetExam: exactExamRegex,
    subject,
    chapter:
      sourceChapters.length === 1
        ? sourceChapters[0]
        : { $in: sourceChapters },
  };

  const result = await Question.updateMany(filter, {
    $set: { chapter: targetChapter },
  });

  const modifiedCount = result?.modifiedCount ?? result?.nModified ?? 0;

  return successResponse(
    res,
    200,
    modifiedCount > 0
      ? `Merged ${modifiedCount} question(s) into "${targetChapter}" (${targetExam} → ${subject}).`
      : "No matching questions found in the selected Exam & Subject.",
    {
      targetExam,
      subject,
      sourceChapters,
      sourceChapter: sourceChapters[0],
      targetChapter,
      modifiedCount,
    }
  );
});
