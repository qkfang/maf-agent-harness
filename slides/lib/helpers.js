// Drawing helpers built on the theme. Every helper creates fresh option objects (pptxgenjs mutates them).
// Margins: text boxes use [left, right, bottom, top] in points; table cells use [top, right, bottom, left] in inches.
const { C, F, shadow, codeRuns } = require("./theme");

// Rough text width in inches (good enough to size pills): Consolas is fixed-width, Segoe UI averages ~0.5em.
function textWidth(text, fontSize, mono = false) {
  return text.length * fontSize * (mono ? 0.55 : 0.52) / 72;
}

function makeHelpers(pres) {
  const S = pres.shapes;

  function kicker(slide, text, color = C.violet) {
    slide.addText(text.toUpperCase(), {
      x: 0.6, y: 0.48, w: 12.1, h: 0.28, margin: 0, fontFace: F.body, fontSize: 11, bold: true, charSpacing: 2, color,
    });
  }

  function title(slide, text, color = C.text) {
    slide.addText(text, {
      x: 0.6, y: 0.76, w: 12.1, h: 0.7, margin: 0, valign: "top", fontFace: F.head, fontSize: 30, color,
    });
  }

  function footer(slide, n, dark = false) {
    const color = dark ? "7D84AD" : "646A88";
    slide.addText("Agent Harness with Microsoft Agent Framework", {
      x: 0.6, y: 6.98, w: 8, h: 0.24, margin: 0, fontFace: F.body, fontSize: 9, color,
    });
    slide.addText(String(n), {
      x: 11.73, y: 6.98, w: 1.0, h: 0.24, margin: 0, align: "right", fontFace: F.body, fontSize: 9, color,
    });
  }

  function card(slide, x, y, w, h, fill = C.card, lineColor = C.line, rounded = true) {
    slide.addShape(rounded ? S.ROUNDED_RECTANGLE : S.RECTANGLE, {
      x, y, w, h, ...(rounded ? { rectRadius: 0.08 } : {}), fill: { color: fill }, line: { color: lineColor, width: 0.75 }, shadow: shadow(),
    });
  }

  function pill(slide, text, { x, y, w, h = 0.36, fill = C.violetSoft, color = C.violetDeep, fontSize = 11, font = F.body, bold = true, align = "center" }) {
    const width = w ?? textWidth(text, fontSize, font === F.code) + 0.36;
    slide.addText(text, {
      shape: S.ROUNDED_RECTANGLE, rectRadius: h / 2, x, y, w: width, h, margin: [6, 6, 0, 0],
      fill: { color: fill }, line: { color: fill, width: 0.5 }, fontFace: font, fontSize, bold, color, align, valign: "middle",
    });
    return width;
  }

  // Lay pills out left-to-right from (x, y); returns the x after the last pill.
  function pillRow(slide, items, { x, y, gap = 0.14, ...opts }) {
    let cx = x;
    items.forEach((t) => {
      cx += pill(slide, t, { x: cx, y, ...opts }) + gap;
    });
    return cx;
  }

  function iconCircle(slide, icon, x, y, d, fill) {
    slide.addShape(S.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill } });
    const pad = d * 0.25;
    slide.addImage({ data: icon, x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad });
  }

  // Dark "terminal" panel: the deck's visual motif for code, prompts and console output.
  function terminal(slide, { x, y, w, h, label = "", fill = C.codeBg }) {
    slide.addShape(S.ROUNDED_RECTANGLE, {
      x, y, w, h, rectRadius: 0.09, fill: { color: fill }, line: { color: fill, width: 0.5 }, shadow: shadow(),
    });
    ["F87171", "FBBF24", "4ADE80"].forEach((c, i) => {
      slide.addShape(S.OVAL, { x: x + 0.18 + i * 0.17, y: y + 0.15, w: 0.1, h: 0.1, fill: { color: c }, line: { color: c } });
    });
    if (label) {
      slide.addText(label, {
        x: x + 0.75, y: y + 0.06, w: w - 0.95, h: 0.28, margin: 0, valign: "middle", fontFace: F.body, fontSize: 9.5, color: C.codeMuted,
      });
    }
  }

  function codeCard(slide, { x, y, w, h, label, lang, code, fontSize = 10.5 }) {
    terminal(slide, { x, y, w, h, label });
    slide.addText(codeRuns(code, lang), {
      x: x + 0.2, y: y + 0.42, w: w - 0.32, h: h - 0.5, margin: 0, valign: "top", fontFace: F.code, fontSize, color: C.codeText,
    });
  }

  // Straight connector from (x1, y1) to (x2, y2), optionally with an arrowhead at the end.
  function arrow(slide, x1, y1, x2, y2, color = C.faint, width = 1.5, head = true) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    slide.addShape(S.LINE, {
      x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(Math.abs(dx), 0.001), h: Math.max(Math.abs(dy), 0.001),
      flipH: dx < 0, flipV: dy < 0, line: { color, width, endArrowType: head ? "triangle" : "none" },
    });
  }

  function section(slide, { num, heading, sub, chips, icon, n }) {
    slide.background = { color: C.ink };
    slide.addText(num, { x: 0.6, y: 0.75, w: 4, h: 1.9, margin: 0, fontFace: F.head, fontSize: 110, color: C.violet });
    slide.addText(heading, { x: 0.6, y: 2.55, w: 8.5, h: 1.45, margin: 0, valign: "bottom", fontFace: F.head, fontSize: 38, color: "FFFFFF" });
    slide.addText(sub, { x: 0.6, y: 4.12, w: 8.5, h: 0.5, margin: 0, valign: "top", fontFace: F.body, fontSize: 17, color: C.violetText });
    // Balance the chips over one or two rows.
    const opts = { h: 0.38, fill: C.ink3, color: C.cyanBright, fontSize: 11, font: F.code, bold: false };
    const widths = chips.map((t) => textWidth(t, 11, true) + 0.36 + 0.15);
    const total = widths.reduce((a, b) => a + b, 0);
    let split = chips.length;
    if (total > 8.6) {
      let best = Infinity;
      for (let k = 1; k < chips.length; k++) {
        const a = widths.slice(0, k).reduce((p, q) => p + q, 0);
        const worst = Math.max(a, total - a);
        if (worst < best) { best = worst; split = k; }
      }
    }
    pillRow(slide, chips.slice(0, split), { x: 0.6, y: 5.0, gap: 0.15, ...opts });
    if (split < chips.length) pillRow(slide, chips.slice(split), { x: 0.6, y: 5.52, gap: 0.15, ...opts });
    slide.addShape(S.OVAL, { x: 9.55, y: 1.65, w: 3.1, h: 3.1, fill: { color: C.ink2 }, line: { color: C.ink3, width: 2 } });
    slide.addImage({ data: icon, x: 10.35, y: 2.45, w: 1.5, h: 1.5 });
    footer(slide, n, true);
  }

  // Live demo slide: prompts (left) + what to point out (right), with the run commands underneath.
  function demo(slide, { heading, rows, run, n }) {
    slide.background = { color: C.ink };
    pill(slide, "LIVE DEMO", { x: 0.6, y: 0.52, w: 1.45, h: 0.38, fill: C.amberBright, color: C.ink, fontSize: 11 });
    slide.addText(heading, { x: 2.25, y: 0.46, w: 10.4, h: 0.5, margin: 0, valign: "middle", fontFace: F.head, fontSize: 26, color: "FFFFFF" });
    const top = 1.25;
    // Keep the RUN IT block clear of the footer when there are many prompts.
    const rowH = Math.min(0.6, 3.8 / rows.length);
    const h = 0.6 + rows.length * rowH;
    terminal(slide, { x: 0.6, y: top, w: 12.13, h, label: "harness console", fill: C.ink2 });
    rows.forEach(([prompt, note, tone], i) => {
      const y = top + 0.5 + i * rowH;
      slide.addText(prompt, { x: 0.85, y, w: 6.95, h: rowH - 0.06, margin: 0, valign: "middle", fontFace: F.code, fontSize: 13, color: "FFFFFF" });
      const noteColor = { plan: C.cyanBright, exec: C.greenBright, approve: C.amberBright }[tone] || C.violetText;
      slide.addText(note, { x: 7.95, y, w: 4.6, h: rowH - 0.06, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13, color: noteColor });
    });
    const runTop = top + h + 0.3;
    slide.addText("RUN IT", { x: 0.6, y: runTop, w: 2, h: 0.25, margin: 0, fontFace: F.body, fontSize: 10, bold: true, charSpacing: 2, color: C.amberBright });
    slide.addText(run.map((line, i) => ({ text: line, options: { breakLine: i < run.length - 1 } })), {
      x: 0.6, y: runTop + 0.3, w: 12.13, h: 6.8 - (runTop + 0.3), margin: 0, valign: "top", fontFace: F.code, fontSize: 11.5, color: "B4BBDD",
    });
    footer(slide, n, true);
  }

  // Paragraphs of mixed runs: items are [runs, spaceAfterPt] and a run is [text, options]. PowerPoint takes a
  // paragraph's spacing from its first run, so that's where it goes.
  function paragraphs(items) {
    return items.flatMap(([runs, after], i) => runs.map(([text, options], j) => ({
      text,
      options: { ...options, ...(j === 0 ? { paraSpaceAfter: after } : {}), breakLine: j === runs.length - 1 && i < items.length - 1 },
    })));
  }

  return { S, textWidth, paragraphs, kicker, title, footer, card, pill, pillRow, iconCircle, terminal, codeCard, arrow, section, demo };
}

module.exports = { makeHelpers, textWidth };
