// Single Source of Truth: Canonical exam name normalization & alias matching for RankPe
// Strictly uses word-boundary patterns to prevent cross-exam contamination
// (e.g., "Signal" in "RRB Technician Grade-I (Signal)" NEVER matches "SI" / "Bihar Police SI",
//  and "BSSC Inter" NEVER matches "Class 12th (Board Exam)").

const escapeRegex = (value = "") =>
  String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Order matters: more specific / multi-word exam categories are checked first.
const EXAM_ALIAS_RULES = [
  // ================= RAILWAY EXAMS =================
  {
    canonical: "Railway - NTPC",
    patterns: [
      /^railway\s*[-–—]?\s*ntpc/i,
      /^rrb\s*[-–—]?\s*ntpc/i,
      /^ntpc(\s*\(.*\))?$/i,
      /\b(?:rrb|railway)\b.*\bntpc\b/i,
    ],
  },
  {
    canonical: "Railway - Group D",
    patterns: [
      /^railway\s*[-–—]?\s*group\s*[-–—]?\s*d/i,
      /^rr[bc]\s*[-–—]?\s*group\s*[-–—]?\s*d/i,
      /^group\s*[-–—]?\s*d(\s*\(.*\))?$/i,
      /\b(?:rrb|rrc|railway)\b.*\bgroup\s*[-–—]?\s*d\b/i,
    ],
  },
  {
    canonical: "Railway - ALP & Technician",
    patterns: [
      /^railway\s*[-–—]?\s*alp/i,
      /^rrb\s*[-–—]?\s*alp/i,
      /^alp\s*(&|and)?\s*tech/i,
      /^railway\s*[-–—]?\s*technician/i,
      /^rrb\s*[-–—]?\s*technician/i,
      /\b(?:rrb|railway)\b.*\b(?:alp|technician)\b/i,
      /^technician\s*grade\s*[-–—]?\s*(?:1|i|3|iii)\b/i,
    ],
  },
  {
    canonical: "Railway - RPF (Constable / SI)",
    patterns: [
      /^railway\s*[-–—]?\s*rpf/i,
      /^rrb\s*[-–—]?\s*rpf/i,
      /^rpf\b/i,
      /\brpf\s*(?:constable|si|sub\s*inspector)?\b/i,
    ],
  },
  {
    canonical: "Railway - JE",
    patterns: [
      /^railway\s*[-–—]?\s*je\b/i,
      /^rrb\s*[-–—]?\s*je\b/i,
    ],
  },
  {
    canonical: "Railway - Station Master",
    patterns: [
      /^railway\s*[-–—]?\s*station\s*master/i,
      /^rrb\s*[-–—]?\s*station\s*master/i,
    ],
  },

  // ================= SSC EXAMS =================
  {
    canonical: "SSC - CGL",
    patterns: [/^ssc\s*[-–—]?\s*cgl\b/i],
  },
  {
    canonical: "SSC - CHSL",
    patterns: [/^ssc\s*[-–—]?\s*chsl\b/i],
  },
  {
    canonical: "SSC - MTS",
    patterns: [/^ssc\s*[-–—]?\s*mts\b/i],
  },
  {
    canonical: "SSC - GD",
    patterns: [/^ssc\s*[-–—]?\s*gd\b/i],
  },
  {
    canonical: "SSC - CPO",
    patterns: [/^ssc\s*[-–—]?\s*cpo\b/i],
  },
  {
    canonical: "SSC - Steno",
    patterns: [/^ssc\s*[-–—]?\s*steno/i],
  },
  {
    canonical: "SSC - Selection Post",
    patterns: [/^ssc\s*[-–—]?\s*selection\s*post/i],
  },
  {
    canonical: "SSC - JE",
    patterns: [/^ssc\s*[-–—]?\s*je\b/i],
  },

  // ================= BIHAR EXAMS =================
  // Checked BEFORE Board Exams so "BSSC Inter" never matches "Inter / Class 12th"
  {
    canonical: "Bihar SSC (BSSC Inter / CGL)",
    patterns: [
      /^bihar\s*ssc/i,
      /^bssc\b/i,
      /\bbssc\b/i,
    ],
  },
  {
    canonical: "BPSC (CCE / TRE)",
    patterns: [/^bpsc\b/i],
  },
  {
    canonical: "Bihar Daroga (BPSSC SI)",
    patterns: [
      /^bihar\s*daroga/i,
      /^bihar\s*police\s*si\b/i,
      /^bihar\s*si\b/i,
      /^bpssc\s*si\b/i,
      /\bdaroga\b/i,
    ],
  },
  {
    canonical: "Bihar Police (Constable)",
    patterns: [
      /^bihar\s*police(?!\s*si\b)/i,
      /^csbc\s*(?:constable|police)/i,
    ],
  },
  {
    canonical: "Bihar Civil Court",
    patterns: [/^bihar\s*civil\s*court/i, /^civil\s*court\b/i],
  },
  {
    canonical: "Bihar Beltron / DEO",
    patterns: [/^bihar\s*beltron/i, /^beltron\b/i],
  },
  {
    canonical: "Bihar Excise Constable / Forester",
    patterns: [/^bihar\s*excise/i, /^excise\s*(?:constable|si|forester)/i],
  },
  {
    canonical: "Bihar D.El.Ed / B.Ed",
    patterns: [/^bihar\s*d\.?el\.?ed/i, /^d\.?el\.?ed\b/i],
  },
  {
    canonical: "Teaching (CTET / Bihar STET / TET)",
    patterns: [/^teaching\b/i, /^ctet\b/i, /^bihar\s*stet/i, /^stet\b/i],
  },

  // ================= BOARD / SCHOOL EXAMS =================
  {
    canonical: "Class 10th (Board Exam)",
    patterns: [
      /^class\s*10(?:th)?(?:\s*\(.*\))?$/i,
      /^(?:bseb|bihar\s*board|cbse)\s*class\s*10(?:th)?/i,
      /^10(?:th)?\s*board/i,
      /^matric\b/i,
    ],
  },
  {
    canonical: "Class 12th (Board Exam)",
    patterns: [
      /^class\s*12(?:th)?(?:\s*\(.*\))?$/i,
      /^(?:bseb|bihar\s*board|cbse)\s*class\s*12(?:th)?/i,
      /^12(?:th)?\s*board/i,
      /^intermediate\b/i,
    ],
  },

  // ================= UPSC / DEFENCE / BANKING / ENTRANCE =================
  {
    canonical: "UPSC (CSE / CDS / CAPF)",
    patterns: [/^upsc\b/i],
  },
  {
    canonical: "Defence (Army / Agniveer / NDA / CDS)",
    patterns: [/^defence\b/i, /^agniveer\b/i, /^nda\b/i],
  },
  {
    canonical: "State Police Exam",
    patterns: [/^state\s*police/i],
  },
  {
    canonical: "Banking (IBPS / SBI / RBI)",
    patterns: [/^banking\b/i, /^ibps\b/i, /^sbi\s*(?:po|clerk)\b/i, /^rbi\b/i],
  },
  {
    canonical: "JEE",
    patterns: [/^jee\b/i],
  },
  {
    canonical: "NEET",
    patterns: [/^neet\b/i],
  },
  {
    canonical: "CUET",
    patterns: [/^cuet\b/i],
  },
];

const normalizeTargetExam = (rawValue = "") => {
  const cleaned = String(rawValue || "").trim();
  if (!cleaned) return "";

  for (const rule of EXAM_ALIAS_RULES) {
    if (rule.canonical.toLowerCase() === cleaned.toLowerCase()) {
      return rule.canonical;
    }
    if (rule.patterns.some((re) => re.test(cleaned))) {
      return rule.canonical;
    }
  }

  return cleaned;
};

// Returns a MongoDB match filter for `targetExam` that matches BOTH the exact preferredExam
// and any legacy/variant alias strings already stored in MongoDB
const buildTargetExamFilter = (preferredExam = "") => {
  const cleaned = String(preferredExam || "").trim();
  if (!cleaned) return "";

  const canonical = normalizeTargetExam(cleaned);
  const exactRegex = new RegExp(`^${escapeRegex(cleaned)}$`, "i");

  const rule = EXAM_ALIAS_RULES.find(
    (r) => r.canonical.toLowerCase() === canonical.toLowerCase()
  );

  if (!rule) {
    return exactRegex;
  }

  const canonicalRegex = new RegExp(`^${escapeRegex(rule.canonical)}$`, "i");
  return { $in: [exactRegex, canonicalRegex, ...rule.patterns] };
};

module.exports = {
  EXAM_ALIAS_RULES,
  normalizeTargetExam,
  buildTargetExamFilter,
};
