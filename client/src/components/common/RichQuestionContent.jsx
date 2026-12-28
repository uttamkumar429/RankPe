import PropTypes from "prop-types";

const SVG_BLOCK_REGEX = /(<svg\b[^>]*>[\s\S]*?<\/svg>)/gi;

// Strictly sanitize inline SVG markup before rendering (blocks scripts, foreignObject, event handlers, javascript: URIs)
const sanitizeSvg = (rawSvg = "") => {
  return String(rawSvg)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<(iframe|object|embed|link|meta)\b[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, "");
};

// Detect explanation section markers (even when flattened onto one line in Excel/DB)
const SECTION_LABEL_REGEX =
  /(?:^|[\n\r]+|\s*[|•—–-]\s*|\s+)(Solution|Explanation|Concept|Ranker'?s?\s*Points?|Ranker'?s?\s*Tip|Shortcut|Trick|Formula|Key\s*Point|व्याख्या|हल|सिद्धांत|अवधारणा|रैंकर\s*पॉइंट|शॉर्टकट|ट्रिक|सूत्र)\s*[:：\-–—]\s*/gi;

const classifySection = (rawLabel = "") => {
  const norm = rawLabel.trim().toLowerCase();
  if (/ranker|रैंकर/.test(norm)) {
    return {
      title: "Ranker's Point",
      boxClass:
        "rounded-lg border border-amber-200/90 bg-amber-50/80 px-3 py-2 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100",
      badgeClass:
        "text-[11px] font-extrabold uppercase tracking-wide text-amber-800 dark:text-amber-300",
    };
  }
  if (/concept|सिद्धांत|अवधारणा/.test(norm)) {
    return {
      title: "Concept",
      boxClass:
        "rounded-lg border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-slate-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-slate-100",
      badgeClass:
        "text-[11px] font-extrabold uppercase tracking-wide text-sky-800 dark:text-sky-300",
    };
  }
  if (/shortcut|trick|formula|शॉर्टकट|ट्रिक|सूत्र/.test(norm)) {
    return {
      title: rawLabel.trim(),
      boxClass:
        "rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100",
      badgeClass:
        "text-[11px] font-extrabold uppercase tracking-wide text-emerald-800 dark:text-emerald-300",
    };
  }
  return {
    title: /व्याख्या|हल/.test(norm) ? rawLabel.trim() : "Solution",
    boxClass:
      "rounded-lg border border-slate-200/80 bg-white/80 px-3 py-2 text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100",
    badgeClass:
      "text-[11px] font-extrabold uppercase tracking-wide text-[#0E4B68] dark:text-cyan-300",
  };
};

const parseExplanationSections = (text = "") => {
  const matches = [...text.matchAll(SECTION_LABEL_REGEX)];
  if (matches.length === 0) return null;

  // Trigger structured cards only when at least one explanation-specific marker is present
  const hasRichMarker = matches.some((m) =>
    /ranker|concept|solution|explanation|shortcut|trick|व्याख्या|रैंकर/i.test(m[1])
  );
  if (!hasRichMarker) return null;

  const sections = [];
  const leading = text.slice(0, matches[0].index).trim();
  if (leading) {
    sections.push({
      ...classifySection("Solution"),
      body: leading,
    });
  }

  for (let i = 0; i < matches.length; i += 1) {
    const label = matches[i][1];
    const bodyStart = matches[i].index + matches[i][0].length;
    const bodyEnd = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const body = text.slice(bodyStart, bodyEnd).trim();
    if (!body) continue;
    sections.push({
      ...classifySection(label),
      body,
    });
  }

  return sections.length > 0 ? sections : null;
};

const renderTextBlock = (text, keyPrefix, className = "") => {
  const sections = parseExplanationSections(text);
  if (!sections) {
    return (
      <span key={keyPrefix} className={`whitespace-pre-line ${className}`}>
        {text}
      </span>
    );
  }

  return (
    <div key={keyPrefix} className={`space-y-2 ${className}`}>
      {sections.map((sec, i) => (
        <div key={`${keyPrefix}-sec-${i}`} className={sec.boxClass}>
          <div className={sec.badgeClass}>{sec.title}</div>
          <div className="mt-0.5 whitespace-pre-line leading-relaxed">
            {sec.body}
          </div>
        </div>
      ))}
    </div>
  );
};

function RichQuestionContent({ content = "", className = "", svgClassName = "" }) {
  const text = typeof content === "string" ? content : String(content ?? "");
  if (!text) return null;

  // Fast path: plain text with no <svg> tags
  if (!/<svg\b/i.test(text)) {
    return renderTextBlock(text, "plain", className);
  }

  const parts = text.split(SVG_BLOCK_REGEX).filter((part) => part !== "");

  return (
    <div className={`space-y-2 ${className}`}>
      {parts.map((part, idx) => {
        if (/^<svg\b/i.test(part.trim())) {
          const safeSvg = sanitizeSvg(part);
          return (
            <div
              key={`svg-${idx}`}
              className={`inline-flex max-w-full items-center justify-center overflow-x-auto rounded-lg bg-white/95 p-1.5 ring-1 ring-slate-200/80 [&>svg]:h-auto [&>svg]:max-w-full ${svgClassName}`}
              dangerouslySetInnerHTML={{ __html: safeSvg }}
            />
          );
        }

        const trimmed = part.trim();
        if (!trimmed) return null;
        return renderTextBlock(trimmed, `txt-${idx}`);
      })}
    </div>
  );
}

RichQuestionContent.propTypes = {
  content: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  className: PropTypes.string,
  svgClassName: PropTypes.string,
};

export default RichQuestionContent;
