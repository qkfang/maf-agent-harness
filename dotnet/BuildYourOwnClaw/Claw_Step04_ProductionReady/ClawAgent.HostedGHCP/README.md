# ClawAgent.HostedGHCP

A sibling of [`ClawAgent.Hosted`](../ClawAgent.Hosted/README.md): both are Foundry **Hosted Agents**
(`kind: hosted`, your own container/code, deployed with the Responses protocol). The difference is the
"brain" behind the Responses endpoint:

| | `ClawAgent.Hosted` | `ClawAgent.HostedGHCP` |
|---|---|---|
| Brain | Microsoft Agent Framework harness (`Microsoft.Agents.AI.Foundry`) | **Microsoft/GitHub Copilot SDK** coding-agent runtime (`Microsoft.Copilot.SDK`) - the same engine behind the `copilot` CLI |
| Code/file/shell tools | Hand-wired Agent Framework tools; disabled on the hosted container for safety | Native to Copilot's coding-agent mode - no custom tool wiring |
| Model backend | This project's Foundry model deployment via the Agent Framework's own OpenAI client | This project's Foundry model deployment via Copilot SDK **BYOK** (bring-your-own-key, Entra ID bearer token) |
| Skills | Loaded via a Foundry Toolbox MCP endpoint (`TOOLBOX_MCP_SERVER_URL`) | A local `SKILL.md` bundled with the app (`skills/financial-agent-rules`), loaded via the Copilot SDK's own skill-directory mechanism |

> Also see [`ClawAgent.PromptGHCP`](../ClawAgent.PromptGHCP/README.md): the same Copilot-harness idea but as a
> Foundry **Managed Harness Prompt Agent** (`kind: prompt`, no container, deployed as `claw-prompt-ghcp`) -
> useful for comparing "Copilot SDK inside your own Hosted Agent" against "Foundry's managed Copilot harness".

`Program.cs` builds a `CopilotClient` and wraps it in `CopilotSdkAgent` - a thin `Microsoft.Agents.AI.AIAgent`
adapter - so it plugs into the *exact same* `builder.AddFoundryResponses(agent)` / `app.MapFoundryResponses()`
hosting pipeline as `ClawAgent.Hosted`, even though nothing else about the implementation is shared.

## How the Copilot SDK is wired up (`CopilotSdkAgent.cs`)

- **Mode**: `CopilotClientMode.CodingAgent` - gives the model native file read/write and shell tools in its
  own session workspace, no custom tool code required.
- **Model/auth (BYOK)**: `SessionInferenceOptions` with a single `NamedProviderConfig` (`type: "openai"`,
  `baseUrl: "{FOUNDRY_PROJECT_ENDPOINT}/openai/v1/"`, `wireApi: "responses"`) and a `BearerTokenProvider`
  callback that fetches a fresh Entra ID token (`DefaultAzureCredential`, scope `https://ai.azure.com/.default`)
  per request. `GitHub.Capi.Enabled = false` turns off GitHub's own inference path entirely, so **no GitHub
  Copilot subscription or token is needed** - everything runs against this project's own `gpt-5.5` deployment.
- **Skill**: `SessionSkillOptions.Directories` points at the bundled `skills/` folder (published alongside the
  app via the `.csproj`'s `CopyToOutputDirectory`), so the agent loads `financial-agent-rules` - the same
  skill `ClawAgent.Hosted` loads via a Toolbox - and refuses off-topic questions.
- **Session continuity**: each Foundry conversation turn maps to one `CopilotSession`. `CreateSessionCoreAsync`
  creates a session and `SerializeSessionCoreAsync` persists only its `SessionId`; `DeserializeSessionCoreAsync`
  calls `ResumeSessionAsync(sessionId, ...)` to reattach to it on the next turn (falling back to a fresh
  session if resume fails). This is what lets `azd`/`previous_response_id` multi-turn conversations keep
  reading back files and remembered facts from earlier in the same conversation.
- **Lazy startup**: `CopilotClient.StartAsync()` is *not* awaited before the web host starts listening - the
  Copilot runtime is a ~450MB native bundle that can take longer to initialize than Foundry's readiness
  timeout, and the container must already be listening on its port before that completes. The agent awaits
  the same start task lazily on first use instead. **Also important:** the hosted container's app directory
  is read-only, so the Copilot data/workspace directories default to the OS temp directory, not
  `AppContext.BaseDirectory` - writing there crashes startup with `session_not_ready` (seen and fixed while
  building this).

### Known limitation: session state is container-local

Workspace files and session resumability live under the Copilot data directory on this container instance's
local disk. They persist for as long as the *same* container instance is running (confirmed: later turns in
the same conversation can read back files and recalled facts from earlier turns), but are lost on a redeploy,
restart, or if Foundry scales to another replica. Foundry's native cross-session Memory tool
(`memory_search_preview`) is a Prompt Agent / Managed Harness Agent feature, not available to Hosted Agents.

## Deploy

No Dockerfile/ACR needed - [`scripts/deploy-code.ps1`](./scripts/deploy-code.ps1) publishes, zips, and
uploads the code directly (same approach as `ClawAgent.Hosted`, just a much bigger payload: the Copilot
runtime bundle makes the zip ~190MB instead of a few MB).

```powershell
az login
./scripts/deploy-code.ps1
```

It reads `FOUNDRY_PROJECT_ENDPOINT` and `AZURE_AI_MODEL_DEPLOYMENT_NAME` from the environment or the
repo-root `.env`. Needs the Foundry Project Manager role on the project.

## Run locally

```powershell
cd dotnet/BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.HostedGHCP
dotnet run --urls http://localhost:8088
curl -s http://localhost:8088/responses -H "Content-Type: application/json" -d '{"input": "What is the price of NVDA?"}'
```

## Prompts to try (same conversation, so later ones can build on earlier ones - pass `previous_response_id`
from the prior response, or just keep using `azd ai agent invoke` which does this automatically)

1. `What is the capital of France?` - should refuse (the bundled `financial-agent-rules` skill at work).
2. `I have $10,000 invested at an average 7% annual return. Write and run a script that projects the value for each of the next 10 years, then save a short Markdown report under reports/, and tell me the exact file name and final value.` - exercises native file write + script execution together.
3. `My risk tolerance is low and my goal is retirement in 15 years. Remember that.`
4. `What's my risk tolerance and goal? Also read back the report file content.` - confirms both the recalled fact and the saved file survive later turns in the same conversation.

All of the above were run against the live deployment while building this agent: prompt 2 produced a real
10-year compound-growth calculation ($10,000 -> $19,671.51, matching `10000 * 1.07^10` exactly - not an
estimate), and prompt 4 correctly read back the exact report content from a later turn. The agent picks
whatever script runtime is actually available in the container at the time (it fell back from Python to
Perl in one run when Python wasn't installed) - that's the Copilot runtime adapting, not a bug.
