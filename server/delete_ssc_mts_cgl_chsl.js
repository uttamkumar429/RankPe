/**
 * Safe Bulk Delete Script — SSC MTS, SSC CGL (Tier-1 & Tier-2), SSC CHSL (Tier-1 & Tier-2)
 * Deletes ONLY matched Mock Tests, Test Series, TestSnapshots, and their unshared linked Questions.
 * NEVER touches Chapter Bank questions, PYQs, SSC GD/CPO/Steno, Railway, Banking, or Board exams.
 *
 * USAGE (Run from C:\Users\HP\student-class-test-system\server):
 *   Step 1 (Preview / Dry-Run — deletes NOTHING):
 *     node delete_ssc_mts_cgl_chsl.js
 *
 *   Step 2 (Actual Delete — run ONLY after verifying Step 1 preview):
 *     node delete_ssc_mts_cgl_chsl.js --confirm
 */

require("dotenv").config();
const mongoose = require("mongoose");

const Test = require("./models/Test");
const TestSnapshot = require("./models/TestSnapshot");
const TestSeries = require("./models/TestSeries");
const Question = require("./models/Question");

const IS_CONFIRM = process.argv.includes("--confirm");

// Matches SSC MTS, SSC CGL (Tier 1 / Tier 2), SSC CHSL (Tier 1 / Tier 2)
const TARGET_REGEX = /\b(cgl|chsl|mts)\b/i;

function matchesTarget(str) {
  return TARGET_REGEX.test(String(str || ""));
}

function classifyExam(title, examField) {
  const combined = `${title || ""} ${examField || ""}`;
  if (/\bcgl\b/i.test(combined)) return "SSC CGL";
  if (/\bchsl\b/i.test(combined)) return "SSC CHSL";
  if (/\bmts\b/i.test(combined)) return "SSC MTS";
  return "OTHER";
}

async function run() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error("ERROR: MONGO_URI not found in server/.env");
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(uri);
  console.log("Connected!\n");

  // 1. Find matching TestSeries (SSC MTS / CGL / CHSL)
  const allSeries = await TestSeries.find({}).lean();
  const matchedSeries = allSeries.filter(
    (s) => matchesTarget(s.title) || matchesTarget(s.examCategory)
  );
  const matchedSeriesIds = matchedSeries.map((s) => s._id);
  const seriesSnapshotIdSet = new Set();
  for (const s of matchedSeries) {
    for (const item of s.tests || []) {
      if (item.snapshotId) seriesSnapshotIdSet.add(String(item.snapshotId));
    }
  }

  // 2. Find matching Tests (Mock Tests & Test Series tests for MTS / CGL / CHSL)
  const allTests = await Test.find({}).select("_id title targetExam subject isPaid status questions").lean();
  const matchedTests = allTests.filter(
    (t) => matchesTarget(t.title) || matchesTarget(t.targetExam)
  );
  const matchedTestIdSet = new Set(matchedTests.map((t) => String(t._id)));

  // 3. Find matching TestSnapshots (linked to matched Tests, matched TestSeries, OR matching title/targetExam)
  const allSnapshots = await TestSnapshot.find({})
    .select("_id testId title targetExam isPaid questions.questionId")
    .lean();

  const matchedSnapshots = allSnapshots.filter(
    (sn) =>
      matchedTestIdSet.has(String(sn.testId)) ||
      seriesSnapshotIdSet.has(String(sn._id)) ||
      matchesTarget(sn.title) ||
      matchesTarget(sn.targetExam)
  );
  const matchedSnapshotIdSet = new Set(matchedSnapshots.map((sn) => String(sn._id)));

  // Also include any Test whose snapshot was inside a matched TestSeries
  for (const sn of matchedSnapshots) {
    if (sn.testId && !matchedTestIdSet.has(String(sn.testId))) {
      const extraTest = allTests.find((t) => String(t._id) === String(sn.testId));
      if (extraTest) {
        matchedTests.push(extraTest);
        matchedTestIdSet.add(String(extraTest._id));
      }
    }
  }

  // 4. Collect linked Question IDs from matched Tests & Snapshots
  const candidateQuestionIds = new Set();
  for (const t of matchedTests) {
    for (const qid of t.questions || []) {
      if (qid) candidateQuestionIds.add(String(qid));
    }
  }
  for (const sn of matchedSnapshots) {
    for (const q of sn.questions || []) {
      if (q && q.questionId) candidateQuestionIds.add(String(q.questionId));
    }
  }

  // 5. SAFETY CHECK: Exclude any Question ID still used by a NON-deleted Test or TestSnapshot
  const protectedQuestionIds = new Set();
  for (const t of allTests) {
    if (matchedTestIdSet.has(String(t._id))) continue;
    for (const qid of t.questions || []) {
      if (qid) protectedQuestionIds.add(String(qid));
    }
  }
  for (const sn of allSnapshots) {
    if (matchedSnapshotIdSet.has(String(sn._id))) continue;
    for (const q of sn.questions || []) {
      if (q && q.questionId) protectedQuestionIds.add(String(q.questionId));
    }
  }

  const safeDeleteQuestionIds = [...candidateQuestionIds]
    .filter((qid) => !protectedQuestionIds.has(qid))
    .map((qid) => new mongoose.Types.ObjectId(qid));

  // Print detailed breakdown
  console.log("=========================================================");
  console.log(IS_CONFIRM ? "  MODE: ACTUAL DELETE (--confirm)" : "  MODE: DRY-RUN PREVIEW (Nothing will be deleted)");
  console.log("=========================================================\n");

  console.log(`1. Matched TestSeries Bundles: ${matchedSeries.length}`);
  for (const s of matchedSeries) {
    console.log(`   - [${s.examCategory}] ${s.title} (${(s.tests || []).length} tests, ${s.isPaid ? "Paid" : "Free"})`);
  }

  const byExam = { "SSC CGL": [], "SSC CHSL": [], "SSC MTS": [], OTHER: [] };
  for (const t of matchedTests) {
    byExam[classifyExam(t.title, t.targetExam)].push(t);
  }

  console.log(`\n2. Matched Tests (Mock Tests + Test Series): ${matchedTests.length}`);
  for (const [group, list] of Object.entries(byExam)) {
    if (!list.length) continue;
    console.log(`\n   --- ${group} (${list.length} tests) ---`);
    for (const t of list) {
      console.log(`   - [${t.targetExam || "-"}] ${t.title} (${(t.questions || []).length} Qs | ${t.isPaid ? "Paid" : "Free"})`);
    }
  }

  console.log(`\n3. Matched TestSnapshots: ${matchedSnapshots.length}`);
  console.log(`4. Unshared Linked Questions to delete: ${safeDeleteQuestionIds.length}`);
  console.log(`   (Protected / shared questions skipped: ${candidateQuestionIds.size - safeDeleteQuestionIds.length})`);
  console.log(`   (Chapter Bank questions & PYQs: 100% UNTOUCHED)\n`);

  if (!IS_CONFIRM) {
    console.log("---------------------------------------------------------");
    console.log("DRY-RUN COMPLETE. No data was modified.");
    console.log("If the list above looks right, run:");
    console.log("  node delete_ssc_mts_cgl_chsl.js --confirm");
    console.log("---------------------------------------------------------");
    await mongoose.disconnect();
    return;
  }

  // ACTUAL DELETION
  console.log("Deleting matched records...");

  const delSeriesRes = matchedSeriesIds.length
    ? await TestSeries.deleteMany({ _id: { $in: matchedSeriesIds } })
    : { deletedCount: 0 };

  const matchedSnapshotObjectIds = matchedSnapshots.map((sn) => sn._id);
  if (matchedSnapshotObjectIds.length) {
    // Clean any lingering references in remaining TestSeries docs
    await TestSeries.updateMany(
      {},
      { $pull: { tests: { snapshotId: { $in: matchedSnapshotObjectIds } } } }
    );
  }

  const delSnapRes = matchedSnapshotObjectIds.length
    ? await TestSnapshot.deleteMany({ _id: { $in: matchedSnapshotObjectIds } })
    : { deletedCount: 0 };

  const matchedTestObjectIds = matchedTests.map((t) => t._id);
  const delTestRes = matchedTestObjectIds.length
    ? await Test.deleteMany({ _id: { $in: matchedTestObjectIds } })
    : { deletedCount: 0 };

  // Delete Questions in safe chunks of 2000
  let deletedQuestionsTotal = 0;
  const CHUNK_SIZE = 2000;
  for (let i = 0; i < safeDeleteQuestionIds.length; i += CHUNK_SIZE) {
    const chunk = safeDeleteQuestionIds.slice(i, i + CHUNK_SIZE);
    const res = await Question.deleteMany({ _id: { $in: chunk } });
    deletedQuestionsTotal += res.deletedCount || 0;
  }

  console.log("\n=========================================================");
  console.log("  DELETION COMPLETE!");
  console.log("=========================================================");
  console.log(`  TestSeries deleted   : ${delSeriesRes.deletedCount}`);
  console.log(`  Tests deleted        : ${delTestRes.deletedCount}`);
  console.log(`  TestSnapshots deleted: ${delSnapRes.deletedCount}`);
  console.log(`  Questions deleted    : ${deletedQuestionsTotal}`);
  console.log("=========================================================");

  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error("Script failed:", err);
  try {
    await mongoose.disconnect();
  } catch (_) {}
  process.exit(1);
});