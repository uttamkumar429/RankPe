const mongoose = require("mongoose");

const snapshotQuestionSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    subject: String,
    chapter: String,
    difficulty: String,
    question: String,
    optionA: String,
    optionB: String,
    optionC: String,
    optionD: String,
    correctAnswer: String,
    explanation: String,

    // Hindi content - manually entered
    questionHindi: String,
    optionAHindi: String,
    optionBHindi: String,
    optionCHindi: String,
    optionDHindi: String,
    explanationHindi: String,

    marks: Number,
    negativeMarks: {
      type: Number,
      default: 0,
      min: 0,
    },
  }
);

const testSnapshotSchema = new mongoose.Schema(
  {
    testId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Test",
      required: true,
      unique: true,
    },
    title: String,
    subject: String,
    targetExam: { type: String, trim: true, default: "", index: true },
    mockType: {
      type: String,
      enum: ["FULL_LENGTH", "HALF_LENGTH", "SECTIONAL", "MIX_TEST", "WEEKLY_TEST", "CHAPTER_WISE", "PRE_BOARD", "DAILY_QUIZ", "GENERAL"],
      default: "FULL_LENGTH",
      index: true,
    },
    isPaid: { type: Boolean, default: false },
    price: { type: Number, default: 0 },
    materials: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, default: "", trim: true },
        url: { type: String, required: true },
        publicId: { type: String, required: true },
        originalName: { type: String, default: "" },
        resourceType: { type: String, default: "raw" },
      },
    ],
    duration: Number,

    sectionalTiming: {
      type: Boolean,
      default: false,
    },

    sections: [
      {
        name: { type: String, trim: true, default: "" },
        subject: { type: String, trim: true, default: "" },
        startIndex: { type: Number, min: 0, default: 0 },
        endIndex: { type: Number, min: 0, default: 0 },
        questionCount: { type: Number, min: 0, default: 0 },
        durationMinutes: { type: Number, min: 1, default: 15 },
      },
    ],
    totalMarks: Number,
    totalQuestions: Number,
    startTime: Date,
    endTime: Date,
    publishedAt: { type: Date, default: Date.now },
    questions: [snapshotQuestionSchema],
  },
  { timestamps: true }
);

// RANKPE_V27_SNAPSHOT_INDEXES: Fast Dashboard & Mock Test listings
testSnapshotSchema.index({ targetExam: 1, startTime: 1, endTime: 1 });
testSnapshotSchema.index({ mockType: 1, startTime: 1, endTime: 1 });

module.exports = mongoose.model("TestSnapshot", testSnapshotSchema);
