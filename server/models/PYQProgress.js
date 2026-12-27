const mongoose = require("mongoose");

const pyqProgressSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    pyq: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PYQ",
      required: true,
      index: true,
    },
    totalQuestions: {
      type: Number,
      default: 0,
    },
    attempted: {
      type: Number,
      default: 0,
    },
    correct: {
      type: Number,
      default: 0,
    },
    wrong: {
      type: Number,
      default: 0,
    },
    skipped: {
      type: Number,
      default: 0,
    },
    accuracy: {
      type: Number,
      default: 0,
    },
    correctPercent: {
      type: Number,
      default: 0,
    },
    wrongPercent: {
      type: Number,
      default: 0,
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
    },
    negativeDeduction: {
      type: Number,
      default: 0,
    },
    timeTakenSeconds: {
      type: Number,
      default: 0,
    },
    answers: {
      type: Map,
      of: String,
      default: {},
    },
    warningCount: {
      type: Number,
      default: 0,
    },
    autoSubmittedByCheat: {
      type: Boolean,
      default: false,
    },
    questionTelemetry: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    tukkaAnalytics: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    attemptsCount: {
      type: Number,
      default: 1,
    },
    lastAttemptedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

pyqProgressSchema.index({ student: 1, pyq: 1 }, { unique: true });
pyqProgressSchema.index({ pyq: 1, netScore: -1, accuracy: -1, timeTakenSeconds: 1 });

module.exports = mongoose.model("PYQProgress", pyqProgressSchema);
