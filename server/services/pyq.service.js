const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");
const ExcelJS = require("exceljs");
const PYQ = require("../models/PYQ");
const PYQProgress = require("../models/PYQProgress");
const { normalizeTargetExam, buildTargetExamFilter } = require("../utils/examAlias");
const Profile = require("../models/Profile");
const ApiError = require("../utils/ApiError");
const { notifyStudentsByExams } = require("./notification.service");

const FOLDER = "testveda/pyq";
const URL_TTL = 10 * 60;

const VALID_PYQ_TYPES = new Set(["full", "subject", "chapter", "repeated"]);
const normalizePyqType = (raw) => {
  const val = String(raw || "").trim().toLowerCase();
  if (VALID_PYQ_TYPES.has(val)) return val;
  if (val.includes("chapter") || val.includes("topic")) return "chapter";
  if (val.includes("subject") || val.includes("section")) return "subject";
  if (val.includes("repeat") || val.includes("vvi") || val.includes("imp")) return "repeated";
  return "full";
};

const normalizeTier = (val) => {
  const raw = String(val || "").trim();
  if (!raw) return "";
  const lower = raw.toLowerCase().replace(/[-_\s]+/g, "");
  if (lower === "tier1" || lower === "t1" || lower === "tieri") return "Tier 1";
  if (lower === "tier2" || lower === "t2" || lower === "tierii") return "Tier 2";
  if (lower === "cbt1") return "CBT 1";
  if (lower === "cbt2") return "CBT 2";
  return raw;
};

const normalizeDurationMinutes = (val, fallback = 60) => {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return Math.min(360, Math.max(1, fallback));
  return Math.min(360, Math.max(1, Math.round(n)));
};

// ===============================
// QUESTIONS NORMALIZER
// ===============================

const normalizeQuestions = (value) => {
  if (value === undefined || value === null || value === "") {
    return [];
  }

  let questions = value;

  if (typeof questions === "string") {
    try {
      questions = JSON.parse(questions);
    } catch {
      throw new ApiError(
        400,
        "Questions must be valid JSON."
      );
    }
  }

  if (!Array.isArray(questions)) {
    throw new ApiError(
      400,
      "Questions must be an array."
    );
  }

  return questions.map((q, index) => {
    const required = [
      "question",
      "optionA",
      "optionB",
      "optionC",
      "optionD",
      "correctAnswer",
    ];

    for (const field of required) {
      if (
        typeof q?.[field] !== "string" ||
        q[field].trim() === ""
      ) {
        throw new ApiError(
          400,
          `Question ${index + 1}: ${field} is required.`
        );
      }
    }

    if (
      !["A", "B", "C", "D"].includes(q.correctAnswer)
    ) {
      throw new ApiError(
        400,
        `Question ${index + 1}: correctAnswer must be A, B, C or D.`
      );
    }

    const marks = Number(q.marks ?? 1);
    const negativeMarks = Number(
      q.negativeMarks ?? 0
    );

    if (!Number.isFinite(marks) || marks < 1) {
      throw new ApiError(
        400,
        `Question ${index + 1}: marks must be at least 1.`
      );
    }

    if (
      !Number.isFinite(negativeMarks) ||
      negativeMarks < 0
    ) {
      throw new ApiError(
        400,
        `Question ${index + 1}: negativeMarks cannot be negative.`
      );
    }

    return {
      question: String(q.question || "").trim(),
      optionA: String(q.optionA || "").trim(),
      optionB: String(q.optionB || "").trim(),
      optionC: String(q.optionC || "").trim(),
      optionD: String(q.optionD || "").trim(),
      correctAnswer: String(q.correctAnswer || "A").trim().toUpperCase(),
      questionHindi: String(q.questionHindi || "").trim(),
      optionAHindi: String(q.optionAHindi || "").trim(),
      optionBHindi: String(q.optionBHindi || "").trim(),
      optionCHindi: String(q.optionCHindi || "").trim(),
      optionDHindi: String(q.optionDHindi || "").trim(),
      marks,
      negativeMarks,
      explanation: String(q.explanation || "").trim(),
      explanationHindi: String(q.explanationHindi || "").trim(),
      askedInTag: String(q.askedInTag || "").trim(),
      chapter: String(q.chapter || "").trim(),
      difficulty: ["easy", "medium", "hard"].includes(String(q.difficulty || "").trim().toLowerCase())
        ? String(q.difficulty).trim().toLowerCase()
        : "",
    };
  });
};

// ===============================
// CLOUDINARY PDF UPLOAD
// ===============================

const uploadPdf = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: FOLDER,
        resource_type: "raw",
        type: "authenticated",
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    stream.end(file.buffer);
  });

// ===============================
// CLOUDINARY PDF DELETE
// ===============================

const deletePdf = async (publicId) => {
  if (!publicId) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "raw",
      type: "authenticated",
    });
  } catch (error) {
    console.error(
      "PYQ PDF delete failed:",
      error?.message || error
    );
  }
};

// ===============================
// SIGNED PDF URL
// ===============================

const signedPdfUrl = (
  publicId,
  attachment = false
) => {
  if (!publicId) {
    return null;
  }

  return cloudinary.utils.private_download_url(
    publicId,
    "pdf",
    {
      resource_type: "raw",
      type: "authenticated",
      secure: true,
      attachment,
      expires_at:
        Math.floor(Date.now() / 1000) + URL_TTL,
    }
  );
};

// ===============================
// CREATE PYQ
// ===============================

const createPYQ = async ({
  body,
  file,
  createdBy,
}) => {
  const examName = String(
    body.examName || ""
  ).trim();

  const paperName = String(
    body.paperName || ""
  ).trim();

  const subject = String(
    body.subject || ""
  ).trim();

  const year = Number(body.year);

  if (
    !examName ||
    !paperName ||
    !subject ||
    !Number.isInteger(year)
  ) {
    throw new ApiError(
      400,
      "Exam, year, paper name and subject are required."
    );
  }

  if (!file?.buffer) {
    throw new ApiError(
      400,
      "Please select the PYQ PDF file."
    );
  }

  if (
    file.buffer.subarray(0, 5).toString("ascii") !==
    "%PDF-"
  ) {
    throw new ApiError(
      400,
      "The selected file is not a valid PDF."
    );
  }

  const questions = normalizeQuestions(
    body.questions
  );

  let uploaded = null;

  try {
    uploaded = await uploadPdf(file);

    const pyq = await PYQ.create({
      examName,
      tier: normalizeTier(body.tier),
      durationMinutes: normalizeDurationMinutes(body.durationMinutes, 60),
      year,
      paperName,
      subject,
      description: String(
        body.description || ""
      ).trim(),
      questions,
      pdfPublicId: uploaded.public_id,
      pdfOriginalName: file.originalname,
      createdBy,
    });

    notifyStudentsByExams({
      examCategories: [examName],
      type: "PYQ",
      priority: "NORMAL",
      title: `New PYQ Paper: ${examName} (${year})`,
      message: `${paperName} — ${subject} PDF paper${questions.length ? ` with ${questions.length} practice questions` : ""} is now live.`,
      relatedId: pyq._id,
      relatedModel: "PYQ",
      actionUrl: "/student/pyq",
    }).catch((err) =>
      console.error("PYQ auto-notification failed:", err?.message || err)
    );

    const createdObj = pyq.toObject();
    return {
      ...createdObj,
      pdfViewUrl: signedPdfUrl(createdObj.pdfPublicId, false),
      pdfDownloadUrl: signedPdfUrl(createdObj.pdfPublicId, true),
    };
  } catch (error) {
    if (uploaded?.public_id) {
      await deletePdf(uploaded.public_id);
    }

    if (error instanceof ApiError) {
      throw error;
    }

    console.error(
      "Create PYQ failed:",
      error?.message || error
    );

    throw new ApiError(
      500,
      "Unable to create PYQ."
    );
  }
};

// ===============================
// UPDATE PYQ
// ===============================

const updatePYQ = async ({
  id,
  body,
  file,
}) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(
      400,
      "Invalid PYQ ID."
    );
  }

  const pyq = await PYQ.findById(id);

  if (!pyq) {
    throw new ApiError(
      404,
      "PYQ not found."
    );
  }

  const examName = String(
    body.examName || ""
  ).trim();

  const paperName = String(
    body.paperName || ""
  ).trim();

  const subject = String(
    body.subject || ""
  ).trim();

  const year = Number(body.year);

  if (
    !examName ||
    !paperName ||
    !subject ||
    !Number.isInteger(year)
  ) {
    throw new ApiError(
      400,
      "Exam, year, paper name and subject are required."
    );
  }

  const questions = normalizeQuestions(
    body.questions
  );

  let uploaded = null;

  try {
    // New PDF is optional during update.
    if (file?.buffer) {
      if (
        file.buffer.subarray(0, 5).toString("ascii") !==
        "%PDF-"
      ) {
        throw new ApiError(
          400,
          "The selected file is not a valid PDF."
        );
      }

      uploaded = await uploadPdf(file);
    }

    const oldPdfPublicId = pyq.pdfPublicId;

    pyq.examName = examName;
    if (body.tier !== undefined) pyq.tier = normalizeTier(body.tier);
    if (body.durationMinutes !== undefined) pyq.durationMinutes = normalizeDurationMinutes(body.durationMinutes, 60);
    pyq.year = year;
    pyq.paperName = paperName;
    pyq.subject = subject;

    pyq.description = String(
      body.description || ""
    ).trim();

    pyq.questions = questions;

    // Replace PDF only when a new PDF was selected.
    if (uploaded) {
      pyq.pdfPublicId =
        uploaded.public_id;

      pyq.pdfOriginalName =
        file.originalname;
    }

    await pyq.save();

    // Delete old PDF only after successful DB update.
    if (
      uploaded &&
      oldPdfPublicId &&
      oldPdfPublicId !== uploaded.public_id
    ) {
      await deletePdf(oldPdfPublicId);
    }

    return pyq.toObject();
  } catch (error) {
    // If DB update failed after uploading new PDF,
    // clean the newly uploaded file.
    if (uploaded?.public_id) {
      await deletePdf(
        uploaded.public_id
      );
    }

    if (error instanceof ApiError) {
      throw error;
    }

    console.error(
      "Update PYQ failed:",
      error?.message || error
    );

    throw new ApiError(
      500,
      "Unable to update PYQ."
    );
  }
};

// ===============================
// ADMIN PYQ LIST
// ===============================

const getAdminPYQs = async ({
  search = "",
  examName = "",
  year,
} = {}) => {
  const filter = {};

  const normalizedSearch = String(
    search || ""
  ).trim();

  if (normalizedSearch) {
    const regex = new RegExp(
      normalizedSearch.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      ),
      "i"
    );

    filter.$or = [
      {
        examName: regex,
      },
      {
        paperName: regex,
      },
      {
        subject: regex,
      },
    ];
  }

  if (String(examName).trim()) {
    filter.examName =
      String(examName).trim();
  }

  if (
    year !== undefined &&
    year !== ""
  ) {
    filter.year = Number(year);
  }

  const docs = await PYQ.find(filter)
    .select(
      "_id examName pyqType tier year examDateShift paperName subject chapter durationMinutes description pdfPublicId pdfOriginalName questions createdAt"
    )
    .sort({
      year: -1,
      createdAt: -1,
    })
    .lean();

  return docs.map((item) => ({
    ...item,
    pdfViewUrl: signedPdfUrl(item.pdfPublicId, false),
    pdfDownloadUrl: signedPdfUrl(item.pdfPublicId, true),
  }));
};

// ===============================
// STUDENT PYQ LIST
// ===============================

const getStudentPYQs = async (
  studentId,
  {
    search = "",
    subject = "",
    chapter = "",
    pyqType = "",
    year,
  } = {}
) => {
  const profile = await Profile.findOne({
    userId: studentId,
  })
    .select("preferredExam")
    .lean();

  const preferredExam = String(
    profile?.preferredExam || ""
  ).trim();

  if (!preferredExam) {
    return {
      preferredExam: "",
      preferenceRequired: true,
      pyqs: [],
    };
  }

  const filter = {
    examName: buildTargetExamFilter(preferredExam),
  };

  if (String(subject).trim()) {
    filter.subject =
      String(subject).trim();
  }

  if (String(chapter).trim()) {
    filter.chapter = String(chapter).trim();
  }

  if (String(pyqType).trim()) {
    const t = normalizePyqType(pyqType);
    filter.pyqType = t === "full" ? { $in: ["full", null, ""] } : t;
  }

  if (
    year !== undefined &&
    year !== ""
  ) {
    filter.year = Number(year);
  }

  if (String(search).trim()) {
    const regex = new RegExp(
      String(search)
        .trim()
        .replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        ),
      "i"
    );

    filter.$or = [
      {
        paperName: regex,
      },
      {
        subject: regex,
      },
    ];
  }

  const pyqs = await PYQ.find(filter)
    .select(
      "_id examName pyqType tier year examDateShift paperName subject chapter durationMinutes description questions createdAt"
    )
    .sort({
      year: -1,
      createdAt: -1,
    })
    .lean();

  const pyqIds = pyqs.map((p) => p._id);
  const progressDocs = pyqIds.length
    ? await PYQProgress.find({
        student: studentId,
        pyq: { $in: pyqIds },
      }).lean()
    : [];

  const progressMap = new Map(
    progressDocs.map((doc) => [String(doc.pyq), doc])
  );

  const enriched = pyqs.map((p) => {
    const prog = progressMap.get(String(p._id));
    const qList = Array.isArray(p.questions) ? p.questions : [];
    const maxMarks = qList.reduce((acc, q) => acc + (Number(q.marks) || 1), 0);

    return {
      _id: p._id,
      examName: p.examName,
      pyqType: normalizePyqType(p.pyqType),
      tier: p.tier || "",
      year: p.year,
      examDateShift: p.examDateShift || "",
      paperName: p.paperName,
      subject: p.subject,
      chapter: p.chapter || "",
      durationMinutes: normalizeDurationMinutes(p.durationMinutes, 60),
      description: p.description || "",
      questionCount: qList.length,
      maxMarks,
      createdAt: p.createdAt,
      progress: prog
        ? {
            completed: true,
            totalQuestions: prog.totalQuestions || qList.length,
            attempted: prog.attempted ?? (prog.correct || 0) + (prog.wrong || 0),
            correct: prog.correct || 0,
            wrong: prog.wrong || 0,
            skipped: prog.skipped || 0,
            accuracy: prog.accuracy || 0,
            correctPercent: prog.correctPercent ?? prog.accuracy ?? 0,
            wrongPercent: prog.wrongPercent || 0,
            scorePercent: prog.scorePercent || 0,
            netScore: Number((prog.netScore || 0).toFixed(2)),
            maxMarks: prog.maxMarks || maxMarks,
            negativeDeduction: Number((prog.negativeDeduction || 0).toFixed(2)),
            timeTakenSeconds: prog.timeTakenSeconds || 0,
            attemptsCount: prog.attemptsCount || 1,
            lastAttemptedAt: prog.lastAttemptedAt || prog.updatedAt || prog.createdAt,
          }
        : null,
    };
  });

  return {
    preferredExam,
    preferenceRequired: false,
    pyqs: enriched,
  };
};

// ===============================
// STUDENT SINGLE PYQ
// ===============================

const getStudentPYQ = async (
  studentId,
  id
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(
      400,
      "Invalid PYQ ID."
    );
  }

  const profile = await Profile.findOne({
    userId: studentId,
  })
    .select("preferredExam")
    .lean();

  const preferredExam = String(
    profile?.preferredExam || ""
  ).trim();

  if (!preferredExam) {
    throw new ApiError(
      400,
      "Please set your preferred exam first."
    );
  }

  const pyq = await PYQ.findOne({
    _id: id,
    examName: buildTargetExamFilter(preferredExam),
  }).lean();

  if (!pyq) {
    throw new ApiError(
      404,
      "PYQ not found for your preferred exam."
    );
  }

  const prog = await PYQProgress.findOne({
    student: studentId,
    pyq: pyq._id,
  }).lean();

  return {
    _id: pyq._id,
    examName: pyq.examName,
    pyqType: normalizePyqType(pyq.pyqType),
    tier: pyq.tier || "",
    year: pyq.year,
    examDateShift: pyq.examDateShift || "",
    paperName: pyq.paperName,
    subject: pyq.subject,
    chapter: pyq.chapter || "",
    durationMinutes: normalizeDurationMinutes(pyq.durationMinutes, 60),
    description: pyq.description || "",
    questions: pyq.questions || [],
    createdAt: pyq.createdAt,
    progress: prog
      ? {
          completed: true,
          totalQuestions: prog.totalQuestions,
          attempted: prog.attempted,
          correct: prog.correct,
          wrong: prog.wrong,
          skipped: prog.skipped,
          accuracy: prog.accuracy,
          correctPercent: prog.correctPercent,
          wrongPercent: prog.wrongPercent,
          scorePercent: prog.scorePercent,
          netScore: Number((prog.netScore || 0).toFixed(2)),
          maxMarks: prog.maxMarks,
          negativeDeduction: Number((prog.negativeDeduction || 0).toFixed(2)),
          timeTakenSeconds: prog.timeTakenSeconds || 0,
          warningCount: prog.warningCount || 0,
          autoSubmittedByCheat: Boolean(prog.autoSubmittedByCheat),
          questionTelemetry: prog.questionTelemetry || {},
          tukkaAnalytics: prog.tukkaAnalytics || null,
          attemptsCount: prog.attemptsCount || 1,
          lastAttemptedAt: prog.lastAttemptedAt || prog.updatedAt || prog.createdAt,
        }
      : null,
  };
};

// ===============================
// DELETE PYQ
// ===============================

const deletePYQ = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(
      400,
      "Invalid PYQ ID."
    );
  }

  const pyq = await PYQ.findById(id);

  if (!pyq) {
    throw new ApiError(
      404,
      "PYQ not found."
    );
  }

  await deletePdf(
    pyq.pdfPublicId
  );

  await pyq.deleteOne();

  return {
    _id: id,
  };
};

// ===============================
// EXPORTS
// ===============================


// ===============================
// COMPUTE PYQ MOCK TEST ANALYTICS & LEADERBOARD
// ===============================
const computePYQAnalytics = async (pyqId, studentId) => {
  try {
    const allDocs = await PYQProgress.find({ pyq: pyqId })
      .populate("student", "fullName name")
      .sort({ netScore: -1, accuracy: -1, timeTakenSeconds: 1, updatedAt: 1 })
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
    const myId = String(studentId);

    const leaderboard = allDocs.map((doc, idx) => {
      const score = Number((doc.netScore || 0).toFixed(2));
      sumScore += score;
      const rank = idx + 1;
      const docStuId = String(doc.student?._id || doc.student || "");
      const isCurrentUser = docStuId === myId;
      if (isCurrentUser) myRank = rank;

      return {
        rank,
        studentId: docStuId,
        name: doc.student?.fullName || doc.student?.name || "Student",
        netScore: score,
        maxMarks: doc.maxMarks || doc.totalQuestions || 0,
        performancePercent: doc.scorePercent ?? doc.accuracy ?? 0,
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
    console.error("computePYQAnalytics fallback:", err?.message || err);
    return {
      rank: 1,
      totalParticipants: 1,
      averageScore: 0,
      percentile: 100,
      leaderboard: [],
    };
  }
};

// ===============================
// STUDENT SUBMIT PYQ MOCK TEST
// ===============================
const submitStudentPYQAttempt = async (studentId, pyqId, payload = {}) => {
  if (!mongoose.isValidObjectId(pyqId)) {
    throw new ApiError(400, "Invalid PYQ ID.");
  }

  const pyq = await PYQ.findById(pyqId).lean();
  if (!pyq) {
    throw new ApiError(404, "PYQ paper not found.");
  }

  const questions = Array.isArray(pyq.questions) ? pyq.questions : [];
  const submittedAnswers =
    payload.answers && typeof payload.answers === "object" ? payload.answers : {};
  const rawTelemetry =
    payload.questionTelemetry && typeof payload.questionTelemetry === "object"
      ? payload.questionTelemetry
      : {};
  const warningCount = Math.max(0, Math.min(10, Math.round(Number(payload.warningCount) || 0)));
  const autoSubmittedByCheat = Boolean(payload.autoSubmittedByCheat);
  const maxAllowedSec = normalizeDurationMinutes(pyq.durationMinutes, 60) * 60;
  const timeTakenSeconds = Math.min(
    maxAllowedSec,
    Math.max(0, Math.round(Number(payload.timeTakenSeconds) || 0))
  );

  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  let positiveMarks = 0;
  let negativeDeduction = 0;
  let maxMarks = 0;
  const cleanAnswersMap = {};
  const cleanTelemetry = {};

  // Tukka ROI & Loss Radar (100% self-contained in PYQProgress — no Mistake Notebook writes)
  let guessTotal = 0;
  let guessCorrect = 0;
  let guessWrong = 0;
  let guessNetMarks = 0;
  let sureTotal = 0;
  let sureCorrect = 0;
  let sureWrong = 0;
  let sillyCount = 0;
  let sillyMarksLost = 0;
  let timeSinkCount = 0;
  let timeSinkMarksLost = 0;
  let timeSinkWastedSec = 0;
  let changedMindCount = 0;
  let changedMindMarksLost = 0;
  let conceptGapCount = 0;

  for (const q of questions) {
    const qid = String(q._id);
    const qMarks = Number(q.marks) > 0 ? Number(q.marks) : 1;
    const qNeg = Number(q.negativeMarks) >= 0 ? Number(q.negativeMarks) : 0;
    maxMarks += qMarks;

    const tRaw = rawTelemetry[qid] && typeof rawTelemetry[qid] === "object" ? rawTelemetry[qid] : {};
    const qTimeSpent = Math.max(0, Math.round(Number(tRaw.timeSpent) || 0));
    const qConf = String(tRaw.confidence || "SURE").toUpperCase() === "GUESS" ? "GUESS" : "SURE";
    const qInit = tRaw.initialAnswer ? String(tRaw.initialAnswer).trim().toUpperCase() : "";
    const qChanges = Math.max(0, Math.round(Number(tRaw.answerChanges) || 0));

    cleanTelemetry[qid] = {
      timeSpent: qTimeSpent,
      confidence: qConf,
      initialAnswer: ["A", "B", "C", "D"].includes(qInit) ? qInit : "",
      answerChanges: qChanges,
    };

    const chosenRaw = submittedAnswers[qid];
    const chosen = chosenRaw ? String(chosenRaw).trim().toUpperCase() : "";

    if (!["A", "B", "C", "D"].includes(chosen)) {
      skipped += 1;
      if (qTimeSpent >= 90) {
        timeSinkCount += 1;
        timeSinkWastedSec += qTimeSpent;
      }
      continue;
    }

    cleanAnswersMap[qid] = chosen;
    const correctAns = String(q.correctAnswer || "").trim().toUpperCase();
    const isCorrect = chosen === correctAns;
    const lossOnWrong = qMarks + qNeg;

    if (qConf === "GUESS") {
      guessTotal += 1;
      if (isCorrect) {
        guessCorrect += 1;
        guessNetMarks += qMarks;
      } else {
        guessWrong += 1;
        guessNetMarks -= qNeg;
      }
    } else {
      sureTotal += 1;
      if (isCorrect) sureCorrect += 1;
      else sureWrong += 1;
    }

    if (isCorrect) {
      correct += 1;
      positiveMarks += qMarks;
    } else {
      wrong += 1;
      negativeDeduction += qNeg;

      let tagged = false;
      if (qTimeSpent > 0 && qTimeSpent < 8) {
        sillyCount += 1;
        sillyMarksLost += lossOnWrong;
        tagged = true;
      }
      if (qTimeSpent >= 90) {
        timeSinkCount += 1;
        timeSinkMarksLost += lossOnWrong;
        timeSinkWastedSec += qTimeSpent;
        tagged = true;
      }
      if (qInit && qInit === correctAns && chosen !== correctAns) {
        changedMindCount += 1;
        changedMindMarksLost += lossOnWrong;
        tagged = true;
      }
      if (!tagged) {
        conceptGapCount += 1;
      }
    }
  }

  const tukkaAnalytics = {
    guessTotal,
    guessCorrect,
    guessWrong,
    guessNetMarks: Number(guessNetMarks.toFixed(2)),
    sureTotal,
    sureCorrect,
    sureWrong,
    sillyCount,
    sillyMarksLost: Number(sillyMarksLost.toFixed(2)),
    timeSinkCount,
    timeSinkMarksLost: Number(timeSinkMarksLost.toFixed(2)),
    timeSinkWastedSec,
    changedMindCount,
    changedMindMarksLost: Number(changedMindMarksLost.toFixed(2)),
    conceptGapCount,
    warningCount,
    autoSubmittedByCheat,
  };

  const totalQuestions = questions.length;
  const attempted = correct + wrong;
  const netScore = Number((positiveMarks - negativeDeduction).toFixed(2));
  const correctPercent =
    totalQuestions > 0 ? Number(((correct / totalQuestions) * 100).toFixed(1)) : 0;
  const wrongPercent =
    totalQuestions > 0 ? Number(((wrong / totalQuestions) * 100).toFixed(1)) : 0;
  const accuracy =
    attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0;
  const scorePercent =
    maxMarks > 0 ? Number(((netScore / maxMarks) * 100).toFixed(1)) : 0;

  const existing = await PYQProgress.findOne({ student: studentId, pyq: pyq._id });
  const now = new Date();
  let saved;

  if (existing) {
    existing.totalQuestions = totalQuestions;
    existing.attempted = attempted;
    existing.correct = correct;
    existing.wrong = wrong;
    existing.skipped = skipped;
    existing.accuracy = accuracy;
    existing.correctPercent = correctPercent;
    existing.wrongPercent = wrongPercent;
    existing.scorePercent = scorePercent;
    existing.netScore = netScore;
    existing.maxMarks = maxMarks;
    existing.negativeDeduction = Number(negativeDeduction.toFixed(2));
    existing.timeTakenSeconds = timeTakenSeconds;
    existing.answers = cleanAnswersMap;
    existing.warningCount = warningCount;
    existing.autoSubmittedByCheat = autoSubmittedByCheat;
    existing.questionTelemetry = cleanTelemetry;
    existing.tukkaAnalytics = tukkaAnalytics;
    existing.attemptsCount = (existing.attemptsCount || 0) + 1;
    existing.lastAttemptedAt = now;
    saved = await existing.save();
  } else {
    saved = await PYQProgress.create({
      student: studentId,
      pyq: pyq._id,
      totalQuestions,
      attempted,
      correct,
      wrong,
      skipped,
      accuracy,
      correctPercent,
      wrongPercent,
      scorePercent,
      netScore,
      maxMarks,
      negativeDeduction: Number(negativeDeduction.toFixed(2)),
      timeTakenSeconds,
      answers: cleanAnswersMap,
      warningCount,
      autoSubmittedByCheat,
      questionTelemetry: cleanTelemetry,
      tukkaAnalytics,
      attemptsCount: 1,
      lastAttemptedAt: now,
    });
  }

  const analytics = await computePYQAnalytics(pyq._id, studentId);

  return {
    progress: {
      completed: true,
      totalQuestions: saved.totalQuestions,
      attempted: saved.attempted,
      correct: saved.correct,
      wrong: saved.wrong,
      skipped: saved.skipped,
      accuracy: saved.accuracy,
      correctPercent: saved.correctPercent,
      wrongPercent: saved.wrongPercent,
      scorePercent: saved.scorePercent,
      netScore: saved.netScore,
      maxMarks: saved.maxMarks,
      negativeDeduction: saved.negativeDeduction,
      timeTakenSeconds: saved.timeTakenSeconds,
      warningCount: saved.warningCount || 0,
      autoSubmittedByCheat: Boolean(saved.autoSubmittedByCheat),
      questionTelemetry: saved.questionTelemetry || {},
      tukkaAnalytics: saved.tukkaAnalytics || null,
      attemptsCount: saved.attemptsCount,
      lastAttemptedAt: saved.lastAttemptedAt,
    },
    answers: cleanAnswersMap,
    analytics,
  };
};

// ===============================
// STUDENT PYQ REVIEW (SOLUTION + ANALYSIS + LEADERBOARD)
// ===============================
const getStudentPYQReview = async (studentId, pyqId) => {
  if (!mongoose.isValidObjectId(pyqId)) {
    throw new ApiError(400, "Invalid PYQ ID.");
  }

  const pyq = await PYQ.findById(pyqId).lean();
  if (!pyq) {
    throw new ApiError(404, "PYQ paper not found.");
  }

  const prog = await PYQProgress.findOne({ student: studentId, pyq: pyq._id }).lean();
  const analytics = await computePYQAnalytics(pyq._id, studentId);

  const savedAnswers =
    prog?.answers && typeof prog.answers === "object"
      ? prog.answers instanceof Map
        ? Object.fromEntries(prog.answers)
        : prog.answers
      : {};

  return {
    pyq: {
      _id: pyq._id,
      examName: pyq.examName,
      pyqType: normalizePyqType(pyq.pyqType),
      tier: pyq.tier || "",
      year: pyq.year,
      examDateShift: pyq.examDateShift || "",
      paperName: pyq.paperName,
      subject: pyq.subject,
      chapter: pyq.chapter || "",
      durationMinutes: normalizeDurationMinutes(pyq.durationMinutes, 60),
      description: pyq.description || "",
      questions: pyq.questions || [],
    },
    questions: pyq.questions || [],
    answers: savedAnswers,
    progress: prog
      ? {
          completed: true,
          totalQuestions: prog.totalQuestions,
          attempted: prog.attempted ?? (prog.correct || 0) + (prog.wrong || 0),
          correct: prog.correct || 0,
          wrong: prog.wrong || 0,
          skipped: prog.skipped || 0,
          accuracy: prog.accuracy || 0,
          correctPercent: prog.correctPercent ?? prog.accuracy ?? 0,
          wrongPercent: prog.wrongPercent || 0,
          scorePercent: prog.scorePercent || 0,
          netScore: Number((prog.netScore || 0).toFixed(2)),
          maxMarks: prog.maxMarks || (pyq.questions?.length || 0),
          negativeDeduction: Number((prog.negativeDeduction || 0).toFixed(2)),
          timeTakenSeconds: prog.timeTakenSeconds || 0,
          warningCount: prog.warningCount || 0,
          autoSubmittedByCheat: Boolean(prog.autoSubmittedByCheat),
          questionTelemetry: prog.questionTelemetry || {},
          tukkaAnalytics: prog.tukkaAnalytics || null,
          attemptsCount: prog.attemptsCount || 1,
          lastAttemptedAt: prog.lastAttemptedAt || prog.updatedAt || prog.createdAt,
        }
      : null,
    analytics,
  };
};

// ===============================
// ADMIN BULK EXCEL IMPORT FOR PYQ (SAME 19-COLUMN FORMAT)
// ===============================
const cellToStr = (val) => {
  if (val === null || val === undefined) return "";
  if (typeof val === "object") {
    if (Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text || "").join("").trim();
    }
    if (val.text !== undefined) return String(val.text).trim();
    if (val.result !== undefined) return String(val.result).trim();
  }
  return String(val).trim();
};

const bulkImportPYQFromExcel = async ({ body = {}, file, createdBy }) => {
  if (!file?.buffer) {
    throw new ApiError(400, "Please upload an Excel (.xlsx) file.");
  }

  const rawExam = String(body.examName || body.targetExam || "").trim();
  const formPyqType = body.pyqType ? normalizePyqType(body.pyqType) : "";
  const formTier = normalizeTier(body.tier);
  const formPaperName = String(body.paperName || "").trim();
  const formSubject = String(body.subject || "").trim();
  const formChapter = String(body.chapter || "").trim();
  const formShift = String(body.examDateShift || "").trim();
  const formYear = body.year ? Number(body.year) : 0;
  const formDuration = body.durationMinutes ? normalizeDurationMinutes(body.durationMinutes, 60) : 0;
  const replaceExisting =
    String(body.replaceExisting || "").trim().toLowerCase() === "true";

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file.buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new ApiError(400, "Uploaded Excel workbook has no sheets.");
  }

  const headers = {};
  sheet.getRow(1).eachCell((cell, colNumber) => {
    const key = cellToStr(cell.value);
    if (key) {
      headers[key] = colNumber;
      headers[key.toLowerCase()] = colNumber;
    }
  });

  const getVal = (row, ...keys) => {
    for (const key of keys) {
      const col = headers[key] || headers[key.toLowerCase()];
      if (col) {
        const v = cellToStr(row.getCell(col).value);
        if (v !== "") return v;
      }
    }
    return "";
  };

  const fallbackPaperName = file.originalname
    .replace(/\.xlsx$/i, "")
    .replace(/_/g, " ")
    .trim();

  const groups = new Map();
  let totalValidRows = 0;

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const question = getVal(row, "question");
    const optionA = getVal(row, "optionA");
    const optionB = getVal(row, "optionB");
    const optionC = getVal(row, "optionC");
    const optionD = getVal(row, "optionD");
    const correctAnswer = getVal(row, "correctAnswer").toUpperCase();

    if (!question || !optionA || !optionB || !optionC || !optionD) return;
    if (!["A", "B", "C", "D"].includes(correctAnswer)) return;

    const rowExam = rawExam || getVal(row, "targetExam", "examName");
    const rowPyqType = formPyqType || normalizePyqType(getVal(row, "pyqType", "category") || "full");
    const rowTier = formTier || normalizeTier(getVal(row, "tier", "examStage", "stage"));
    const rowYear = formYear || Number(getVal(row, "year", "examYear")) || new Date().getFullYear();
    const rowSubject = formSubject || getVal(row, "subject") || "All Subjects";
    const rowChapter = formChapter || getVal(row, "chapter");
    const rowShift = formShift || getVal(row, "examDateShift", "shift");
    const rowDuration = normalizeDurationMinutes(formDuration || Number(getVal(row, "durationMinutes", "duration")), 60);
    const rowPaperName =
      formPaperName ||
      getVal(row, "paperName", "testName") ||
      (rowPyqType === "chapter" && rowChapter ? `${rowChapter} — PYQ Test` : fallbackPaperName);

    const marks = Math.max(1, Number(getVal(row, "marks") || 1));
    const negativeMarks = Math.max(0, Number(getVal(row, "negativeMarks") || 0));
    const diffRaw = getVal(row, "difficulty").toLowerCase();
    const difficulty = ["easy", "medium", "hard"].includes(diffRaw) ? diffRaw : "";
    const askedInTag = getVal(row, "askedInTag", "askedIn") || (rowShift ? `${rowExam} ${rowYear} • ${rowShift}` : "");

    const groupKey = `${rowExam.toLowerCase()}||${rowPyqType}||${rowTier.toLowerCase()}||${rowYear}||${rowPaperName.toLowerCase()}`;
    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        examName: rowExam,
        pyqType: rowPyqType,
        tier: rowTier,
        year: rowYear,
        examDateShift: rowShift,
        paperName: rowPaperName,
        subject: rowSubject,
        chapter: rowChapter,
        durationMinutes: rowDuration,
        questions: [],
      });
    }

    groups.get(groupKey).questions.push({
      question,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      explanation: getVal(row, "explanation"),
      questionHindi: getVal(row, "questionHindi"),
      optionAHindi: getVal(row, "optionAHindi"),
      optionBHindi: getVal(row, "optionBHindi"),
      optionCHindi: getVal(row, "optionCHindi"),
      optionDHindi: getVal(row, "optionDHindi"),
      explanationHindi: getVal(row, "explanationHindi"),
      marks: Number.isFinite(marks) ? marks : 1,
      negativeMarks: Number.isFinite(negativeMarks) ? negativeMarks : 0,
      askedInTag,
      chapter: rowChapter,
      difficulty,
    });
    totalValidRows += 1;
  });

  if (totalValidRows === 0) {
    throw new ApiError(400, "No valid questions found in the Excel file.");
  }

  const savedPapers = [];
  for (const grp of groups.values()) {
    const finalExamName = normalizeTargetExam(grp.examName);
    if (!finalExamName) {
      throw new ApiError(400, "Target Exam name is required (select in form or include targetExam column).");
    }

    let existing = await PYQ.findOne({
      examName: buildTargetExamFilter(finalExamName),
      pyqType: grp.pyqType,
      tier: grp.tier || "",
      year: grp.year,
      paperName: grp.paperName,
    });

    if (existing) {
      existing.questions = replaceExisting
        ? grp.questions
        : [...(existing.questions || []), ...grp.questions];
      existing.subject = grp.subject || existing.subject;
      existing.chapter = grp.chapter || existing.chapter;
      existing.tier = grp.tier || existing.tier || "";
      existing.examDateShift = grp.examDateShift || existing.examDateShift;
      existing.durationMinutes = normalizeDurationMinutes(grp.durationMinutes, 60);
      await existing.save();
      savedPapers.push(existing.toObject());
    } else {
      const created = await PYQ.create({
        examName: finalExamName,
        pyqType: grp.pyqType,
        tier: grp.tier || "",
        year: grp.year,
        examDateShift: grp.examDateShift,
        paperName: grp.paperName,
        subject: grp.subject,
        chapter: grp.chapter,
        durationMinutes: normalizeDurationMinutes(grp.durationMinutes, 60),
        description: String(body.description || "").trim(),
        questions: grp.questions,
        createdBy,
      });
      savedPapers.push(created.toObject());
    }
  }

  return {
    pyq: savedPapers[0],
    papersCount: savedPapers.length,
    importedCount: totalValidRows,
    totalQuestions: savedPapers.reduce((s, p) => s + (p.questions?.length || 0), 0),
    replaced: replaceExisting,
  };
};

module.exports = {
  createPYQ,
  updatePYQ,
  getAdminPYQs,
  getStudentPYQs,
  getStudentPYQ,
  submitStudentPYQAttempt,
  getStudentPYQReview,
  bulkImportPYQFromExcel,
  deletePYQ,
};
