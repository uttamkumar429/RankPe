/**
 * RankPe Ultra-Deep Bilingual Explanation Enricher (Resume-Safe + Auto-Backup + Dual Sync)
 *
 * Safely upgrades ONLY `explanation` & `explanationHindi` across BOTH:
 *   1. `Question` collection
 *   2. `TestSnapshot` collection (`questions.$[q].explanation` & `explanationHindi`)
 *
 * Zero risk: NEVER modifies question text, options, correctAnswer, marks, or student attempts.
 *
 * Usage examples (run from `server/` folder):
 *   node scripts/enrichExplanations.js --test="Mock Test" --limit=5
 *   node scripts/enrichExplanations.js --test="Mock Test" --batch=5 --delay=4500
 *   node scripts/enrichExplanations.js --exam="Railway - ALP" --batch=5 --delay=1000
 *   node scripts/enrichExplanations.js --all --batch=5 --delay=600
 *   node scripts/enrichExplanations.js --test="Mock Test" --limit=3 --dry-run
 */

const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });
const mongoose = require("mongoose");

const Question = require("../models/Question");
const Test = require("../models/Test");
const TestSnapshot = require("../models/TestSnapshot");

// ======================================================
// CLI ARGUMENT PARSER
// ======================================================
const parseArgs = (argv) => {
  const args = {
    test: "",
    exam: "",
    all: false,
    limit: 0,
    batch: 5,
    delay: 4500,
    minLen: 450,
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    force: false,
    dryRun: false,
    help: false,
  };

  for (const raw of argv) {
    if (raw === "--help" || raw === "-h") args.help = true;
    else if (raw === "--all") args.all = true;
    else if (raw === "--force") args.force = true;
    else if (raw === "--dry-run") args.dryRun = true;
    else if (raw.startsWith("--test=")) args.test = raw.slice(7).trim();
    else if (raw.startsWith("--exam=")) args.exam = raw.slice(7).trim();
    else if (raw.startsWith("--limit=")) args.limit = Math.max(0, Number(raw.slice(8)) || 0);
    else if (raw.startsWith("--batch=")) args.batch = Math.min(10, Math.max(1, Number(raw.slice(8)) || 5));
    else if (raw.startsWith("--delay=")) args.delay = Math.max(200, Number(raw.slice(8)) || 4500);
    else if (raw.startsWith("--min-len=")) args.minLen = Math.max(0, Number(raw.slice(10)) || 450);
    else if (raw.startsWith("--model=")) args.model = raw.slice(8).trim();
  }
  return args;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ======================================================
// SAFE JSON PARSER (BACKSLASH & CONTROL-CHAR SANITIZER)
// ======================================================
const sanitizeJsonString = (rawText) => {
  let text = String(rawText || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  // Extract outermost JSON array if stray prose wraps it
  const firstBracket = text.indexOf("[");
  const lastBracket = text.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    text = text.slice(firstBracket, lastBracket + 1);
  }

  // Walk character-by-character inside JSON strings to fix:
  // 1) Invalid backslash escapes (e.g. \sqrt, \pi, \degree, \c -> \\sqrt, \\pi, ...)
  // 2) Literal unescaped newlines/tabs/control chars inside string values
  let out = "";
  let inString = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (!inString) {
      if (ch === '"') inString = true;
      out += ch;
      continue;
    }

    if (ch === '"') {
      inString = false;
      out += ch;
      continue;
    }

    if (ch === "\\") {
      const next = text[i + 1];
      if (next === undefined) {
        out += "\\\\";
        continue;
      }
      if ('"\\/bfnrt'.includes(next)) {
        out += "\\" + next;
        i += 1;
        continue;
      }
      if (next === "u" && /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) {
        out += text.slice(i, i + 6);
        i += 5;
        continue;
      }
      // Invalid escape sequence -> escape the backslash itself
      out += "\\\\";
      continue;
    }

    const code = ch.charCodeAt(0);
    if (ch === "\n") {
      out += "\\n";
    } else if (ch === "\r") {
      out += "\\r";
    } else if (ch === "\t") {
      out += "\\t";
    } else if (code < 0x20) {
      // Drop other illegal raw ASCII control chars
      out += " ";
    } else {
      out += ch;
    }
  }

  // Remove trailing commas before } or ]
  out = out.replace(/,\s*([}\]])/g, "$1");
  return out;
};

const safeParseGeminiJson = (rawText) => {
  const cleaned = String(rawText || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (firstErr) {
    const repaired = sanitizeJsonString(cleaned);
    try {
      return JSON.parse(repaired);
    } catch (_secondErr) {
      throw firstErr;
    }
  }
};

// ======================================================
// BACKUP LOGGER (APPEND-ONLY JSONL)
// ======================================================
const getBackupPath = () => {
  const dir = path.resolve(__dirname, "backups");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  return path.join(dir, `explanations_backup_${day}.jsonl`);
};

const appendBackup = (backupFile, q) => {
  const entry = {
    _id: String(q._id),
    subject: q.subject || "",
    chapter: q.chapter || "",
    explanation: q.explanation || "",
    explanationHindi: q.explanationHindi || "",
    backedUpAt: new Date().toISOString(),
  };
  fs.appendFileSync(backupFile, JSON.stringify(entry) + "\n", "utf8");
};

// ======================================================
// ULTRA-DEEP RANKPE PROMPT BUILDER (1 LINE = 1 POINT)
// ======================================================
const SYSTEM_INSTRUCTION = `You are RankPe's Lead Competitive Exam Educator (SSC, Railway RRB, State Board).
Your job is to write ultra-deep, crystal-clear, exam-winning BILINGUAL explanations (English + pure Hindi) that stand out far above Testbook and Oliveboard.

STRICT FORMATTING RULES (NEVER VIOLATE):
1. ONE LINE = ONE POINT. Put EVERY step, EVERY Ranker's Point, EVERY key fact, and EVERY option breakdown on its OWN NEW LINE (\\n) using plain "- " bullets. Never jam multiple points or multiple math steps onto one line.
2. NEVER add a separate "Exam Shortcut" section. Put any fast trick/ratio method inside "Ranker's Point:".
3. EXACT SECTION ORDER (keep English headings in BOTH English and Hindi outputs):
   - For Mathematics / Quantitative Aptitude (NO Option Analysis!):
     Concept:
     Ranker's Point:
     Step-by-Step Solution:
     Key Exam Facts:
   - For Reasoning / Mental Ability:
     Concept:
     Ranker's Point:
     Step-by-Step Solution:
     Key Exam Facts:
     Option Analysis:
   - For General Science / Technical Trade / GK / GA / Current Affairs:
     Concept:
     Ranker's Point:
     Key Exam Facts:
     Option Analysis:
   - For English / Hindi Language:
     Concept & Grammar Rule:
     Ranker's Point:
     Extra Examples & Usage:
     Option Analysis:
4. DEPTH REQUIREMENTS:
   - Concept: Explain deeply (3+ separate lines — what rule/principle applies, WHY it applies, and its exact meaning).
   - Ranker's Point (ALWAYS 2nd section right after Concept!): MINIMUM 5 to 6 separate "- " bullet lines on EVERY question (all subjects) covering high-yield exam traps, fast shortcuts/ratio tricks, exceptions, and frequently asked PYQ angles.
   - Step-by-Step Solution (Maths & Reasoning): Each calculation/deduction step on its own line (- Step 1: ..., - Step 2: ...).
   - Key Exam Facts (or Extra Examples & Usage): MINIMUM 4 separate "- " bullet lines that students can directly copy into their revision notebook (for English/Hindi: 4+ exam-useful examples/synonyms/antonyms).
   - Option Analysis (ALWAYS AT THE BOTTOM, OMITTED IN MATHS): Use crisp "- A: ...", "- B: ...", "- C: ...", "- D: ..." labels (NEVER write "Option A:"). Explain why wrong options are wrong and what real fact/rule they belong to.
5. HINDI QUALITY & ACCURACY:
   - Write natural, accurate, exam-standard Devanagari Hindi (NEVER Urdu). Keep section headings in English.
   - Strictly match the provided \`correctAnswer\` (A/B/C/D). Never contradict the given answer key.
6. PLAIN UNICODE MATH (NO LATEX BACKSLASHES):
   - Always write clean Unicode symbols (×, ÷, √, π, θ, °, ≤, ≥, ≠, ², ³) and plain fractions like (a/b). NEVER output LaTeX backslash commands like \\times, \\sqrt, \\frac, or \\theta.

Return ONLY a valid JSON array matching the exact input order and exact "id" values:
[
  {
    "id": "<exact question _id>",
    "explanation": "<English multi-line explanation with \\n>",
    "explanationHindi": "<Hindi multi-line explanation with \\n>"
  }
]`;

const RESPONSE_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      id: { type: "STRING" },
      explanation: { type: "STRING" },
      explanationHindi: { type: "STRING" },
    },
    required: ["id", "explanation", "explanationHindi"],
  },
};

const callGeminiBatch = async ({ apiKey, model, batchQuestions }) => {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const compactInput = batchQuestions.map((q) => ({
    id: String(q._id),
    subject: q.subject || "",
    chapter: q.chapter || "",
    targetExam: q.targetExam || "",
    question: q.question || "",
    questionHindi: q.questionHindi || "",
    optionA: q.optionA || "",
    optionB: q.optionB || "",
    optionC: q.optionC || "",
    optionD: q.optionD || "",
    correctAnswer: q.correctAnswer || "",
    existingExplanation: q.explanation || "",
  }));

  const payload = {
    system_instruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Upgrade explanations for ALL ${compactInput.length} questions below. Preserve every "id" verbatim:\n${JSON.stringify(
              compactInput
            )}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.35,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  let attempt = 0;
  const maxAttempts = 5;

  while (attempt < maxAttempts) {
    attempt += 1;
    let res;
    try {
      res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (netErr) {
      if (attempt < maxAttempts) {
        const backoffMs = Math.min(60000, 5000 * Math.pow(2, attempt - 1));
        console.warn(
          `  [Retry ${attempt}/${maxAttempts}] Network error (${netErr.message}) — waiting ${Math.round(
            backoffMs / 1000
          )}s...`
        );
        await sleep(backoffMs);
        continue;
      }
      throw new Error(`Network error: ${netErr.message}`);
    }

    if (res.ok) {
      try {
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (!rawText.trim()) {
          throw new Error("Empty response text from Gemini API");
        }
        const parsed = safeParseGeminiJson(rawText);
        if (!Array.isArray(parsed)) {
          throw new Error("Gemini response was not a JSON array");
        }
        return parsed;
      } catch (parseErr) {
        if (attempt < maxAttempts) {
          const waitMs = 3000 * attempt;
          console.warn(
            `  [Retry ${attempt}/${maxAttempts}] JSON parse error (${parseErr.message.slice(
              0,
              90
            )}) — retrying in ${Math.round(waitMs / 1000)}s...`
          );
          await sleep(waitMs);
          continue;
        }
        throw parseErr;
      }
    }

    const errText = await res.text();
    const retryable = res.status === 429 || res.status === 500 || res.status === 503;
    if (retryable && attempt < maxAttempts) {
      const backoffMs = Math.min(60000, 5000 * Math.pow(2, attempt - 1));
      console.warn(
        `  [Retry ${attempt}/${maxAttempts}] HTTP ${res.status} — waiting ${Math.round(
          backoffMs / 1000
        )}s...`
      );
      await sleep(backoffMs);
      continue;
    }

    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }

  throw new Error("Exhausted Gemini API retries");
};

// ======================================================
// MAIN RUNNER
// ======================================================
const main = async () => {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || (!args.test && !args.exam && !args.all)) {
    console.log(`
RankPe Explanation Enricher (Safe Dual-Sync: Question + TestSnapshot)

Usage:
  node scripts/enrichExplanations.js --test="Mock Test" --limit=5
  node scripts/enrichExplanations.js --test="Mock Test" --batch=5 --delay=4500
  node scripts/enrichExplanations.js --exam="Railway - ALP" --batch=5 --delay=1000
  node scripts/enrichExplanations.js --all --batch=5 --delay=600

Options:
  --test="<name>"   Match Tests by title substring (case-insensitive)
  --exam="<name>"   Match Questions by targetExam substring
  --all             Process all eligible questions in DB
  --limit=N         Max questions to process in this run (0 = no limit)
  --batch=N         Questions per Gemini API call (default: 5, max: 10)
  --delay=MS        Delay between API batches in ms (default: 4500 for Free Tier; use 500 for Paid)
  --min-len=N       Skip questions already >= N chars with Ranker's Point (default: 450)
  --model=<name>    Gemini model (default: gemini-3.5-flash-lite)
  --force           Re-enrich even already-long explanations
  --dry-run         Preview without saving to MongoDB
`);
    process.exit(0);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("ERROR: GEMINI_API_KEY missing in server/.env");
    process.exit(1);
  }
  if (!process.env.MONGODB_URI) {
    console.error("ERROR: MONGODB_URI missing in server/.env");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB.");

  // 1. Build target Question query
  const qFilter = {};

  if (args.test) {
    const matchedTests = await Test.find({
      title: { $regex: escapeRegex(args.test), $options: "i" },
    })
      .select("_id title questions")
      .lean();

    if (!matchedTests.length) {
      console.log(`No tests matched --test="${args.test}".`);
      await mongoose.disconnect();
      return;
    }

    const idSet = new Set();
    matchedTests.forEach((t) => {
      (t.questions || []).forEach((qid) => idSet.add(String(qid)));
    });
    const uniqueIds = Array.from(idSet).map((id) => new mongoose.Types.ObjectId(id));
    console.log(
      `Matched ${matchedTests.length} tests (${uniqueIds.length} unique questions) for "${args.test}".`
    );
    qFilter._id = { $in: uniqueIds };
  } else if (args.exam) {
    qFilter.targetExam = { $regex: escapeRegex(args.exam), $options: "i" };
  }

  const candidates = await Question.find(qFilter)
    .select(
      "_id subject chapter targetExam question questionHindi optionA optionB optionC optionD correctAnswer explanation explanationHindi"
    )
    .lean();

  // Resume-safe filter: skip questions already upgraded unless --force
  let toProcess = candidates.filter((q) => {
    if (args.force) return true;
    const exp = String(q.explanation || "").trim();
    const expHi = String(q.explanationHindi || "").trim();
    const alreadyUpgraded =
      exp.length >= args.minLen &&
      expHi.length >= args.minLen &&
      /ranker'?s\s*point/i.test(exp) &&
      /ranker'?s\s*point/i.test(expHi);
    return !alreadyUpgraded;
  });

  if (args.limit > 0) {
    toProcess = toProcess.slice(0, args.limit);
  }

  console.log(
    `Total candidates: ${candidates.length} | Eligible to enrich: ${toProcess.length} | Batch: ${args.batch} | Model: ${args.model}${
      args.dryRun ? " [DRY RUN]" : ""
    }`
  );

  if (!toProcess.length) {
    console.log("Nothing left to enrich. All matched questions are already upgraded!");
    await mongoose.disconnect();
    return;
  }

  const backupFile = getBackupPath();
  let updatedQuestions = 0;
  let updatedSnapshots = 0;
  let failedBatches = 0;

  for (let i = 0; i < toProcess.length; i += args.batch) {
    const batch = toProcess.slice(i, i + args.batch);
    const batchNum = Math.floor(i / args.batch) + 1;
    const totalBatches = Math.ceil(toProcess.length / args.batch);

    process.stdout.write(
      `[Batch ${batchNum}/${totalBatches}] Enriching ${batch.length} questions... `
    );

    try {
      const results = await callGeminiBatch({
        apiKey,
        model: args.model,
        batchQuestions: batch,
      });

      const byId = new Map();
      for (const item of results) {
        if (item && item.id) byId.set(String(item.id).trim(), item);
      }

      // Check if order matches strictly when lengths match (safe fallback if model typos 1 char of ObjectId)
      const canFallbackByIndex =
        results.length === batch.length &&
        batch.every((q, idx) => {
          const item = results[idx];
          if (!item || !item.id) return false;
          const itemId = String(item.id).trim();
          return itemId === String(q._id) || !byId.has(String(q._id));
        });

      let batchSaved = 0;
      for (let idx = 0; idx < batch.length; idx += 1) {
        const q = batch[idx];
        const enriched = byId.get(String(q._id)) || (canFallbackByIndex ? results[idx] : null);
        if (
          !enriched ||
          typeof enriched.explanation !== "string" ||
          !enriched.explanation.trim() ||
          typeof enriched.explanationHindi !== "string" ||
          !enriched.explanationHindi.trim()
        ) {
          continue;
        }

        const newExp = enriched.explanation.trim();
        const newExpHi = enriched.explanationHindi.trim();

        if (args.dryRun) {
          console.log(`\n--- DRY RUN SAMPLE (${q._id}) ---`);
          console.log("EN:\n" + newExp.slice(0, 500) + "...\n");
          console.log("HI:\n" + newExpHi.slice(0, 500) + "...\n");
          batchSaved += 1;
          continue;
        }

        // 1. Save backup BEFORE updating
        appendBackup(backupFile, q);

        // 2. Update ONLY explanation & explanationHindi in Question
        await Question.updateOne(
          { _id: q._id },
          { $set: { explanation: newExp, explanationHindi: newExpHi } }
        );
        updatedQuestions += 1;

        // 3. Dual-Sync into ALL TestSnapshots containing this questionId
        const snapRes = await TestSnapshot.updateMany(
          { "questions.questionId": q._id },
          {
            $set: {
              "questions.$[elem].explanation": newExp,
              "questions.$[elem].explanationHindi": newExpHi,
            },
          },
          { arrayFilters: [{ "elem.questionId": q._id }] }
        );
        updatedSnapshots += snapRes.modifiedCount || 0;
        batchSaved += 1;
      }

      console.log(`Done (${batchSaved}/${batch.length} saved).`);
    } catch (err) {
      failedBatches += 1;
      console.error(`FAILED: ${err.message}`);
    }

    if (i + args.batch < toProcess.length) {
      await sleep(args.delay);
    }
  }

  console.log("\n==========================================");
  console.log(`Finished! Updated Questions: ${updatedQuestions}`);
  console.log(`Synced TestSnapshots:        ${updatedSnapshots}`);
  console.log(`Failed Batches:              ${failedBatches}`);
  if (!args.dryRun) {
    console.log(`Backup saved to:             ${backupFile}`);
  }
  console.log("==========================================");

  await mongoose.disconnect();
};

if (require.main === module) {
  main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
}

module.exports = { sanitizeJsonString, safeParseGeminiJson };
