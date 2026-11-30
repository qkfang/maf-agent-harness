// Slides 30-33: building blocks, field notes, resources, thank you.
const fa = require("react-icons/fa");
const { C, F } = require("./theme");

module.exports = async function buildOutro(pres, h, icon) {
  // ---------- 30. Building blocks ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Wrap-up · none of it is locked inside the harness");
    h.title(s, "Building blocks you can lift into any agent");
    const hd = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: C.ink }, fontFace: F.head } });
    const ft = (t) => ({ text: t, options: { bold: true, color: C.text } });
    const code = (t) => ({ text: t, options: { fontFace: F.code, fontSize: 9.5, color: C.violetDeep } });
    const rows = [
      [hd("Feature"), hd(".NET"), hd("Python")],
      [ft("Planning + todos"), code("AgentModeProvider · TodoProvider"), code("AgentModeProvider · TodoProvider")],
      [ft("Web search"), code("HostedWebSearchTool"), code("client.get_web_search_tool()")],
      [ft("File access"), code("FileAccessProvider"), code("FileAccessProvider")],
      [ft("Approvals"), code("ToolApprovalAgent · UseToolApproval(...)"), code("ToolApprovalMiddleware")],
      [ft("Memory"), code("FileMemoryProvider · FoundryMemoryProvider"), code("FileMemoryProvider · FoundryMemoryProvider")],
      [ft("Skills"), code("AgentSkillsProviderBuilder · UseMcpSkills"), code("SkillsProvider · MCPSkillsSource")],
      [ft("Shell"), code("LocalShellExecutor · ShellPolicy"), code("LocalShellTool · ShellPolicy")],
      [ft("CodeAct"), code("HyperlightCodeActProvider · LocalCodeActProvider"), code("MontyCodeActProvider")],
      [ft("Background agents"), code("BackgroundAgentsProvider"), code("BackgroundAgentsProvider")],
      [ft("Observability"), code("UseOpenTelemetry(sourceName)"), code("configure_otel_providers()")],
      [ft("Governance"), code("WithPurview(credential, settings)"), code("PurviewChatPolicyMiddleware")],
      [ft("Hosting"), code("AddFoundryResponses · MapFoundryResponses"), code("ResponsesHostServer")],
      [ft("Evals"), code("LocalEvaluator · FunctionEvaluator · FoundryEvals"), code("LocalEvaluator · @evaluator · FoundryEvals")],
    ];
    s.addTable(rows, {
      x: 0.6, y: 1.55, w: 12.13, colW: [2.45, 5.0, 4.68], rowH: 0.37,
      fontFace: F.body, fontSize: 11, color: C.text, valign: "middle", margin: [0.03, 0.1, 0.03, 0.1], // table cells: [t, r, b, l] in inches
      border: { type: "solid", pt: 0.5, color: C.line }, fill: { color: "FFFFFF" },
    });
    h.footer(s, 30);
    s.addNotes(
      "The harness assembles all of this for you, but each capability is a plain context provider, middleware, agent decorator or tool. " +
      "Adopt the whole harness, or lift exactly the pieces you need into an existing agent. Namespaces: Microsoft.Agents.AI (+ .Foundry, " +
      ".Tools.Shell, .Hyperlight, .Mcp, .Purview, .Foundry.Hosting); Python agent_framework plus the foundry, tools, monty, purview and hosting packages.",
    );
  }

  // ---------- 31. Field notes ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Wrap-up · what we hit building this workshop");
    h.title(s, "Field notes");
    const notes = [
      [fa.FaIdBadge, "Know your identity", "DefaultAzureCredential picked a VS sign-in from another tenant → 403. Pin it: AZURE_TOKEN_CREDENTIALS=AzureCliCredential."],
      [fa.FaMicrochip, "Sandboxes have platforms", "Hyperlight: win-x64, linux-x64, osx-arm64 + a hypervisor. Fall back (LocalCodeAct, approval per run) — or use Monty in Python."],
      [fa.FaRoute, "Descriptions are prompts", "A skill's one-line description decides whether it loads. Tighten it centrally and test it like code."],
      [fa.FaThumbtack, "Pin versions", "The APIs move fast: toolbox MCP client, MCP 2.x streams and rule signatures all changed since the blog."],
      [fa.FaBalanceScale, "Evaluators lack intent", "Generic relevance penalised a correct policy refusal. Pair model-graded scores with task-specific checks."],
      [fa.FaMapMarkedAlt, "Region and quota first", "Hosted agents, memory and web search are regional; GPT-5.x quota varies. The Bicep takes location + capacity."],
    ];
    for (let i = 0; i < notes.length; i++) {
      const [Comp, head, body] = notes[i];
      const x = 0.6 + (i % 3) * 4.14;
      const y = 1.65 + Math.floor(i / 3) * 2.55;
      h.card(s, x, y, 3.85, 2.3);
      h.iconCircle(s, await icon(Comp, "FFFFFF"), x + 0.25, y + 0.25, 0.62, i % 2 === 0 ? C.violet : C.cyan);
      s.addText(head, { x: x + 1.0, y: y + 0.25, w: 2.7, h: 0.62, margin: 0, valign: "middle", fontFace: F.head, fontSize: 14.5, color: C.text });
      s.addText(body, { x: x + 0.25, y: y + 1.0, w: 3.4, h: 1.2, margin: 0, valign: "top", fontFace: F.body, fontSize: 11.5, color: C.muted });
    }
    h.footer(s, 31);
    s.addNotes(
      "Six things we hit getting every sample running locally against the released packages. Each one has a fix in the repo — marked " +
      "'Workshop fix' or 'Workshop addition' in the code — and an explanation in the lab guides.",
    );
  }

  // ---------- 32. Resources ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.paper };
    h.kicker(s, "Wrap-up · keep going");
    h.title(s, "Resources");
    const links = [
      [fa.FaGithub, "This workshop", "github.com/qkfang/maf-agent-harness", "code (Python + .NET), Bicep, lab guides, preflight checks, this deck"],
      [fa.FaBlog, "The blog series", "devblogs.microsoft.com/agent-framework", "Build your own claw and agent harness — Parts 1–4"],
      [fa.FaBook, "Agent Framework docs", "learn.microsoft.com/agent-framework", "agents, providers, harness, skills, observability"],
      [fa.FaCubes, "Samples", "github.com/microsoft/agent-framework", "dotnet/samples/02-agents/Harness · python/samples/02-agents/harness"],
      [fa.FaCloud, "Microsoft Foundry", "learn.microsoft.com/azure/foundry", "hosted agents · memory · toolboxes and skills · evaluations"],
    ];
    for (let i = 0; i < links.length; i++) {
      const [Comp, head, url, body] = links[i];
      const y = 1.65 + i * 1.0;
      h.card(s, 0.6, y, 12.13, 0.85);
      h.iconCircle(s, await icon(Comp, "FFFFFF"), 0.85, y + 0.13, 0.6, C.violet);
      s.addText(head, { x: 1.65, y, w: 2.7, h: 0.85, margin: 0, valign: "middle", fontFace: F.head, fontSize: 14.5, color: C.text });
      s.addText(url, { x: 4.4, y, w: 4.3, h: 0.85, margin: 0, valign: "middle", fontFace: F.code, fontSize: 11.5, color: C.violetDeep });
      s.addText(body, { x: 8.7, y, w: 3.85, h: 0.85, margin: 0, valign: "middle", fontFace: F.body, fontSize: 11, color: C.muted });
    }
    h.footer(s, 32);
    s.addNotes("Everything from today is in the workshop repo. Start with README and docs/00-setup.md; clean up with scripts/teardown.");
  }

  // ---------- 33. Thank you ----------
  {
    const s = pres.addSlide();
    s.background = { color: C.ink };
    s.addText("Take the claw. Swap in your domain.", {
      x: 0.7, y: 1.6, w: 11.9, h: 1.2, margin: 0, fontFace: F.head, fontSize: 40, color: "FFFFFF",
    });
    s.addText("Support, ops, research, whatever you build — a harness gives you a running start on an agent you can actually ship.", {
      x: 0.7, y: 2.85, w: 10.5, h: 0.9, margin: 0, valign: "top", fontFace: F.body, fontSize: 18, color: C.violetText,
    });
    const steps = [["1", "az login · ./scripts/provision.ps1"], ["2", "uv run preflight.py  ·  dotnet run --project Preflight"], ["3", "docs/01 → docs/04"]];
    steps.forEach(([n, t], i) => {
      const y = 4.2 + i * 0.62;
      h.pill(s, n, { x: 0.7, y, w: 0.46, h: 0.46, fill: C.violet, color: "FFFFFF", fontSize: 13 });
      s.addText(t, { x: 1.35, y, w: 8, h: 0.46, margin: 0, valign: "middle", fontFace: F.code, fontSize: 14, color: "E5E7F5" });
    });
    s.addText("Questions?", { x: 8.9, y: 5.85, w: 3.83, h: 0.8, margin: 0, align: "right", fontFace: F.head, fontSize: 30, color: C.cyanBright });
    h.footer(s, 33, true);
    s.addNotes("0:56 — Wrap-up and Q&A. Reminder: tear down the resource group when you're done (scripts/teardown).");
  }
};
