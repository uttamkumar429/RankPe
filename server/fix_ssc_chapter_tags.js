/**
 * Safe 1-Time DB Tag Repair — Restores trapped SSC Chapter Bank tags
 *
 * Moves ONLY Chapter Bank questions (NEVER Mock Tests / TestSnapshots / SSC GD / MTS / Railway):
 *   1. General Awareness chapters currently tagged "SSC - CGL" -> "SSC Exams"
 *      (so they show across CGL, CHSL, MTS, CPO, Steno, Selection Post & JE — excluding GD)
 *   2. English, Mathematics & Reasoning chapters currently tagged "SSC - CGL" -> "SSC - CGL & CHSL"
 *      (so all 49 combined chapters show in BOTH SSC CGL and SSC CHSL pills!)
 *
 * USAGE (Run from C:\Users\HP\student-class-test-system\server):
 *   Step 1 (Dry-Run Preview — changes NOTHING):
 *     node fix_ssc_chapter_tags.js
 *
 *   Step 2 (Apply tag fix):
 *     node fix_ssc_chapter_tags.js --confirm
 */

require("dotenv").config();
const mongoose = require("mongoose");

const Question = require("./models/Question");
const Test = require("./models/Test");
const TestSnapshot = require("./models/TestSnapshot");

const IS_CONFIRM = process.argv.includes("--confirm");

async function run() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error("ERROR: MONGO_URI / MONGODB_URI not found in server/.env");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB.\n");

  // Exclude all Mock Test / TestSnapshot question IDs so ONLY Chapter Bank questions are touched
  const [testQIds, snapQIds] = await Promise.all([
    Test.distinct("questions"),
    TestSnapshot.distinct("questions.questionId"),
  ]);
  const mockIdSet = new Set(
    [...(testQIds || []), ...(snapQIds || [])].filter(Boolean).map(String)
  );
  const mockObjectIds = [...mockIdSet]
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const baseFilter = {
    targetExam: /^ssc\s*[-–—]?\s*cgl$/i,
    ...(mockObjectIds.length ? { _id: { $nin: mockObjectIds } } : {}),
  };

  const gkFilter = {
    ...baseFilter,
    subject: /^(general\s*awareness|general\s*knowledge|gk|ga|general\s*awareness\s*(&|and)\s*general\s*knowledge)$/i,
  };

  const cglChslFilter = {
    ...baseFilter,
    subject: /^(english.*|math.*|quantitative\s*aptitude|numerical.*|reasoning.*|general\s*intelligence.*)$/i,
  };

  const [gkCount, gkChapters, cglChslCount, cglChslChapters] = await Promise.all([
    Question.countDocuments(gkFilter),
    Question.distinct("chapter", gkFilter),
    Question.countDocuments(cglChslFilter),
    Question.distinct("chapter", cglChslFilter),
  ]);

  console.log("=========================================================");
  console.log(IS_CONFIRM ? "  MODE: ACTUAL TAG FIX (--confirm)" : "  MODE: DRY-RUN PREVIEW");
  console.log("=========================================================");
  console.log(`1. Common SSC GK/GS -> "SSC Exams" (All 7 non-GD SSC exams):`);
  console.log(`   Questions: ${gkCount} | Chapters (${gkChapters.length}): ${gkChapters.join(", ")}`);
  console.log(`\n2. Combined CGL & CHSL (Eng/Maths/Reas) -> "SSC - CGL & CHSL":`);
  console.log(`   Questions: ${cglChslCount} | Chapters: ${cglChslChapters.length}`);
  console.log(`   (Mock Tests, SSC GD 69 chapters, SSC MTS 7 chapters, Railway: 100% UNTOUCHED)\n`);

  if (!IS_CONFIRM) {
    console.log("DRY-RUN COMPLETE. To apply, run:");
    console.log("  node fix_ssc_chapter_tags.js --confirm");
    await mongoose.disconnect();
    return;
  }

  const r1 = await Question.updateMany(gkFilter, { $set: { targetExam: "SSC Exams" } });
  const r2 = await Question.updateMany(cglChslFilter, { $set: { targetExam: "SSC - CGL & CHSL" } });

  console.log("TAG REPAIR COMPLETE!");
  console.log(`  Updated to "SSC Exams"       : ${r1.modifiedCount} questions`);
  console.log(`  Updated to "SSC - CGL & CHSL": ${r2.modifiedCount} questions`);

  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error("Failed:", err);
  try { await mongoose.disconnect(); } catch (_) {}
  process.exit(1);
});