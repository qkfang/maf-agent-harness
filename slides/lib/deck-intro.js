// Slides 1-5: title, agenda, "a claw is just a harness", why now, the running example.
const fa = require("react-icons/fa");
const { C, F } = require("./theme");

module.exports = async function buildIntro(pres, h, icon) {
  // ---------- 1. Title ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.ink };
    s.addText("HANDS-ON SESSION  ·  60 MIN  ·  PYTHON + .NET", {
      x: 0.7, y: 0.85, w: 7.4, h: 0.32, margin: 0, fontFace: F.body, fontSize: 12, bold: true, charSpacing: 2, color: C.cyanBright,
    });
    s.addText("Agent Harness with Microsoft Agent Framework", {
      x: 0.7, y: 1.35, w: 7.3, h: 2.2, margin: 0, valign: "top", fontFace: F.head, fontSize: 44, color: "FFFFFF",
    });
    s.addText("Build your own claw — pro-code, on Microsoft Foundry", {
      x: 0.7, y: 3.65, w: 7.3, h: 0.5, margin: 0, fontFace: F.body, fontSize: 20, color: C.violetText,
    });
    const chips = ["harness", "tools", "planning", "approvals", "memory", "skills", "CodeAct", "hosted agents", "evals"];
    let x = 0.7;
    let y = 4.55;
    chips.forEach((t) => {
      const w = 0.3 + t.length * 0.105;
      if (x + w > 7.9) { x = 0.7; y += 0.48; }
      h.pill(s, t, { x, y, w, h: 0.36, fill: C.ink3, color: "E5E7F5", fontSize: 11, bold: false });
      x += w + 0.14;
    });
    s.addText("Based on the “Build your own claw and agent harness” blog series by the Microsoft Agent Framework team", {
      x: 0.7, y: 6.55, w: 7.6, h: 0.35, margin: 0, fontFace: F.body, fontSize: 10.5, color: C.faint,
    });

    // Console mock-up on the right.
    h.terminal(s, { x: 8.3, y: 1.3, w: 4.43, h: 4.2, label: "Finance Assistant", fill: C.ink2 });
    h.pill(s, "PLAN", { x: 11.75, y: 1.39, w: 0.78, h: 0.27, fill: C.cyanBright, color: C.ink, fontSize: 9.5 });
    const lines = [
      ["> Review my watchlist and", "FFFFFF"], ["  recommend stocks to add", "FFFFFF"], [" ", "FFFFFF"],
      ["? Which goal fits you best?", C.cyanBright], ["  > Long-term growth", "E5E7F5"], ["    Income and dividends", "9AA3C7"],
      [" ", "FFFFFF"], ["✓ Plan approved → execute", C.greenBright], ["tool  todos_add (3 items)", C.violetText],
      ["tool  get_stock_price NVDA", C.violetText], ["tool  web_search NVDA news", C.violetText], [" ", "FFFFFF"],
      ["! Approval: place_trade", C.amberBright], ["  > Approve this call", "E5E7F5"],
    ];
    s.addText(lines.map(([t, c], i) => ({ text: t, options: { color: c, breakLine: i < lines.length - 1 } })), {
      x: 8.55, y: 1.78, w: 4.05, h: 3.6, margin: 0, valign: "top", fontFace: F.code, fontSize: 12.5,
    });
    s.addNotes(
      "0:00 — Welcome. In the next hour we build a 'claw': a CLI-style agent like a coding agent, but for personal finance. " +
      "Underneath it is an agent harness — a loop around a model with tools, a plan, memory, approvals and observability — " +
      "and Microsoft Agent Framework ships that harness as composable building blocks. Everything runs locally in Python or .NET " +
      "against a Microsoft Foundry project; the repo has the code, Bicep, lab guides and this deck.",
    );
  }

  // ---------- 2. Agenda ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "60 minutes · 4 modules · every step runs locally");
    h.title(s, "Agenda");
    const mods = [
      ["01", "Agent harness and claw", "0:05 – 0:17", C.violet, ["A minimal harness", "A custom tool", "Web search", "Planning: todos + modes"]],
      ["02", "Your data, safely", "0:17 – 0:30", C.cyan, ["File access", "Approvals for risky actions", "Your own approval rule", "Durable memory"]],
      ["03", "Scaling its capabilities", "0:30 – 0:43", C.green, ["Skills + Foundry skills", "Background agents", "Shell access", "CodeAct"]],
      ["04", "Production-ready", "0:43 – 0:56", C.amber, ["Observability", "Governance", "Deploy: Foundry Hosted Agents", "Evaluation"]],
    ];
    const lineY = 2.15;
    s.addShape(h.S.LINE, { x: 0.9, y: lineY, w: 11.6, h: 0, line: { color: C.line, width: 2 } });
    mods.forEach(([num, name, time, color, bullets], i) => {
      const x = 0.6 + i * 3.1;
      s.addText(time, { x, y: lineY - 0.62, w: 2.88, h: 0.36, margin: 0, valign: "middle", fontFace: F.body, fontSize: 12, bold: true, color });
      s.addShape(h.S.OVAL, { x: x + 0.02, y: lineY - 0.13, w: 0.26, h: 0.26, fill: { color }, line: { color: "FFFFFF", width: 2 } });
      h.card(s, x, 2.6, 2.88, 3.45);
      s.addShape(h.S.RECTANGLE, { x, y: 2.6, w: 2.88, h: 0.1, fill: { color }, line: { color } });
      s.addText(num, { x: x + 0.25, y: 2.85, w: 1.5, h: 0.6, margin: 0, fontFace: F.head, fontSize: 30, color });
      s.addText(name, { x: x + 0.25, y: 3.5, w: 2.45, h: 0.7, margin: 0, valign: "top", fontFace: F.head, fontSize: 16, color: C.text });
      s.addText(bullets.map((b, j) => ({ text: b, options: { bullet: { indent: 14 }, breakLine: j < bullets.length - 1 } })), {
        x: x + 0.2, y: 4.25, w: 2.6, h: 1.7, margin: 0, valign: "top", fontFace: F.body, fontSize: 13.5, color: C.muted, paraSpaceAfter: 5,
      });
    });
    s.addText("0:00 Intro — a claw is just a harness        ·        0:56 Wrap-up: building blocks you can reuse, Q&A", {
      x: 0.6, y: 6.35, w: 12.1, h: 0.35, margin: 0, align: "center", fontFace: F.body, fontSize: 12.5, color: C.muted,
    });
    h.footer(s, 2);
    s.addNotes(
      "Four modules mirror the four blog posts. Each module: a few slides on the building blocks, then a live run of that step. " +
      "Pick one language for the live demos — the slides show Python and C# side by side and the repo has both.",
    );
  }

  // ---------- 3. A claw is just a harness ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Intro");
    h.title(s, "A claw is just a harness");
    const cx = 3.55;
    const cy = 4.25;
    const r = 2.05;
    const items = [
      ["Tools", fa.FaTools], ["Plan", fa.FaTasks], ["Memory", fa.FaBrain],
      ["Approvals", fa.FaUserCheck], ["Observability", fa.FaChartLine], ["Deployment", fa.FaRocket],
    ];
    const pts = items.map((_, i) => {
      const a = (-90 + i * 60) * (Math.PI / 180);
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    pts.forEach(([x, y]) => h.arrow(s, cx, cy, x, y, "C9CDE0", 1.5, false));
    s.addShape(h.S.OVAL, { x: cx - 0.9, y: cy - 0.9, w: 1.8, h: 1.8, fill: { color: C.violet }, line: { color: "FFFFFF", width: 3 } });
    s.addText([{ text: "Model", options: { fontSize: 20, bold: true, breakLine: true } }, { text: "+ loop", options: { fontSize: 12 } }], {
      x: cx - 0.9, y: cy - 0.9, w: 1.8, h: 1.8, margin: 0, align: "center", valign: "middle", fontFace: F.head, color: "FFFFFF",
    });
    for (let i = 0; i < items.length; i++) {
      const [label, Comp] = items[i];
      const [x, y] = pts[i];
      h.iconCircle(s, await icon(Comp, C.violet), x - 0.42, y - 0.42, 0.84, "FFFFFF");
      s.addShape(h.S.OVAL, { x: x - 0.42, y: y - 0.42, w: 0.84, h: 0.84, fill: { type: "none" }, line: { color: C.violetText, width: 1.25 } });
      s.addText(label, { x: x - 1.0, y: y + 0.45, w: 2.0, h: 0.3, margin: 0, align: "center", fontFace: F.head, fontSize: 12.5, color: C.text });
    }
    s.addText("Strip away the UI and a coding agent is a model plus a harness that gives it:", {
      x: 7.0, y: 1.75, w: 5.7, h: 0.8, margin: 0, valign: "top", fontFace: F.head, fontSize: 18, color: C.text,
    });
    const gives = [
      ["tools", " it can call"], ["a plan", " it can follow and adapt"], ["memory", " that survives turns and sessions"],
      ["approvals", " so risky actions need a human's OK"], ["observability", " so you can see what it did"], ["a way to deploy", " it as a real service"],
    ];
    s.addText(gives.map(([b, rest], i) => [
      { text: b, options: { bold: true, color: C.violetDeep, bullet: { indent: 16 } } },
      { text: rest, options: { color: C.muted, breakLine: i < gives.length - 1 } },
    ]).flat(), { x: 7.0, y: 2.6, w: 5.7, h: 2.4, margin: 0, valign: "top", fontFace: F.body, fontSize: 14.5, paraSpaceAfter: 4 });
    h.card(s, 7.0, 5.2, 5.73, 1.45, C.violetSoft, C.violetSoft);
    s.addText("Agent Framework ships these as composable building blocks — and a harness that assembles them in one call:", {
      x: 7.2, y: 5.3, w: 5.35, h: 0.6, margin: 0, valign: "top", fontFace: F.body, fontSize: 12.5, color: C.text,
    });
    h.pill(s, "create_harness_agent(...)", { x: 7.2, y: 6.0, w: 2.4, h: 0.4, fill: C.codeBg, color: C.codeType, font: F.code, fontSize: 11, bold: false });
    h.pill(s, "chatClient.AsHarnessAgent(...)", { x: 9.72, y: 6.0, w: 2.85, h: 0.4, fill: C.codeBg, color: C.codeType, font: F.code, fontSize: 11, bold: false });
    h.footer(s, 3);
    s.addNotes(
      "The core idea of the series: a claw — think coding agent — is a model plus a harness. The harness is the loop and the " +
      "plumbing: tool calling, a plan, memory, approvals, telemetry, hosting. You could hand-roll all of it; Agent Framework " +
      "gives you each piece as a provider, middleware or tool, plus a harness factory that wires them together.",
    );
  }

  // ---------- 4. Why now ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Intro");
    h.title(s, "Why now? The harness multiplies a capable model");
    const tiles = [
      [fa.FaClipboardList, "Instruction following", "Yours and the harness's layered instructions — modes, todos, approvals, skills."],
      [fa.FaWrench, "Reliable tool calling", "The right tool, with valid arguments, turn after turn."],
      [fa.FaScroll, "Long context", "History, files, skill bodies and tool results fit in the window."],
      [fa.FaRoute, "Multi-step reasoning", "Stick to a plan, adapt it, and know when to ask."],
    ];
    for (let i = 0; i < tiles.length; i++) {
      const [Comp, head, body] = tiles[i];
      const x = 0.6 + i * 3.1;
      h.card(s, x, 1.75, 2.88, 2.75);
      h.iconCircle(s, await icon(Comp, "FFFFFF"), x + 0.3, 2.05, 0.78, C.violet);
      s.addText(head, { x: x + 0.3, y: 3.0, w: 2.4, h: 0.4, margin: 0, fontFace: F.head, fontSize: 15.5, color: C.text });
      s.addText(body, { x: x + 0.3, y: 3.42, w: 2.4, h: 0.95, margin: 0, valign: "top", fontFace: F.body, fontSize: 12, color: C.muted });
    }
    h.card(s, 0.6, 4.85, 12.13, 1.75, C.ink, C.ink);
    h.iconCircle(s, await icon(fa.FaLightbulb, C.ink), 0.95, 5.3, 0.85, C.amberBright);
    s.addText([
      { text: "Use a current, high-capability model. ", options: { bold: true, color: "FFFFFF" } },
      { text: "This workshop runs on gpt-5.5 in Microsoft Foundry (Responses API). Older or smaller models follow your instructions — and the harness's — less fully, and need more hand-holding.", options: { color: "D6D9EE" } },
    ], { x: 2.05, y: 5.05, w: 10.4, h: 1.35, margin: 0, valign: "middle", fontFace: F.body, fontSize: 15 });
    h.footer(s, 4);
    s.addNotes(
      "Claws feel new because only recently could models juggle this many layered instructions and call tools dependably " +
      "enough for the loop to hold. Every turn depends on the model following your instructions AND the harness's. " +
      "We'll even see in Module 3 that a skill's one-line description is effectively a routing prompt.",
    );
  }

  // ---------- 5. The running example ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Intro · our running example");
    h.title(s, "One assistant across the session: a personal finance claw");
    const rows = [
      [fa.FaDollarSign, "Looks up prices", "custom get_stock_price tool (mock data)"],
      [fa.FaGlobe, "Finds market news", "hosted web search, with citations"],
      [fa.FaFileCsv, "Reads your portfolio", "file access — portfolio.csv"],
      [fa.FaFileAlt, "Drafts reports", "file writes, after your approval"],
      [fa.FaExchangeAlt, "Places trades", "always needs your OK (simulated)"],
      [fa.FaBrain, "Remembers you", "file memory + Foundry memory"],
      [fa.FaBook, "Values and scores risk", "skills, scripts and CodeAct"],
      [fa.FaProjectDiagram, "Researches in parallel", "background agents"],
    ];
    for (let i = 0; i < rows.length; i++) {
      const [Comp, head, body] = rows[i];
      const y = 1.7 + i * 0.6;
      h.iconCircle(s, await icon(Comp, C.violet), 0.6, y, 0.46, C.violetSoft);
      s.addText([
        { text: head, options: { bold: true, color: C.text } },
        { text: `  —  ${body}`, options: { color: C.muted } },
      ], { x: 1.2, y, w: 5.7, h: 0.46, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13.5 });
    }
    h.codeCard(s, {
      x: 7.15, y: 1.7, w: 5.58, h: 3.95, label: "setup — about 5 minutes", lang: "bash", fontSize: 10.5,
      code: [
        "# 1. Foundry project + gpt-5.5 + memory + App Insights",
        "az login",
        "./scripts/provision.ps1       # Bicep; writes .env",
        "",
        "# 2. Python",
        "cd python && uv sync",
        "uv run build_your_own_claw/claw_step01_meet_your_claw.py",
        "",
        "# 3. .NET",
        "cd dotnet && dotnet build",
        "dotnet run --project BuildYourOwnClaw/Claw_Step01_MeetYourClaw",
      ].join("\n"),
    });
    h.card(s, 7.15, 5.9, 5.58, 0.75, C.amberSoft, C.amberSoft);
    s.addText("Illustrative sample — not financial advice. Prices are mock data and trades are simulated.", {
      x: 7.35, y: 5.9, w: 5.2, h: 0.75, margin: 0, valign: "middle", fontFace: F.body, fontSize: 12, color: C.amber,
    });
    h.footer(s, 5);
    s.addNotes(
      "One running example: a personal finance assistant. It's a good vehicle because some tools are harmless lookups and " +
      "some are consequential (trades, writing files), and some tasks need a plan. Setup is one Bicep deployment that writes a .env " +
      "both languages read; then uv sync or dotnet build.",
    );
  }
};
