# Agent Harness with Microsoft Agent Framework — hands-on workshop

Build your own **claw** — a capable, CLI-style agent that plans, uses tools, works with your data safely,
remembers, scales out, and ships to production — with the **Microsoft Agent Framework (MAF) harness** and
**Microsoft Foundry**, in **Python and .NET**, side by side.

This repo turns the four-part blog series
[Build your own claw and agent harness with Microsoft Agent Framework](https://devblogs.microsoft.com/agent-framework/build-your-own-claw-and-agent-harness-with-microsoft-agent-framework/)
into a one-hour, pro-code session you can run locally: every code example from the series as a runnable,
standalone sample (pinned NuGet/PyPI packages, no framework monorepo needed), Bicep to provision the Foundry
project, lab guides, pre-flight checks, and the slide deck.

> ⚠️ The running example is a personal finance assistant. It's an illustrative sample, not financial advice —
> prices and portfolio data are mock data, and trades are simulated.

## Agenda (60 minutes)

| Time | Module | What we add to the claw | Lab guide |
| --- | --- | --- | --- |
| 0:00 | **Intro** — a claw is just a harness | Model + loop + tools, plan, memory, approvals, observability, deployment | [00-setup](docs/00-setup.md) |
| 0:05 | **1. Agent harness and claw** | A minimal harness, a custom tool, web search, and planning (todos + plan/execute modes) | [01-meet-your-claw](docs/01-meet-your-claw.md) |
| 0:17 | **2. Working with your data safely** | File access, approvals for risky actions (incl. your own rule), durable memory (file + Foundry) | [02-working-with-your-data-safely](docs/02-working-with-your-data-safely.md) |
| 0:30 | **3. Scaling its capabilities** | Skills (incl. centrally managed Foundry skills), background agents, shell access, CodeAct | [03-scaling-capabilities](docs/03-scaling-capabilities.md) |
| 0:43 | **4. Production-ready** | Observability, governance, deployment as a Foundry Hosted Agent, evaluation | [04-production-ready](docs/04-production-ready.md) |
| 0:56 | **Wrap-up** | Building blocks you can lift into any agent, Q&A | — |

Presenting? Start with the [facilitator guide](docs/facilitator-guide.md) (run of show, demo script, fallbacks)
and the deck in [`slides/`](slides/).

## Quick start

```bash
# 1. Sign in and provision a Foundry project + models with Bicep (writes ./.env)
az login
./scripts/provision.ps1          # Windows / PowerShell 7  (or: ./scripts/provision.sh)

# 2a. Python track
cd python
uv sync
uv run preflight.py              # optional: headless check of Parts 1-4 against your project
uv run build_your_own_claw/claw_step01_meet_your_claw.py

# 2b. .NET track
cd dotnet
dotnet build
dotnet run --project Preflight   # optional: headless check of Parts 1-3
dotnet run --project BuildYourOwnClaw/Claw_Step01_MeetYourClaw
```

Already have a Foundry project? Copy [`.env.example`](.env.example) to `.env` and fill it in instead of step 1.
Full details: [docs/00-setup.md](docs/00-setup.md).

## The samples

| Part | Python (`python/`) | .NET (`dotnet/`) |
| --- | --- | --- |
| 1 | `build_your_own_claw/claw_step01_meet_your_claw.py` | `BuildYourOwnClaw/Claw_Step01_MeetYourClaw` |
| 2 | `build_your_own_claw/claw_step02_working_with_data.py` | `BuildYourOwnClaw/Claw_Step02_WorkingWithData` |
| 2b ★ | `build_your_own_claw/claw_step02b_auto_approve_small_trades.py` | `BuildYourOwnClaw/Claw_Step02b_SmallTradeRule` |
| 3 | `build_your_own_claw/claw_step03_scaling_capabilities.py` | `BuildYourOwnClaw/Claw_Step03_ScalingCapabilities` |
| 4 — agent factory | `build_your_own_claw/claw_step04_production_ready/agent.py` | `BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent` |
| 4 — console host | `.../claw_step04_production_ready/console_app.py` | `.../ClawAgent.Console` |
| 4 — evals host | `.../claw_step04_production_ready/evals.py` | `.../ClawAgent.Evals` |
| 4 — Foundry hosted host | `.../claw_step04_production_ready/hosted.py` | `.../ClawAgent.Hosted` |
| Pre-flight | `preflight.py` | `Preflight` |

★ Workshop extra: makes the blog's "auto-approve small trades" rule and custom file-memory folder runnable.

Run Python commands from `python/` and .NET commands from `dotnet/`. Both read the repo-root `.env`.

## Repo map

```text
.
├── infra/                 Bicep: Foundry resource + project, GPT-5.x + embedding deployments, App Insights, RBAC
├── scripts/               provision.(ps1|sh) → deploys infra and writes .env; teardown.(ps1|sh)
├── docs/                  Lab guides (00-04) and the facilitator guide
├── slides/                The session deck (.pptx) and its generator
├── foundry-skills/        The blog's financial-agent-rules skill (blog wording + a tightened version)
├── python/                uv project: shared Textual console, claw steps 1-4, preflight, skill publisher, demo reset
└── dotnet/                .NET 10 solution: shared console, claw steps 1-4, preflight
```

## Validated

Everything here was run end-to-end on 2026-11-30 against a project provisioned by `infra/` (Australia East,
`gpt-5.5`, `text-embedding-3-small`) with `agent-framework-core` 1.26.0 / `Microsoft.Agents.AI` 1.28.0:

- **Python** — pre-flight passes for Parts 1, 2, 2b, 3 and 4 (custom tool, web search, file memory, file access,
  approvals, Foundry memory recall across sessions, skills, Monty CodeAct, shell, background agents, Foundry skills
  over a toolbox MCP endpoint); `evals.py` local + Foundry evals pass; `hosted.py` answers over the Responses
  protocol; the Textual console approval flow was driven end-to-end.
- **.NET** — the solution builds with 0 warnings; pre-flight passes for Parts 1, 2, 2b and 3 (incl. Foundry skills);
  `ClawAgent.Evals` runs local + Foundry evals; `ClawAgent.Hosted` answers over the Responses protocol.
  Hyperlight CodeAct has no Windows-on-Arm build, so on that platform CodeAct falls back (see Part 3), and the
  `CODEACT_PROVIDER=local` path was verified instead.

## Clean up

```bash
./scripts/teardown.ps1      # or ./scripts/teardown.sh — deletes rg-maf-harness and purges the Foundry resource
```

Provisioned with another environment name? Pass the same name: `./scripts/teardown.ps1 -EnvironmentName <name>`
(bash: `ENVIRONMENT_NAME=<name> ./scripts/teardown.sh`).

## Credits

Samples and series by Wes Steyn and the Microsoft Agent Framework team
([microsoft/agent-framework](https://github.com/microsoft/agent-framework), MIT). See [NOTICE.md](NOTICE.md) for
attribution and the list of workshop changes.
