// Shared theme + drawing helpers for the session deck (pptxgenjs, LAYOUT_WIDE 13.333" x 7.5").
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");

const W = 13.333;
const H = 7.5;

// Ink + paper dominate; violet is the brand accent; cyan/green/amber mirror the harness console
// (plan mode = cyan, execute mode = green, approvals = amber).
const C = {
  ink: "0B1026", ink2: "151B3D", ink3: "232B57", paper: "F5F6FB", card: "FFFFFF",
  text: "1B1F3B", muted: "565C75", faint: "9AA0B8", line: "DFE2EE",
  violet: "7C3AED", violetDeep: "5B21B6", violetSoft: "EFE9FE", violetText: "C4B5FD",
  cyan: "0E7490", cyanBright: "22D3EE", cyanSoft: "E0F5FA",
  green: "166534", greenBright: "4ADE80", greenSoft: "E4F6EA",
  amber: "B45309", amberBright: "FBBF24", amberSoft: "FEF3C7",
  red: "B91C1C", redSoft: "FDE8E8",
  codeBg: "0F172A", codeText: "E2E8F0", codeMuted: "8492AD", codeString: "FCD34D", codeKeyword: "C4B5FD", codeType: "67E8F9",
};
const F = { head: "Segoe UI Semibold", body: "Segoe UI", code: "Consolas" };

const shadow = () => ({ type: "outer", color: "000000", blur: 8, offset: 2, angle: 90, opacity: 0.12 });

async function iconData(Comp, color, size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: `#${color}`, size: String(size) }));
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return `image/png;base64,${png.toString("base64")}`;
}

// ---------- code highlighting (good enough for slides) ----------
const KEYWORDS = {
  python: ["def", "class", "async", "await", "with", "as", "return", "if", "else", "for", "in", "import", "from", "None", "True", "False", "not", "and", "or", "lambda"],
  csharp: ["var", "new", "await", "using", "return", "if", "else", "public", "static", "async", "null", "true", "false", "string", "int", "decimal", "bool", "class", "foreach", "in"],
  bash: [],
};

function splitComment(line, lang) {
  const marker = lang === "csharp" ? "//" : "#";
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || (ch === "'" && lang === "python")) {
      quote = ch;
      continue;
    }
    if (line.startsWith(marker, i)) return [line.slice(0, i), line.slice(i)];
  }
  return [line, ""];
}

function highlightLine(line, lang) {
  const runs = [];
  const push = (text, color) => {
    if (!text) return;
    const last = runs[runs.length - 1];
    if (last && last.color === color) last.text += text;
    else runs.push({ text, color });
  };
  const [code, comment] = splitComment(line, lang);
  const kw = new Set(KEYWORDS[lang] || []);
  const re = /("[^"]*"|'[^']*'|\b[A-Za-z_][A-Za-z0-9_]*\b|\s+|.)/g;
  let m;
  while ((m = re.exec(code)) !== null) {
    const tok = m[0];
    if (/^["']/.test(tok) && lang !== "bash") push(tok, C.codeString);
    else if (kw.has(tok)) push(tok, C.codeKeyword);
    else if (/^[A-Z][A-Za-z0-9]*$/.test(tok) && lang !== "bash") push(tok, C.codeType);
    else push(tok, C.codeText);
  }
  push(comment, C.codeMuted);
  return runs;
}

function codeRuns(code, lang) {
  const lines = code.replace(/\s+$/, "").split("\n");
  const out = [];
  lines.forEach((line, idx) => {
    const runs = line.length ? highlightLine(line, lang) : [{ text: " ", color: C.codeText }];
    runs.forEach((r, j) => {
      const options = { color: r.color };
      if (j === runs.length - 1 && idx < lines.length - 1) options.breakLine = true;
      out.push({ text: r.text, options });
    });
  });
  return out;
}

module.exports = { W, H, C, F, shadow, iconData, codeRuns };
