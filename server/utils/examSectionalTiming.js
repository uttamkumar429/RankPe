// RankPe 2026 Automatic Sectional Timing Engine (Single Source of Truth)
// Automatically resolves official 2026 sectional timers for SSC CGL, CHSL, CPO, MTS & Banking
// when a TestSnapshot does not already carry explicit sections in MongoDB.

const isTier2OrPaper2 = (ctx) =>
  /\b(tier[\s-]*2|tier[\s-]*ii|paper[\s-]*2|paper[\s-]*ii|mains)\b/i.test(ctx);

const isMtsSession1Subject = (subj = "") =>
  /\b(math|mathematics|mathematical|quant|quantitative|numerical|arithmetic|reasoning|intelligence|problem[\s-]*solving)\b/i.test(
    String(subj)
  );

function classifySectionalExam(snapshot = {}) {
  const ctx = `${snapshot.targetExam || ""} ${snapshot.title || ""}`.toLowerCase();
  const qCount = Array.isArray(snapshot.questions) ? snapshot.questions.length : 0;

  // Exclude non-sectional exams explicitly
  if (
    /\b(railway|rrb|rrc|ntpc|group[\s-]*d|alp|technician|rpf|station[\s-]*master|class\s*10|class\s*12|10th|12th|bseb|cbse|board|bihar|bssc|ssc[\s-]*gd|steno|selection\s*post|ssc[\s-]*je)\b/i.test(
      ctx
    )
  ) {
    return null;
  }

  // SSC CPO 2026 Revised
  if (/\bcpo\b/i.test(ctx)) {
    if (isTier2OrPaper2(ctx) || qCount >= 140) {
      return { kind: "CPO_PAPER_2", fallback: [20, 20, 20, 60] };
    }
    return { kind: "SSC_TIER_1", fallback: [15, 15, 15, 15] };
  }

  // SSC CGL / SSC CHSL 2026
  if (/\b(cgl|chsl)\b/i.test(ctx)) {
    if (isTier2OrPaper2(ctx) || qCount >= 120) {
      return { kind: "SSC_TIER_2", fallback: [30, 30, 40, 20, 15] };
    }
    return { kind: "SSC_TIER_1", fallback: [15, 15, 15, 15] };
  }

  // SSC MTS 2026 (Session-I: 45m Maths+Reasoning, Session-II: 45m GA+English)
  if (/\bmts\b|havaldar/i.test(ctx)) {
    return { kind: "SSC_MTS", fallback: [45, 45] };
  }

  // Banking (IBPS / SBI / RBI)
  if (/\b(banking|ibps|sbi|rbi)\b/i.test(ctx)) {
    return { kind: "BANKING", fallback: [20, 20, 20, 20] };
  }

  return null;
}

function pickDuration(kind, subjectLabel, idx, fallback) {
  const s = String(subjectLabel || "").toLowerCase();
  if (kind === "CPO_PAPER_2") {
    return s.includes("english") ? 60 : 20;
  }
  if (kind === "SSC_TIER_2") {
    if (s.includes("computer")) return 15;
    if (s.includes("english")) return 40;
    if (s.includes("awareness") || s.includes("gk") || s.includes("general knowledge")) return 20;
    if (s.includes("math") || s.includes("quant")) return 30;
    if (s.includes("reason") || s.includes("intelligence")) return 30;
    return fallback[idx] ?? 25;
  }
  if (kind === "SSC_MTS") {
    return 45;
  }
  if (kind === "BANKING") {
    return 20;
  }
  return fallback[idx] ?? 15;
}

/**
 * Build contiguous sections from snapshot.questions WITHOUT reordering any question.
 * Returns null if questions are interleaved/shuffled across subjects (>6 runs) or only 1 section.
 */
function buildContiguousSections(questions = [], cls) {
  if (!Array.isArray(questions) || questions.length < 10) return null;

  const runs = [];
  for (let i = 0; i < questions.length; i++) {
    const rawSubj = String(questions[i]?.subject || "General").trim() || "General";
    const groupLabel =
      cls.kind === "SSC_MTS"
        ? isMtsSession1Subject(rawSubj)
          ? "Session-I (Maths & Reasoning)"
          : "Session-II (GA & English)"
        : rawSubj;
    const key = groupLabel.toLowerCase();

    const last = runs[runs.length - 1];
    if (last && last.key === key) {
      last.endIndex = i;
      last.questionCount += 1;
    } else {
      runs.push({
        key,
        name: groupLabel,
        subject: groupLabel,
        startIndex: i,
        endIndex: i,
        questionCount: 1,
      });
    }
  }

  // Must have between 2 and 6 contiguous subject blocks (guards against shuffled/mixed quizzes)
  if (runs.length < 2 || runs.length > 6) return null;

  return runs.map((r, idx) => ({
    name: r.name,
    subject: r.subject,
    startIndex: r.startIndex,
    endIndex: r.endIndex,
    questionCount: r.questionCount,
    durationMinutes: pickDuration(cls.kind, r.subject, idx, cls.fallback),
  }));
}

/**
 * Resolve effective sectional timing for a TestSnapshot.
 * Prefers explicit DB sections if present; otherwise auto-detects 2026 official sectional timing.
 */
function resolveSnapshotSectionalTiming(snapshot = {}) {
  const dbSections = Array.isArray(snapshot?.sections) ? snapshot.sections : [];
  if (Boolean(snapshot?.sectionalTiming) && dbSections.length > 1) {
    return { sectionalTiming: true, sections: dbSections };
  }

  const cls = classifySectionalExam(snapshot);
  if (!cls) {
    return { sectionalTiming: false, sections: [] };
  }

  const autoSections = buildContiguousSections(snapshot?.questions || [], cls);
  if (!autoSections || autoSections.length < 2) {
    return { sectionalTiming: false, sections: [] };
  }

  return { sectionalTiming: true, sections: autoSections };
}

module.exports = {
  resolveSnapshotSectionalTiming,
};
