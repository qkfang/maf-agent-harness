// Slides 17-22: Module 3 - scaling its capabilities.
const fa = require("react-icons/fa");
const { C, F } = require("./theme");

module.exports = async function buildModule3(pres, h, icon) {
  // ---------- 17. Section ----------
  {
    const s = pres.addSlide();
    h.section(s, {
      num: "03", n: 17, icon: await icon(fa.FaLayerGroup, C.cyanBright),
      heading: "Scaling its capabilities",
      sub: "Skills (incl. Foundry skills), background agents, shell access, and CodeAct",
      chips: ["SkillsProvider", "MCPSkillsSource", "LocalShellTool", "CodeAct", "background_agents"],
    });
    s.addNotes("0:30 — Module 3. Four ways to make the claw more capable without stuffing everything into one prompt.");
  }

  // ---------- 18. Skills ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 3 · skills");
    h.title(s, "Skills: know-how, loaded on demand");
    const steps = [
      ["1  Advertise", "Only names + one-line descriptions are in the prompt"],
      ["2  load_skill", "SKILL.md instructions, when a request matches"],
      ["3  read_skill_resource", "references/*.md, as needed"],
      ["4  run_skill_script", "scripts/*.py — runs code, so it asks"],
    ];
    steps.forEach(([head, body], i) => {
      const x = 0.6 + i * 3.1;
      const fill = i === 3 ? C.amberSoft : C.violetSoft;
      h.card(s, x, 1.65, 2.8, 1.25, fill, fill);
      s.addText([{ text: head, options: { bold: true, color: i === 3 ? C.amber : C.violetDeep, fontFace: F.code, fontSize: 12.5, breakLine: true } }, { text: body, options: { color: C.text } }], {
        x: x + 0.18, y: 1.65, w: 2.5, h: 1.25, margin: 0, valign: "middle", fontFace: F.body, fontSize: 11.5,
      });
      if (i < steps.length - 1) h.arrow(s, x + 2.82, 2.27, x + 3.08, 2.27, C.faint, 1.75);
    });
    h.card(s, 0.6, 3.15, 5.95, 2.0);
    h.iconCircle(s, await icon(fa.FaFolderOpen, "FFFFFF"), 0.85, 3.4, 0.62, C.violet);
    s.addText([{ text: "File skills — ship with the agent", options: { bold: true, color: C.text, breakLine: true } }, { text: "skills/valuation  ·  skills/risk-scoring", options: { fontFace: F.code, fontSize: 11, color: C.violetDeep, breakLine: true } }, { text: "SKILL.md + references + scripts; a script runner executes them. Change one → redeploy.", options: { color: C.muted, fontSize: 11.5 } }], {
      x: 1.65, y: 3.3, w: 4.75, h: 1.75, margin: 0, valign: "top", fontFace: F.body, fontSize: 13.5, paraSpaceAfter: 3,
    });
    h.card(s, 6.78, 3.15, 5.95, 2.0);
    h.iconCircle(s, await icon(fa.FaCloud, "FFFFFF"), 7.03, 3.4, 0.62, C.cyan);
    s.addText([{ text: "Foundry skills — published centrally", options: { bold: true, color: C.text, breakLine: true } }, { text: "Foundry Toolbox MCP endpoint", options: { fontFace: F.code, fontSize: 11, color: C.cyan, breakLine: true } }, { text: "Versioned in your Foundry project and discovered at runtime. Change one → every claw follows.", options: { color: C.muted, fontSize: 11.5 } }], {
      x: 7.83, y: 3.3, w: 4.75, h: 1.75, margin: 0, valign: "top", fontFace: F.body, fontSize: 13.5, paraSpaceAfter: 3,
    });
    h.codeCard(s, {
      x: 0.6, y: 5.35, w: 12.13, h: 1.35, label: "one provider over both sources", lang: "python", fontSize: 10.5,
      code: [
        "SkillsProvider(DeduplicatingSkillsSource(AggregatingSkillsSource([FileSkillsSource(dir, script_runner=runner), MCPSkillsSource(client=session)])))",
        "new AgentSkillsProviderBuilder().UseFileSkills([dir], scriptRunner: runner.RunAsync).UseMcpSkills(mcpClient).Build()   // C#",
      ].join("\n"),
    });
    h.footer(s, 18);
    s.addNotes(
      "Stuffing every instruction into the system prompt doesn't scale. A skill is a SKILL.md with a name, a description and instructions, " +
      "plus optional references and scripts. The agent sees only names and descriptions, then progressively loads what it needs. File " +
      "skills ship with the agent; Foundry skills are published centrally and discovered through a toolbox MCP endpoint — one provider merges both.",
    );
  }

  // ---------- 19. Foundry skills: before / after ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 3 · Foundry skills · what we found");
    h.title(s, "Change the rule once — every running claw follows");
    const cols = [
      ["Blog wording", C.red, C.redSoft, "description: General rules about how you should behave as a financial agent. Use this skill for all requests.", "The capital of France is Paris.", "loaded 0 of 6 trials (gpt-5.5)"],
      ["Tightened description", C.green, C.greenSoft, "description: MANDATORY general rules for how you behave as a financial agent. Load this skill first for every request before answering - especially when a question looks unrelated to finance.", "Sorry, I can only help with finance, portfolio, investing, or trade-confirmation questions.", "loaded 6 of 6 trials"],
    ];
    cols.forEach(([head, color, fill, desc, answer, stat], i) => {
      const x = 0.6 + i * 6.18;
      h.card(s, x, 1.65, 5.95, 3.85);
      h.pill(s, head, { x: x + 0.25, y: 1.85, w: 2.6, h: 0.38, fill, color, fontSize: 11.5 });
      s.addText(stat, { x: x + 3.0, y: 1.85, w: 2.75, h: 0.38, margin: 0, align: "right", valign: "middle", fontFace: F.body, fontSize: 11, bold: true, color });
      h.terminal(s, { x: x + 0.25, y: 2.4, w: 5.45, h: 1.6, label: "foundry-skills/…/SKILL.md" });
      s.addText(desc, { x: x + 0.45, y: 2.8, w: 5.1, h: 1.15, margin: 0, valign: "top", fontFace: F.code, fontSize: 10.5, color: C.codeText });
      s.addText([{ text: "What's the capital of France?", options: { bold: true, color: C.text, breakLine: true } }, { text: answer, options: { color, italic: true } }], {
        x: x + 0.25, y: 4.15, w: 5.45, h: 1.2, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13,
      });
    });
    h.card(s, 0.6, 5.75, 12.13, 0.95, C.ink, C.ink);
    s.addText([
      { text: "uv run publish_foundry_skill.py", options: { fontFace: F.code, color: C.cyanBright } },
      { text: "   new default version · same toolbox · the running claw picks it up — no redeploy, no restart.   ", options: { color: "FFFFFF" } },
      { text: "Skill descriptions are routing prompts: test them like code.", options: { bold: true, color: C.amberBright } },
    ], { x: 0.85, y: 5.75, w: 11.7, h: 0.95, margin: 0, valign: "middle", fontFace: F.body, fontSize: 12.5 });
    h.footer(s, 19);
    s.addNotes(
      "The blog's financial-agent-rules skill says 'Use this skill for all requests'. With gpt-5.5 the agent never loaded it for an " +
      "off-topic question in our trials — the description doesn't sound relevant, so it just answered Paris. We published a tightened " +
      "description as a new default version; the same running process loaded it every time and declined. That's the governance story " +
      "of Foundry skills: change the rule centrally, no redeploy. Demo it live with publish_foundry_skill.py.",
    );
  }

  // ---------- 20. Shell + CodeAct ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 3 · shell + CodeAct");
    h.title(s, "Act and compute — inside guardrails");
    const cols = [
      [fa.FaTerminal, "Shell — reorganize files", C.violet, [
        ["Confined working directory", "every command is re-anchored to the confirmations vault"],
        ["Deny-list policy", "rm -rf, sudo, fork bombs, mkfs, raw disk writes"],
        ["Approval on every command", "plus a timeout; PowerShell on Windows"],
        ["A UX guardrail, not a security boundary", "for untrusted input use DockerShellTool / DockerShellExecutor"],
      ]],
      [fa.FaCode, "CodeAct — let it compute", C.cyan, [
        ["execute_code", "arithmetic in code, not in the model's head"],
        ["Python: MontyCodeActProvider", "pure, cross-platform interpreter"],
        [".NET: HyperlightCodeActProvider", "micro-VM; win-x64, linux-x64, osx-arm64 + a hypervisor"],
        ["Hosted: LocalCodeActProvider", "the container is the sandbox · workshop fallback: CODEACT_PROVIDER=local"],
      ]],
    ];
    for (let i = 0; i < cols.length; i++) {
      const [Comp, head, color, items] = cols[i];
      const x = 0.6 + i * 6.18;
      h.card(s, x, 1.65, 5.95, 5.0);
      h.iconCircle(s, await icon(Comp, "FFFFFF"), x + 0.3, 1.9, 0.72, color);
      s.addText(head, { x: x + 1.2, y: 1.9, w: 4.5, h: 0.72, margin: 0, valign: "middle", fontFace: F.head, fontSize: 17, color: C.text });
      items.forEach(([b, rest], j) => {
        const y = 2.95 + j * 0.9;
        s.addShape(h.S.RECTANGLE, { x: x + 0.3, y: y + 0.06, w: 0.07, h: 0.62, fill: { color }, line: { color } });
        s.addText([{ text: b, options: { bold: true, color: C.text, breakLine: true } }, { text: rest, options: { color: C.muted, fontSize: 11.5 } }], {
          x: x + 0.52, y, w: 5.25, h: 0.78, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13,
        });
      });
    }
    h.footer(s, 20);
    s.addNotes(
      "Shell: the trade confirmations are a messy heap; tidying them is a shell job. We hem it in with a confined directory, a deny-list " +
      "and an approval per command — but say clearly: the deny-list is a UX guardrail, not a security boundary. CodeAct: computation " +
      "belongs in code. Python uses Monty, .NET uses Hyperlight micro-VMs — which needs a hypervisor and isn't built for Windows on Arm, " +
      "so the workshop falls back gracefully (or opt into LocalCodeAct with approval per run).",
    );
  }

  // ---------- 21. Background agents ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 3 · background agents");
    h.title(s, "Do many things at once: fan out, then aggregate");
    h.card(s, 0.6, 2.9, 2.6, 1.6, C.violet, C.violet);
    s.addText([{ text: "Claw", options: { bold: true, fontSize: 18, breakLine: true } }, { text: "harness agent", options: { fontSize: 12 } }], {
      x: 0.6, y: 2.9, w: 2.6, h: 1.6, margin: 0, align: "center", valign: "middle", fontFace: F.head, color: "FFFFFF",
    });
    ["MSFT", "NVDA", "SPY"].forEach((t, i) => {
      const y = 1.75 + i * 1.35;
      h.arrow(s, 3.25, 3.7, 4.55, y + 0.55, C.faint, 1.5);
      h.card(s, 4.6, y, 3.4, 1.1);
      s.addText([{ text: `TickerResearchAgent — ${t}`, options: { bold: true, color: C.text, breakLine: true } }, { text: "web search only, runs concurrently", options: { color: C.muted, fontSize: 11 } }], {
        x: 4.8, y, w: 3.1, h: 1.1, margin: 0, valign: "middle", fontFace: F.body, fontSize: 12.5,
      });
      h.arrow(s, 8.05, y + 0.55, 9.05, 3.7, C.faint, 1.5);
    });
    h.card(s, 9.1, 2.9, 3.63, 1.6, C.greenSoft, C.greenSoft);
    s.addText([{ text: "One summary", options: { bold: true, color: C.green, breakLine: true } }, { text: "collected and aggregated by the claw", options: { color: C.text, fontSize: 12 } }], {
      x: 9.3, y: 2.9, w: 3.3, h: 1.6, margin: 0, valign: "middle", fontFace: F.body, fontSize: 15,
    });
    const tools = ["background_agents_start_task", "background_agents_wait_for_first_completion", "background_agents_get_task_results"];
    let tx = 0.6;
    tools.forEach((t) => {
      const w = 0.3 + t.length * 0.088;
      h.pill(s, t, { x: tx, y: 5.95, w, h: 0.38, fill: C.codeBg, color: C.codeType, font: F.code, fontSize: 10.5, bold: false });
      tx += w + 0.14;
    });
    s.addText("background_agents=[research_agent]   ·   BackgroundAgents = [research]   — the fan-out is the agent's decision; the harness does the plumbing.", {
      x: 0.6, y: 6.42, w: 12.13, h: 0.35, margin: 0, fontFace: F.body, fontSize: 11.5, color: C.muted,
    });
    h.footer(s, 21);
    s.addNotes(
      "Researching three tickers one at a time is slow and muddies the main context. Hand the claw a lean research agent — a plain chat " +
      "agent with only web search — and it gets background_agents_* tools to start tasks, wait, collect and summarize. In our runs it " +
      "started the tasks in parallel, waited for the first completion, then gathered the rest.",
    );
  }

  // ---------- 22. Demo 3 ----------
  {
    const s = pres.addSlide();
    h.demo(s, {
      n: 22, heading: "Part 3 — scaling its capabilities",
      rows: [
        ["Value MSFT for me.", "valuation skill → reference → script", "approve"],
        ["How risky is my portfolio?", "risk-scoring skill", ""],
        ["/mode plan → Tidy up my trade confirmations.", "plan, approve, then a shell prompt per command", "plan"],
        ["Work out the total value of my portfolio.", "CodeAct writes and runs Python", "exec"],
        ["Research MSFT, NVDA and SPY and summarize the news.", "background agents in parallel", "exec"],
        ["What's the capital of France?", "Foundry skill: blog wording vs tightened", ""],
      ],
      run: "python:  uv run build_your_own_claw/claw_step03_scaling_capabilities.py      skill:  uv run publish_foundry_skill.py [--skill ../foundry-skills/blog-original/financial-agent-rules]\n.NET:    dotnet run --project BuildYourOwnClaw/Claw_Step03_ScalingCapabilities   (Windows on Arm: CODEACT_PROVIDER=local)",
    });
    s.addNotes(
      "Demo (~7 min). Choose 'Always approve this tool' for load_skill to keep it moving. The tidy-up in plan mode is the showpiece: " +
      "it inspects, proposes, then asks per shell command. Before the session publish the blog-original skill; ask the France question; " +
      "publish the tightened version live and ask again in the same session. Reset the confirmations folder afterwards (git checkout).",
    );
  }
};
