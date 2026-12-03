# .NET track

The .NET samples for the workshop, as one standalone solution, `MafAgentHarness.slnx`. Agent Framework packages come
from NuGet, pinned centrally to the versions this workshop was tested with, so you don't need the framework monorepo.

## Set up

Requires the .NET 10 SDK. Run everything from this folder:

```bash
cd dotnet
dotnet build                     # all claw steps, the shared console and the pre-flight
dotnet run --project Preflight   # optional, ~4 min: runs Parts 1, 2, 2b and 3 headlessly against your project
```

Every project loads the nearest `.env`, which is the repo-root one that `scripts/provision.*` writes (see
[00-setup](../docs/00-setup.md)). Variables already set in your shell take precedence.

## Run the claw

| Part | Command |
| --- | --- |
| 1: meet your claw | `dotnet run --project BuildYourOwnClaw/Claw_Step01_MeetYourClaw` |
| 2: your data, safely | `dotnet run --project BuildYourOwnClaw/Claw_Step02_WorkingWithData` |
| 2b: your own approval rule | `dotnet run --project BuildYourOwnClaw/Claw_Step02b_SmallTradeRule` |
| 3: scaling capabilities | `dotnet run --project BuildYourOwnClaw/Claw_Step03_ScalingCapabilities` |
| 4: console host | `dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Console` |
| 4: evals | `dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Evals` |
| 4: hosted host | `dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Hosted --urls http://localhost:8088` |

Each part's lab guide is in [`docs/`](../docs), and every project has its own README.

## What's here

| Path | What it is |
| --- | --- |
| `BuildYourOwnClaw/` | The claw, Parts 1 to 4. Part 4 is a shared `ClawAgent` factory plus Console, Evals and Hosted hosts |
| `Harness_Shared_Console/`, `Harness_Shared_Console_OpenAI/` | The shared harness console that every part runs in, plus its Responses-specific observers (web search, errors) |
| `ConsoleReactiveFramework/`, `ConsoleReactiveComponents/` | The small reactive terminal UI framework the console is built on |
| `Preflight/` | Headless checks of Parts 1 to 3 and Foundry skills. It auto-approves and prints PASS/FAIL per check |
| `Shared/SampleEnvironment.cs` | Reads settings, loads `.env`, and prompts for missing values unless `AF_DEMO_NONINTERACTIVE=1` |
| `Directory.Build.props` | Shared settings: `net10.0`, the experimental-API `NoWarn`s, `SampleEnvironment` |
| `Directory.Packages.props` | Central package versions. Update them as a set |
| `global.json` | Pins the .NET 10 SDK band |

## Packages

| Package | Version |
| --- | --- |
| `Microsoft.Agents.AI`, `Microsoft.Agents.AI.Harness` | 1.28.0 |
| `Microsoft.Agents.AI.Foundry`, `.Foundry.Hosting`, `.Hyperlight`, `.LocalCodeAct`, `.Tools.Shell` | 1.28.0-preview.261106.1 |
| `Microsoft.Agents.AI.Mcp` | 1.28.0-alpha.261106.1 |
| `Microsoft.Agents.AI.Purview` | 1.28.0-rc1 |
| `Hyperlight.HyperlightSandbox.Guest.Python` | 0.10.0 |

## Settings worth knowing

| Variable | Effect |
| --- | --- |
| `AZURE_TOKEN_CREDENTIALS=AzureCliCredential` | Makes `DefaultAzureCredential` use your `az login` session instead of a Visual Studio or azd account from another tenant. The provisioning script sets it |
| `CODEACT_PROVIDER` | `hyperlight` (default) uses the Hyperlight micro-VM, which needs win-x64, linux-x64 or osx-arm64 and a hypervisor. If that isn't available, CodeAct falls back to LocalCodeAct with a message. `local` uses LocalCodeAct, which runs Python locally and asks for approval on each run. `none` turns CodeAct off |
| `LOCAL_CODEACT_PYTHON` | The Python executable LocalCodeAct runs. The default is `python` on Windows and `python3` elsewhere |
| `AF_DEMO_NONINTERACTIVE=1` | Never prompt for missing settings. Set it for CI and headless runs |

The workshop's changes to the upstream samples are listed in [NOTICE.md](../NOTICE.md).
