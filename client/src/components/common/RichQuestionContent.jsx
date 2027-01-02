import { useState } from "react";
import PropTypes from "prop-types";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
} from "recharts";

const RICH_BLOCK_REGEX =
  /(<svg\b[^>]*>[\s\S]*?<\/svg>|\[CHART\][\s\S]*?\[\/CHART\]|!\[[^\]]*\]\(https?:\/\/[^)\s]+\))/gi;

const CHART_PALETTE = [
  "#0E5A6D",
  "#14B8A6",
  "#2563EB",
  "#D97706",
  "#6366F1",
  "#EC4899",
  "#EF4444",
  "#8B5CF6",
];

const DI_SERIES_COLORS = [
  { bar: "#0E5A6D", text: "#0F172A" }, // RankPe Deep Teal
  { bar: "#14B8A6", text: "#0F766E" }, // Bright Teal
  { bar: "#2563EB", text: "#1E3A8A" }, // Accent Blue (3-series)
  { bar: "#D97706", text: "#92400E" }, // Amber (4-series)
];

// Strictly sanitize inline SVG markup before rendering
const sanitizeSvg = (rawSvg = "") => {
  return String(rawSvg)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<(iframe|object|embed|link|meta)\b[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, "");
};

// Detect English & Hindi explanation section markers (even flattened on 1 line with | or /)
const SECTION_LABEL_REGEX =
  /(?:^|[\n\r]+|\s*[|â€¢]\s*|\s+)(Solution|Explanation|Concept|Ranker'?s?\s*Points?|Ranker'?s?\s*Tips?|Ranker'?s?\s*Notes?|Shortcut\s*\/\s*Trick|Shortcut|Trick|Formula|Key\s*Facts?|Key\s*Points?|Important\s*Facts?|Bonus\s*Fact|Trap\s*Alert|Common\s*Trap|Exam\s*Alert|Mistake\s*Alert|Caution|Warning|Exam\s*Tip|Pro\s*Tip|Quick\s*Tip|Memory\s*Trick|Memory\s*Hook|Note|à¤µà¥à¤¯à¤¾à¤–à¥à¤¯à¤¾|à¤¹à¤²|à¤¸à¤¿à¤¦à¥à¤§à¤¾à¤‚à¤¤|à¤…à¤µà¤§à¤¾à¤°à¤£à¤¾|à¤°à¥ˆà¤‚à¤•à¤°\s*à¤ªà¥‰à¤‡à¤‚à¤Ÿ|à¤®à¥à¤–à¥à¤¯\s*à¤¤à¤¥à¥à¤¯|à¤®à¤¹à¤¤à¥à¤µà¤ªà¥‚à¤°à¥à¤£\s*à¤¤à¤¥à¥à¤¯|à¤¶à¥‰à¤°à¥à¤Ÿà¤•à¤Ÿ\s*\/\s*à¤Ÿà¥à¤°à¤¿à¤•|à¤¶à¥‰à¤°à¥à¤Ÿà¤•à¤Ÿ|à¤Ÿà¥à¤°à¤¿à¤•|à¤¸à¥‚à¤¤à¥à¤°|à¤¸à¤¾à¤µà¤§à¤¾à¤¨à¥€|à¤§à¥à¤¯à¤¾à¤¨\s*à¤¦à¥‡à¤‚|à¤ªà¤°à¥€à¤•à¥à¤·à¤¾\s*à¤Ÿà¤¿à¤ª|à¤¨à¥‹à¤Ÿ)\s*[:ï¼š]\s*/gi;

const classifySection = (rawLabel = "") => {
  const norm = rawLabel.trim().toLowerCase();

  if (/ranker|à¤°à¥ˆà¤‚à¤•à¤°/.test(norm)) {
    return {
      title: "Ranker's Point",
      boxClass:
        "rounded-lg border border-amber-200/90 bg-amber-50/85 px-3 py-2 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100",
      badgeClass:
        "text-[11px] font-extrabold uppercase tracking-wide text-amber-800 dark:text-amber-300",
    };
  }

  if (/concept|à¤¸à¤¿à¤¦à¥à¤§à¤¾à¤‚à¤¤|à¤…à¤µà¤§à¤¾à¤°à¤£à¤¾/.test(norm)) {
    return {
      title: "Concept",
      boxClass:
        "rounded-lg border border-sky-200/80 bg-sky-50/75 px-3 py-2 text-slate-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-slate-100",
      badgeClass:
        "text-[11px] font-extrabold uppercase tracking-wide text-sky-800 dark:text-sky-300",
    };
  }

  if (/shortcut|trick|formula|à¤¶à¥‰à¤°à¥à¤Ÿà¤•à¤Ÿ|à¤Ÿà¥à¤°à¤¿à¤•|à¤¸à¥‚à¤¤à¥à¤°/.test(norm)) {
    return {
      title: /à¤¶à¥‰à¤°à¥à¤Ÿà¤•à¤Ÿ|à¤Ÿà¥à¤°à¤¿à¤•|à¤¸à¥‚à¤¤à¥à¤°/.test(norm) ? rawLabel.trim() : "Shortcut / Trick",
      boxClass:
        "rounded-lg border border-emerald-200/80 bg-emerald-50/75 px-3 py-2 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100",
      badgeClass:
        "text-[11px] font-extrabold uppercase tracking-wide text-emerald-800 dark:text-emerald-300",
    };
  }

  if (/key\s*fact|key\s*point|important\s*fact|bonus\s*fact|à¤®à¥à¤–à¥à¤¯\s*à¤¤à¤¥à¥à¤¯|à¤®à¤¹à¤¤à¥à¤µà¤ªà¥‚à¤°à¥à¤£\s*à¤¤à¤¥à¥à¤¯|exam\s*tip|pro\s*tip|quick\s*tip|à¤ªà¤°à¥€à¤•à¥à¤·à¤¾\s*à¤Ÿà¤¿à¤ª/.test(norm)) {
    return {
      title: rawLabel.trim(),
      boxClass:
        "rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-3 py-2 text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-100",
      badgeClass:
        "text-[11px] font-extrabold uppercase tracking-wide text-indigo-800 dark:text-indigo-300",
    };
  }

  if (/trap|alert|caution|warning|à¤¸à¤¾à¤µà¤§à¤¾à¤¨à¥€|à¤§à¥à¤¯à¤¾à¤¨\s*à¤¦à¥‡à¤‚/.test(norm)) {
    return {
      title: rawLabel.trim(),
      boxClass:
        "rounded-lg border border-rose-200/80 bg-rose-50/75 px-3 py-2 text-rose-950 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-100",
      badgeClass:
        "text-[11px] font-extrabold uppercase tracking-wide text-rose-800 dark:text-rose-300",
    };
  }

  return {
    title: /à¤µà¥à¤¯à¤¾à¤–à¥à¤¯à¤¾|à¤¹à¤²|à¤¨à¥‹à¤Ÿ/.test(norm) ? rawLabel.trim() : "Solution",
    boxClass:
      "rounded-lg border border-slate-200/80 bg-white/85 px-3 py-2 text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100",
    badgeClass:
      "text-[11px] font-extrabold uppercase tracking-wide text-[#0E4B68] dark:text-cyan-300",
  };
};

const parseExplanationSections = (text = "") => {
  const matches = [...text.matchAll(SECTION_LABEL_REGEX)];
  if (matches.length === 0) return null;

  const hasRichMarker = matches.some((m) =>
    /ranker|concept|solution|explanation|shortcut|trick|fact|trap|alert|caution|warning|tip|bonus|hook|à¤µà¥à¤¯à¤¾à¤–à¥à¤¯à¤¾|à¤…à¤µà¤§à¤¾à¤°à¤£à¤¾|à¤°à¥ˆà¤‚à¤•à¤°|à¤®à¥à¤–à¥à¤¯\s*à¤¤à¤¥à¥à¤¯|à¤¶à¥‰à¤°à¥à¤Ÿà¤•à¤Ÿ|à¤Ÿà¥à¤°à¤¿à¤•|à¤¸à¤¾à¤µà¤§à¤¾à¤¨à¥€/i.test(
      m[1]
    )
  );
  if (!hasRichMarker) return null;

  const sections = [];
  const leading = text.slice(0, matches[0].index).replace(/[|â€¢\s]+$/g, "").trim();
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
    const body = text.slice(bodyStart, bodyEnd).replace(/[|â€¢\s]+$/g, "").trim();
    if (!body) continue;
    sections.push({
      ...classifySection(label),
      body,
    });
  }

  return sections.length > 0 ? sections : null;
};

// =========================================================================
// AUTO DI GROUPED BAR CHART + BORDERED TABLE CARD (from QuestionTextWithDI)
// Handles both `Col1 | Col2 | Col3` and `| Col1 | Col2 | Col3 |` + dividers
// =========================================================================
const parseNumericCell = (val) => {
  if (val == null) return NaN;
  const cleaned = String(val).replace(/[,%â‚¹$\s]/g, "");
  if (!cleaned) return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
};

const splitPipeCells = (line = "") =>
  String(line)
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

const isPipeDividerRow = (line = "") =>
  /^[\s|:\-â€”â€“]+$/.test(line.trim()) && line.includes("-");

const computeNiceScale = (maxVal) => {
  if (maxVal <= 0) return { yTop: 100, step: 25 };
  let step = Math.ceil(maxVal / 4 / 10) * 10;
  if (maxVal > 400) step = Math.ceil(maxVal / 4 / 50) * 50;
  else if (maxVal > 200) step = Math.ceil(maxVal / 4 / 25) * 25;
  else if (maxVal <= 20) step = Math.max(2, Math.ceil(maxVal / 4));
  let yTop = step * 5;
  while (yTop - step >= maxVal * 1.08) yTop -= step;
  if (yTop < maxVal * 1.12) yTop += step;
  return { yTop, step };
};

const parsePipeDIBlock = (rawText = "") => {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let tStart = -1;
  let tEnd = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const cells = lines[i].includes("|") ? splitPipeCells(lines[i]) : [];
    const isPipe = lines[i].includes("|") && cells.length >= 2;
    if (isPipe) {
      if (tStart === -1) tStart = i;
      tEnd = i;
    } else if (tStart !== -1) {
      break;
    }
  }

  if (tStart === -1 || tEnd - tStart < 2) return null;

  const beforeLines = lines.slice(0, tStart);
  const rawTableLines = lines.slice(tStart, tEnd + 1).filter((l) => !isPipeDividerRow(l));
  const afterLines = lines.slice(tEnd + 1);

  if (rawTableLines.length < 3) return null;

  const headers = splitPipeCells(rawTableLines[0]);
  const rows = rawTableLines
    .slice(1)
    .map(splitPipeCells)
    .filter((r) => r.length === headers.length);

  if (headers.length < 2 || rows.length < 2) return null;

  let chartTitle = "";
  const cleanBefore = [...beforeLines];
  if (beforeLines.length > 0) {
    const m = beforeLines[0].match(/\(([^()]+)\)/);
    if (m && m[1] && m[1].trim().length >= 4) {
      chartTitle = m[1].trim();
      cleanBefore[0] = beforeLines[0]
        .replace(m[0], "")
        .replace(/\s{2,}/g, " ")
        .trim();
    }
  }

  const seriesCount = headers.length - 1;
  const numericMatrix = rows.map((r) => r.slice(1).map(parseNumericCell));
  const canRenderChart =
    seriesCount >= 1 &&
    seriesCount <= 4 &&
    rows.length <= 8 &&
    numericMatrix.every((vals) => vals.every((v) => !Number.isNaN(v) && v >= 0));

  return {
    beforeLines: cleanBefore.filter(Boolean),
    afterLines,
    chartTitle,
    headers,
    rows,
    numericMatrix,
    canRenderChart,
  };
};

function AutoDIChartTableCard({ parsed, className = "" }) {
  const {
    beforeLines,
    afterLines,
    chartTitle,
    headers,
    rows,
    numericMatrix,
    canRenderChart,
  } = parsed;

  const seriesNames = headers.slice(1);
  const flatNums = canRenderChart ? numericMatrix.flat() : [0];
  const { yTop, step } = computeNiceScale(Math.max(...flatNums));
  const ticks = [];
  for (let v = 0; v <= yTop; v += step) ticks.push(v);

  // Pure numeric SVG coordinate system (Devanagari Hindi & English labels stay in HTML)
  const W = 440;
  const H = 172;
  const ml = 38;
  const mr = 10;
  const mt = 18;
  const mb = 10;
  const pw = W - ml - mr;
  const ph = H - mt - mb;
  const grpW = pw / rows.length;
  const sCount = seriesNames.length;
  const gap = 4;
  const barW = Math.min(28, (grpW * 0.68 - gap * (sCount - 1)) / sCount);

  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      {beforeLines.map((line, i) => (
        <p key={`b-${i}`} className="m-0 text-[14.5px] leading-relaxed text-slate-800">
          {line}
        </p>
      ))}

      <div className="my-0.5 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-2.5 bg-[#0E5A6D] px-3.5 py-2 text-[13.5px] font-bold text-white">
          <span>{chartTitle || headers.join(" â€” ")}</span>
          <span className="whitespace-nowrap rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-semibold">
            {canRenderChart ? "Chart + Table" : "Data Table"}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-3.5">
          {canRenderChart && (
            <div className="min-w-[260px] flex-[1_1_340px]">
              <div className="mb-1.5 flex flex-wrap gap-4 pl-9 text-xs font-bold text-slate-800">
                {seriesNames.map((name, sIdx) => (
                  <div key={sIdx} className="flex items-center gap-1.5">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-[2.5px]"
                      style={{ background: DI_SERIES_COLORS[sIdx % DI_SERIES_COLORS.length].bar }}
                    />
                    <span>{name}</span>
                  </div>
                ))}
              </div>

              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="block h-auto w-full"
                role="img"
                aria-label={chartTitle || "Data Interpretation Chart"}
              >
                {ticks.map((val, tIdx) => {
                  const y = mt + ph - (val / yTop) * ph;
                  return (
                    <g key={tIdx}>
                      <line
                        x1={ml}
                        y1={y}
                        x2={W - mr}
                        y2={y}
                        stroke={val === 0 ? "#94A3B8" : "#E2E8F0"}
                        strokeWidth={val === 0 ? 1.3 : 1}
                      />
                      <text
                        x={ml - 6}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize="10"
                        fill="#64748B"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {rows.map((row, rIdx) => {
                  const cx = ml + grpW * (rIdx + 0.5);
                  const totalW = sCount * barW + (sCount - 1) * gap;
                  const x0 = cx - totalW / 2;
                  return (
                    <g key={rIdx}>
                      {numericMatrix[rIdx].map((val, sIdx) => {
                        const h = (val / yTop) * ph;
                        const x = x0 + sIdx * (barW + gap);
                        const y = mt + ph - h;
                        const col = DI_SERIES_COLORS[sIdx % DI_SERIES_COLORS.length];
                        return (
                          <g key={sIdx}>
                            <rect
                              x={x}
                              y={y}
                              width={barW}
                              height={Math.max(1, h)}
                              rx="3"
                              fill={col.bar}
                            />
                            <text
                              x={x + barW / 2}
                              y={y - 5}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="700"
                              fill={col.text}
                            >
                              {row[sIdx + 1]}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>

              <div
                className="mt-0.5 flex"
                style={{
                  paddingLeft: `${(ml / W) * 100}%`,
                  paddingRight: `${(mr / W) * 100}%`,
                }}
              >
                {rows.map((row, rIdx) => (
                  <div
                    key={rIdx}
                    className="flex-1 text-center text-[11.5px] font-semibold text-slate-700"
                  >
                    {row[0]}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex-[1_1_250px] overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-[13px]">
              <thead>
                <tr>
                  {headers.map((h, hIdx) => (
                    <th
                      key={hIdx}
                      className={`border-b-2 border-teal-200 bg-teal-50/90 px-2.5 py-2 font-bold text-[#0E5A6D] ${hIdx === 0 ? "text-left" : "text-center"}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-2.5 py-2 ${rIdx === rows.length - 1 ? "" : "border-b border-slate-200"} ${cIdx === 0 ? "text-left font-semibold text-slate-900" : "text-center font-bold"}`}
                        style={
                          cIdx > 0
                            ? { color: DI_SERIES_COLORS[(cIdx - 1) % DI_SERIES_COLORS.length].bar }
                            : undefined
                        }
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {afterLines.map((line, i) => (
        <p
          key={`a-${i}`}
          className={`m-0 text-[14.5px] leading-relaxed text-slate-900 ${i === afterLines.length - 1 ? "font-bold" : "font-medium"}`}
        >
          {line}
        </p>
      ))}
    </div>
  );
}

AutoDIChartTableCard.propTypes = {
  parsed: PropTypes.object.isRequired,
  className: PropTypes.string,
};

// Render native Recharts DI visual from [CHART]{...}[/CHART]
function DIChartBlock({ rawJson }) {
  let spec = null;
  try {
    spec = JSON.parse(rawJson);
  } catch {
    return null;
  }
  if (!spec || typeof spec !== "object") return null;

  const chartType = String(spec.type || "bar").toLowerCase();
  const title = spec.title || "";
  const unit = spec.unit || "";
  const data = Array.isArray(spec.data) ? spec.data : [];

  if (chartType === "table" && Array.isArray(spec.headers) && Array.isArray(spec.rows)) {
    return (
      <div className="my-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        {title && (
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="text-sm font-bold text-slate-900">{title}</div>
            {unit && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                {unit}
              </span>
            )}
          </div>
        )}
        <table className="w-full min-w-[320px] border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="bg-[#0E5A6D] text-white">
              {spec.headers.map((h, i) => (
                <th key={i} className="border border-slate-200 px-3 py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spec.rows.map((r, ri) => (
              <tr key={ri} className={ri % 2 === 0 ? "bg-white" : "bg-slate-50/90"}>
                {r.map((cell, ci) => (
                  <td
                    key={ci}
                    className={`border border-slate-200 px-3 py-1.5 ${ci === 0 ? "font-semibold text-slate-900" : "text-slate-700"}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (data.length === 0) return null;

  const xKey = spec.xKey || "name";
  const seriesKeys =
    Array.isArray(spec.series) && spec.series.length > 0
      ? spec.series
      : Object.keys(data[0]).filter((k) => k !== xKey && typeof data[0][k] === "number");

  return (
    <div className="my-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
      {(title || unit) && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          {title && <div className="text-sm font-bold text-slate-900">{title}</div>}
          {unit && (
            <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0E5A6D] ring-1 ring-cyan-200/70">
              {unit}
            </span>
          )}
        </div>
      )}

      <div className="h-64 w-full min-w-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "pie" ? (
            <PieChart>
              <Pie
                data={data}
                dataKey={seriesKeys[0] || "value"}
                nameKey={xKey}
                cx="50%"
                cy="50%"
                outerRadius={82}
                label={({ name, value }) => `${name}: ${value}${spec.suffix || ""}`}
                labelLine
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
            </PieChart>
          ) : chartType === "line" ? (
            <LineChart data={data} margin={{ top: 18, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: "#334155" }} />
              <YAxis tick={{ fontSize: 12, fill: "#334155" }} />
              <Tooltip />
              {seriesKeys.length > 1 && <Legend wrapperStyle={{ fontSize: "12px" }} />}
              {seriesKeys.map((sk, idx) => (
                <Line
                  key={sk}
                  type="monotone"
                  dataKey={sk}
                  stroke={CHART_PALETTE[idx % CHART_PALETTE.length]}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                >
                  <LabelList dataKey={sk} position="top" style={{ fontSize: 11, fill: "#0F172A", fontWeight: 600 }} />
                </Line>
              ))}
            </LineChart>
          ) : (
            <BarChart data={data} margin={{ top: 18, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: "#334155" }} />
              <YAxis tick={{ fontSize: 12, fill: "#334155" }} />
              <Tooltip />
              {seriesKeys.length > 1 && <Legend wrapperStyle={{ fontSize: "12px" }} />}
              {seriesKeys.map((sk, idx) => (
                <Bar
                  key={sk}
                  dataKey={sk}
                  fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={42}
                >
                  <LabelList dataKey={sk} position="top" style={{ fontSize: 11, fill: "#0F172A", fontWeight: 600 }} />
                </Bar>
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

DIChartBlock.propTypes = {
  rawJson: PropTypes.string.isRequired,
};

// Zoomable DI Figure Card for ![alt](https://...) images
function DIImageBlock({ src, alt }) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <>
      <div className="my-2 flex flex-col items-center rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
        <img
          src={src}
          alt={alt || "DI Figure"}
          loading="lazy"
          onClick={() => setZoomed(true)}
          className="max-h-80 w-auto max-w-full cursor-zoom-in rounded-lg object-contain"
        />
        <span className="mt-1 text-[11px] font-medium text-slate-400">
          Tap figure to zoom
        </span>
      </div>

      {zoomed && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div className="relative max-h-[90vh] max-w-[94vw] rounded-2xl bg-white p-3 shadow-2xl">
            <img
              src={src}
              alt={alt || "DI Figure"}
              className="max-h-[84vh] w-auto max-w-full rounded-lg object-contain"
            />
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white shadow-md"
              aria-label="Close zoom"
            >
              âœ•
            </button>
          </div>
        </div>
      )}
    </>
  );
}

DIImageBlock.propTypes = {
  src: PropTypes.string.isRequired,
  alt: PropTypes.string,
};

// v25 Clean Atomic LaTeX Command Map (Zero Leftover Backslashes)
const LATEX_CMD_MAP = {
  pi: "π",
  theta: "θ",
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  Delta: "Δ",
  lambda: "λ",
  mu: "μ",
  sigma: "σ",
  omega: "ω",
  Omega: "Ω",
  phi: "φ",
  varphi: "φ",
  rho: "ρ",
  eta: "η",
  epsilon: "ε",
  times: "×",
  div: "÷",
  pm: "±",
  mp: "∓",
  cdot: "·",
  circ: "°",
  degree: "°",
  leq: "≤",
  le: "≤",
  geq: "≥",
  ge: "≥",
  neq: "≠",
  ne: "≠",
  approx: "≈",
  equiv: "≡",
  propto: "∝",
  infty: "∞",
  angle: "∠",
  triangle: "△",
  perp: "⊥",
  parallel: "∥",
  Rightarrow: "⇒",
  rightarrow: "→",
  to: "→",
  leftarrow: "←",
  leftrightarrow: "↔",
  therefore: "∴",
  because: "∵",
  in: "∈",
  notin: "∉",
  subset: "⊂",
  cup: "∪",
  cap: "∩",
  sum: "∑",
  int: "∫",
  partial: "∂",
  ldots: "…",
  dots: "…",
  "%": "%",
};

const readBracedGroup = (str, startIdx) => {
  if (str[startIdx] !== "{") return null;
  let depth = 0;
  for (let i = startIdx; i < str.length; i += 1) {
    if (str[i] === "{") depth += 1;
    else if (str[i] === "}") {
      depth -= 1;
      if (depth === 0) {
        return { content: str.slice(startIdx + 1, i), nextIdx: i + 1 };
      }
    }
  }
  return null;
};

const cleanLatexSymbols = (raw = "") => {
  const out = String(raw)
    .replace(/\\left\s*([(\[{|.])?/g, "$1")
    .replace(/\\right\s*([)\]}|.])?/g, "$1")
    .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]*)\}/g, "$1")
    .replace(/\\(sin|cos|tan|cot|sec|csc|log|ln|lim|max|min)\b/g, "$1")
    .replace(/\\(?:quad|qquad)/g, "  ")
    .replace(/\\[,;:]/g, " ")
    .replace(/\\!/g, "")
    .replace(/\^\s*\\circ/g, "°")
    .replace(/\^\{\s*\\circ\s*\}/g, "°");

  return out.replace(/\\([a-zA-Z]+|%)/g, (full, cmd) =>
    Object.prototype.hasOwnProperty.call(LATEX_CMD_MAP, cmd)
      ? LATEX_CMD_MAP[cmd]
      : full
  );
};

const renderMathNodes = (expr, keyPrefix) => {
  const s = cleanLatexSymbols(expr);
  const nodes = [];
  let buf = "";
  let i = 0;
  let k = 0;

  const flushBuf = () => {
    if (buf) {
      nodes.push(buf);
      buf = "";
    }
  };

  while (i < s.length) {
    // 1. Stacked Fractions: \frac{num}{den}, \dfrac{num}{den}, \tfrac{num}{den}
    if (s.startsWith("\\frac", i) || s.startsWith("\\dfrac", i) || s.startsWith("\\tfrac", i)) {
      const cmdLen = s.startsWith("\\frac", i) ? 5 : 6;
      let j = i + cmdLen;
      while (j < s.length && s[j] === " ") j += 1;
      const numGrp = readBracedGroup(s, j);
      if (numGrp) {
        let j2 = numGrp.nextIdx;
        while (j2 < s.length && s[j2] === " ") j2 += 1;
        const denGrp = readBracedGroup(s, j2);
        if (denGrp) {
          flushBuf();
          nodes.push(
            <span
              key={keyPrefix + "-fr-" + (k++)}
              className="mx-0.5 inline-flex flex-col items-center align-middle text-[0.84em] leading-tight"
            >
              <span className="border-b border-current px-0.5 pb-[1px]">
                {renderMathNodes(numGrp.content, keyPrefix + "-fn-" + k)}
              </span>
              <span className="px-0.5 pt-[1px]">
                {renderMathNodes(denGrp.content, keyPrefix + "-fd-" + k)}
              </span>
            </span>
          );
          i = denGrp.nextIdx;
          continue;
        }
      }
    }

    // 2. Square / nth roots: \sqrt[n]{x} or \sqrt{x}
    if (s.startsWith("\\sqrt", i)) {
      let j = i + 5;
      let rootIndex = "";
      if (s[j] === "[") {
        const closeB = s.indexOf("]", j);
        if (closeB !== -1) {
          rootIndex = s.slice(j + 1, closeB);
          j = closeB + 1;
        }
      }
      while (j < s.length && s[j] === " ") j += 1;
      const radGrp = readBracedGroup(s, j);
      if (radGrp) {
        flushBuf();
        nodes.push(
          <span key={keyPrefix + "-sq-" + (k++)} className="mx-0.5 inline-flex items-baseline">
            {rootIndex && <sup className="mr-0.5 text-[0.68em]">{rootIndex}</sup>}
            <span>√</span>
            <span className="border-t border-current px-0.5 leading-tight">
              {renderMathNodes(radGrp.content, keyPrefix + "-sr-" + k)}
            </span>
          </span>
        );
        i = radGrp.nextIdx;
        continue;
      }
    }

    // 3. Superscripts (^2, ^{n+1}) and Subscripts (_1, _{max})
    if ((s[i] === "^" || s[i] === "_") && i + 1 < s.length) {
      const isSup = s[i] === "^";
      const nextChar = s[i + 1];
      let content = "";
      let nextIdx = i + 2;

      if (nextChar === "{") {
        const grp = readBracedGroup(s, i + 1);
        if (grp) {
          content = grp.content;
          nextIdx = grp.nextIdx;
        }
      } else if (/[a-zA-Z0-9°+\-]/.test(nextChar)) {
        content = nextChar;
      }

      if (content) {
        flushBuf();
        const Tag = isSup ? "sup" : "sub";
        nodes.push(
          <Tag key={keyPrefix + "-sc-" + (k++)} className="text-[0.75em] leading-none">
            {renderMathNodes(content, keyPrefix + "-si-" + k)}
          </Tag>
        );
        i = nextIdx;
        continue;
      }
    }

    // Skip stray LaTeX grouping braces
    if (s[i] === "{" || s[i] === "}") {
      i += 1;
      continue;
    }

    buf += s[i];
    i += 1;
  }

  flushBuf();
  return nodes;
};

const MATH_TOKEN_REGEX =
  /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)([^$\n]+?)(?<!\s)\$)/g;

// RANKPE_V28_SMART_FRACTION_AND_BULLETS
const PROTECTED_SLASH_UNITS = new Set([
  "km/h", "km/hr", "m/s", "m/sec", "cm/s", "mm/s", "mi/h", "mph",
  "kg/m", "g/cm", "l/min", "ml/s", "rs/kg", "rs/l", "rs/m", "rs/day",
  "and/or", "true/false", "yes/no", "on/off", "in/out", "up/down",
  "profit/loss", "day/night", "cgl/chsl", "a/b", "b/c", "c/d",
]);

const upgradePlainSlashSegment = (seg = "") => {
  if (!seg || !seg.includes("/")) return seg;
  if (/https?:\/\/|www\./i.test(seg)) return seg;

  let out = seg;

  // 1. Parenthesized math fractions: (a + b)/2, (100 + r)/100, (x - y)/(x + y)
  out = out.replace(
    /(\([^()\n]{1,45}\))\s*\/\s*(\([^()\n]{1,45}\)|[0-9]+(?:\.[0-9]+)?|[a-zA-Zπθ√][0-9²³°]?)/g,
    (full, num, den) => {
      const cleanNum = num.slice(1, -1).trim();
      const cleanDen =
        den.startsWith("(") && den.endsWith(")") ? den.slice(1, -1).trim() : den.trim();
      if (!cleanNum || !cleanDen) return full;
      if (/^[a-zA-Z]{4,}$/.test(cleanNum) && /^[a-zA-Z]{4,}$/.test(cleanDen)) return full;
      return "$\\frac{" + cleanNum + "}{" + cleanDen + "}$";
    }
  );

  // 2. Numeric or compact math-symbol fractions: 3/4, 22/7, 100/25, p/180, θ/360, π/4, √3/2
  out = out.replace(
    /(?<![A-Za-z0-9_/.\u0900-\u097F])((?:√?\d+(?:\.\d+)?[a-zA-ZπθR²³°]?)|(?:[0-9]*[πθ√][a-zA-Z0-9²³°]*)|(?:[a-zA-Z][0-9²³°]?))\s*\/\s*((?:√?\d+(?:\.\d+)?[a-zA-ZπθR²³°]?)|(?:[0-9]*[πθ√][a-zA-Z0-9²³°]*)|(?:[a-zA-Z][0-9²³°]?))(?![A-Za-z0-9_/.\u0900-\u097F])/g,
    (full, num, den, offset, whole) => {
      const low = (num + "/" + den).toLowerCase();
      if (PROTECTED_SLASH_UNITS.has(low)) return full;

      const prevChar = offset > 0 ? whole[offset - 1] : "";
      const nextChar = whole[offset + full.length] || "";
      if (prevChar === "/" || nextChar === "/") return full;

      // Skip Month/Year or Notification codes like 01/2026, 05/2025
      if (/^(?:0?[1-9]|1[0-2])$/.test(num) && /^(?:19|20)\d{2}$/.test(den)) return full;

      // Skip CEN 01/2026, Part A/B, CBT 1/2, Tier 1/2, Grade 1/2, Section 14/15
      const beforeCtx = whole.slice(Math.max(0, offset - 18), offset);
      if (/\b(?:CEN|CBT|Tier|Part|Phase|Grade|Paper|Shift|Set|Art\.?|Article|Sec\.?|Section|Ch\.?|Chapter|Date|No\.?)\s*$/i.test(beforeCtx)) {
        return full;
      }

      // Skip plain uppercase letter pairs like A/B, M/F unless math context
      if (/^[A-Z]$/.test(num) && /^[A-Z]$/.test(den)) {
        const around = whole.slice(Math.max(0, offset - 6), Math.min(whole.length, offset + full.length + 6));
        if (!/[=+\-×÷*<>]/.test(around)) return full;
      }

      // Skip plain single-letter units after numbers like 20 m/s, 5 g/l
      if (/^[a-zA-Z]$/.test(num) && /^[a-zA-Z]$/.test(den)) {
        const around = whole.slice(Math.max(0, offset - 8), Math.min(whole.length, offset + full.length + 8));
        if (/\d\s*$/.test(whole.slice(Math.max(0, offset - 8), offset)) && !/[=+\-×÷*]/.test(around)) {
          return full;
        }
      }

      return "$\\frac{" + num + "}{" + den + "}$";
    }
  );

  return out;
};

const upgradePlainSlashFractions = (rawText = "") => {
  const str = String(rawText ?? "");
  if (!str || !str.includes("/")) return str;

  // Split around existing LaTeX tokens so we NEVER double-wrap inside $...$
  const tokenRegex = /(\$$[\s\S]+?\$$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)[^$\n]+?(?<!\s)\$)/g;
  const segments = str.split(tokenRegex);
  return segments
    .map((seg, i) => (i % 2 === 1 ? seg : upgradePlainSlashSegment(seg)))
    .join("");
};

// RANKPE_V29_DASH_TO_BULLET: Normalize leading - / * / – / — into crisp • bullets
const normalizeDashBullets = (text = "") =>
  String(text).replace(/(^|\n)([ \t]*)[-–—*][ \t]+(?=[^0-9\s=<>+\-×÷]|\d+[.)]?[ \t]+[A-Za-z\u0900-\u097F])/g, "$1$2• ");

const formatExplanationBullets = (rawText = "") => {
  const str = normalizeDashBullets(String(rawText ?? "").trim());
  if (!str) return str;

  // Already multi-line or already bulleted/numbered: keep structure, dashes already normalized to •
  if (/\r?\n/.test(str)) return str;
  if (/^\s*(?:[•▪▸‣●○]|\d+[.)])\s+/.test(str)) return str;
  if (str.length < 85) return str;

  // Protect common abbreviations & decimals before splitting flat single-line sentences
  const ABBR_PLACEHOLDER = "\uE001";
  const safe = str
    .replace(/\b(Rs|No|Eq|Dr|Mr|Mrs|Ms|St|Fig|Approx|approx|vs|etc|e\.g|i\.e|km|cm|mm|kg|gm|min|sec|hr|hrs|Art|Sec|Ch|Vol|Pt)\./g, "$1" + ABBR_PLACEHOLDER)
    .replace(/(\d)\.(\d)/g, "$1" + ABBR_PLACEHOLDER + "$2");

  const rawParts = safe
    .split(/(?<=[।])\s+|(?<=\.)\s+(?=[A-Z0-9\u0900-\u097F($\\•])/)
    .map((p) => p.replaceAll(ABBR_PLACEHOLDER, ".").trim())
    .filter((p) => p.length > 0);

  if (rawParts.length < 2) return str;

  return rawParts.map((p) => "• " + p).join("\n");
};

const renderMathText = (rawText, keyPrefix = "m") => {
  const str = upgradePlainSlashFractions(String(rawText ?? ""));
  if (!str || !/[$\\]/.test(str)) return str;

  const parts = [];
  let lastIdx = 0;
  let match;
  let idx = 0;
  MATH_TOKEN_REGEX.lastIndex = 0;

  while ((match = MATH_TOKEN_REGEX.exec(str)) !== null) {
    const token = match[0];
    if (token.startsWith("$") && !token.startsWith("$$")) {
      const inner = token.slice(1, -1);
      if (/^\d[\d,.\s]*(?:to|and|-|–)\s*$/i.test(inner)) {
        continue;
      }
    }

    if (match.index > lastIdx) {
      parts.push(str.slice(lastIdx, match.index));
    }

    let innerExpr = token;
    if (token.startsWith("$$") && token.endsWith("$$")) innerExpr = token.slice(2, -2);
    else if (token.startsWith("\\[") && token.endsWith("\\]")) innerExpr = token.slice(2, -2);
    else if (token.startsWith("\\(") && token.endsWith("\\)")) innerExpr = token.slice(2, -2);
    else if (token.startsWith("$") && token.endsWith("$")) innerExpr = token.slice(1, -1);

    parts.push(
      <span key={keyPrefix + "-math-" + (idx++)} className="font-serif tracking-[0.01em]">
        {renderMathNodes(innerExpr, keyPrefix + "-mn-" + idx)}
      </span>
    );
    lastIdx = match.index + token.length;
  }

  if (lastIdx === 0) return str;
  if (lastIdx < str.length) parts.push(str.slice(lastIdx));
  return parts;
};

const renderTextBlock = (text, keyPrefix, className = "", autoBullets = false) => {
  const sections = parseExplanationSections(text);
  if (sections) {
    return (
      <div key={keyPrefix} className={`space-y-2 ${className}`}>
        {sections.map((sec, i) => (
          <div key={`${keyPrefix}-sec-${i}`} className={sec.boxClass}>
            <div className={sec.badgeClass}>{sec.title}</div>
            <div className="mt-0.5 whitespace-pre-line leading-relaxed">
              {renderMathText(formatExplanationBullets(sec.body), `${keyPrefix}-sec-${i}`)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const diParsed = parsePipeDIBlock(text);
  if (diParsed) {
    return <AutoDIChartTableCard key={keyPrefix} parsed={diParsed} className={className} />;
  }

  return (
    <span key={keyPrefix} className={`whitespace-pre-line ${className}`}>
      {renderMathText(autoBullets ? formatExplanationBullets(text) : text, keyPrefix)}
    </span>
  );
};


// Auto-heal explanations corrupted into 1-char-per-bullet lines ("- à¤¸\n- à¤‚\n- à¤µ...")
const isSingleCharBulletLine = (line = "") => {
  const s = String(line).replace(/\r$/, "");
  if (/^-\s*$/.test(s)) return true;
  if (/^-\s[^\s]$/u.test(s)) return true;
  return false;
};

const healCharSplitBullets = (rawText = "") => {
  if (!rawText || typeof rawText !== "string") return rawText;
  if (!rawText.includes("\n-")) return rawText;

  const lines = rawText.split(/\r?\n/);
  const out = [];
  let i = 0;

  while (i < lines.length) {
    if (isSingleCharBulletLine(lines[i])) {
      let j = i;
      while (j < lines.length && isSingleCharBulletLine(lines[j])) {
        j += 1;
      }
      const runLen = j - i;
      if (runLen >= 6) {
        let joined = "";
        for (let k = i; k < j; k += 1) {
          const s = lines[k].replace(/\r$/, "");
          if (/^-\s*$/.test(s)) {
            joined += " ";
          } else {
            joined += s.slice(2);
          }
        }
        out.push(joined.replace(/\s{2,}/g, " ").trim());
      } else {
        for (let k = i; k < j; k += 1) out.push(lines[k]);
      }
      i = j;
    } else {
      out.push(lines[i]);
      i += 1;
    }
  }

  return out.join("\n");
};

function RichQuestionContent({ content = "", className = "", svgClassName = "", autoBullets = false }) {
  const rawText = typeof content === "string" ? content : String(content ?? "");
  const text = healCharSplitBullets(rawText);
  if (!text) return null;

  const hasRichBlock =
    /<svg\b/i.test(text) ||
    /\[CHART\]/i.test(text) ||
    /!\[[^\]]*\]\(https?:\/\//i.test(text);

  if (!hasRichBlock) {
    return renderTextBlock(text, "plain", className, autoBullets);
  }

  const parts = text.split(RICH_BLOCK_REGEX).filter((part) => part !== "");

  return (
    <div className={`space-y-2.5 ${className}`}>
      {parts.map((part, idx) => {
        const trimmed = part.trim();
        if (!trimmed) return null;

        if (/^<svg\b/i.test(trimmed)) {
          const safeSvg = sanitizeSvg(trimmed);
          return (
            <div
              key={`svg-${idx}`}
              className={`inline-flex max-w-full items-center justify-center overflow-x-auto rounded-xl bg-white p-2 ring-1 ring-slate-200/80 [&>svg]:h-auto [&>svg]:max-w-full ${svgClassName}`}
              dangerouslySetInnerHTML={{ __html: safeSvg }}
            />
          );
        }

        const chartMatch = trimmed.match(/^\[CHART\]([\s\S]*?)\[\/CHART\]$/i);
        if (chartMatch) {
          return <DIChartBlock key={`chart-${idx}`} rawJson={chartMatch[1].trim()} />;
        }

        const imgMatch = trimmed.match(/^!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)$/i);
        if (imgMatch) {
          return <DIImageBlock key={`img-${idx}`} alt={imgMatch[1]} src={imgMatch[2]} />;
        }

        return renderTextBlock(trimmed, `txt-${idx}`, "", autoBullets);
      })}
    </div>
  );
}

RichQuestionContent.propTypes = {
  content: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  className: PropTypes.string,
  svgClassName: PropTypes.string,
  autoBullets: PropTypes.bool,
};

export default RichQuestionContent;

