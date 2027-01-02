export const EXAM_PREFERENCE_GROUPS = [
  {
    label: "All-in-One Exam Hubs (Recommended)",
    options: [
      "SSC Exams",
      "Railway Exams",
      "Banking Exams",
      "Bihar Police & BSSC",
    ],
  },
  {
    label: "SSC Exams (Individual)",
    options: [
      "SSC - CGL",
      "SSC - CHSL",
      "SSC - MTS",
      "SSC - GD",
      "SSC - CPO",
      "SSC - Steno",
      "SSC - Selection Post",
      "SSC - JE",
    ],
  },
  {
    label: "Railway Exams (Individual)",
    options: [
      "Railway - NTPC",
      "Railway - Group D",
      "Railway - ALP",
      "Railway - Technician Grade I Signal",
      "Railway - Technician Grade III",
      "Railway - RPF (Constable / SI)",
      "Railway - JE",
      "Railway - Station Master",
    ],
  },
  {
    label: "Bihar Exams (BPSC, Police, Daroga, BSSC & More)",
    options: [
      "BPSC (CCE / TRE)",
      "Bihar Daroga (BPSSC SI)",
      "Bihar Police (Constable)",
      "Bihar SSC (BSSC Inter / CGL)",
      "Bihar Civil Court",
      "Bihar Beltron / DEO",
      "Bihar Excise Constable / Forester",
      "Bihar D.El.Ed / B.Ed",
      "Teaching (CTET / Bihar STET / TET)",
    ],
  },
  {
    label: "Board / School Exams",
    options: [
      "Class 10th (Board Exam)",
      "Class 12th (Board Exam)",
    ],
  },
  {
    label: "UPSC, Defence & Banking",
    options: [
      "UPSC (CSE / CDS / CAPF)",
      "Defence (Army / Agniveer / NDA / CDS)",
      "State Police Exam",
      "Banking (IBPS / SBI / RBI)",
    ],
  },
  {
    label: "Entrance Exams",
    options: [
      "JEE",
      "NEET",
      "CUET",
    ],
  },
];

export const EXAM_PREFERENCES = EXAM_PREFERENCE_GROUPS.flatMap(
  (group) => group.options
);

// 1-Click Topbar Goal Switcher options (BPSC & Boards remain strictly separate)
export const GOAL_HUB_OPTIONS = [
  {
    value: "SSC Exams",
    label: "SSC Exams",
    shortLabel: "SSC Exams",
    subtitle: "CGL • CHSL • MTS • GD • CPO • Steno",
    badge: "Hub",
  },
  {
    value: "Railway Exams",
    label: "Railway Exams",
    shortLabel: "Railway Exams",
    subtitle: "NTPC • Group D • ALP • Tech Gr. I & III • RPF • JE",
    badge: "Hub",
  },
  {
    value: "Banking Exams",
    label: "Banking Exams",
    shortLabel: "Banking Exams",
    subtitle: "IBPS • SBI • RBI",
    badge: "Hub",
  },
  {
    value: "Bihar Police & BSSC",
    label: "Bihar Police & BSSC",
    shortLabel: "Bihar Police & BSSC",
    subtitle: "Constable • Daroga • BSSC • Civil Court",
    badge: "Hub",
  },
  {
    value: "BPSC (CCE / TRE)",
    label: "BPSC (CCE / TRE)",
    shortLabel: "BPSC",
    subtitle: "BPSC CCE • TRE (Separate Syllabus)",
    badge: "State PCS",
  },
  {
    value: "Class 10th (Board Exam)",
    label: "Class 10th (Board Exam)",
    shortLabel: "Class 10th",
    subtitle: "BSEB Matric Board Exam",
    badge: "Board",
  },
  {
    value: "Class 12th (Board Exam)",
    label: "Class 12th (Board Exam)",
    shortLabel: "Class 12th",
    subtitle: "BSEB Inter (Science / Arts / Com)",
    badge: "Board",
  },
];

export const SUB_EXAM_HUBS = {
  "SSC Exams": {
    hubLabel: "SSC Exams",
    allLabel: "All SSC",
    pills: [
      { id: "CGL", label: "CGL", patterns: [/\bcgl\b/i] },
      { id: "CHSL", label: "CHSL", patterns: [/\bchsl\b/i] },
      { id: "MTS", label: "MTS", patterns: [/\bmts\b/i] },
      { id: "GD", label: "GD", patterns: [/\bgd\b/i] },
      { id: "CPO", label: "CPO", patterns: [/\bcpo\b/i] },
      { id: "STENO", label: "Steno", patterns: [/\bsteno/i] },
      { id: "SELECTION_POST", label: "Selection Post", patterns: [/selection\s*post/i] },
      { id: "SSC_JE", label: "SSC JE", patterns: [/\bssc\s*[-–]?\s*je\b/i] },
    ],
  },
  "Railway Exams": {
    hubLabel: "Railway Exams",
    allLabel: "All Railway",
    pills: [
      { id: "NTPC", label: "NTPC", patterns: [/\bntpc\b/i] },
      { id: "GROUP_D", label: "Group D", patterns: [/group\s*d/i] },
      {
        id: "ALP",
        label: "ALP",
        patterns: [
          /^(?!.*tech(?:nician)?\b.*?(?:gr(?:ade)?\.?\s*[-??]?\s*(?:1|i|3|iii)\b|\bsignal\b)).*\balp\b/i,
        ],
      },
      {
        id: "TECH_GR1",
        label: "Tech Gr. I Signal",
        patterns: [
          /tech(?:nician)?\b.*?(?:gr(?:ade)?\.?\s*[-??]?\s*(?:1|i)\b|\bsignal\b)/i,
        ],
      },
      {
        id: "TECH_GR3",
        label: "Tech Gr. III",
        patterns: [
          /tech(?:nician)?\b.*?gr(?:ade)?\.?\s*[-??]?\s*(?:3|iii)\b/i,
        ],
      },
      {
        id: "RPF_CONSTABLE",
        label: "RPF Constable",
        patterns: [/\brpf\b/i],
        matchFn: (...fields) => {
          const raw = fields.filter(Boolean).join(" ");
          if (!/\brpf\b/i.test(raw)) return false;
          const cleaned = raw.replace(/\(\s*constable\s*\/\s*si\s*\)/gi, "");
          const isExplicitConstable = /\bconstable\b/i.test(cleaned);
          const isExplicitSI = /\b(?:rpf\s*[-–—]?\s*)?(?:si|sub\s*[-–—]?\s*inspector)\b/i.test(cleaned);
          if (isExplicitConstable) return true;
          if (isExplicitSI) return false;
          return true;
        },
      },
      {
        id: "RPF_SI",
        label: "RPF SI",
        patterns: [/\brpf\b/i],
        matchFn: (...fields) => {
          const raw = fields.filter(Boolean).join(" ");
          if (!/\brpf\b/i.test(raw)) return false;
          const cleaned = raw.replace(/\(\s*constable\s*\/\s*si\s*\)/gi, "");
          const isExplicitSI = /\b(?:rpf\s*[-–—]?\s*)?(?:si|sub\s*[-–—]?\s*inspector)\b/i.test(cleaned);
          const isExplicitConstable = /\bconstable\b/i.test(cleaned);
          if (isExplicitSI) return true;
          if (isExplicitConstable) return false;
          return true;
        },
      },
      { id: "STATION_MASTER", label: "Station Master", patterns: [/station\s*master/i] },
      { id: "RRB_JE", label: "RRB JE", patterns: [/\b(rrb|railway)\s*[-–]?\s*je\b/i] },
    ],
  },
  "Banking Exams": {
    hubLabel: "Banking Exams",
    allLabel: "All Banking",
    pills: [
      { id: "IBPS", label: "IBPS", patterns: [/\bibps\b/i] },
      { id: "SBI", label: "SBI", patterns: [/\bsbi\b/i] },
      { id: "RBI", label: "RBI", patterns: [/\brbi\b/i] },
    ],
  },
  "Bihar Police & BSSC": {
    hubLabel: "Bihar Police & BSSC",
    allLabel: "All Bihar Exams",
    pills: [
      { id: "POLICE", label: "Bihar Police", patterns: [/bihar\s*police(?!\s*si\b)|\bcsbc\b/i] },
      { id: "DAROGA", label: "Daroga (SI)", patterns: [/daroga|\bbpssc\b|bihar\s*(?:police\s*)?si\b/i] },
      { id: "BSSC", label: "BSSC", patterns: [/\bbssc\b|bihar\s*ssc/i] },
      { id: "CIVIL_COURT", label: "Civil Court", patterns: [/civil\s*court/i] },
      { id: "BELTRON", label: "Beltron / DEO", patterns: [/beltron|\bdeo\b/i] },
      { id: "EXCISE", label: "Excise", patterns: [/excise|forester/i] },
    ],
  },
};

// Maps any stored preference (e.g. legacy "SSC - GD" or "Railway - NTPC") to its display Goal Hub
export const resolveGoalHub = (preferredExam = "") => {
  const raw = String(preferredExam || "").trim();
  if (!raw) return "";
  const low = raw.toLowerCase();

  if (low === "ssc exams" || /^ssc\b/i.test(raw)) return "SSC Exams";
  if (low === "railway exams" || /^(railway|rrb|rrc)\b/i.test(raw)) return "Railway Exams";
  if (low === "banking exams" || /^(banking|ibps|sbi|rbi)\b/i.test(raw)) return "Banking Exams";
  if (
    low === "bihar police & bssc" ||
    /^bihar\s*(police|daroga|si|ssc|civil\s*court|beltron|excise)/i.test(raw) ||
    /^(bssc|bpssc|csbc)\b/i.test(raw)
  ) {
    return "Bihar Police & BSSC";
  }
  return raw;
};

export const getSubExamConfig = (preferredExam = "") => {
  const hub = resolveGoalHub(preferredExam);
  return SUB_EXAM_HUBS[hub] || null;
};

export const matchesSubExamPill = (pill, ...fields) => {
  if (!pill) return true;
  if (typeof pill.matchFn === "function") return pill.matchFn(...fields);
  if (!Array.isArray(pill.patterns)) return true;
  const hay = fields.filter(Boolean).join(" ");
  return pill.patterns.some((re) => re.test(hay));
};
