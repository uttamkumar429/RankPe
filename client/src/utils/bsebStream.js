export const BSEB_STREAM_STORAGE_KEY = "rankpe_bseb12_stream";

export const BSEB_STREAM_OPTIONS = [
  { id: "All", label: "All Streams" },
  { id: "Science", label: "Science (PCM / PCB)" },
  { id: "Arts", label: "Arts" },
  { id: "Commerce", label: "Commerce" },
  { id: "Others", label: "Others (Optional)" },
];

export const isClass12Board = (preferredExam = "") => {
  const s = String(preferredExam || "").toLowerCase();
  return s.includes("12") && s.includes("board");
};

export const getSavedBsebStream = () => {
  try {
    const val = localStorage.getItem(BSEB_STREAM_STORAGE_KEY);
    if (["All", "Science", "Arts", "Commerce", "Others"].includes(val)) return val;
  } catch {
    // ignore storage errors
  }
  return "All";
};

export const saveBsebStream = (stream) => {
  try {
    localStorage.setItem(BSEB_STREAM_STORAGE_KEY, stream);
  } catch {
    // ignore storage errors
  }
};

const COMPULSORY_COMMON_RE = /\bhindi\b|\benglish\b|हिंदी|अंग्रेजी|अँग्रेजी/i;
const OPTIONAL_OTHERS_RE =
  /computer\s*science|\bcs\b|agriculture|multimedia|physical\s*education|yoga|\bncc\b|\burdu\b|\bsanskrit\b|\bmaithili\b|\bbhojpuri\b|\bbangla\b|\barabic\b|\bpersian\b|\bpali\b|\bprakrit\b|कंप्यूटर|कृषि|उर्दू|संस्कृत|मैथिली|भोजपुरी/i;
const ARTS_SUBJECT_RE =
  /political\s*science|\bpolity\b|home\s*science|\bhistory\b|\bgeography\b|\bsociology\b|\bpsychology\b|\bphilosophy\b|\bmusic\b|fine\s*arts|इतिहास|भूगोल|राजनीति|समाजशास्त्र|मनोविज्ञान|गृह\s*विज्ञान|दर्शनशास्त्र|संगीत/i;
const ECONOMICS_RE = /\beconomics\b|\becon\b|अर्थशास्त्र/i;
const COMMERCE_SUBJECT_RE =
  /accountancy|\baccounts\b|business\s*stud|\bbst\b|entrepreneurship|\beps\b|\bauditing\b|लेखाशास्त्र|व्यवसाय\s*अध्ययन|उद्यमिता/i;
const SCIENCE_SUBJECT_RE =
  /\bphysics\b|\bchemistry\b|\bbiology\b|\bmathematics\b|\bmaths?\b|भौतिकी|रसायन|जीव\s*विज्ञान|गणित/i;

const stripSafeSciencePhrases = (text) =>
  text.replace(/political\s*science|home\s*science|computer\s*science/gi, " ");

const classifyText = (rawText = "") => {
  const text = String(rawText || "").toLowerCase().trim();
  if (!text) return null;

  const cleanedForStreamWord = stripSafeSciencePhrases(text);

  const hasArts =
    ARTS_SUBJECT_RE.test(text) ||
    /(^|\W)arts(\W|$)|humanities/i.test(cleanedForStreamWord);
  const hasCommerce =
    COMMERCE_SUBJECT_RE.test(text) ||
    /(^|\W)commerce(\W|$)/i.test(cleanedForStreamWord);
  const hasScience =
    SCIENCE_SUBJECT_RE.test(text) ||
    /(^|\W)pcmb?(\W|$)|(^|\W)pcb(\W|$)|(^|\W)science(\W|$)/i.test(
      cleanedForStreamWord
    );
  const hasEconomics = ECONOMICS_RE.test(text);
  const hasOptional = OPTIONAL_OTHERS_RE.test(text);
  const hasCommonLang = COMPULSORY_COMMON_RE.test(text);

  // 1. Pure Compulsory Common Language (Hindi / English) without any stream-specific subject/tag
  if (
    hasCommonLang &&
    !hasScience &&
    !hasArts &&
    !hasCommerce &&
    !hasEconomics &&
    !hasOptional
  ) {
    return "Common";
  }

  // 2. Optional / Additional subjects (Computer Science, Urdu, Sanskrit, Agriculture, etc.)
  if (hasOptional && !hasScience && !hasArts && !hasCommerce && !hasEconomics) {
    return "Others";
  }

  // 3. Economics (strictly Arts & Commerce only)
  if (hasEconomics && !hasScience) {
    return "Arts & Commerce";
  }

  // 4. Single-stream strict match
  const matchedStreams = [
    hasScience ? "Science" : null,
    hasArts ? "Arts" : null,
    hasCommerce ? "Commerce" : null,
  ].filter(Boolean);

  if (matchedStreams.length === 1) {
    return matchedStreams[0];
  }

  // Multi-stream bundle mentioning 2+ streams (e.g. "Science, Arts & Commerce")
  if (matchedStreams.length > 1) {
    if (hasCommonLang) return "Common";
    return "Others";
  }

  return null;
};

export const detectBsebStreamTag = (
  subject = "",
  title = "",
  description = ""
) => {
  // Primary signal: subject + title (prevents generic description words like
  // "for Science, Arts & Commerce" from hijacking Hindi/English into Science!)
  const primary = `${subject || ""} ${title || ""}`.trim();
  const primaryTag = classifyText(primary);
  if (primaryTag) return primaryTag;

  // Fallback signal: description ONLY when subject + title have no subject/stream keywords
  const descTag = classifyText(description);
  if (descTag) return descTag;

  // Unclassified / optional / generic items go strictly to "Others" (and "All Streams")
  return "Others";
};

export const matchesBsebStream = (
  selectedStream,
  subject = "",
  title = "",
  description = ""
) => {
  if (!selectedStream || selectedStream === "All") return true;

  const tag = detectBsebStreamTag(subject, title, description);

  if (selectedStream === "Others") {
    return tag === "Others";
  }

  // Compulsory Common Languages (Hindi & English) appear in Science, Arts & Commerce
  if (tag === "Common") {
    return (
      selectedStream === "Science" ||
      selectedStream === "Arts" ||
      selectedStream === "Commerce"
    );
  }

  // Economics appears strictly in Arts & Commerce (never Science or Others)
  if (tag === "Arts & Commerce") {
    return selectedStream === "Arts" || selectedStream === "Commerce";
  }

  // Strict 1-to-1 stream isolation (Science != Arts != Commerce != Others)
  return tag === selectedStream;
};
