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
    totalQuestions: {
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
  { student: 1, targetExam: 1, subject: 1, chapter: 1 },
  { unique: true }
);

module.exports = mongoose.model("ChapterProgress", chapterProgressSchema);
