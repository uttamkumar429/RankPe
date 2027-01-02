// RankPe 2026 Official Exam-Wise Automatic Marking Scheme Engine (Single Source of Truth)
// Used for:
//   1. Excel bulk upload auto-fallback when marks or negativeMarks cells are blank
//   2. Dynamic Shared Chapter Test & Review marking based on the student's selected exam tab

const isTier2OrPaper2 = (ctx) =>
  /\b(tier[\s-]*2|tier[\s-]*ii|paper[\s-]*2|paper[\s-]*ii|mains|cbt[\s-]*2)\b/i.test(ctx);

const isMtsSession1Subject = (subj) =>
  /\b(math|mathematics|mathematical|quant|quantitative|numerical|arithmetic|reasoning|intelligence|problem[\s-]*solving)\b/i.test(
    subj
  );

/**
 * Resolve the 2026 official marking scheme for a given exam, subject, and optional title/stage.
 * @param {{ targetExam?: string, subject?: string, title?: string, stage?: string }} params
 * @returns {{ marks: number, negativeMarks: number, label: string, isDefault?: boolean }}
 */
function resolveExamMarkingScheme({
  targetExam = "",
  subject = "",
  title = "",
  stage = "",
} = {}) {
  const examStr = String(targetExam || "").trim();
  const titleStr = String(title || "").trim();
  const stageStr = String(stage || "").trim();
  const subjStr = String(subject || "").trim();
  const ctx = `${examStr} ${titleStr} ${stageStr}`.toLowerCase();

  // 1. Board Exams (Class 10th / Class 12th / BSEB / CBSE) — No negative marking
  if (
    /\b(class\s*10|class\s*12|10th|12th|bseb|cbse|board\s*exam|matric|inter\s*board)\b/i.test(
      ctx
    )
  ) {
    return { marks: 1, negativeMarks: 0, label: "Board Exam (+1 / 0)" };
  }

  // 2. SSC CPO 2026 Revised Pattern
  //    Paper-I: 100 Qs / 100 Marks / 60 min (4x15m) -> +1 / -0.25
  //    Paper-II: 160 Qs / 320 Marks / 120 min -> +2 / -0.50
  if (/\bcpo\b/i.test(ctx)) {
    if (isTier2OrPaper2(ctx)) {
      return { marks: 2, negativeMarks: 0.5, label: "SSC CPO Paper-II (+2 / -0.50)" };
    }
    return { marks: 1, negativeMarks: 0.25, label: "SSC CPO Paper-I (+1 / -0.25)" };
  }

  // 3. SSC CGL 2026
  //    Tier-1: +2 / -0.50 | Tier-2 Paper-I: +3 / -1 | Tier-2 Paper-II (JSO Statistics): +2 / -0.50
  if (/\bcgl\b/i.test(ctx) && !/\bbssc\b/i.test(ctx)) {
    if (isTier2OrPaper2(ctx)) {
      if (/\b(jso|statistics)\b/i.test(ctx) || /\bstatistics\b/i.test(subjStr)) {
        return { marks: 2, negativeMarks: 0.5, label: "SSC CGL Tier-2 JSO (+2 / -0.50)" };
      }
      return { marks: 3, negativeMarks: 1, label: "SSC CGL Tier-2 (+3 / -1)" };
    }
    return { marks: 2, negativeMarks: 0.5, label: "SSC CGL Tier-1 (+2 / -0.50)" };
  }

  // 4. SSC CHSL 2026
  //    Tier-1: +2 / -0.50 | Tier-2: +3 / -1
  if (/\bchsl\b/i.test(ctx)) {
    if (isTier2OrPaper2(ctx)) {
      return { marks: 3, negativeMarks: 1, label: "SSC CHSL Tier-2 (+3 / -1)" };
    }
    return { marks: 2, negativeMarks: 0.5, label: "SSC CHSL Tier-1 (+2 / -0.50)" };
  }

  // 5. SSC MTS & Havaldar 2026
  //    Session-I (Maths & Reasoning): +3 / 0 (No negative marking)
  //    Session-II (General Awareness & English): +3 / -1
  if (/\bmts\b|havaldar/i.test(ctx)) {
    const explicitSession2 = /\b(session[\s-]*2|session[\s-]*ii)\b/i.test(ctx);
    const explicitSession1 = /\b(session[\s-]*1|session[\s-]*i)\b/i.test(ctx);
    if (!explicitSession2 && (explicitSession1 || isMtsSession1Subject(subjStr))) {
      return { marks: 3, negativeMarks: 0, label: "SSC MTS Session-I (+3 / 0)" };
    }
    return { marks: 3, negativeMarks: 1, label: "SSC MTS Session-II (+3 / -1)" };
  }

  // 6. SSC GD Constable 2026 -> +2 / -0.25
  if (/\bssc[\s-]*gd\b|\bgd\s*constable\b|^gd$/i.test(ctx)) {
    return { marks: 2, negativeMarks: 0.25, label: "SSC GD (+2 / -0.25)" };
  }

  // 7. SSC Selection Post 2026 -> +2 / -0.50
  if (/selection[\s_-]*post/i.test(ctx)) {
    return { marks: 2, negativeMarks: 0.5, label: "SSC Selection Post (+2 / -0.50)" };
  }

  // 8. SSC Stenographer 2026 -> +1 / -0.25
  if (/\bsteno/i.test(ctx)) {
    return { marks: 1, negativeMarks: 0.25, label: "SSC Steno (+1 / -0.25)" };
  }

  // 9. SSC JE 2026 -> Paper-I: +1 / -0.25 | Paper-II: +3 / -1
  if (/\bssc[\s_-]*je\b/i.test(ctx)) {
    if (isTier2OrPaper2(ctx)) {
      return { marks: 3, negativeMarks: 1, label: "SSC JE Paper-II (+3 / -1)" };
    }
    return { marks: 1, negativeMarks: 0.25, label: "SSC JE Paper-I (+1 / -0.25)" };
  }

  // 10. Railway RRB Exams 2026 (NTPC, Group D, ALP, Technician, RPF Constable/SI, Station Master, RRB JE)
  //     Standard CBT: +1 / -0.33 (1/3rd negative) | CBAT Aptitude: +1 / 0
  if (
    /\b(railway|rrb|rrc|ntpc|group[\s_-]*d|alp|technician|tech\s*gr|rpf|station[\s_-]*master)\b/i.test(
      ctx
    )
  ) {
    if (/\b(cbat|psycho)\b/i.test(ctx)) {
      return { marks: 1, negativeMarks: 0, label: "Railway CBAT (+1 / 0)" };
    }
    return { marks: 1, negativeMarks: 0.33, label: "Railway CBT (+1 / -0.33)" };
  }

  // 11. Banking (IBPS / SBI / RBI) -> +1 / -0.25
  if (/\b(banking|ibps|sbi|rbi)\b/i.test(ctx)) {
    return { marks: 1, negativeMarks: 0.25, label: "Banking (+1 / -0.25)" };
  }

  // 12. Bihar Daroga (BPSSC SI) -> +2 / -0.20
  if (/\b(bihar[\s_-]*daroga|bpssc|daroga)\b/i.test(ctx)) {
    return { marks: 2, negativeMarks: 0.2, label: "Bihar Daroga (+2 / -0.20)" };
  }

  // 13. BSSC (Inter Level / CGL) -> +4 / -1
  if (/\bbssc\b/i.test(ctx)) {
    return { marks: 4, negativeMarks: 1, label: "BSSC (+4 / -1)" };
  }

  // 14. Bihar Police Constable / Bihar Civil Court -> +1 / 0
  if (/\b(bihar[\s_-]*police|civil[\s_-]*court)\b/i.test(ctx)) {
    return { marks: 1, negativeMarks: 0, label: "Bihar Police (+1 / 0)" };
  }

  // 15. Generic SSC fallback
  if (/\bssc\b/i.test(ctx)) {
    return { marks: 2, negativeMarks: 0.5, label: "SSC Standard (+2 / -0.50)" };
  }

  return { marks: 1, negativeMarks: 0, label: "Default (+1 / 0)", isDefault: true };
}

/**
 * Use explicit Excel values when provided; auto-fill blank/missing values from 2026 official scheme.
 */
function resolveMarkingWithFallback({
  rawMarks,
  rawNegative,
  targetExam = "",
  subject = "",
  title = "",
  stage = "",
} = {}) {
  const scheme = resolveExamMarkingScheme({ targetExam, subject, title, stage });

  const marksText = String(rawMarks ?? "").trim();
  const negText = String(rawNegative ?? "").trim();

  const parsedMarks = marksText !== "" ? Number(marksText) : NaN;
  const parsedNeg = negText !== "" ? Number(negText) : NaN;

  const marks =
    marksText !== "" && Number.isFinite(parsedMarks) ? parsedMarks : scheme.marks;
  const negativeMarks =
    negText !== "" && Number.isFinite(parsedNeg) ? parsedNeg : scheme.negativeMarks;

  return { marks, negativeMarks, scheme };
}

module.exports = {
  resolveExamMarkingScheme,
  resolveMarkingWithFallback,
};
