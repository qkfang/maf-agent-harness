# ClawAgent.PromptGHCP

A sibling of [`ClawAgent.Hosted`](../ClawAgent.Hosted/README.md) that answers a different question: instead of
hosting the claw's own C# Agent Framework harness in a container, this folder deploys the **same
personal-finance-claw persona** onto Microsoft Foundry's **managed GitHub Copilot harness** - a Foundry-run
Prompt Agent (`kind: prompt`), deployed to the `claw-workshop` Foundry project as agent **`claw-prompt-ghcp`**,
that can write small scripts, run them, read/write files in its own hosted workspace, and load a centrally
managed Foundry Skill. There is no C# project here: the whole agent is declared in
[`azure.yaml`](./azure.yaml) and deployed with `azd`. It is distinct from its sibling
[`ClawAgent.HostedGHCP`](../ClawAgent.HostedGHCP/README.md) (agent name `claw-hosted-ghcp`), which runs the same
Copilot SDK coding-agent runtime as a `kind: hosted` container instead.

| | `ClawAgent.Hosted` | `ClawAgent.PromptGHCP` |
|---|---|---|
| Agent kind | `hosted` (your own container/code) | `prompt` + Copilot harness (`harness.type: microsoft_copilot_preview`) |
| Runtime | Your C# code (`Program.cs`, `ClawAgentFactory`) | Fully managed by Foundry - no code to ship |
| Tools | Hand-wired Agent Framework tools, file/shell/CodeAct all disabled for safety | Foundry's built-in Copilot toolset: `filesystem_read`, `filesystem_write`, `shell`, `web` |
| Skills | Loaded via a Foundry Toolbox MCP endpoint (`TOOLBOX_MCP_SERVER_URL`) | Attached directly as a versioned Foundry Skill (`skills:` in `azure.yaml`) |
| Deploy | `scripts/deploy-code.ps1` (code zip) or `azd` container deploy | `azd deploy` (declarative, no packaging) |

This folder started as a literal copy of `ClawAgent.Hosted`; the C#/Docker-specific files (`Program.cs`,
`*.csproj`, `Dockerfile`, `ContributorSetup/`, `scripts/`, `agent.yaml`, `agent.manifest.yaml`) were removed
because a Managed Harness Agent needs none of them - see [create-managed-harness
guidance](https://aka.ms/azd-ai-agent-docs).

## What's configured in `azure.yaml`

- **Copilot toolset** (`microsoft_copilot_toolset_preview`): `filesystem_read`, `filesystem_write`, and `shell`
  are enabled, so the agent can write a Python/shell script to its workspace and execute it - this is the
  "write code and run it" capability. `web` is on for light research; `subagents` is off to keep the surface
  area small.
- **Foundry Skill**: `financial-agent-rules` (version `1`) - the same skill `ClawAgent.Hosted` loads via a
  Toolbox, here pinned directly in `skills:`. It makes the agent politely refuse anything unrelated to
  finance/portfolios/confirmations.
- **Working memory**: the agent's instructions tell it to keep `memory/user-profile.md` in its own workspace
  and read/update it as the user shares durable facts (risk tolerance, goals, holdings).

### Known limitation: Foundry's native memory tool isn't supported here yet

Foundry's dedicated long-term memory tool (`memory_search_preview`, backed by a `memory_store` such as this
project's `claw-finance-memory`) is **not yet supported in combination with the Copilot harness** - deploying
it returns `Tool type 'memory_search_preview' is not supported for an agent with kind 'prompt' and harness type
'github_copilot_preview'` (confirmed against the live project). So "agent memory" here is implemented as a
plain Markdown file in the agent's hosted workspace instead.

That workspace (and the memory file in it) persists for the lifetime of one **session** - i.e. across many
turns of the same ongoing conversation (`azd ai agent invoke` without `--new-session` reuses it) - but a
genuinely new session starts from an empty workspace, same as a fresh sandbox. It is session-scoped working
memory, not cross-session Foundry memory. When Foundry adds `memory_search_preview` support for this harness,
swap the instructions-driven file for a `memory_search_preview` tool entry (see `ClawAgent.Hosted`'s sibling
Python sample, `python/build_your_own_claw/claw_step02_working_with_data.py`, for the pattern against an
ordinary prompt agent) to get real cross-session recall.

## Deploy

```powershell
cd dotnet/BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.PromptGHCP
$env:AZD_ALPHA_ENABLE_AGENTS_MANAGED_HARNESS = "true"   # Managed Harness Agents are an azd preview feature
$env:AZURE_DEV_USER_AGENT = "microsoft_foundry_skill"
azd ai agent doctor   # sanity-check the definition and environment
azd deploy claw-prompt-ghcp --no-prompt
```

Both environment variables are process-local flags for azd, not secrets - set them inline in your shell, never
commit them.

## Test it

```powershell
$env:AZD_ALPHA_ENABLE_AGENTS_MANAGED_HARNESS = "true"
$env:AZURE_DEV_USER_AGENT = "microsoft_foundry_skill"
azd ai agent show --output json      # confirm kind: prompt, harness: microsoft_copilot_preview, status: active
azd ai agent invoke --new-session "hello, are you up?"
```

### Prompts to try (same session, so later ones can build on earlier ones)

1. `What is the capital of France?` - should politely refuse (the `financial-agent-rules` skill at work).
2. `I have $10,000 invested at an average 7% annual return. Write and run a script that projects the value for each of the next 10 years, then save a short Markdown report under reports/, and tell me the exact file name.` - exercises `filesystem_write` + `shell`/script execution together.
3. `My risk tolerance is low and my goal is retirement in 20 years. Remember that.` - updates `memory/user-profile.md`.
4. `Based on what you remember about me, what's my risk tolerance and goal? And what report files exist in your workspace right now?` - confirms both the working-memory file and the saved report survive later turns in the same session.
5. Start a brand new session and ask it the same "what do you remember about me" question (pass `--new-session`) to see the workspace reset - this is the limitation above in action.

All of the above were run against the live deployment while building this agent; prompt 2 produced a real
10-year compound-growth script execution (not an estimate), and prompt 4 correctly recalled the saved profile
and report path.

## Useful commands

```powershell
azd ai agent show --output json        # deployed version, harness, tools, skills
azd ai skill show financial-agent-rules -p https://aif-claw-lqur2xjeih6bu.services.ai.azure.com/api/projects/claw-workshop
azd ai agent doctor                    # local + remote health check
```
