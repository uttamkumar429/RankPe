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

function RichQuestionContent({ content = "", className = "", svgClassName = "" }) {
  const text = typeof content === "string" ? content : String(content ?? "");
  if (!text) return null;

  // Fast path: plain text with no <svg> tags
  if (!/<svg\b/i.test(text)) {
    return <span className={`whitespace-pre-line ${className}`}>{text}</span>;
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
        return (
          <div key={`txt-${idx}`} className="whitespace-pre-line">
            {trimmed}
          </div>
        );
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
