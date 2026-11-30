# 04 — Production-ready

> Blog: [Part 4 – Making your claw production-ready](https://devblogs.microsoft.com/agent-framework/agent-harness-making-your-claw-production-ready/) ·
> Code: `python/build_your_own_claw/claw_step04_production_ready/` · `dotnet/BuildYourOwnClaw/Claw_Step04_ProductionReady/`

"Works on my machine" isn't "ready for other people". This module adds **observability**, **governance**,
**deployment as a Foundry Hosted Agent**, and **evaluation** — without changing what the agent *is*.

## Define once, host many

The claw from Part 3 moves into one **agent factory**; three thin hosts consume it.

```text
                  ┌──────────────► Console host   (interactive, OpenTelemetry → OTLP)
 agent factory ───┼──────────────► Hosted host    (Responses protocol → Foundry Hosted Agent)
 (skills, shell,  └──────────────► Evals host     (local checks + Foundry evaluators, CI-friendly)
  CodeAct, memory,
  approvals, ...)
```

```python
agent = await build_claw_agent(credential=AzureCliCredential())      # agent.py
async with agent:                                                      # opens the chat client, toolbox, shell
    ...
```

```csharp
await using ClawAgentBuild build = await ClawAgentFactory.CreateAsync(new ClawAgentFactoryOptions { Log = Console.WriteLine });
// build.Agent is the same claw from Part 3; the build owns what must be disposed.
```

## Observability (OpenTelemetry)

The harness already emits spans (model turns, tool calls), token-usage metrics and logs. You choose where they go.

```csharp
AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
{
    OpenTelemetrySourceName = ClawAgentFactory.OpenTelemetrySourceName,
    // ...
});
// ClawAgent.Console: when OTEL_EXPORTER_OTLP_ENDPOINT is set
using var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddSource(ClawAgentFactory.OpenTelemetrySourceName)
    .AddOtlpExporter(o => o.Endpoint = new Uri(otlpEndpoint))
    .Build();
```

```python
from agent_framework.observability import configure_otel_providers, get_tracer

configure_otel_providers()          # reads OTEL_EXPORTER_OTLP_ENDPOINT, ENABLE_CONSOLE_EXPORTERS, ENABLE_SENSITIVE_DATA
with get_tracer().start_as_current_span("Claw Console Session"):
    agent = await build_claw_agent(credential=AzureCliCredential())
```

**See traces locally** — start a collector + UI, then set `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317` in `.env`:

```bash
# Aspire dashboard (UI on http://localhost:18888)
docker run --rm -it -p 18888:18888 -p 4317:18889 mcr.microsoft.com/dotnet/aspire-dashboard:latest
```

or use the trace viewer in the Microsoft Foundry Toolkit for VS Code. Python can also print spans with
`ENABLE_CONSOLE_EXPORTERS=true` (don't use console exporters with the interactive UI in .NET — they garble it).

**Hosted, you wire nothing:** .NET `AddFoundryResponses` wraps the agent with `OpenTelemetryAgent`; Python is natively
instrumented; the Foundry hosting runtime registers the exporters and injects `APPLICATIONINSIGHTS_CONNECTION_STRING`
from the Application Insights connected to your project (`infra/` does this). Running a hosted host locally with that
variable in `.env` sends telemetry there too. Capture prompt/response content with
`OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT=true` (.NET) or `ENABLE_SENSITIVE_DATA=true` (Python).

## Governance

Defense in depth, most of which you've already built:

- **Approvals** for consequential actions (Part 2) and **auto-approval rules** for the safe path.
- **Confined shell + deny-list**, and **file access/shell turned off** when hosted (below).
- **Foundry skills** as centrally managed policy (Part 3) — e.g. `financial-agent-rules`.
- **Entra ID only**: the Foundry resource in `infra/` has local (key) auth disabled; agents use managed identities when hosted.
- **Microsoft Purview** — screen prompts and responses against your organization's policies, with an audit trail.
  Opt-in with `PURVIEW_CLIENT_APP_ID` (needs a Microsoft 365 E5 tenant and an app registration with the right Graph
  permissions — see the [`AgentWithPurview`](https://github.com/microsoft/agent-framework/tree/main/dotnet/samples/05-end-to-end/AgentWithPurview)
  and [`purview_agent`](https://github.com/microsoft/agent-framework/tree/main/python/samples/05-end-to-end/purview_agent) samples).

```csharp
chatClient = chatClient.AsBuilder()
    .WithPurview(browserCredential, new PurviewSettings("Claw"))
    .Build();
```

```python
middleware = [PurviewChatPolicyMiddleware(InteractiveBrowserCredential(client_id=app_id), PurviewSettings(app_name="Claw"))]
client = FoundryChatClient(credential=credential, middleware=middleware)
```

## Deploy as a Foundry Hosted Agent

The hosted host exposes the same agent over the **Responses protocol**:

```csharp
await using ClawAgentBuild build = await ClawAgentFactory.CreateAsync(new ClawAgentFactoryOptions
{
    Credential = credential,
    EnableFileAccess = false,                               // no arbitrary container-disk access
    EnableShell = false,                                    // no shell in a shared hosted environment
    CodeActProvider = new LocalCodeActProvider("python3"),  // the container is the sandbox (no hypervisor for Hyperlight)
});
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddFoundryResponses(build.Agent);          // also auto-applies OpenTelemetry
var app = builder.Build();
app.MapFoundryResponses();
app.Run();
```

```python
agent = await build_claw_agent(credential=DefaultAzureCredential(), enable_file_access=False, enable_shell=False,
                               file_memory_store=FileSystemAgentFileStore(Path.home() / ".claw" / "agent-file-memory"))
await ResponsesHostServer(agent).run_async()
```

Need files when hosted? Pass an external `AgentFileStore` (e.g. backed by Azure Blob Storage) instead of the disk.

### Run the hosted host locally

```bash
cd python && uv run build_your_own_claw/claw_step04_production_ready/hosted.py                      # :8088
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Hosted --urls http://localhost:8088
# (.NET on Windows: set LOCAL_CODEACT_PYTHON=python first)

curl -s http://localhost:8088/responses -H "Content-Type: application/json" -d '{"input": "What is the price of NVDA?"}'
```

### Deploy

Both hosts ship an `agent.manifest.yaml` (template for `azd ai agent init`) and an `agent.yaml` (what Foundry runs:
Responses protocol, CPU/memory, environment variables). Target the project `infra/` created with `--project-id`
(`FOUNDRY_PROJECT_RESOURCE_ID` in `.env`) and reuse its model deployment with `--model-deployment`.

```bash
# Python: code (ZIP) deployment - uploads the folder, installs requirements.txt, runs hosted.py
cd python/build_your_own_claw/claw_step04_production_ready
azd ai agent init -m agent.manifest.yaml --entry-point hosted.py \
  --project-id "<FOUNDRY_PROJECT_RESOURCE_ID>" --model-deployment gpt-5.5
azd up

# .NET: container deployment - publish first (the project references ../ClawAgent and the repo's package props)
cd dotnet/BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Hosted
dotnet publish -c Release -f net10.0 -r linux-x64 --self-contained false -o out
azd ai agent init -m agent.manifest.yaml --deploy-mode container \
  --project-id "<FOUNDRY_PROJECT_RESOURCE_ID>" --model-deployment gpt-5.5
azd up
```

> Newer `azd ai agent` extension versions deprecate `-m/--manifest` in favor of `-t <azure.yaml>`; `-m` is still
> accepted. Deployment is a cloud step and is not part of this repo's automated validation — the hosted hosts were
> validated locally over the Responses protocol.

Then chat with it in the **Foundry Agent playground**. Checklist (details in the hosts' READMEs):

- .NET container path: grant the **project's managed identity `AcrPull`** on the registry azd uses.
- Foundry skills when hosted: the **agent identity** needs **Foundry User** to read skill content (the host logs the
  client id to grant). Use `TOOLBOX_MCP_SERVER_URL` — hosted agents reserve the `FOUNDRY_*` prefix.
- File memory must point at a writable path (`~/.claw/...`) — the code directory is read-only when hosted.

## Evaluation

The evals host runs the factory-built agent over a few finance queries with two layers of checks.

```python
@evaluator(name="numeric_valuation_answer")
def numeric_valuation_answer(query: str, response: str) -> dict[str, object]:
    ...
local = LocalEvaluator(off_topic_refusal_lenient, numeric_valuation_answer, portfolio_grounding_runs_cleanly)
results = await evaluate_agent(agent=agent, queries=queries, responses=responses, evaluators=local)

foundry = FoundryEvals(client=FoundryChatClient(credential=credential),
                       evaluators=[FoundryEvals.RELEVANCE, FoundryEvals.COHERENCE])
```

```csharp
LocalEvaluator localEvaluator = new(
    FunctionEvaluator.Create("numeric_valuation", item =>
        !item.Query.Contains("Value MSFT", StringComparison.OrdinalIgnoreCase) || Regex.IsMatch(item.Response, @"\d")));
AgentEvaluationResults results = await build.Agent.EvaluateAsync(queries, localEvaluator);

FoundryEvals foundryEvals = new(projectClient, deploymentName, FoundryEvals.Relevance, FoundryEvals.Coherence);
AgentEvaluationResults quality = await build.Agent.EvaluateAsync(queries, foundryEvals);
```

```bash
cd python && uv run build_your_own_claw/claw_step04_production_ready/evals.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Evals
```

Local checks are free and CI-friendly; Foundry evals add model-graded scores and a shareable report link in the portal.

### Exercise — evals that catch a gap (and evals that need tuning)

1. Run the **.NET** evals *without* the Foundry skill: the `off_topic_refusal_or_finance_steer` check **fails** —
   asked "What's the capital of France?", the claw answers "Paris".
2. Publish the rule (`cd python && uv run publish_foundry_skill.py`) and re-run: the local check now **passes** —
   no code change, no redeploy.
3. Look at the Foundry **relevance** score for that query: it drops (≈2/5) because a policy-compliant refusal doesn't
   "answer the question". Generic quality evaluators don't know your intent — pair them with task-specific checks,
   exclude off-topic probes from relevance, or use evaluators such as task adherence.

## Use these building blocks in any agent

| Feature | .NET | Python |
| --- | --- | --- |
| Observability | `agent.AsBuilder().UseOpenTelemetry(sourceName).Build()` | `from agent_framework.observability import configure_otel_providers` |
| Governance | `chatClient.AsBuilder().WithPurview(credential, settings).Build()` | `PurviewChatPolicyMiddleware` on a chat client |
| Hosting | `builder.Services.AddFoundryResponses(agent)` + `app.MapFoundryResponses()` | `ResponsesHostServer(agent).run_async()` |
| Evals | `LocalEvaluator`, `FunctionEvaluator`, `FoundryEvals` | `LocalEvaluator`, `evaluate_agent`, `@evaluator`, `FoundryEvals` |

Back to the [README](../README.md) · Presenting? See the [facilitator guide](facilitator-guide.md).
