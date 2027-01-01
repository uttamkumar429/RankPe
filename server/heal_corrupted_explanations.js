require("dotenv").config();
const mongoose = require("mongoose");
const Question = require("./models/Question");
const TestSnapshot = require("./models/TestSnapshot");

const IS_CONFIRM = process.argv.includes("--confirm");

function isSingleCharBulletLine(line = "") {
  const s = String(line).replace(/\r$/, "");
  return /^-\s*$/.test(s) || /^-\s[^\s]$/u.test(s);
}

function healCharSplitBullets(rawText = "") {
  if (!rawText || typeof rawText !== "string" || !rawText.includes("\n-")) return rawText;
  const lines = rawText.split(/\r?\n/);
  const out = [];
  let i = 0, changed = false;
  while (i < lines.length) {
    if (isSingleCharBulletLine(lines[i])) {
      let j = i;
      while (j < lines.length && isSingleCharBulletLine(lines[j])) j++;
      if (j - i >= 6) {
        let joined = "";
        for (let k = i; k < j; k++) {
          const s = lines[k].replace(/\r$/, "");
          joined += /^-\s*$/.test(s) ? " " : s.slice(2);
        }
        out.push(joined.replace(/\s{2,}/g, " ").trim());
        changed = true;
      } else {
        for (let k = i; k < j; k++) out.push(lines[k]);
      }
      i = j;
    } else {
      out.push(lines[i++]);
    }
  }
  return changed ? out.join("\n") : rawText;
}

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  console.log(IS_CONFIRM ? "MODE: ACTUAL REPAIR (--confirm)" : "MODE: DRY-RUN PREVIEW");

  const qCursor = Question.find({
    $or: [{ explanation: { $regex: "\n-" } }, { explanationHindi: { $regex: "\n-" } }],
  }).select("_id explanation explanationHindi").cursor();

  let qAffected = 0, sampleBefore = "", sampleAfter = "";
  const qBulkOps = [];
  for await (const q of qCursor) {
    const newEn = healCharSplitBullets(q.explanation || "");
    const newHi = healCharSplitBullets(q.explanationHindi || "");
    if (newEn !== (q.explanation || "") || newHi !== (q.explanationHindi || "")) {
      qAffected++;
      if (!sampleBefore) {
        sampleBefore = (q.explanationHindi || q.explanation || "").slice(0, 140);
        sampleAfter = (newHi || newEn || "").slice(0, 140);
      }
      if (IS_CONFIRM) {
        qBulkOps.push({ updateOne: { filter: { _id: q._id }, update: { $set: { explanation: newEn, explanationHindi: newHi } } } });
        if (qBulkOps.length >= 500) { await Question.bulkWrite(qBulkOps); qBulkOps.length = 0; }
      }
    }
  }
  if (IS_CONFIRM && qBulkOps.length) await Question.bulkWrite(qBulkOps);

  const snaps = await TestSnapshot.find({}).select("_id title questions").lean();
  let snapDocsAffected = 0, snapQuestionsAffected = 0;
  for (const sn of snaps) {
    let dirty = false;
    const updatedQs = (sn.questions || []).map((sq) => {
      const newEn = healCharSplitBullets(sq.explanation || "");
      const newHi = healCharSplitBullets(sq.explanationHindi || "");
      if (newEn !== (sq.explanation || "") || newHi !== (sq.explanationHindi || "")) {
        dirty = true; snapQuestionsAffected++;
        return { ...sq, explanation: newEn, explanationHindi: newHi };
      }
      return sq;
    });
    if (dirty) {
      snapDocsAffected++;
      console.log("  - Corrupted TestSnapshot:", sn.title);
      if (IS_CONFIRM) await TestSnapshot.updateOne({ _id: sn._id }, { $set: { questions: updatedQs } });
    }
  }

  console.log(`\nQuestions affected    : ${qAffected}`);
  console.log(`TestSnapshots affected: ${snapDocsAffected} (${snapQuestionsAffected} Qs)`);
  if (sampleBefore) {
    console.log("\n--- BEFORE ---\n" + sampleBefore);
    console.log("--- AFTER ---\n" + sampleAfter);
  }
  if (!IS_CONFIRM) console.log("\nRun: node heal_corrupted_explanations.js --confirm");
  else console.log("\nDATABASE REPAIR COMPLETE!");
  await mongoose.disconnect();
})();

