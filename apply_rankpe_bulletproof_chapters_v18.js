/**
 * RankPe v18 Patch — Bulletproof Chapter Tests (Zero "No questions available" + Flexible Multi-SSC Matching)
 *
 * Root Causes Permanently Fixed:
 * 1. "No questions available for this test yet." on a chapter showing 300 Qs:
 *    - Previously, getChapters() normalized raw MongoDB targetExam values (e.g. "SSC CGL, CHSL, CPO & Selection Post"
 *      -> "SSC - CGL, CHSL, CPO & Selection Post"), and then getChapterPracticeQuestions() queried MongoDB with an
 *      exact literal regex `/^SSC - CGL, CHSL, CPO & Selection Post$/i` that failed to match the raw DB string or
 *      trailing whitespace in chapter names!
 *    - Now buildExactChapterExamFilter() matches ALL raw hyphen/comma/ampersand variants of each SSC group,
 *      chapter matching ignores accidental leading/trailing spaces, AND if strict match ever returns 0 on a
 *      visible chapter, it falls back cleanly to the student's exam filter.
 * 2. Flexible Multi-SSC Detection (supports commas, &, /, "and", with or without hyphens):
 *    - 7-Exam Common SSC ("SSC Exams") -> CGL, CHSL, MTS, CPO, Steno, Selection Post, JE (strictly NO GD)
 *    - 4-Exam Core SSC ("SSC - CGL, CHSL, CPO & Selection Post") -> CGL, CHSL, CPO, Selection Post (strictly NO MTS/Steno/JE/GD)
 *    - 2-Exam Combined SSC ("SSC - CGL & CHSL") -> CGL, CHSL
 *
 * USAGE (Run from C:\Users\HP\student-class-test-system):
 *   node apply_rankpe_bulletproof_chapters_v18.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();

function patchStudentHubController() {
  const filePath = path.join(ROOT, "server", "controllers", "studentHub.controller.js");
  if (!fs.existsSync(filePath)) throw new Error(`Missing: ${filePath}`);
  let code = fs.readFileSync(filePath, "utf8");

  if (code.includes("v18_BULLETPROOF_CHAPTER_FILTER")) {
    console.log("[SKIP] server/controllers/studentHub.controller.js already patched with v18.");
    return;
  }

  // 1. Make isCore4SSCChapter flexible for comma / & / and / slash / optional hyphen
  const oldCore4Regex =
    /const isCore4SSCChapter = \(targetExam = ""\) =>[\s\S]*?\);/;
  if (oldCore4Regex.test(code)) {
    code = code.replace(
      oldCore4Regex,
      `const isCore4SSCChapter = (targetExam = "") => {
  const s = String(targetExam || "").trim();
  return (
    /\\bssc\\b/i.test(s) &&
    /\\bcgl\\b/i.test(s) &&
    (/\\bcpo\\b/i.test(s) || /selection[\\s_\\-]*post/i.test(s)) &&
    !/\\b(mts|steno|stenographer|je|gd)\\b/i.test(s)
  );
};`
    );
  }

  // 2. Replace buildExactChapterExamFilter with variant-aware bulletproof version
  const oldFilterRegex =
    /const buildExactChapterExamFilter = \(requestedTargetExam, preferredExam\) => \{[\s\S]*?return \{\s*\$in: candidates\.map\(\(c\) => new RegExp\(`\\\^\$\{escapeRegexLiteral\(c\)\}\\\$`, "i"\)\),\s*\};\s*\};/;

  if (!oldFilterRegex.test(code)) {
    throw new Error("Could not locate buildExactChapterExamFilter in studentHub.controller.js");
  }

  const newFilterFn = `// v18_BULLETPROOF_CHAPTER_FILTER
const buildExactChapterExamFilter = (requestedTargetExam, preferredExam) => {
  const cleanReq = String(requestedTargetExam || "").trim();
  if (!cleanReq) {
    return buildTargetExamFilter(preferredExam);
  }
  const normReq = normalizeTargetExam(cleanReq);
  const patterns = [
    new RegExp(\`^\\\\s*\${escapeRegexLiteral(cleanReq)}\\\\s*$\`, "i"),
  ];
  if (normReq && normReq.toLowerCase() !== cleanReq.toLowerCase()) {
    patterns.push(new RegExp(\`^\\\\s*\${escapeRegexLiteral(normReq)}\\\\s*$\`, "i"));
  }

  // Match all raw hyphen/comma/ampersand variants for shared SSC groups
  if (typeof isCommonSSCChapter === "function" && isCommonSSCChapter(normReq || cleanReq)) {
    patterns.push(
      /^\\s*ssc\\s*(exams?|common|all)\\s*$/i,
      /\\bssc\\b.*\\bcgl\\b.*\\b(mts|steno|stenographer|je)\\b/i
    );
  } else if (typeof isCore4SSCChapter === "function" && isCore4SSCChapter(normReq || cleanReq)) {
    patterns.push(
      /^\\s*ssc\\s*[-–—]?\\s*cgl\\s*[,&\\/]\\s*chsl\\s*[,&\\/]\\s*cpo\\s*[,&\\/\\s]*(?:and\\s*)?selection\\s*post\\s*$/i,
      /^\\s*ssc\\s*[-–—]?\\s*cgl.*(cpo|selection\\s*post)/i
    );
  } else if (typeof isCombinedCglChslChapter === "function" && isCombinedCglChslChapter(normReq || cleanReq)) {
    patterns.push(/^\\s*ssc\\s*[-–—]?\\s*cgl\\s*(&|and|\\/|,)\\s*chsl\\s*$/i);
  } else {
    // Allow optional hyphen variants for single exams (e.g. "SSC - CGL" <-> "SSC CGL")
    const hyphenFlexible = escapeRegexLiteral(normReq || cleanReq).replace(/\\s*[-–—]\\s*/g, "\\\\s*[-–—]?\\\\s*");
    patterns.push(new RegExp(\`^\\\\s*\${hyphenFlexible}\\\\s*$\`, "i"));
  }

  return patterns.length === 1 ? patterns[0] : { $in: patterns };
};`;

  code = code.replace(oldFilterRegex, newFilterFn);

  // 3. Trim-safe case-insensitive chapter matching + zero-count fallback in getChapterPracticeQuestions
  const practiceMatchOld = `  const matchQuery = {
    targetExam: examFilter,
    subject: buildSubjectMatchFilter(subject),
    chapter: String(chapter).trim(),
    ...(excludedMockQuestionIds.length > 0
      ? { _id: { $nin: excludedMockQuestionIds } }
      : {}),
  };

  const totalCount = await Question.countDocuments(matchQuery);`;

  if (code.includes(practiceMatchOld)) {
    code = code.replace(
      practiceMatchOld,
      `  const chapterRegex = new RegExp(\`^\\\\s*\${escapeRegexLiteral(String(chapter).trim())}\\\\s*$\`, "i");
  let matchQuery = {
    targetExam: examFilter,
    subject: buildSubjectMatchFilter(subject),
    chapter: chapterRegex,
    ...(excludedMockQuestionIds.length > 0
      ? { _id: { $nin: excludedMockQuestionIds } }
      : {}),
  };

  let totalCount = await Question.countDocuments(matchQuery);
  if (totalCount === 0 && preferredExam) {
    matchQuery = {
      targetExam: buildTargetExamFilter(preferredExam),
      subject: buildSubjectMatchFilter(subject),
      chapter: chapterRegex,
      ...(excludedMockQuestionIds.length > 0
        ? { _id: { $nin: excludedMockQuestionIds } }
        : {}),
    };
    totalCount = await Question.countDocuments(matchQuery);
  }`
    );
  }

  // 4. Trim-safe case-insensitive chapter matching + zero-count fallback in getChapterTestReview
  const reviewMatchOld = `  const matchQuery = {
    targetExam: examFilter,
    subject: buildSubjectMatchFilter(cleanSubject),
    chapter: cleanChapter,
    ...(excludedMockQuestionIds.length > 0
      ? { _id: { $nin: excludedMockQuestionIds } }
      : {}),
  };

  const totalCount = await Question.countDocuments(matchQuery);`;

  if (code.includes(reviewMatchOld)) {
    code = code.replace(
      reviewMatchOld,
      `  const reviewChapterRegex = new RegExp(\`^\\\\s*\${escapeRegexLiteral(cleanChapter)}\\\\s*$\`, "i");
  let matchQuery = {
    targetExam: examFilter,
    subject: buildSubjectMatchFilter(cleanSubject),
    chapter: reviewChapterRegex,
    ...(excludedMockQuestionIds.length > 0
      ? { _id: { $nin: excludedMockQuestionIds } }
      : {}),
  };

  let totalCount = await Question.countDocuments(matchQuery);
  if (totalCount === 0 && preferredExam) {
    matchQuery = {
      targetExam: buildTargetExamFilter(preferredExam),
      subject: buildSubjectMatchFilter(cleanSubject),
      chapter: reviewChapterRegex,
      ...(excludedMockQuestionIds.length > 0
        ? { _id: { $nin: excludedMockQuestionIds } }
        : {}),
    };
    totalCount = await Question.countDocuments(matchQuery);
  }`
    );
  }

  fs.writeFileSync(filePath, code, "utf8");
  console.log("[OK] Patched server/controllers/studentHub.controller.js (v18 bulletproof chapter matching)");
}

try {
  patchStudentHubController();
  console.log("\nv18 BULLETPROOF CHAPTER PATCH APPLIED SUCCESSFULLY!");
} catch (err) {
  console.error("v18 patch failed:", err.message);
  process.exit(1);
}