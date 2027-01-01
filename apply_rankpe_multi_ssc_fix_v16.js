/**
 * RankPe v16 Patch — Fix Multi-Exam SSC Normalization (Never Crush CGL&CHSL or Common GK/GS into CGL-Only!)
 *
 * Root Cause Fixed:
 *   Previously, server/utils/examAlias.js matched `/^ssc\s*[-–—]?\s*cgl\b/i` on ANY string starting
 *   with "SSC CGL...", which crushed:
 *     - "SSC CGL & CHSL" -> "SSC - CGL" (making CHSL show 0!)
 *     - "SSC CGL, CHSL, MTS, CPO, Stenographer, Selection Post & JE" -> "SSC - CGL" (making MTS/CPO/Steno/JE show 0!)
 *
 * What v16 Fixes Permanently:
 * 1. server/utils/examAlias.js:
 *    - Preserves "SSC CGL & CHSL" -> canonical "SSC - CGL & CHSL"
 *    - Maps multi-exam SSC ("SSC CGL, CHSL, MTS..." / "SSC Common" / "SSC Exams") -> canonical "SSC Exams"
 *    - Keeps single "SSC CGL" -> "SSC - CGL" and strictly isolates "SSC - GD"
 * 2. server/controllers/studentHub.controller.js:
 *    - Maps "SSC - CGL & CHSL" chapters -> targetExams: ["SSC - CGL", "SSC - CHSL"]
 *    - Maps "SSC Exams" chapters -> targetExams: all 7 non-GD SSC exams (strictly excluding GD)
 *    - Preserves dynamic exam-wise marking (+3/-1 MTS, +2/-0.5 CGL/CHSL/SelPost, +1/-0.25 CPO/Steno/JE)
 *
 * USAGE (Run from C:\Users\HP\student-class-test-system):
 *   node apply_rankpe_multi_ssc_fix_v16.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();

function patchExamAlias() {
  const filePath = path.join(ROOT, "server", "utils", "examAlias.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("SSC - CGL & CHSL")) {
    console.log("[SKIP] server/utils/examAlias.js already patched with v16 multi-SSC logic.");
    return;
  }

  const anchor = `const normalizeTargetExam = (rawValue = "") => {
  const cleaned = String(rawValue || "").trim();
  if (!cleaned) return "";`;

  if (!code.includes(anchor)) {
    throw new Error("Could not find normalizeTargetExam in server/utils/examAlias.js");
  }

  const replacement = `const normalizeTargetExam = (rawValue = "") => {
  const cleaned = String(rawValue || "").trim();
  if (!cleaned) return "";

  // Preserve multi-exam SSC strings BEFORE single-exam regex rules run
  if (/\\bssc\\b/i.test(cleaned)) {
    const hasCgl = /\\bcgl\\b/i.test(cleaned);
    const hasChsl = /\\bchsl\\b/i.test(cleaned);
    const hasOtherSsc = /\\b(mts|cpo|steno|stenographer|selection\\s*post|je)\\b/i.test(cleaned);
    if (hasCgl && hasOtherSsc) {
      return "SSC Exams";
    }
    if (hasCgl && hasChsl && !hasOtherSsc) {
      return "SSC - CGL & CHSL";
    }
  }`;

  code = code.replace(anchor, replacement);
  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched server/utils/examAlias.js (preserves 'SSC - CGL & CHSL' and 'SSC Exams')");
}

function patchStudentHubController() {
  const filePath = path.join(ROOT, "server", "controllers", "studentHub.controller.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("isCombinedCglChslChapter")) {
    console.log("[SKIP] server/controllers/studentHub.controller.js already patched with v16.");
    return;
  }

  // Ensure helper exists (works even if v15 was already applied)
  const commonAnchor = "const isCommonSSCChapter =";
  if (!code.includes(commonAnchor)) {
    throw new Error("Please apply v15 first or ensure isCommonSSCChapter exists in studentHub.controller.js");
  }

  code = code.replace(
    commonAnchor,
    `const isCombinedCglChslChapter = (targetExam = "") =>
  /^ssc\\s*[-–—]?\\s*cgl\\s*(&|and|\\/)\\s*chsl$/i.test(String(targetExam || "").trim());

const isCommonSSCChapter =`
  );

  // Update targetExams mapping inside getChapters
  const mapAnchor = `      targetExams: isCommonSSCChapter(ch.targetExam)
        ? SSC_COMMON_NON_GD_EXAMS
        : ch.targetExam
        ? [ch.targetExam]
        : [],`;

  if (!code.includes(mapAnchor)) {
    throw new Error("Could not find targetExams mapping in getChapters.");
  }

  code = code.replace(
    mapAnchor,
    `      targetExams: isCommonSSCChapter(ch.targetExam)
        ? SSC_COMMON_NON_GD_EXAMS
        : isCombinedCglChslChapter(ch.targetExam)
        ? ["SSC - CGL", "SSC - CHSL"]
        : ch.targetExam
        ? [ch.targetExam]
        : [],`
  );

  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched server/controllers/studentHub.controller.js (CGL & CHSL shared pills)");
}

try {
  patchExamAlias();
  patchStudentHubController();
  console.log("\nALL v16 MULTI-SSC PATCHES APPLIED SUCCESSFULLY!");
} catch (err) {
  console.error("v16 patch failed:", err.message);
  process.exit(1);
}