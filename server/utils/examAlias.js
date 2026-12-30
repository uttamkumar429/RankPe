// Canonical exam name normalization & alias matching for RankPe

const escapeRegex = (value = "") =>
  String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Exams that share `SSC - Common` chapter-wise banks (STRICTLY excludes SSC - GD)
const SSC_COMMON_SHARED_EXAMS = new Set([
  "SSC - CGL",
  "SSC - CHSL",
  "SSC - MTS",
  "SSC - CPO",
  "SSC - Steno",
  "SSC - Selection Post",
]);

const SSC_COMMON_PATTERNS = [
  /^ssc\s*[-–—]?\s*common\b/i,
  /^ssc\s+cgl\s*[,&/]\s*chsl\b/i,
  /^ssc\s+all\s*[-–—]?\s*non\s*[-–—]?\s*gd\b/i,
];

// Each entry maps a canonical EXAM_PREFERENCES string to regex patterns that should normalize to it
const EXAM_ALIAS_RULES = [
  // MUST stay ABOVE individual SSC exam rules so combined names like
  // "SSC CGL, CHSL & MTS" or "SSC CGL & CHSL" save as "SSC - Common"
  {
    canonical: "SSC - Common",
    patterns: SSC_COMMON_PATTERNS,
  },
  {
    canonical: "Railway - NTPC",
    patterns: [
      /^railway\s*[-–—]?\s*ntpc/i,
      /^rrb\s*[-–—]?\s*ntpc/i,
      /^ntpc(\s*\(.*\))?$/i,
    ],
  },
  {
    canonical: "Railway - Group D",
    patterns: [
      /^railway\s*[-–—]?\s*group\s*d/i,
      /^rr[bc]\s*[-–—]?\s*group\s*d/i,
      /^group\s*d(\s*\(.*\))?$/i,
    ],
  },
  {
    canonical: "Railway - ALP & Technician",
    patterns: [
      /^railway\s*[-–—]?\s*alp/i,
      /^rrb\s*[-–—]?\s*alp/i,
      /^alp\s*(&|and)?\s*tech/i,
    ],
  },
  {
    canonical: "Railway - RPF (Constable / SI)",
    patterns: [
      /^railway\s*[-–—]?\s*rpf/i,
      /^rrb\s*[-–—]?\s*rpf/i,
      /^rpf\b/i,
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
    canonical: "Class 10th (Board Exam)",
    patterns: [
      /^class\s*10(th)?(\s*\(.*\))?$/i,
      /^(bseb|bihar\s*board)\s*class\s*10(th)?/i,
      /^10(th)?\s*board/i,
    ],
  },
  {
    canonical: "Class 12th (Board Exam)",
    patterns: [
      /^class\s*12(th)?(\s*\(.*\))?$/i,
      /^(bseb|bihar\s*board)\s*class\s*12(th)?/i,
      /^12(th)?\s*board/i,
    ],
  },
  {
    canonical: "Bihar Daroga (BPSSC SI)",
    patterns: [
      /^bihar\s*(daroga|si)\b/i,
      /^bpssc\s*si\b/i,
    ],
  },
  {
    canonical: "Bihar Police (Constable)",
    patterns: [
      /^bihar\s*police/i,
      /^csbc\s*(constable|police)/i,
    ],
  },
  {
    canonical: "BPSC (CCE / TRE)",
    patterns: [/^bpsc\b/i],
  },
  {
    canonical: "Bihar SSC (BSSC Inter / CGL)",
    patterns: [
      /^bihar\s*ssc/i,
      /^bssc\b/i,
    ],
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
// and any legacy/variant alias strings already stored in MongoDB.
// For non-GD SSC exams, also includes `SSC - Common` shared chapter-wise questions.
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
  const patterns = [exactRegex, canonicalRegex, ...rule.patterns];

  if (SSC_COMMON_SHARED_EXAMS.has(rule.canonical)) {
    const commonExact = /^ssc\s*[-–—]?\s*common$/i;
    patterns.push(commonExact, ...SSC_COMMON_PATTERNS);
  }

  return { $in: patterns };
};

module.exports = {
  EXAM_ALIAS_RULES,
  SSC_COMMON_SHARED_EXAMS,
  normalizeTargetExam,
  buildTargetExamFilter,
};
