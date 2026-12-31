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
  /\bphysics\b|\bphy\b|\bchemistry\b|\bchem\b|\bbiology\b|\bbio\b|\bmathematics\b|\bmaths?\b|भौतिकी|रसायन|जीव\s*विज्ञान|गणित/i;

const stripSafeSciencePhrases = (text) =>
  text.replace(/political\s*science|home\s*science|computer\s*science/gi, " ");

const stripMediumPhrases = (text, isDescription = false) => {
  let cleaned = text;
  if (isDescription) {
    cleaned = cleaned.replace(
      /\b(?:in\s+)?(?:hindi\s*(?:&|and|\/)\s*english|english\s*(?:&|and|\/)\s*hindi)(?:\s+medium)?\b/gi,
      " "
    );
  }
  cleaned = cleaned.replace(/\b(?:hindi|english)\s+medium\b/gi, " ");
  return cleaned;
};

const classifyText = (rawText = "", { isDescription = false } = {}) => {
  const text = String(rawText || "").toLowerCase().trim();
  if (!text) return null;

  const cleanedForStreamWord = stripSafeSciencePhrases(text);
  const cleanedForLang = stripMediumPhrases(text, isDescription);

  const hasScienceSubject = SCIENCE_SUBJECT_RE.test(text);
  const hasArtsSubject = ARTS_SUBJECT_RE.test(text);
  const hasCommerceSubject = COMMERCE_SUBJECT_RE.test(text);
  const hasEconomics = ECONOMICS_RE.test(text);
  const hasOptional = OPTIONAL_OTHERS_RE.test(text);
  const hasCommonLang = COMPULSORY_COMMON_RE.test(cleanedForLang);

  const hasArtsStreamWord = /(^|\W)arts(\W|$)|humanities/i.test(cleanedForStreamWord);
  const hasCommerceStreamWord = /(^|\W)commerce(\W|$)/i.test(cleanedForStreamWord);
  const hasScienceStreamWord =
    /(^|\W)pcmb?(\W|$)|(^|\W)pcb(\W|$)|(^|\W)science(\W|$)/i.test(
      cleanedForStreamWord
    );

  // 1. Compulsory Common Languages (Hindi / English):
  // Always "Common" (Science + Arts + Commerce) when no stream-specific subject is present
  if (
    hasCommonLang &&
    !hasScienceSubject &&
    !hasArtsSubject &&
    !hasCommerceSubject &&
    !hasEconomics &&
    !hasOptional
  ) {
    return "Common";
  }

  // 2. Optional / Additional subjects (Computer Science, Urdu, Sanskrit, Agriculture, etc.)
  if (
    hasOptional &&
    !hasScienceSubject &&
    !hasArtsSubject &&
    !hasCommerceSubject &&
    !hasEconomics
  ) {
    return "Others";
  }

  // 3. Economics (strictly Arts & Commerce only)
  if (hasEconomics && !hasScienceSubject) {
    return "Arts & Commerce";
  }

  const hasScience = hasScienceSubject || hasScienceStreamWord;
  const hasArts = hasArtsSubject || hasArtsStreamWord;
  const hasCommerce = hasCommerceSubject || hasCommerceStreamWord;

  // 4. Single-stream strict match
  const matchedStreams = [
    hasScience ? "Science" : null,
    hasArts ? "Arts" : null,
    hasCommerce ? "Commerce" : null,
  ].filter(Boolean);

  if (matchedStreams.length === 1) {
    return matchedStreams[0];
  }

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
  const primary = `${subject || ""} ${title || ""}`.trim();
  const primaryTag = classifyText(primary, { isDescription: false });
  if (primaryTag) return primaryTag;

  const descTag = classifyText(description, { isDescription: true });
  if (descTag) return descTag;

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

  // Economics appears strictly in Arts & Commerce
  if (tag === "Arts & Commerce") {
    return selectedStream === "Arts" || selectedStream === "Commerce";
  }

  // Strict 1-to-1 stream isolation
  return tag === selectedStream;
};

export const detectSeriesStreamTag = (series = {}) => {
  const testsMeta = Array.isArray(series?.testsMeta) ? series.testsMeta : [];
  if (testsMeta.length > 0) {
    const tags = testsMeta.map((t) => detectBsebStreamTag(t.subject, t.title));
    const specific = new Set(tags.filter((t) => t !== "Common"));
    if (specific.size === 0) return "Common";
    if (specific.size === 1) return Array.from(specific)[0];
    if (specific.size === 2) {
      if (specific.has("Arts") && specific.has("Arts & Commerce")) return "Arts";
      if (specific.has("Commerce") && specific.has("Arts & Commerce")) return "Commerce";
      if (specific.has("Arts") && specific.has("Commerce")) return "Arts & Commerce";
    }
  }
  return detectBsebStreamTag(
    series?.examCategory,
    series?.title,
    series?.description
  );
};

export const countMatchingSeriesTests = (selectedStream, series = {}) => {
  const testsMeta = Array.isArray(series?.testsMeta) ? series.testsMeta : [];
  if (testsMeta.length === 0) return series?.totalTests || 0;
  if (!selectedStream || selectedStream === "All") return testsMeta.length;
  return testsMeta.filter((t) =>
    matchesBsebStream(selectedStream, t.subject, t.title)
  ).length;
};

export const matchesSeriesStream = (selectedStream, series = {}) => {
  if (!selectedStream || selectedStream === "All") return true;
  const testsMeta = Array.isArray(series?.testsMeta) ? series.testsMeta : [];
  if (testsMeta.length > 0) {
    return testsMeta.some((t) =>
      matchesBsebStream(selectedStream, t.subject, t.title)
    );
  }
  return matchesBsebStream(
    selectedStream,
    series?.examCategory,
    series?.title,
    series?.description
  );
};
