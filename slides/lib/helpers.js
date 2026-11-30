// Drawing helpers built on the theme. Every helper creates fresh option objects (pptxgenjs mutates them).
const { C, F, shadow, codeRuns } = require("./theme");

function makeHelpers(pres) {
  const S = pres.shapes;

  function kicker(slide, text, color = C.violet) {
    slide.addText(text.toUpperCase(), {
      x: 0.6, y: 0.34, w: 12.1, h: 0.3, margin: 0, fontFace: F.body, fontSize: 11, bold: true, charSpacing: 2, color,
    });
  }

  function title(slide, text, color = C.text) {
    slide.addText(text, {
      x: 0.6, y: 0.62, w: 12.1, h: 0.75, margin: 0, valign: "top", fontFace: F.head, fontSize: 30, color,
    });
  }

  function footer(slide, n, dark = false) {
    const color = dark ? "6B7299" : C.faint;
    slide.addText("Agent Harness with Microsoft Agent Framework", {
      x: 0.6, y: 7.08, w: 8, h: 0.25, margin: 0, fontFace: F.body, fontSize: 9, color,
    });
    slide.addText(String(n), {
      x: 11.73, y: 7.08, w: 1.0, h: 0.25, margin: 0, align: "right", fontFace: F.body, fontSize: 9, color,
    });
  }

  function card(slide, x, y, w, h, fill = C.card, lineColor = C.line) {
    slide.addShape(S.ROUNDED_RECTANGLE, {
      x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: lineColor, width: 0.75 }, shadow: shadow(),
    });
  }

  function pill(slide, text, { x, y, w, h = 0.36, fill = C.violetSoft, color = C.violetDeep, fontSize = 11, font = F.body, bold = true, align = "center" }) {
    slide.addText(text, {
      shape: S.ROUNDED_RECTANGLE, rectRadius: h / 2, x, y, w, h, margin: [6, 6, 0, 0], // [left, right, bottom, top] in points
      fill: { color: fill }, line: { color: fill, width: 0.5 },
      fontFace: font, fontSize, bold, color, align, valign: "middle",
    });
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
      x: x + 0.2, y: y + 0.42, w: w - 0.32, h: h - 0.52, margin: 0, valign: "top", fontFace: F.code, fontSize, color: C.codeText,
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
    slide.addText(num, { x: 0.6, y: 0.9, w: 4, h: 1.9, margin: 0, fontFace: F.head, fontSize: 110, color: C.violet });
    slide.addText(heading, { x: 0.6, y: 3.0, w: 8.4, h: 1.3, margin: 0, valign: "top", fontFace: F.head, fontSize: 38, color: "FFFFFF" });
    slide.addText(sub, { x: 0.6, y: 4.35, w: 8.4, h: 0.9, margin: 0, valign: "top", fontFace: F.body, fontSize: 17, color: C.violetText });
    let cx = 0.6;
    let cy = 5.55;
    chips.forEach((t) => {
      const w = 0.34 + t.length * 0.098;
      if (cx + w > 9.2) { cx = 0.6; cy += 0.5; }
      pill(slide, t, { x: cx, y: cy, w, h: 0.38, fill: C.ink3, color: C.cyanBright, fontSize: 11, font: F.code, bold: false });
      cx += w + 0.15;
    });
    slide.addShape(S.OVAL, { x: 9.55, y: 1.65, w: 3.1, h: 3.1, fill: { color: C.ink2 }, line: { color: C.ink3, width: 2 } });
    slide.addImage({ data: icon, x: 10.35, y: 2.45, w: 1.5, h: 1.5 });
    footer(slide, n, true);
  }

  // Live demo slide: prompts (left) + what to point out (right), with the run commands underneath.
  function demo(slide, { heading, rows, run, n }) {
    slide.background = { color: C.ink };
    pill(slide, "LIVE DEMO", { x: 0.6, y: 0.4, w: 1.45, h: 0.36, fill: C.amberBright, color: C.ink, fontSize: 11 });
    slide.addText(heading, { x: 2.25, y: 0.33, w: 10.4, h: 0.5, margin: 0, valign: "middle", fontFace: F.head, fontSize: 26, color: "FFFFFF" });
    const top = 1.1;
    const rowH = 0.58;
    const h = 0.55 + rows.length * rowH;
    terminal(slide, { x: 0.6, y: top, w: 12.13, h, label: "harness console", fill: C.ink2 });
    rows.forEach(([prompt, note, tone], i) => {
      const y = top + 0.48 + i * rowH;
      slide.addText(prompt, { x: 0.85, y, w: 6.9, h: rowH - 0.06, margin: 0, valign: "middle", fontFace: F.code, fontSize: 12.5, color: "FFFFFF" });
      const noteColor = { plan: C.cyanBright, exec: C.greenBright, approve: C.amberBright }[tone] || C.violetText;
      slide.addText(note, { x: 7.9, y, w: 4.65, h: rowH - 0.06, margin: 0, valign: "middle", fontFace: F.body, fontSize: 12.5, color: noteColor });
    });
    slide.addText(run, {
      x: 0.6, y: top + h + 0.18, w: 12.13, h: 6.95 - (top + h + 0.18), margin: 0, valign: "top", fontFace: F.code, fontSize: 11, color: "9AA3C7",
    });
    footer(slide, n, true);
  }

  return { S, kicker, title, footer, card, pill, iconCircle, terminal, codeCard, arrow, section, demo };
}

module.exports = { makeHelpers };
