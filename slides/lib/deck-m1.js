// Slides 6-10: Module 1 - meet your agent harness and claw.
const fa = require("react-icons/fa");
const { C, F } = require("./theme");

module.exports = async function buildModule1(pres, h, icon) {
  // ---------- 6. Section ----------
  {
    const s = pres.addSlide();
    h.section(s, {
      num: "01", n: 6, icon: await icon(fa.FaTerminal, C.cyanBright),
      heading: "Meet your agent harness and claw",
      sub: "A minimal harness, a custom tool, web search, and planning",
      chips: ["create_harness_agent", "AsHarnessAgent", "TodoProvider", "AgentModeProvider", "web search"],
    });
    s.addNotes("0:05 — Module 1. We stand up the loop and give the claw its first three abilities. Most of it comes for free.");
  }

  // ---------- 7. Chat client -> harness ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 1 · two steps");
    h.title(s, "From chat client to harness in one call");
    h.codeCard(s, {
      x: 0.6, y: 1.75, w: 5.915, h: 3.95, label: "Python — claw_step01_meet_your_claw.py", lang: "python", fontSize: 12,
      code: [
        "# Reads FOUNDRY_PROJECT_ENDPOINT + FOUNDRY_MODEL",
        "client = FoundryChatClient(credential=AzureCliCredential())",
        "",
        "def get_stock_price(",
        "    symbol: Annotated[str, \"Ticker, e.g. MSFT or AAPL.\"],",
        ") -> dict[str, object]:",
        "    \"\"\"Get the latest (delayed) stock price.\"\"\"",
        "    ...",
        "",
        "agent = create_harness_agent(",
        "    client=client,",
        "    agent_instructions=FINANCE_INSTRUCTIONS,",
        "    tools=get_stock_price,",
        ")",
      ].join("\n"),
    });
    h.codeCard(s, {
      x: 6.815, y: 1.75, w: 5.915, h: 3.95, label: "C# — Claw_Step01_MeetYourClaw/Program.cs", lang: "csharp", fontSize: 12,
      code: [
        "IChatClient chatClient = new AIProjectClient(",
        "        new Uri(endpoint), new DefaultAzureCredential())",
        "    .GetProjectOpenAIClient()",
        "    .GetResponsesClient()",
        "    .AsIChatClient(deploymentName);",
        "",
        "AIAgent agent = chatClient.AsHarnessAgent(",
        "    new HarnessAgentOptions",
        "    {",
        "        ChatOptions = new ChatOptions",
        "        {",
        "            Instructions = instructions,",
        "            Tools = [StockTools.CreateGetStockPriceTool()],",
        "        },",
        "    });",
      ].join("\n"),
    });
    s.addText([
      { text: "Any chat client works ", options: { bold: true, color: C.text } },
      { text: "— Azure OpenAI, OpenAI, Anthropic, Gemini, Ollama, … We use Microsoft Foundry (Responses API) for hosted web search, memory, skills, evals and hosting. The schema for get_stock_price is generated from its signature and descriptions.", options: { color: C.muted } },
    ], { x: 0.6, y: 6.0, w: 12.13, h: 0.7, margin: 0, valign: "top", fontFace: F.body, fontSize: 13 });
    h.footer(s, 7);
    s.addNotes(
      "Step 1: a chat client — here Foundry with the Responses API and Entra auth from az login. Step 2: wrap it in the harness. " +
      "We supply only what makes the agent ours: instructions and one custom tool. The tool returns mock prices so the sample has no " +
      "external dependency; in real life you'd call a market-data API.",
    );
  }

  // ---------- 8. What you get for free ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 1 · batteries included");
    h.title(s, "What that one call gives you");
    const tiles = [
      [fa.FaSyncAlt, "Function invocation", "Runs the tool-calling loop until the model has an answer."],
      [fa.FaHistory, "History persistence", "Saved after every call, so you can export and resume sessions."],
      [fa.FaTasks, "Todo lists", "todos_* tools: the agent writes and tracks its own task list. Try /todos."],
      [fa.FaRandom, "Plan and execute modes", "Switch with /mode — cyan is plan, green is execute."],
      [fa.FaGlobe, "Web search", "Hosted search with citations — needs a service that supports it (Foundry Responses does)."],
      [fa.FaFolderOpen, "File memory", "file_memory_* tools; a folder per session, e.g. watchlist.md."],
    ];
    for (let i = 0; i < tiles.length; i++) {
      const [Comp, head, body] = tiles[i];
      const x = 0.6 + (i % 3) * 4.14;
      const y = 1.75 + Math.floor(i / 3) * 2.1;
      h.card(s, x, y, 3.85, 1.8);
      h.iconCircle(s, await icon(Comp, "FFFFFF"), x + 0.25, y + 0.5, 0.7, i === 3 ? C.cyan : C.violet);
      s.addText(head, { x: x + 1.1, y: y + 0.42, w: 2.6, h: 0.42, margin: 0, valign: "middle", fontFace: F.head, fontSize: 15, color: C.text });
      s.addText(body, { x: x + 1.1, y: y + 0.86, w: 2.6, h: 0.85, margin: 0, valign: "top", fontFace: F.body, fontSize: 12, color: C.muted });
    }
    s.addText("On by default — and individually toggleable:", {
      x: 0.6, y: 5.95, w: 6, h: 0.32, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13, bold: true, color: C.text,
    });
    h.pillRow(s, ["disable_todo=True", "disable_web_search=True", "DisableTodoProvider = true", "DisableWebSearch = true"], {
      x: 0.6, y: 6.35, h: 0.38, fill: C.codeBg, color: C.codeType, font: F.code, fontSize: 11, bold: false, gap: 0.16,
    });
    h.footer(s, 8);
    s.addNotes(
      "This is why web search and planning 'just work' — we never wrote that code. Everything is a building block you can toggle off " +
      "or pick up individually: web search is just a tool, modes and todos are context providers. Exercise in the lab guide: turn " +
      "todos and web search off and see the difference.",
    );
  }

  // ---------- 9. Plan mode ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 1 · planning");
    h.title(s, "Plan mode is structured output");
    const steps = [
      ["YOU", C.muted, "FFFFFF", ["“Review my watchlist and recommend some stocks to add”"]],
      ["PLAN", C.cyan, C.cyanSoft, ["Clarification — “Which goal fits you best?”", "Growth  ·  Income  ·  Lower risk"]],
      ["PLAN", C.cyan, C.cyanSoft, ["Approval — “Read your watchlist, price each ticker,", "search the news, suggest 3 additions. Approve?”"]],
      ["EXECUTE", C.green, C.greenSoft, ["After you approve, it works the todo list:", "todos_add → get_stock_price → web search → todos_complete"]],
    ];
    steps.forEach(([tag, color, fill, lines], i) => {
      const y = 1.75 + i * 1.22;
      h.card(s, 0.6, y, 7.05, 0.92, fill, fill === "FFFFFF" ? C.line : fill);
      h.pill(s, tag, { x: 0.82, y: y + 0.27, w: 1.12, h: 0.38, fill: color, color: "FFFFFF", fontSize: 10.5 });
      s.addText(lines.map((t, j) => ({ text: t, options: { breakLine: j < lines.length - 1 } })), {
        x: 2.12, y, w: 5.4, h: 0.92, margin: 0, valign: "middle", fontFace: F.body, fontSize: 12.5, color: C.text,
      });
      if (i < steps.length - 1) h.arrow(s, 1.38, y + 0.92, 1.38, y + 1.22, C.faint, 1.5);
    });
    h.codeCard(s, {
      x: 8.0, y: 1.75, w: 4.73, h: 2.45, label: "console sample — planning models", lang: "python", fontSize: 12,
      code: [
        "class PlanningResponse(BaseModel):",
        "    type: PlanningResponseType",
        "    # \"clarification\" | \"approval\"",
        "    questions: list[PlanningQuestion]",
        "",
        "class PlanningQuestion(BaseModel):",
        "    message: str  # question or plan",
        "    choices: list[str] | None = None",
      ].join("\n"),
    });
    s.addText([
      { text: "In plan mode the console asks for this schema", options: { bold: true, color: C.text, breakLine: true } },
      { text: "Python: options[\"response_format\"] = PlanningResponse", options: { fontFace: F.code, fontSize: 10.5, color: C.cyan, breakLine: true } },
      { text: ".NET: ChatResponseFormat.ForJsonSchema<PlanningResponse>()", options: { fontFace: F.code, fontSize: 10.5, color: C.cyan, breakLine: true } },
      { text: "Nothing executes until you approve. The schema lives in the console sample — copy and tailor it for your own UX.", options: { color: C.muted } },
    ], { x: 8.0, y: 4.5, w: 4.73, h: 2.1, margin: 0, valign: "top", fontFace: F.body, fontSize: 12.5, paraSpaceAfter: 6 });
    h.footer(s, 9);
    s.addNotes(
      "Why does plan mode ask questions and request approval while execute mode just works? Structured output. In plan mode the " +
      "console's planning observer sets a JSON-schema response format: either clarification questions with pickable choices, or a " +
      "single approval item whose message is the plan. Approve, and it flips to execute and works the todo list.",
    );
  }

  // ---------- 10. Demo 1 ----------
  {
    const s = pres.addSlide();
    h.demo(s, {
      n: 10, heading: "Part 1 — meet your claw",
      rows: [
        ["/mode execute", "quick lookups don't need a plan", "exec"],
        ["What's the price of MSFT?", "custom tool, mock price $462.97", ""],
        ["Any recent news on NVDA?", "hosted web search, with citations", ""],
        ["Add MSFT, NVDA and SPY to my watch list", "file memory: watchlist.md", ""],
        ["/mode plan", "switch back for a bigger task", "plan"],
        ["Review my watchlist and recommend some stocks to add", "clarify, plan, approve, execute", "plan"],
        ["/session-export s.json  /exit  /session-import s.json", "history + memory links restored", ""],
      ],
      run: [
        "python:  cd python && uv run build_your_own_claw/claw_step01_meet_your_claw.py",
        ".NET:    cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step01_MeetYourClaw",
      ],
    });
    s.addNotes(
      "Demo (~6 min). Point out: the tool call line for get_stock_price; web search citations; the file_memory write; the mode colour " +
      "change; the clarifying pick-list; the plan approval prompt; /todos while it works. Session export/import shows the whole " +
      "AgentSession serializes — history and context-provider state.",
    );
  }
};
