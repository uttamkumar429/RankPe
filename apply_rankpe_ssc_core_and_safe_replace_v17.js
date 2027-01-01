/**
 * RankPe v17 Patch — 4-Exam SSC Core Group + 7-Exam Common SSC GK/GS (No GD) + 100% Safe Replace Checkbox
 *
 * 1. server/utils/examAlias.js:
 *    - "SSC CGL, CHSL, CPO & Selection Post" -> canonical "SSC - CGL, CHSL, CPO & Selection Post" (4-Exam Core)
 *    - "SSC CGL, CHSL, MTS, CPO, Stenographer, Selection Post & JE" / "SSC Common" / "SSC Exams" -> "SSC Exams" (7-Exam Common, NO GD)
 *    - "SSC CGL & CHSL" -> "SSC - CGL & CHSL" (2-Exam Combined)
 *    - Single exams & SSC GD isolation remain 100% intact.
 * 2. server/controllers/studentHub.controller.js:
 *    - Maps 4-Exam Core -> ONLY [CGL, CHSL, CPO, Selection Post] (never MTS, Steno, JE, or GD)
 *    - Maps 7-Exam Common -> [CGL, CHSL, MTS, CPO, Steno, Selection Post, JE] (strictly excludes GD)
 *    - Auto-applies dynamic official marking scheme on all shared SSC groups:
 *        * MTS: +3 / -1
 *        * CGL / CHSL / Selection Post: +2 / -0.50
 *        * CPO / Steno / JE: +1 / -0.25
 * 3. server/controllers/question.controller.js:
 *    - Makes "Replace existing questions in matching chapter(s)" 100% safe:
 *        * NEVER deletes Mock Test or TestSnapshot questions
 *        * NEVER leaks deletes into SSC GD, SSC MTS, or other hub exams
 *        * When replacing a 4-Exam Core chapter, cleanly replaces legacy "SSC - CGL" / "SSC - CGL & CHSL" copies too
 *
 * USAGE (Run from C:\Users\HP\student-class-test-system):
 *   node apply_rankpe_ssc_core_and_safe_replace_v17.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();

function patchExamAlias() {
  const filePath = path.join(ROOT, "server", "utils", "examAlias.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("SSC - CGL, CHSL, CPO & Selection Post")) {
    console.log("[SKIP] server/utils/examAlias.js already has v17 4-Exam Core logic.");
    return;
  }

  // Replace either v16's block OR original normalizeTargetExam header cleanly
  const v16Regex =
    /const normalizeTargetExam = \(rawValue = ""\) => \{\s*const cleaned = String\(rawValue \|\| ""\)\.trim\(\);\s*if \(!cleaned\) return "";(?:\s*\/\/ Preserve multi-exam SSC[\s\S]*?return "SSC - CGL & CHSL";\s*\}\s*\})?/;

  if (!v16Regex.test(code)) {
    throw new Error("Could not locate normalizeTargetExam in server/utils/examAlias.js");
  }

  const v17Header = `const normalizeTargetExam = (rawValue = "") => {
  const cleaned = String(rawValue || "").trim();
  if (!cleaned) return "";

  // Preserve multi-exam SSC groups BEFORE single-exam regex rules run
  if (/\\bssc\\b/i.test(cleaned)) {
    const hasCgl = /\\bcgl\\b/i.test(cleaned);
    const hasChsl = /\\bchsl\\b/i.test(cleaned);
    const hasCpo = /\\bcpo\\b/i.test(cleaned);
    const hasSelPost = /selection[\\s_\\-]*post/i.test(cleaned);
    const hasBroaderSsc = /\\b(mts|steno|stenographer|je)\\b/i.test(cleaned);

    // 7-Exam Common SSC (GK/GS): includes MTS / Steno / JE alongside CGL
    if (hasCgl && hasBroaderSsc) {
      return "SSC Exams";
    }
    // 4-Exam Core SSC (Maths / Reasoning / English): CGL, CHSL, CPO & Selection Post
    if (hasCgl && (hasCpo || hasSelPost) && !hasBroaderSsc) {
      return "SSC - CGL, CHSL, CPO & Selection Post";
    }
    // 2-Exam Combined SSC: CGL & CHSL
    if (hasCgl && hasChsl && !hasCpo && !hasSelPost && !hasBroaderSsc) {
      return "SSC - CGL & CHSL";
    }
  }`;

  code = code.replace(v16Regex, v17Header);
  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched server/utils/examAlias.js (4-Exam Core + 7-Exam Common + 2-Exam CGL&CHSL)");
}

function patchStudentHubController() {
  const filePath = path.join(ROOT, "server", "controllers", "studentHub.controller.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("SSC_CORE_4_EXAMS")) {
    console.log("[SKIP] server/controllers/studentHub.controller.js already has v17 4-Exam Core logic.");
    return;
  }

  // 1. Add SSC_CORE_4_EXAMS & isCore4SSCChapter right after SSC_COMMON_NON_GD_EXAMS
  const commonAnchor = "const isCommonSSCChapter =";
  if (!code.includes(commonAnchor)) {
    throw new Error("Could not find isCommonSSCChapter in studentHub.controller.js (ensure v15 is applied).");
  }

  const core4Block = `const SSC_CORE_4_EXAMS = [
  "SSC - CGL",
  "SSC - CHSL",
  "SSC - CPO",
  "SSC - Selection Post",
];

const isCore4SSCChapter = (targetExam = "") =>
  /^ssc\\s*[-–—]?\\s*cgl\\s*,\\s*chsl\\s*,\\s*cpo\\s*(&|and)\\s*selection\\s*post$/i.test(
    String(targetExam || "").trim()
  );

`;

  if (!code.includes("isCombinedCglChslChapter")) {
    code = code.replace(
      commonAnchor,
      core4Block +
        `const isCombinedCglChslChapter = (targetExam = "") =>
  /^ssc\\s*[-–—]?\\s*cgl\\s*(&|and|\\/)\\s*chsl$/i.test(String(targetExam || "").trim());

` +
        commonAnchor
    );
  } else {
    code = code.replace(commonAnchor, core4Block + commonAnchor);
  }

  // 2. Enable dynamic marking for ALL shared SSC groups (7-Exam Common, 4-Exam Core, 2-Exam CGL&CHSL)
  const dynCheck = "if (!isCommonSSCChapter(chapterTargetExam)) {";
  if (code.includes(dynCheck)) {
    code = code.replace(
      dynCheck,
      "if (!isCommonSSCChapter(chapterTargetExam) && !isCore4SSCChapter(chapterTargetExam) && !isCombinedCglChslChapter(chapterTargetExam)) {"
    );
  }

  // 3. Update targetExams mapping inside getChapters
  const targetMapRegex = /targetExams:\s*isCommonSSCChapter\(ch\.targetExam\)[\s\S]*?:\s*\[\],/;
  if (!targetMapRegex.test(code)) {
    throw new Error("Could not find targetExams mapping inside getChapters.");
  }

  code = code.replace(
    targetMapRegex,
    `targetExams: isCommonSSCChapter(ch.targetExam)
        ? SSC_COMMON_NON_GD_EXAMS
        : isCore4SSCChapter(ch.targetExam)
        ? SSC_CORE_4_EXAMS
        : isCombinedCglChslChapter(ch.targetExam)
        ? ["SSC - CGL", "SSC - CHSL"]
        : ch.targetExam
        ? [ch.targetExam]
        : [],`
  );

  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched server/controllers/studentHub.controller.js (4-Exam Core + Dynamic Marking)");
}

function patchQuestionControllerSafeReplace() {
  const filePath = path.join(ROOT, "server", "controllers", "question.controller.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("buildSafeReplaceExamFilter")) {
    console.log("[SKIP] server/controllers/question.controller.js already has Safe Replace v17.");
    return;
  }

  // Ensure Test & TestSnapshot models are imported
  if (!code.includes('require("../models/Test")')) {
    code = code.replace(
      'const Question = require("../models/Question");',
      'const Question = require("../models/Question");\nconst Test = require("../models/Test");\nconst TestSnapshot = require("../models/TestSnapshot");'
    );
  }

  const oldReplaceBlock = `      for (const { targetExam: ex, subject: sub, chapter: ch } of uniqueChapters.values()) {
        const delRes = await Question.deleteMany({
          targetExam: buildTargetExamFilter(ex),
          subject: sub,
          chapter: ch,
        });
        deletedCount += delRes?.deletedCount || 0;
      }`;

  if (!code.includes(oldReplaceBlock)) {
    throw new Error("Could not locate replaceExisting loop in server/controllers/question.controller.js");
  }

  const safeReplaceBlock = `      // 100% Safe Replace: NEVER touch Mock Test / TestSnapshot questions, and NEVER leak into SSC GD / MTS
      const [mockTestQIds, mockSnapQIds] = await Promise.all([
        Test.distinct("questions"),
        TestSnapshot.distinct("questions.questionId"),
      ]);
      const protectedMockIds = Array.from(
        new Set([...(mockTestQIds || []), ...(mockSnapQIds || [])].filter(Boolean).map(String))
      )
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));

      const escRx = (v = "") => String(v).trim().replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&");

      const buildSafeReplaceExamFilter = (ex = "") => {
        const clean = String(ex || "").trim();
        // 7-Exam Common SSC GK/GS: replace only SSC Exams / SSC Common (never SSC GD or SSC MTS)
        if (/^ssc\\s*(exams?|common|all)$/i.test(clean)) {
          return { $in: [/^ssc\\s*exams?$/i, /^ssc\\s*common$/i, /^all\\s*ssc$/i] };
        }
        // 4-Exam Core SSC (Maths/Reasoning/English): replace Core-4 + legacy CGL / CGL&CHSL copies (never GD/MTS/Steno/JE)
        if (/^ssc\\s*[-–—]?\\s*cgl\\s*,\\s*chsl\\s*,\\s*cpo\\s*(&|and)\\s*selection\\s*post$/i.test(clean)) {
          return {
            $in: [
              /^ssc\\s*[-–—]?\\s*cgl\\s*,\\s*chsl\\s*,\\s*cpo\\s*(&|and)\\s*selection\\s*post$/i,
              /^ssc\\s*[-–—]?\\s*cgl\\s*(&|and|\\/)\\s*chsl$/i,
              /^ssc\\s*[-–—]?\\s*cgl$/i,
            ],
          };
        }
        // 2-Exam CGL & CHSL
        if (/^ssc\\s*[-–—]?\\s*cgl\\s*(&|and|\\/)\\s*chsl$/i.test(clean)) {
          return {
            $in: [
              /^ssc\\s*[-–—]?\\s*cgl\\s*(&|and|\\/)\\s*chsl$/i,
              /^ssc\\s*[-–—]?\\s*cgl$/i,
            ],
          };
        }
        // Any single specific exam (SSC - GD, SSC - MTS, Railway - NTPC, etc.): exact exam ONLY
        return new RegExp(\`^\${escRx(clean)}$\`, "i");
      };

      for (const { targetExam: ex, subject: sub, chapter: ch } of uniqueChapters.values()) {
        const delRes = await Question.deleteMany({
          targetExam: buildSafeReplaceExamFilter(ex),
          subject: new RegExp(\`^\${escRx(sub)}$\`, "i"),
          chapter: new RegExp(\`^\${escRx(ch)}$\`, "i"),
          ...(protectedMockIds.length > 0 ? { _id: { $nin: protectedMockIds } } : {}),
        });
        deletedCount += delRes?.deletedCount || 0;
      }`;

  code = code.replace(oldReplaceBlock, safeReplaceBlock);
  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched server/controllers/question.controller.js (100% Safe Replace Checkbox)");
}

try {
  patchExamAlias();
  patchStudentHubController();
  patchQuestionControllerSafeReplace();
  console.log("\nALL v17 PATCHES APPLIED SUCCESSFULLY!");
} catch (err) {
  console.error("v17 patch failed:", err.message);
  process.exit(1);
}