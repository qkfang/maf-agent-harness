# 00 — Setup

Get a Microsoft Foundry project, a GPT-5.x model, and both language tracks ready. Do this **before** the session —
provisioning takes about 5 minutes and new role assignments can take a few more to propagate.

## Prerequisites

| Need | Why | Check |
| --- | --- | --- |
| Azure subscription where you can create resources **and role assignments** (Owner, or Contributor + User Access Administrator) | `infra/` grants you and the project identity the *Foundry User* role | `az account show` |
| Azure CLI 2.80+ (Bicep included) | Provisioning + `az login` auth for the samples | `az version` |
| **Python track:** Python 3.11+ and [uv](https://docs.astral.sh/uv/) (or pip) | Runs `python/` | `uv --version` |
| **.NET track:** .NET 10 SDK | Runs `dotnet/` | `dotnet --list-sdks` |
| Optional: Azure Developer CLI + `azd ai agent` extension, Docker | Part 4 — deploy as a Foundry Hosted Agent | `azd version` |
| Optional: VS Code + Microsoft Foundry Toolkit, or Docker for the Aspire dashboard | Part 4 — view local traces | — |

Quota: the default deployment uses **`gpt-5.5` GlobalStandard, 250K TPM** and **`text-embedding-3-small`, 100K TPM**.
Check yours with `az cognitiveservices usage list -l <region> -o table`, or pass a smaller capacity / another
GPT-5.x model to the provisioning script.

## 1. Provision the Foundry project (Bicep)

```bash
az login
az account set --subscription <subscription-id>     # if you have several

# Windows / PowerShell 7
./scripts/provision.ps1
# macOS / Linux
./scripts/provision.sh
```

`infra/main.bicep` (subscription scope) creates `rg-maf-harness` with:

- a **Foundry resource** (`AIServices`, Entra-only auth) and a **Foundry project** `claw-workshop`, both with managed identities;
- a **GPT-5.x chat deployment** (default `gpt-5.5`) — the harness, web search, background agents, memory extraction;
- a **`text-embedding-3-small` deployment** — Foundry memory (Part 2);
- **Log Analytics + Application Insights** connected to the project — tracing / hosted-agent telemetry (Part 4);
- the **Foundry User** role for *you* (so the samples can use your `az login` session) and for the *project identity*
  (required by Foundry memory).

Options (PowerShell parameters / bash environment variables):

```bash
./scripts/provision.ps1 -Location eastus2 -ChatModelName gpt-5.4 -ChatModelVersion 2026-03-05 -ChatModelCapacity 100
ENVIRONMENT_NAME=my-claw LOCATION=swedencentral ./scripts/provision.sh
```

Pick a region that supports Foundry Agent Service, **hosted agents**, **memory** and **web search** — for example
Australia East (default), East US 2, Sweden Central, North Central US, West US 3, UK South.

The script writes the repo-root **`.env`** (git-ignored). Both tracks load it automatically:

```dotenv
FOUNDRY_PROJECT_ENDPOINT=https://aif-claw-<token>.services.ai.azure.com/api/projects/claw-workshop
FOUNDRY_MODEL=gpt-5.5
AZURE_AI_MODEL_DEPLOYMENT_NAME=gpt-5.5
AZURE_TOKEN_CREDENTIALS=AzureCliCredential
FOUNDRY_MEMORY_STORE=claw-finance-memory
FOUNDRY_EMBEDDING_MODEL=text-embedding-3-small
APPLICATIONINSIGHTS_CONNECTION_STRING=...
AF_DEMO_NONINTERACTIVE=1
```

**Using an existing project instead?** Copy `.env.example` to `.env` and fill it in. You need the *Foundry User* role
on the Foundry resource, a GPT-5.x deployment, and — for Foundry memory — an embedding deployment plus *Foundry User*
for the project's managed identity.

## 2. Python track

```bash
cd python
uv sync                                      # creates .venv from pyproject.toml (Agent Framework packages pinned)
uv run preflight.py                          # optional, ~6 min: runs Parts 1, 2, 2b, 3, 4 headlessly
```

No uv? `python -m venv .venv`, activate it, then `pip install -r requirements.txt` and run the scripts with `python`.

## 3. .NET track

```bash
cd dotnet
dotnet build                                  # MafAgentHarness.slnx — all steps + shared console + preflight
dotnet run --project Preflight                # optional, ~4 min: runs Parts 1, 2, 2b, 3 headlessly
dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Evals   # Part 4 check
```

## Using the harness console

Every step opens the same interactive terminal UI (a Textual app in Python, a reactive console in .NET):

| Command | Does |
| --- | --- |
| `/mode` · `/mode plan` · `/mode execute` | Show or switch the agent mode (cyan = plan, green = execute) |
| `/todos` | Show the agent's todo list without calling the model |
| `/session-export <file>` · `/session-import <file>` | Save / restore the whole session (history, memory links, standing approvals) |
| `/exit` | Quit |

Approval prompts and clarifying questions appear as a pick list — use the arrow keys + Enter or the number keys.
Use a modern terminal (Windows Terminal, iTerm2, VS Code) for colors and emoji.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `401` / `403` right after provisioning | Role assignments take a few minutes to propagate — wait and retry. |
| .NET: `Identity(object id: …) does not have permissions …` | `DefaultAzureCredential` picked a Visual Studio / VS Code / azd account. Keep `AZURE_TOKEN_CREDENTIALS=AzureCliCredential` in `.env` (default) or sign that tool into the right tenant. |
| .NET Part 3/4: `Hyperlight isn't available on win-arm64 ... falling back to LocalCodeAct` | Hyperlight ships for win-x64, linux-x64 and osx-arm64 and needs a hypervisor (on Windows enable *Windows Hypervisor Platform*). Otherwise CodeAct automatically uses LocalCodeAct (runs Python locally, approval per run, needs `python` on PATH or `LOCAL_CODEACT_PYTHON`), or use the Python track (Monty). |
| `429` / rate limits | Raise the deployment capacity (`-ChatModelCapacity`) or slow down; background agents run in parallel. |
| Foundry memory: store creation fails | Memory is preview and only in some regions; remove `FOUNDRY_MEMORY_STORE` from `.env` to use file memory only. |
| The sample folders changed after the shell demo | Reset both tracks with `cd python && uv run reset_demo.py --keep-memory`. Drop `--keep-memory` to also clear the Foundry memory facts. |

## Clean up

```bash
./scripts/teardown.ps1      # or ./scripts/teardown.sh
```

Deletes `rg-maf-harness` and purges the soft-deleted Foundry resource so the name can be reused. If you provisioned
with another environment name, pass the same name: `./scripts/teardown.ps1 -EnvironmentName <name>` (bash:
`ENVIRONMENT_NAME=<name> ./scripts/teardown.sh`).

Next: [01 — Meet your agent harness and claw](01-meet-your-claw.md)
