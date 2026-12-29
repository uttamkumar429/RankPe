// Canonical exam name normalization, alias matching, and Multi-Exam Hub grouping for RankPe

const escapeRegex = (value = "") =>
  String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Each entry maps a canonical EXAM_PREFERENCES string to regex patterns that should normalize to it
const EXAM_ALIAS_RULES = [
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
    canonical: "Railway - Technician Grade I Signal",
    patterns: [
      /^railway\s*[-–—]?\s*tech(nician)?.*?(gr(ade)?\.?\s*(1|i)\b|signal)/i,
      /^rrb\s*[-–—]?\s*tech(nician)?.*?(gr(ade)?\.?\s*(1|i)\b|signal)/i,
      /^tech(nician)?\s*[-–—]?\s*(gr(ade)?\.?\s*(1|i)\b|signal)/i,
    ],
  },
  {
    canonical: "Railway - Technician Grade III",
    patterns: [
      /^railway\s*[-–—]?\s*tech(nician)?.*?gr(ade)?\.?\s*(3|iii)\b/i,
      /^rrb\s*[-–—]?\s*tech(nician)?.*?gr(ade)?\.?\s*(3|iii)\b/i,
      /^tech(nician)?\s*[-–—]?\s*gr(ade)?\.?\s*(3|iii)\b/i,
    ],
  },
  {
    canonical: "Railway - ALP",
    patterns: [
      /^railway\s*[-–—]?\s*alp(\s*(cbt|exam).*)?$/i,
      /^rrb\s*[-–—]?\s*alp(\s*(cbt|exam).*)?$/i,
      /^alp(\s*(cbt|exam).*)?$/i,
    ],
  },
  {
    canonical: "Railway - ALP & Technician",
    patterns: [
      /^railway\s*[-–—]?\s*alp\s*(&|and|\/)\s*tech/i,
      /^rrb\s*[-–—]?\s*alp\s*(&|and|\/)\s*tech/i,
      /^alp\s*(&|and|\/)\s*tech/i,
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
    canonical: "Railway - Station Master",
    patterns: [
      /^railway\s*[-–—]?\s*station\s*master/i,
      /^rrb\s*[-–—]?\s*station\s*master/i,
      /^station\s*master\b/i,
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
    canonical: "SSC - JE",
    patterns: [/^ssc\s*[-–—]?\s*je\b/i],
  },
  {
    canonical: "Banking (IBPS / SBI / RBI)",
    patterns: [
      /^banking\b/i,
      /^ibps\b/i,
      /^sbi\s*(po|clerk|so|exam)/i,
      /^rbi\s*(grade|assistant|exam)/i,
    ],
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
  {
    canonical: "Bihar Civil Court",
    patterns: [/^bihar\s*civil\s*court/i],
  },
  {
    canonical: "Bihar Beltron / DEO",
    patterns: [/^bihar\s*beltron/i, /^beltron\b/i],
  },
  {
    canonical: "Bihar Excise Constable / Forester",
    patterns: [/^bihar\s*excise/i],
  },
];

// Multi-Exam Category Hubs:
// Selecting a hub OR any legacy sub-exam inside a hub unlocks all exams in that family.
// NOTE: BPSC (CCE / TRE), Class 10th, and Class 12th are intentionally standalone.
const EXAM_CATEGORY_GROUPS = [
  {
    hub: "SSC Exams",
    hubPatterns: [/^ssc\s*exams?$/i, /^all\s*ssc$/i],
    members: [
      "SSC - CGL",
      "SSC - CHSL",
      "SSC - MTS",
      "SSC - GD",
      "SSC - CPO",
      "SSC - Steno",
      "SSC - Selection Post",
      "SSC - JE",
    ],
    extraPatterns: [/^ssc\b/i],
  },
  {
    hub: "Railway Exams",
    hubPatterns: [/^railway\s*exams?$/i, /^rrb\s*exams?$/i, /^all\s*railway$/i],
    members: [
      "Railway - NTPC",
      "Railway - Group D",
      "Railway - ALP",
      "Railway - Technician Grade I Signal",
      "Railway - Technician Grade III",
      "Railway - ALP & Technician",
      "Railway - RPF (Constable / SI)",
      "Railway - Station Master",
      "Railway - JE",
    ],
    extraPatterns: [/^railway\b/i, /^rr[bc]\b/i, /^tech(nician)?\b/i, /^alp\b/i],
  },
  {
    hub: "Banking Exams",
    hubPatterns: [/^banking\s*exams?$/i, /^banking\s*\(ibps\s*\/\s*sbi\s*\/\s*rbi\)$/i],
    members: ["Banking (IBPS / SBI / RBI)"],
    extraPatterns: [/^banking\b/i, /^ibps\b/i, /^sbi\b/i, /^rbi\b/i],
  },
  {
    hub: "Bihar Police & BSSC",
    hubPatterns: [/^bihar\s*police\s*&\s*bssc$/i, /^bihar\s*police\s*and\s*bssc$/i],
    members: [
      "Bihar Daroga (BPSSC SI)",
      "Bihar Police (Constable)",
      "Bihar SSC (BSSC Inter / CGL)",
      "Bihar Civil Court",
      "Bihar Beltron / DEO",
      "Bihar Excise Constable / Forester",
    ],
    extraPatterns: [
      /^bihar\s*(police|daroga|si|ssc|civil\s*court|beltron|excise)/i,
      /^bssc\b/i,
      /^bpssc\b/i,
      /^csbc\b/i,
    ],
  },
];

// Detect multi-exam tags like "SSC CGL & CHSL" or "Railway NTPC & Group D"
// so normalizeTargetExam preserves all mentioned sub-exams instead of collapsing to the first one.
const MULTI_EXAM_TOKEN_PATTERNS = [
  /\bcgl\b/i,
  /\bchsl\b/i,
  /\bmts\b/i,
  /\bgd\b/i,
  /\bcpo\b/i,
  /\bsteno/i,
  /selection\s*post/i,
  /\bntpc\b/i,
  /group\s*d/i,
  /\balp\b/i,
  /\btech(nician)?\b/i,
  /\brpf\b/i,
  /station\s*master/i,
];

const isMultiExamCombinedTag = (value = "") => {
  const s = String(value || "").trim();
  if (!/[&,/\+]|\band\b/i.test(s)) return false;
  let hits = 0;
  for (const re of MULTI_EXAM_TOKEN_PATTERNS) {
    if (re.test(s)) hits += 1;
    if (hits >= 2) return true;
  }
  return false;
};

const normalizeTargetExam = (rawValue = "") => {
  const cleaned = String(rawValue || "").trim();
  if (!cleaned) return "";

  if (isMultiExamCombinedTag(cleaned)) {
    return cleaned;
  }

  for (const group of EXAM_CATEGORY_GROUPS) {
    if (
      group.hub.toLowerCase() === cleaned.toLowerCase() ||
      group.hubPatterns.some((re) => re.test(cleaned))
    ) {
      return group.hub;
    }
  }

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

const getExamCategoryGroup = (preferredExam = "") => {
  const cleaned = String(preferredExam || "").trim();
  if (!cleaned) return null;

  const canonical = normalizeTargetExam(cleaned);
  const low = canonical.toLowerCase();

  for (const group of EXAM_CATEGORY_GROUPS) {
    if (group.hub.toLowerCase() === low) return group;
    if (group.members.some((m) => m.toLowerCase() === low)) return group;
    if (group.hubPatterns.some((re) => re.test(cleaned))) return group;
  }

  return null;
};

const collectPatternsForValue = (preferredExam = "") => {
  const cleaned = String(preferredExam || "").trim();
  if (!cleaned) return [];

  const group = getExamCategoryGroup(cleaned);
  if (group) {
    const patterns = [
      new RegExp(`^${escapeRegex(group.hub)}$`, "i"),
      new RegExp(`^${escapeRegex(cleaned)}$`, "i"),
      ...group.hubPatterns,
      ...(group.extraPatterns || []),
    ];

    for (const member of group.members) {
      patterns.push(new RegExp(`^${escapeRegex(member)}$`, "i"));
      const rule = EXAM_ALIAS_RULES.find(
        (r) => r.canonical.toLowerCase() === member.toLowerCase()
      );
      if (rule) {
        patterns.push(...rule.patterns);
      }
    }

    return patterns;
  }

  const canonical = normalizeTargetExam(cleaned);
  const exactRegex = new RegExp(`^${escapeRegex(cleaned)}$`, "i");
  const rule = EXAM_ALIAS_RULES.find(
    (r) => r.canonical.toLowerCase() === canonical.toLowerCase()
  );

  if (!rule) {
    return [exactRegex];
  }

  const canonicalRegex = new RegExp(`^${escapeRegex(rule.canonical)}$`, "i");
  return [exactRegex, canonicalRegex, ...rule.patterns];
};

// Returns a MongoDB match filter for `targetExam` / `examCategory` that supports:
// 1. Multi-Exam Hubs (e.g. "SSC Exams" or legacy "SSC - CGL" -> matches all SSC exams)
// 2. Standalone goals (e.g. "BPSC (CCE / TRE)", "Class 10th (Board Exam)")
// 3. Legacy/variant alias strings already stored in MongoDB
const buildTargetExamFilter = (preferredExam = "") => {
  const patterns = collectPatternsForValue(preferredExam);
  if (patterns.length === 0) return "";
  if (patterns.length === 1) return patterns[0];
  return { $in: patterns };
};

// In-memory matcher using the exact same hub & alias logic
const matchesExamPreference = (preferredExam = "", candidateExam = "") => {
  const pref = String(preferredExam || "").trim();
  const cand = String(candidateExam || "").trim();
  if (!pref || !cand) return false;
  if (pref.toLowerCase() === cand.toLowerCase()) return true;

  const patterns = collectPatternsForValue(pref);
  return patterns.some((re) => re.test(cand));
};

module.exports = {
  EXAM_ALIAS_RULES,
  EXAM_CATEGORY_GROUPS,
  normalizeTargetExam,
  getExamCategoryGroup,
  buildTargetExamFilter,
  matchesExamPreference,
};
