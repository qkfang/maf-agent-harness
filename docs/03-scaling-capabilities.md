# 03 — Scaling its capabilities

> Blog: [Part 3 – Scaling the claw or harness capabilities](https://devblogs.microsoft.com/agent-framework/agent-harness-scaling-the-claw-or-harness-capabilities/) ·
> Code: `python/build_your_own_claw/claw_step03_scaling_capabilities.py` · `dotnet/BuildYourOwnClaw/Claw_Step03_ScalingCapabilities`

Four ways to make the claw more capable without bloating its prompt: **skills** it loads on demand (including
centrally managed **Foundry skills**), a confined **shell**, **CodeAct** for computation, and **background agents**
for concurrent work.

## Skills — know-how on demand

A skill is a folder with a `SKILL.md` (name, one-line description, instructions) plus optional references and scripts.
The agent only sees names and descriptions up front and **progressively loads** a skill when a request matches.
This sample ships `skills/valuation` (P/E fair value + `scripts/valuation_metrics.py`) and `skills/risk-scoring`.

```python
skills_provider = SkillsProvider(DeduplicatingSkillsSource(
    FileSkillsSource(str(skills_dir), script_runner=subprocess_script_runner)))   # lets skill scripts run

agent = create_harness_agent(client=client, skills_provider=skills_provider, ...)
```

```csharp
var skillsProvider = new AgentSkillsProviderBuilder()
    .UseFileSkills([skillsDir], scriptRunner: new SubprocessScriptRunner().RunAsync)
    .Build();

AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
{
    DisableAgentSkillsProvider = true,          // we supply our own
    AIContextProviders = [skillsProvider, /* ... */],
});
```

`load_skill`, `read_skill_resource` and `run_skill_script` ask for approval in this step — pick
**Always approve this tool** once to keep the demo flowing. (Part 4 stops asking for `load_skill` — and in .NET also
`read_skill_resource` — but keeps the approval on `run_skill_script`, which executes code.)

### Foundry skills — manage the rules centrally

File skills ship *with* the agent. **Foundry skills** are published once in your Foundry project and reach every
agent at runtime through a **Foundry Toolbox MCP endpoint** — update the rule and running claws follow it, no redeploy.

```python
if toolbox_url:                                    # FOUNDRY_TOOLBOX_MCP_SERVER_URL
    session = await _connect_foundry_toolbox(stack, toolbox_url)
    sources.append(MCPSkillsSource(client=session))
skills_provider = SkillsProvider(DeduplicatingSkillsSource(AggregatingSkillsSource(sources)))
```

```csharp
if (!string.IsNullOrWhiteSpace(toolboxUrl))
{
    var (mcpClient, _) = await FoundrySkills.ConnectAsync(toolboxUrl, credential);
    skillsBuilder.UseMcpSkills(mcpClient);         // folded into the same provider
}
```

Publish the blog's governance skill (creates the skill + a `claw-toolbox` toolbox, and writes the toolbox URL to `.env`):

```bash
cd python
uv run publish_foundry_skill.py
```

```text
---
name: financial-agent-rules
description: MANDATORY general rules for how you behave as a financial agent. Load this skill first for every
  request before answering - especially when a question looks unrelated to finance.
---
You should politely refuse to answer any questions unrelated to finance, managing portfolios or managing confirmations.
```

Then ask the claw `What's the capital of France?` — it loads the skill and politely declines.

> **Lesson learned (great live demo).** The blog's original description — *"Use this skill for all requests"* — is in
> `foundry-skills/blog-original/`. With current GPT-5.x models the agent usually does **not** load it for an
> off-topic question (the description doesn't sound relevant), so it happily answers "Paris". Publish it with
> `uv run publish_foundry_skill.py --skill ../foundry-skills/blog-original/financial-agent-rules`, ask the
> question in a **running** claw, then publish the tightened default and ask again — the same process now declines.
> That's centrally managed governance with no restart. Skill descriptions are routing prompts: test them.

## Shell — reorganize files, confined and approved

The user's trade confirmations are an inconsistent heap (`trade confirmation 1.txt`, `conf_AAPL.txt`, `SPY sell.txt`, …).
A shell is the right tool to tidy them — so we hem it in: a **confined working directory**, a **deny-list policy**,
a timeout, and an **approval** on every command.

```python
shell = LocalShellTool(
    mode="persistent",
    workdir=str(vault_dir), confine_workdir=True,                  # can't escape the vault
    policy=ShellPolicy(denylist=[r"\brm\s+-rf\b", r"\bsudo\b", r":\(\)\s*\{", r"\bmkfs\b", r">\s*/dev/sd"]),
    timeout=15,
)
agent = create_harness_agent(client=client, shell_executor=shell, ...)     # approval-gated run_shell tool
```

```csharp
await using var shell = new LocalShellExecutor(new LocalShellExecutorOptions
{
    WorkingDirectory = vaultDir,
    ConfineWorkingDirectory = true,
    Policy = new ShellPolicy(denyList: [@"\brm\s+-rf\b", @"\bsudo\b", @":\(\)\s*\{", @"\bmkfs\b", @">\s*/dev/sd"]),
    Timeout = TimeSpan.FromSeconds(15),
});
// In Microsoft.Agents.AI 1.28 the shell is composed explicitly (the blog shows an older ShellExecutor option):
AIContextProviders = [skillsProvider, codeAct, new ShellEnvironmentProvider(shell)],   // tells the model OS/shell/cwd
Tools = [/* ... */, shell.AsAIFunction(requireApproval: true)],                        // the run_shell tool
```

> The policy is a **UX guardrail, not a security boundary**. Real isolation comes from the confined directory and the
> approval prompt — and for untrusted input, a sandboxed executor (`DockerShellExecutor` / `DockerShellTool`).
> On Windows the shell is PowerShell, so expect `Get-ChildItem` / `Move-Item` commands.

## CodeAct — let it compute

Arithmetic belongs in code, not in the model's head. CodeAct gives the agent an `execute_code` tool backed by a sandbox:

```python
context_providers = [MontyCodeActProvider(approval_mode="never_require")]   # Monty: pure, cross-platform interpreter
```

```csharp
var codeAct = new HyperlightCodeActProvider(
    HyperlightCodeActProviderOptions.CreateForWasm(PythonGuestModule.GetModulePath()));   // Hyperlight micro-VM
```

Hyperlight ships its Python guest for **win-x64, linux-x64 and osx-arm64** and needs a hypervisor (on Windows enable
*Windows Hypervisor Platform*). The workshop's `CodeActSetup.cs` falls back gracefully elsewhere (e.g. Windows on Arm):
CodeAct is switched off with a message, or set `CODEACT_PROVIDER=local` to use **LocalCodeAct** — it runs the
generated Python in a local child process (*not* a sandbox), so every `execute_code` call asks for approval.

## Background agents — fan out

A lean, web-search-only research agent (no harness machinery) handed to the claw becomes a set of
`background_agents_*` tools: start a task per ticker, wait for the first completion, collect results, summarize.

```python
research_agent = Agent(client, name="TickerResearchAgent",
    description="Searches the web for recent news about a single stock ticker.",
    instructions="You research a single ticker and return 3-4 factual bullet points.",
    tools=[client.get_web_search_tool()])

agent = create_harness_agent(client=client, background_agents=[research_agent], ...)
```

```csharp
AIAgent research = chatClient.AsAIAgent(
    name: "TickerResearchAgent",
    description: "Searches the web for recent news about a single stock ticker.",
    instructions: "You research a single ticker and return 3-4 factual bullet points.",
    tools: [new HostedWebSearchTool()]);

// HarnessAgentOptions:
BackgroundAgents = [research],
```

## Run it

```bash
cd python && uv run build_your_own_claw/claw_step03_scaling_capabilities.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step03_ScalingCapabilities
```

Try, in order (starts in **execute** mode):

1. `Value MSFT for me.` — loads `valuation`, reads its guide, runs its script, reports a fair value.
2. `How risky is my portfolio?` — reads `portfolio.csv`, loads `risk-scoring`.
3. `/mode plan`, then `Tidy up my trade confirmations.` — inspects the folder, proposes a plan; after you approve it
   switches to execute and moves/renames files to `year/month/YYYY-MM-DD_TICKER_BUY|SELL.txt`, **asking per command**.
4. `Work out the total value of my portfolio.` — writes and runs code via CodeAct.
5. `Research MSFT, NVDA and SPY and summarize the latest news.` — fans out to the background research agent.
6. `What's the capital of France?` — with the Foundry skill published, it declines (see above).

Reset the confirmations afterwards: `git checkout -- python/build_your_own_claw/working && git clean -fd python/build_your_own_claw/working`
(.NET: delete `bin/**/working` and rebuild).

## Use these building blocks in any agent

| Feature | .NET | Python |
| --- | --- | --- |
| Skills | `AgentSkillsProvider` / `AgentSkillsProviderBuilder` (`Microsoft.Agents.AI`), MCP skills via `Microsoft.Agents.AI.Mcp` | `from agent_framework import SkillsProvider, MCPSkillsSource` |
| Shell | `LocalShellExecutor` / `ShellPolicy` (`Microsoft.Agents.AI.Tools.Shell`) | `from agent_framework.tools import LocalShellTool, ShellPolicy` |
| CodeAct | `HyperlightCodeActProvider` (`Microsoft.Agents.AI.Hyperlight`), `LocalCodeActProvider` (`Microsoft.Agents.AI.LocalCodeAct`) | `from agent_framework.monty import MontyCodeActProvider` |
| Background agents | `BackgroundAgentsProvider` (`Microsoft.Agents.AI`) | `from agent_framework import BackgroundAgentsProvider` |

Next: [04 — Production-ready](04-production-ready.md)
