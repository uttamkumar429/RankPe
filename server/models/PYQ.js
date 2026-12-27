const mongoose = require("mongoose");

const pyqQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    optionA: { type: String, required: true, trim: true },
    optionB: { type: String, required: true, trim: true },
    optionC: { type: String, required: true, trim: true },
    optionD: { type: String, required: true, trim: true },
    correctAnswer: {
      type: String,
      enum: ["A", "B", "C", "D"],
      required: true,
    },
    explanation: { type: String, default: "", trim: true },
    questionHindi: { type: String, default: "", trim: true },
    optionAHindi: { type: String, default: "", trim: true },
    optionBHindi: { type: String, default: "", trim: true },
    optionCHindi: { type: String, default: "", trim: true },
    optionDHindi: { type: String, default: "", trim: true },
    explanationHindi: { type: String, default: "", trim: true },
    marks: { type: Number, default: 1, min: 1, max: 100 },
    negativeMarks: { type: Number, default: 0, min: 0, max: 100 },
    askedInTag: { type: String, default: "", trim: true },
    chapter: { type: String, default: "", trim: true },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard", ""],
      default: "",
    },
  },
  { _id: true }
);

const pyqSchema = new mongoose.Schema(
  {
    examName: { type: String, required: true, trim: true, index: true },
    pyqType: {
      type: String,
      enum: ["full", "subject", "chapter", "repeated"],
      default: "full",
      index: true,
    },
    year: { type: Number, required: true, min: 1900, max: 2100, index: true },
    tier: { type: String, default: "", trim: true, index: true },
    examDateShift: { type: String, default: "", trim: true },
    paperName: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true, index: true },
    chapter: { type: String, default: "", trim: true, index: true },
    durationMinutes: { type: Number, default: 60, min: 1, max: 360 },
    description: { type: String, default: "", trim: true },
    questions: { type: [pyqQuestionSchema], default: [] },
    pdfPublicId: { type: String, default: "", trim: true },
    pdfOriginalName: { type: String, default: "", trim: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

pyqSchema.index({ examName: 1, pyqType: 1, year: -1, createdAt: -1 });

module.exports = mongoose.model("PYQ", pyqSchema);
