/**
 * One-click MongoDB repair script:
 * Moves all misclassified RRB Technician (Grade-I Signal & Grade-III)
 * Tests, TestSnapshots, and linked Questions from "Bihar Police SI"
 * to canonical "Railway - ALP & Technician".
 *
 * Usage (from server/ folder):
 *   node scripts/fixRrbTechnicianTargetExam.js
 */
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const Test = require("../models/Test");
const TestSnapshot = require("../models/TestSnapshot");
const Question = require("../models/Question");

const TARGET_CANONICAL = "Railway - ALP & Technician";
const RRB_TECH_TITLE_RE = /rrb\s*technician|technician\s*grade/i;

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error("ERROR: MONGO_URI not found in server/.env");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB.");

  const matchingTests = await Test.find({
    title: RRB_TECH_TITLE_RE,
    targetExam: { $ne: TARGET_CANONICAL },
  }).select("_id title targetExam questions");

  const matchingSnaps = await TestSnapshot.find({
    title: RRB_TECH_TITLE_RE,
    targetExam: { $ne: TARGET_CANONICAL },
  }).select("_id title targetExam");

  console.log(`Found ${matchingTests.length} Test(s) and ${matchingSnaps.length} TestSnapshot(s) to repair.`);

  const questionIds = new Set();
  for (const t of matchingTests) {
    for (const qid of t.questions || []) {
      questionIds.add(String(qid));
    }
  }

  const testRes = await Test.updateMany(
    { title: RRB_TECH_TITLE_RE, targetExam: { $ne: TARGET_CANONICAL } },
    { $set: { targetExam: TARGET_CANONICAL } }
  );

  const snapRes = await TestSnapshot.updateMany(
    { title: RRB_TECH_TITLE_RE, targetExam: { $ne: TARGET_CANONICAL } },
    { $set: { targetExam: TARGET_CANONICAL } }
  );

  let qModified = 0;
  if (questionIds.size > 0) {
    const qRes = await Question.updateMany(
      { _id: { $in: Array.from(questionIds) } },
      { $set: { targetExam: TARGET_CANONICAL } }
    );
    qModified = qRes.modifiedCount;
  }

  console.log(`Updated Tests: ${testRes.modifiedCount}`);
  console.log(`Updated TestSnapshots: ${snapRes.modifiedCount}`);
  console.log(`Updated Questions: ${qModified}`);
  console.log(`ALL RRB Technician mocks now belong strictly to "${TARGET_CANONICAL}"!`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Repair failed:", err);
  process.exit(1);
});
