// Slides 11-16: Module 2 - working with your data, safely.
const fa = require("react-icons/fa");
const { C, F } = require("./theme");

module.exports = async function buildModule2(pres, h, icon) {
  // ---------- 11. Section ----------
  {
    const s = pres.addSlide();
    h.section(s, {
      num: "02", n: 11, icon: await icon(fa.FaShieldAlt, C.cyanBright),
      heading: "Working with your data, safely",
      sub: "File access, approvals for risky actions, and durable memory",
      chips: ["FileAccessProvider", "approval_mode", "auto-approval rules", "file memory", "FoundryMemoryProvider"],
    });
    s.addNotes("0:17 — Module 2. The claw can talk about markets but can't touch your data, and nothing stops it acting on a whim.");
  }

  // ---------- 12. File access ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 2 · file access");
    h.title(s, "Give it your data — scoped to one folder");
    h.codeCard(s, {
      x: 0.6, y: 1.65, w: 6.7, h: 1.7, label: "Python", lang: "python", fontSize: 11,
      code: [
        "agent = create_harness_agent(",
        "    client=client, agent_instructions=FINANCE_INSTRUCTIONS,",
        "    tools=[get_stock_price, place_trade],",
        "    file_access_store=FileSystemAgentFileStore(\"working\"),",
        ")",
      ].join("\n"),
    });
    h.codeCard(s, {
      x: 0.6, y: 3.55, w: 6.7, h: 1.55, label: "C#", lang: "csharp", fontSize: 11,
      code: [
        "AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions",
        "{",
        "    FileAccessStore = new FileSystemAgentFileStore(workingDir),",
        "    ChatOptions = new ChatOptions { /* instructions, tools */ },",
        "});",
      ].join("\n"),
    });
    s.addText("Tools the agent gets", { x: 7.65, y: 1.65, w: 5.0, h: 0.35, margin: 0, fontFace: F.head, fontSize: 14, color: C.text });
    s.addText("Read-only", { x: 7.65, y: 2.05, w: 5.0, h: 0.3, margin: 0, fontFace: F.body, fontSize: 11, bold: true, color: C.green });
    [["file_access_read", 7.65, 2.4], ["file_access_read_lines", 10.12, 2.4], ["file_access_ls", 7.65, 2.85], ["file_access_grep", 10.12, 2.85]].forEach(([t, x, y]) =>
      h.pill(s, t, { x, y, w: 2.35, h: 0.36, fill: C.greenSoft, color: C.green, font: F.code, fontSize: 10.5, bold: false }));
    s.addText("Modify the store", { x: 7.65, y: 3.4, w: 5.0, h: 0.3, margin: 0, fontFace: F.body, fontSize: 11, bold: true, color: C.amber });
    [["file_access_write", 7.65, 3.75], ["file_access_replace", 10.12, 3.75], ["file_access_replace_lines", 7.65, 4.2], ["file_access_delete", 10.12, 4.2]].forEach(([t, x, y]) =>
      h.pill(s, t, { x, y, w: 2.35, h: 0.36, fill: C.amberSoft, color: C.amber, font: F.code, fontSize: 10.5, bold: false }));
    h.card(s, 0.6, 5.35, 12.13, 1.3, C.violetSoft, C.violetSoft);
    s.addImage({ data: await icon(fa.FaQuoteLeft, C.violet), x: 0.85, y: 5.6, w: 0.45, h: 0.45 });
    s.addText("The user's holdings live in portfolio.csv. Read it before answering questions about their portfolio, and never modify it unless asked. When asked for a report, write it to a Markdown file (e.g. reports/portfolio-review.md) and tell the user where you saved it.", {
      x: 1.5, y: 5.45, w: 11.0, h: 1.1, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13, italic: true, color: C.text,
    });
    h.footer(s, 12);
    s.addNotes(
      "File access is a harness provider over a store — here a folder with portfolio.csv. The agent gets read, list, grep, write, " +
      "replace and delete tools scoped to that store, and our instructions say how to use them. In a hosted environment you'd swap " +
      "the folder for an external store such as blob storage.",
    );
  }

  // ---------- 13. Approvals ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 2 · approvals");
    h.title(s, "Risky actions wait for a human");
    h.codeCard(s, {
      x: 0.6, y: 1.65, w: 6.35, h: 1.85, label: "Python — mark the tool approval-required", lang: "python", fontSize: 11,
      code: [
        "@tool(approval_mode=\"always_require\")",
        "def place_trade(symbol: str,",
        "                action: Literal[\"buy\", \"sell\"],",
        "                quantity: int) -> str: ...",
      ].join("\n"),
    });
    h.codeCard(s, {
      x: 0.6, y: 3.7, w: 6.35, h: 1.45, label: "C# — wrap it", lang: "csharp", fontSize: 11,
      code: [
        "new ApprovalRequiredAIFunction(",
        "    AIFunctionFactory.Create(PlaceTrade, \"place_trade\"));",
      ].join("\n"),
    });
    h.terminal(s, { x: 7.25, y: 1.65, w: 5.48, h: 3.5, label: "what you see", fill: C.ink2 });
    const prompt = [
      ["Tool approval:", C.amberBright], ["place_trade(symbol: \"MSFT\",", "FFFFFF"], ["            action: \"buy\", quantity: 10)", "FFFFFF"], [" ", "FFFFFF"],
      ["> Approve this call", C.greenBright], ["  Always approve this tool (any arguments)", "D6D9EE"],
      ["  Always approve this tool with these arguments", "D6D9EE"], ["  Deny", "D6D9EE"],
    ];
    s.addText(prompt.map(([t, c], i) => ({ text: t, options: { color: c, breakLine: i < prompt.length - 1 } })), {
      x: 7.5, y: 2.1, w: 5.1, h: 2.9, margin: 0, valign: "top", fontFace: F.code, fontSize: 11.5,
    });
    const notes = [
      [fa.FaUserClock, "Standing approvals live in the session", "“Always approve…” lasts for the session, travels with /session-export, never leaks into a new session."],
      [fa.FaUndoAlt, "Deny, and the agent adapts", "The harness returns the decision to the model, which explains or proposes something else."],
    ];
    for (let i = 0; i < notes.length; i++) {
      const [Comp, head, body] = notes[i];
      const x = 0.6 + i * 6.15;
      h.card(s, x, 5.45, 5.98, 1.2);
      h.iconCircle(s, await icon(Comp, "FFFFFF"), x + 0.22, 5.68, 0.72, C.amber);
      s.addText([{ text: head, options: { bold: true, color: C.text, breakLine: true } }, { text: body, options: { color: C.muted, fontSize: 11.5 } }], {
        x: x + 1.12, y: 5.5, w: 4.7, h: 1.1, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13,
      });
    }
    h.footer(s, 13);
    s.addNotes(
      "Reading is often safe; placing a trade never is. Mark the tool approval-required and the harness emits an approval request " +
      "instead of running it. The console offers four choices — including two flavours of 'don't ask again', stored as standing " +
      "approvals in the session state.",
    );
  }

  // ---------- 14. Auto-approval rules ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 2 · auto-approval rules");
    h.title(s, "Friction only where it matters");
    const chain = [
      ["Tool call", "any tool", C.muted, "FFFFFF"],
      ["Rule 1", "read-only file tools → approve", C.green, C.greenSoft],
      ["Rule 2 (yours)", "place_trade under $1,000 → approve", C.green, C.greenSoft],
      ["Ask a human", "everything else", C.amber, C.amberSoft],
    ];
    chain.forEach(([head, body, color, fill], i) => {
      const x = 0.6 + i * 3.1;
      h.card(s, x, 1.7, 2.75, 1.05, fill, fill === "FFFFFF" ? C.line : fill);
      s.addText([{ text: head, options: { bold: true, color, breakLine: true } }, { text: body, options: { color: C.text, fontSize: 11.5 } }], {
        x: x + 0.18, y: 1.7, w: 2.45, h: 1.05, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13.5,
      });
      if (i < chain.length - 1) h.arrow(s, x + 2.77, 2.22, x + 3.08, 2.22, C.faint, 1.75);
    });
    s.addText("Rules run in order — the first to return true wins; false falls through to the next rule or the prompt.", {
      x: 0.6, y: 2.85, w: 12.13, h: 0.35, margin: 0, fontFace: F.body, fontSize: 12, italic: true, color: C.muted,
    });
    h.codeCard(s, {
      x: 0.6, y: 3.35, w: 7.2, h: 3.3, label: "Python — claw_step02b_auto_approve_small_trades.py", lang: "python", fontSize: 11,
      code: [
        "def auto_approve_small_trades(call: Content) -> bool:",
        "    if call.name != \"place_trade\":",
        "        return False          # not our tool: prompt as usual",
        "    args = call.parse_arguments() or {}",
        "    price = get_stock_price(args[\"symbol\"])[\"price\"]",
        "    return int(args[\"quantity\"]) * price < 1_000",
        "",
        "auto_approval_rules=[",
        "    FileAccessProvider.read_only_tools_auto_approval_rule,",
        "    auto_approve_small_trades,",
        "]",
      ].join("\n"),
    });
    h.card(s, 8.1, 3.35, 4.63, 0.95, C.greenSoft, C.greenSoft);
    s.addText([{ text: "Buy 2 AAPL  ≈ $459", options: { bold: true, color: C.green, breakLine: true } }, { text: "auto-approved — no prompt", options: { color: C.text } }], {
      x: 8.3, y: 3.35, w: 4.3, h: 0.95, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13,
    });
    h.card(s, 8.1, 4.45, 4.63, 0.95, C.amberSoft, C.amberSoft);
    s.addText([{ text: "Buy 10 MSFT  ≈ $4,630", options: { bold: true, color: C.amber, breakLine: true } }, { text: "you're asked to approve", options: { color: C.text } }], {
      x: 8.3, y: 4.45, w: 4.3, h: 0.95, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13,
    });
    s.addText([
      { text: ".NET 1.28: ", options: { bold: true, color: C.text } },
      { text: "a rule is Func<ToolAutoApprovalRuleContext, ValueTask<bool>> — read context.FunctionCallContent (the blog shows the earlier shape). Both versions are in Step 2b.", options: { color: C.muted } },
    ], { x: 8.1, y: 5.55, w: 4.63, h: 1.1, margin: 0, valign: "top", fontFace: F.body, fontSize: 11.5 });
    h.footer(s, 14);
    s.addNotes(
      "By default every file-access call asks — safe, but noisy. The file-access provider ships a rule that auto-approves its " +
      "read-only tools. A rule is just a callback, so encode your own policy: auto-approve trades under $1,000. Security note: rules " +
      "can match by tool name, so make sure no other tool can register under a trusted name.",
    );
  }

  // ---------- 15. Memory ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 2 · durable memory");
    h.title(s, "Remember across sessions — two complementary ways");
    const head = (t, fill) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: fill }, fontFace: F.head, fontSize: 14 } });
    const lab = (t) => ({ text: t, options: { bold: true, color: C.text, fill: { color: "EEF0F7" } } });
    const rows = [
      [{ text: "", options: { fill: { color: C.paper } } }, head("File memory", C.violet), head("Foundry memory", C.cyan)],
      [lab("Granularity"), "Coarse — whole files", "Fine — individual facts"],
      [lab("Written by"), "The agent, explicitly (file_memory_* tools)", "Microsoft Foundry, automatically (facts extracted)"],
      [lab("Good for"), "Documents the agent curates: watchlist, notes", "Ambient facts: “conservative investor”, “saving for a house”"],
      [lab("Lives in"), "agent-file-memory/<session-id>/ — or a store you choose", "A managed memory store, scoped to a user"],
      [lab("Turn on"), "On by default", "FoundryMemoryProvider + an embedding model"],
    ];
    s.addTable(rows, {
      x: 0.6, y: 1.65, w: 12.13, colW: [2.0, 5.065, 5.065], rowH: 0.62,
      fontFace: F.body, fontSize: 13, color: C.text, valign: "middle", margin: [0.04, 0.14, 0.04, 0.14], // table cells: [t, r, b, l] in inches
      border: { type: "solid", pt: 0.75, color: C.line }, fill: { color: "FFFFFF" },
    });
    h.card(s, 0.6, 5.65, 12.13, 1.0, C.greenSoft, C.greenSoft);
    h.iconCircle(s, await icon(fa.FaCheck, "FFFFFF"), 0.85, 5.83, 0.62, C.green);
    s.addText([
      { text: "Verified live: ", options: { bold: true, color: C.green } },
      { text: "a brand-new session answered “You're a conservative investor saving for a house…” from Foundry memory. File memory comes back with /session-import.", options: { color: C.text } },
    ], { x: 1.65, y: 5.65, w: 10.9, h: 1.0, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13 });
    h.footer(s, 15);
    s.addNotes(
      "You usually want both. File memory is coarse and explicit — the agent decides to save a watchlist file; it's keyed by session id, " +
      "so export/import the session to re-link it. Foundry memory is fine-grained and automatic — the service extracts facts and recalls " +
      "them for the same user in any session. In production scope it to the signed-in user, and batch updates with a delay.",
    );
  }

  // ---------- 16. Demo 2 ----------
  {
    const s = pres.addSlide();
    h.demo(s, {
      n: 16, heading: "Part 2 — your data, safely",
      rows: [
        ["What's in my portfolio?", "read-only file tool — auto-approved", "exec"],
        ["Write me a short report on my portfolio and save it.", "a write → approval prompt", "approve"],
        ["I'm a conservative investor saving for a house…", "a durable fact for Foundry memory", ""],
        ["Buy 10 shares of MSFT.", "approve · always approve · deny", "approve"],
        ["Add SPY to my watchlist.", "file memory → watchlist.md", ""],
        ["/exit → relaunch → What do you know about me?", "recalled in a brand-new session", "exec"],
        ["Step 2b: Buy 2 shares of AAPL / Buy 10 shares of MSFT", "small trade auto-approved, large one asks", "approve"],
      ],
      run: "python:  uv run build_your_own_claw/claw_step02_working_with_data.py   ·   claw_step02b_auto_approve_small_trades.py\n.NET:    dotnet run --project BuildYourOwnClaw/Claw_Step02_WorkingWithData   ·   Claw_Step02b_SmallTradeRule",
    });
    s.addNotes(
      "Demo (~6 min). Show the auto-approved read (no prompt), then the write prompt. Approve one trade, then pick 'Always approve this " +
      "tool' and buy again — no prompt. Restart and ask what it knows about you: Foundry memory answers in a new session. Then Step 2b: " +
      "the custom rule lets a small trade through but still asks for the large one.",
    );
  }
};
