const mongoose = require("mongoose");

const chapterProgressSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    targetExam: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    chapter: {
      type: String,
      required: true,
      trim: true,
    },
    testNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    totalQuestions: {
      type: Number,
      default: 0,
      min: 0,
    },
    attempted: {
      type: Number,
      default: 0,
      min: 0,
    },
    correct: {
      type: Number,
      default: 0,
      min: 0,
    },
    wrong: {
      type: Number,
      default: 0,
      min: 0,
    },
    skipped: {
      type: Number,
      default: 0,
      min: 0,
    },
    accuracy: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    correctPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    wrongPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    scorePercent: {
      type: Number,
      default: 0,
    },
    netScore: {
      type: Number,
      default: 0,
    },
    maxMarks: {
      type: Number,
      default: 0,
      min: 0,
    },
    negativeDeduction: {
      type: Number,
      default: 0,
      min: 0,
    },
    timeTakenSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    answers: {
      type: Map,
      of: String,
      default: {},
    },
    attemptsCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    lastAttemptedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

chapterProgressSchema.index(
  { student: 1, targetExam: 1, subject: 1, chapter: 1, testNumber: 1 },
  { unique: true }
);

let indexMigrated = false;

chapterProgressSchema.statics.ensureMultiTestIndex = async function () {
  if (indexMigrated) return;
  try {
    const indexes = await this.collection.indexes();
    const legacy = indexes.find(
      (idx) =>
        idx.unique &&
        idx.key &&
        idx.key.student === 1 &&
        idx.key.targetExam === 1 &&
        idx.key.subject === 1 &&
        idx.key.chapter === 1 &&
        !idx.key.testNumber
    );
    if (legacy && legacy.name) {
      await this.collection.dropIndex(legacy.name);
    }
    await this.collection.createIndex(
      { student: 1, targetExam: 1, subject: 1, chapter: 1, testNumber: 1 },
      { unique: true }
    );
    indexMigrated = true;
  } catch (err) {
    if (err?.codeName !== "NamespaceNotFound") {
      console.error("ChapterProgress index migration note:", err?.message || err);
    }
  }
};

// v26_ANALYTICS_INDEX: Instant rank, percentile & leaderboard calculation on Submit/Review
chapterProgressSchema.index({ targetExam: 1, subject: 1, chapter: 1, testNumber: 1, netScore: -1 });

module.exports = mongoose.model("ChapterProgress", chapterProgressSchema);
