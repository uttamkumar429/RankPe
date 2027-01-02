// RankPe Default Exam Language Helper (Single Source of Truth)
// Class 10th & Class 12th Board Exam students default to Hindi ("hindi" / "hi")
// across Mock Tests, Test Series, Chapter Tests, PYQs, Review, and Revision Hub.
// Students can still switch to English anytime using the language toggle.

export const isBoardExamName = (examName = "") => {
  const s = String(examName || "").trim();
  if (!s) return false;
  return /\b(class\s*10|class\s*12|10th|12th|bseb|cbse|matric|inter(?:mediate)?\s*board|board\s*exam)\b/i.test(
    s
  );
};

export const getDefaultExamLanguage = (...examCandidates) => {
  for (const candidate of examCandidates) {
    if (isBoardExamName(candidate)) return "hindi";
  }
  return "english";
};

export const getDefaultShortLanguage = (...examCandidates) =>
  getDefaultExamLanguage(...examCandidates) === "hindi" ? "hi" : "en";
