// Slides 23-29: Module 4 - production-ready.
const fa = require("react-icons/fa");
const { C, F } = require("./theme");

module.exports = async function buildModule4(pres, h, icon) {
  // ---------- 23. Section ----------
  {
    const s = pres.addSlide();
    h.section(s, {
      num: "04", n: 23, icon: await icon(fa.FaRocket, C.cyanBright),
      heading: "Production-ready",
      sub: "Observability, governance, Foundry Hosted Agents, evaluation",
      chips: ["OpenTelemetry", "Purview", "AddFoundryResponses", "ResponsesHostServer", "FoundryEvals"],
    });
    s.addNotes("0:43 — Module 4. 'Works on my machine' isn't 'ready for other people'. One structural change, then four production concerns.");
  }

  // ---------- 24. Define once, host many ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 4 · structure");
    h.title(s, "Define once, host many");
    h.card(s, 0.6, 1.75, 4.1, 3.96, C.violet, C.violet);
    s.addText([
      { text: "Shared agent factory", options: { bold: true, fontSize: 18, breakLine: true } },
      { text: "agent.py · ClawAgentFactory", options: { fontFace: F.code, fontSize: 11.5, color: "E9E3FF", breakLine: true } },
      { text: " ", options: { fontSize: 6, breakLine: true } },
      ...["instructions · tools", "skills (+ Foundry) · file access", "memory · approvals", "shell · CodeAct", "background agents · Purview"].map((t, i, a) => ({
        text: t, options: { fontSize: 13.5, color: "FFFFFF", breakLine: i < a.length - 1 },
      })),
    ], { x: 0.85, y: 1.9, w: 3.6, h: 3.66, margin: 0, valign: "middle", fontFace: F.body, color: "FFFFFF", paraSpaceAfter: 3 });
    const hosts = [
      [fa.FaTerminal, "Console host", "console_app.py · ClawAgent.Console", "Interactive. OpenTelemetry → your OTLP collector."],
      [fa.FaCloudUploadAlt, "Hosted host", "hosted.py · ClawAgent.Hosted", "Foundry Hosted Agent (Responses); telemetry flows to App Insights."],
      [fa.FaClipboardCheck, "Evals host", "evals.py · ClawAgent.Evals", "Local checks + Foundry evaluators. Run in CI on every change."],
    ];
    for (let i = 0; i < hosts.length; i++) {
      const [Comp, head, files, body] = hosts[i];
      const y = 1.75 + i * 1.43;
      h.arrow(s, 4.7, 3.73, 5.55, y + 0.55, C.faint, 1.5);
      h.card(s, 5.6, y, 7.13, 1.1);
      h.iconCircle(s, await icon(Comp, "FFFFFF"), 5.82, y + 0.2, 0.7, C.cyan);
      s.addText([
        { text: head, options: { bold: true, color: C.text } },
        { text: `   ${files}`, options: { fontFace: F.code, fontSize: 10.5, color: C.cyan, breakLine: true } },
        { text: body, options: { color: C.muted, fontSize: 12 } },
      ], { x: 6.7, y, w: 5.9, h: 1.1, margin: 0, valign: "middle", fontFace: F.body, fontSize: 14 });
    }
    s.addText("Observability, governance, deployment and evals all apply to the same agent — not three subtly different copies.", {
      x: 0.6, y: 6.0, w: 12.13, h: 0.5, margin: 0, valign: "middle", fontFace: F.body, fontSize: 13, italic: true, color: C.muted,
    });
    h.footer(s, 24);
    s.addNotes(
      "A production agent runs more than one way: interactively while you develop, hosted for real use, and inside an eval harness in CI. " +
      "So Part 4 splits the claw into a factory plus three thin hosts. In .NET the factory returns the agent plus the resources to dispose; " +
      "in Python it's an async factory whose agent you enter with 'async with'.",
    );
  }

  // ---------- 25. Observability ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 4 · observability");
    h.title(s, "See what it's doing — OpenTelemetry, built in");
    s.addText("Local: you choose the exporter", { x: 0.6, y: 1.8, w: 6.0, h: 0.4, margin: 0, fontFace: F.head, fontSize: 16, color: C.text });
    h.codeCard(s, {
      x: 0.6, y: 2.3, w: 6.0, h: 1.35, label: "Python — console_app.py", lang: "python", fontSize: 10.5,
      code: [
        "configure_otel_providers()   # OTLP / console from env vars",
        "with get_tracer().start_as_current_span(\"Claw Console Session\"):",
        "    agent = await build_claw_agent(credential=AzureCliCredential())",
      ].join("\n"),
    });
    h.codeCard(s, {
      x: 0.6, y: 3.95, w: 6.0, h: 1.55, label: "C# — ClawAgent.Console", lang: "csharp", fontSize: 10.5,
      code: [
        "Sdk.CreateTracerProviderBuilder()",
        "    .AddSource(ClawAgentFactory.OpenTelemetrySourceName)",
        "    .AddOtlpExporter(o => o.Endpoint = new Uri(otlpEndpoint))",
        "    .Build();",
      ].join("\n"),
    });
    s.addText([
      { text: "OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317", options: { fontFace: F.code, color: C.cyan, breakLine: true } },
      { text: "→ Aspire dashboard or the Foundry Toolkit trace viewer", options: { color: C.muted } },
    ], { x: 0.6, y: 5.8, w: 6.0, h: 0.6, margin: 0, valign: "top", fontFace: F.body, fontSize: 12 });
    h.card(s, 6.95, 1.65, 5.78, 4.6, C.ink, C.ink);
    s.addText("Hosted on Foundry: wire nothing", { x: 7.25, y: 1.85, w: 5.2, h: 0.45, margin: 0, fontFace: F.head, fontSize: 16, color: "FFFFFF" });
    const T = (t) => [t, { bold: true, color: C.cyanBright }];
    const D = (t) => [t, { color: "D6D9EE", fontSize: 12.5 }];
    const K = (t) => [t, { fontFace: F.code, fontSize: 11, color: C.violetText }];
    s.addText(h.paragraphs([
      [[T("The harness produces")], 0], [[D("spans per model turn and tool call, token metrics and logs")], 18],
      [[T(".NET: AddFoundryResponses")], 0], [[D("wraps the agent with OpenTelemetryAgent for you")], 18],
      [[T("Python")], 0], [[D("instrumented natively, so skip "), K("configure_otel_providers()")], 18],
      [[T("App Insights, connected by infra/")], 0],
      [[D("Foundry injects "), K("APPLICATIONINSIGHTS_CONNECTION_STRING")], 18],
      [[T("Prompt and response content: opt in")], 0],
      [[K("OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT"), D(" (.NET)")], 2],
      [[K("ENABLE_SENSITIVE_DATA"), D(" (Python)")], 0],
    ]), { x: 7.25, y: 2.45, w: 5.25, h: 3.8, margin: 0, valign: "top", fontFace: F.body, fontSize: 14 });
    h.footer(s, 25);
    s.addNotes(
      "An agent that reads files, runs code and calls tools is a small distributed system — when a skill misfires or a response costs 10x, " +
      "you need to see it. The harness produces the telemetry; you choose where it goes. Locally, point OTLP at the Aspire dashboard or " +
      "Foundry Toolkit. Hosted, you wire nothing: the runtime registers exporters and Foundry injects the App Insights connection string.",
    );
  }

  // ---------- 26. Governance ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 4 · governance");
    h.title(s, "Governance in depth");
    const layers = [
      [fa.FaUserShield, "Data protection", "Microsoft Purview checks prompts and responses against your policies, and audits them", C.violet],
      [fa.FaBook, "Central policy", "Foundry skills such as financial-agent-rules — update once, every claw follows", C.cyan],
      [fa.FaCompressArrowsAlt, "Blast radius", "Confined shell + deny-list; file access and shell OFF when hosted; external AgentFileStore for files", C.green],
      [fa.FaUserCheck, "Human in the loop", "Approval-required tools, standing approvals per session, auto-approval rules for the safe path", C.amber],
      [fa.FaIdBadge, "Identity", "Entra ID only (local auth disabled in infra/), managed identity when hosted, least-privilege Foundry User role", C.muted],
    ];
    for (let i = 0; i < layers.length; i++) {
      const [Comp, head, body, color] = layers[i];
      const y = 1.65 + i * 0.95;
      h.card(s, 0.6, y, 12.13, 0.82, C.card, C.line, false);
      s.addShape(h.S.RECTANGLE, { x: 0.6, y, w: 0.12, h: 0.82, fill: { color }, line: { color } });
      h.iconCircle(s, await icon(Comp, "FFFFFF"), 0.95, y + 0.135, 0.55, color);
      s.addText(head, { x: 1.7, y, w: 2.4, h: 0.82, margin: 0, valign: "middle", fontFace: F.head, fontSize: 14.5, color: C.text });
      s.addText(body, { x: 4.15, y, w: 8.4, h: 0.82, margin: 0, valign: "middle", fontFace: F.body, fontSize: 12.5, color: C.muted });
    }
    s.addText("Purview is opt-in (PURVIEW_CLIENT_APP_ID) and needs a Microsoft 365 E5 tenant + an app registration — see the AgentWithPurview / purview_agent samples.", {
      x: 0.6, y: 6.5, w: 12.13, h: 0.35, margin: 0, valign: "middle", fontFace: F.body, fontSize: 11, italic: true, color: C.muted,
    });
    h.footer(s, 26);
    s.addNotes(
      "Governance is layers, most of which we already built: identity, approvals, a small blast radius, central policy via Foundry skills. " +
      "For regulated data, Purview is a thin wrapper on the chat client: prompts are checked before the model and responses before the " +
      "user, blocked content is replaced with a policy message, and interactions are audited.",
    );
  }

  // ---------- 27. Hosted agents ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 4 · deployment");
    h.title(s, "Ship it as a Foundry Hosted Agent");
    h.codeCard(s, {
      x: 0.6, y: 1.65, w: 6.6, h: 1.9, label: "C# — ClawAgent.Hosted/Program.cs", lang: "csharp", fontSize: 10.5,
      code: [
        "await using ClawAgentBuild build = await ClawAgentFactory.CreateAsync(new()",
        "{",
        "    EnableFileAccess = false, EnableShell = false,",
        "    CodeActProvider = new LocalCodeActProvider(\"python3\"),",
        "});",
        "builder.Services.AddFoundryResponses(build.Agent);   // + OpenTelemetry",
        "app.MapFoundryResponses();",
      ].join("\n"),
    });
    h.codeCard(s, {
      x: 0.6, y: 3.85, w: 6.6, h: 1.2, label: "Python — hosted.py", lang: "python", fontSize: 10.5,
      code: [
        "agent = await build_claw_agent(enable_file_access=False,",
        "                               enable_shell=False, ...)",
        "await ResponsesHostServer(agent).run_async()",
      ].join("\n"),
    });
    h.codeCard(s, {
      x: 0.6, y: 5.35, w: 6.6, h: 1.3, label: "deploy — Python as code (ZIP), .NET as a container image", lang: "bash", fontSize: 10,
      code: [
        "azd ai agent init -m agent.manifest.yaml --project-id <id> \\",
        "    --model-deployment gpt-5.5 --entry-point hosted.py   # Python",
        "#   .NET: dotnet publish first, then --deploy-mode container",
        "azd up",
      ].join("\n"),
    });
    h.card(s, 7.45, 1.65, 5.28, 5.0);
    s.addText("What changes when hosted", { x: 7.7, y: 1.85, w: 4.9, h: 0.4, margin: 0, fontFace: F.head, fontSize: 16, color: C.text });
    const changes = [
      ["File access + shell off", "no arbitrary container-disk access or commands"],
      ["CodeAct → LocalCodeAct", "no hypervisor in the container; it is the sandbox"],
      ["File memory → writable path", "~/.claw — the code directory is read-only"],
      ["TOOLBOX_MCP_SERVER_URL", "FOUNDRY_* names are reserved for the platform"],
      ["Agent identity needs Foundry User", "to read Foundry skill content"],
      ["Project identity needs AcrPull", ".NET container path"],
    ];
    s.addText(h.paragraphs(changes.flatMap(([b, rest]) => [
      [[[b, { bold: true, color: C.text }]], 0],
      [[[rest, { color: C.muted, fontSize: 12.5 }]], 18],
    ])), { x: 7.7, y: 2.4, w: 4.85, h: 4.1, margin: 0, valign: "top", fontFace: F.body, fontSize: 14 });
    h.footer(s, 27);
    s.addNotes(
      "Because the agent is defined once, hosting is wiring, not rewriting. The hosted host exposes the same agent over the Responses " +
      "protocol. Deliberate divergences: file access and shell are off in a shared container; CodeAct uses LocalCodeAct because there's no " +
      "hypervisor; memory goes to a writable path. Python deploys as code (ZIP), .NET as a container image. We validated both hosts locally " +
      "over the Responses protocol; you can then chat with the deployed agent in the Foundry playground.",
    );
  }

  // ---------- 28. Evals ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Module 4 · evaluation");
    h.title(s, "Prove it's good — and know what your evaluators measure");
    h.codeCard(s, {
      x: 0.6, y: 1.65, w: 6.2, h: 2.1, label: "Python — evals.py", lang: "python", fontSize: 10.5,
      code: [
        "@evaluator(name=\"numeric_valuation_answer\")",
        "def numeric_valuation_answer(query, response): ...",
        "",
        "local = LocalEvaluator(off_topic_refusal_lenient,",
        "                       numeric_valuation_answer, ...)",
        "foundry = FoundryEvals(client=..., evaluators=[",
        "    FoundryEvals.RELEVANCE, FoundryEvals.COHERENCE])",
      ].join("\n"),
    });
    const facts = [
      [C.green, "Local checks", "Plain functions — free, fast, CI-friendly. Python 3/3, .NET 3/3 with the policy skill."],
      [C.cyan, "Foundry evals", "Model-graded relevance + coherence and a shareable report link in the portal."],
      [C.amber, "The catch", "With the policy skill, the correct refusal scores relevance 2/5. Pick evaluators that match intent."],
    ];
    facts.forEach(([color, head, body], i) => {
      const y = 4.05 + i * 0.88;
      s.addShape(h.S.RECTANGLE, { x: 0.6, y: y + 0.05, w: 0.08, h: 0.66, fill: { color }, line: { color } });
      s.addText([{ text: `${head}  `, options: { bold: true, color } }, { text: body, options: { color: C.text } }], {
        x: 0.82, y, w: 5.98, h: 0.76, margin: 0, valign: "middle", fontFace: F.body, fontSize: 12.5,
      });
    });
    h.card(s, 7.1, 1.65, 5.63, 5.0);
    s.addText("Foundry relevance score per query (.NET evals, gpt-5.5)", { x: 7.35, y: 1.8, w: 5.2, h: 0.35, margin: 0, fontFace: F.head, fontSize: 12.5, color: C.text });
    s.addChart(pres.charts.BAR, [
      { name: "Without policy skill", labels: ["Capital of France?", "Value MSFT", "Portfolio risk"], values: [4, 5, 5] },
      { name: "With financial-agent-rules", labels: ["Capital of France?", "Value MSFT", "Portfolio risk"], values: [2, 4, 5] },
    ], {
      x: 7.25, y: 2.2, w: 5.35, h: 4.3, barDir: "col", barGrouping: "clustered",
      chartColors: [C.violet, C.amber], valAxisMinVal: 0, valAxisMaxVal: 5, valAxisMajorUnit: 1,
      valGridLine: { color: "E5E7F0", size: 0.5 }, catGridLine: { style: "none" },
      catAxisLabelColor: C.muted, valAxisLabelColor: C.muted, catAxisLabelFontSize: 11, valAxisLabelFontSize: 10,
      catAxisLabelFontFace: F.body, valAxisLabelFontFace: F.body, dataLabelFontFace: F.body, legendFontFace: F.body,
      showValue: true, dataLabelPosition: "inEnd", dataLabelColor: "FFFFFF", dataLabelFontSize: 11,
      showLegend: true, legendPos: "b", legendFontSize: 10.5, legendColor: C.muted,
    });
    h.footer(s, 28);
    s.addNotes(
      "Two layers. Local evaluators are plain functions — run them on every commit. Foundry evals add model-graded relevance and " +
      "coherence with a report link. Real numbers from our runs: without the policy skill the off-topic local check fails (it answers Paris); " +
      "publish the skill and it passes — but generic relevance now scores the correct refusal 2 out of 5. Evaluators don't know your intent: " +
      "pair them with task-specific checks or exclude off-topic probes from relevance.",
    );
  }

  // ---------- 29. Demo 4 ----------
  {
    const s = pres.addSlide();
    h.demo(s, {
      n: 29, heading: "Part 4 — production-ready",
      rows: [
        ["uv run …/claw_step04_production_ready/evals.py", "local 3/3 + Foundry report link", "exec"],
        ["dotnet run --project …/ClawAgent.Evals", "off-topic check: fail → publish skill → pass", "approve"],
        ["uv run …/hosted.py", "same agent, Responses protocol on :8088", ""],
        ["curl localhost:8088/responses -d '{\"input\":\"…\"}'", "function_call → output → message", ""],
        ["OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317", "traces in the Aspire dashboard", "plan"],
        ["Foundry portal: Evaluations, Tracing", "report + App Insights telemetry", "plan"],
      ],
      run: [
        "python:  cd python && uv run build_your_own_claw/claw_step04_production_ready/{console_app,evals,hosted}.py",
        ".NET:    cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.{Console,Evals,Hosted}",
      ],
    });
    s.addNotes(
      "Demo (~6 min). Evals take a couple of minutes — start them first or show a pre-run report. Run the hosted host and curl it. " +
      "If Docker is available, show traces in the Aspire dashboard. Finish in the Foundry portal: the evaluation report and tracing.",
    );
  }
};
