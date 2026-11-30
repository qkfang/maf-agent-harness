# Python track

The Python samples for the workshop, as a standalone [uv](https://docs.astral.sh/uv/) project. Agent Framework
packages come from PyPI, pinned to the versions this workshop was tested with, so you don't need the framework
monorepo.

## Set up

Requires Python 3.11+ and uv. Run everything from this folder:

```bash
cd python
uv sync                 # creates .venv from pyproject.toml / uv.lock
uv run preflight.py     # optional, ~6 min: runs Parts 1, 2, 2b, 3 and 4 headlessly against your project
```

No uv? Use `python -m venv .venv`, activate it, run `pip install -r requirements.txt`, then run the scripts with
`python` instead of `uv run`.

The samples load the repo-root `.env` that `scripts/provision.*` writes (see [00-setup](../docs/00-setup.md)).
Variables already set in your shell take precedence.

## Run the claw

| Part | Command |
| --- | --- |
| 1: meet your claw | `uv run build_your_own_claw/claw_step01_meet_your_claw.py` |
| 2: your data, safely | `uv run build_your_own_claw/claw_step02_working_with_data.py` |
| 2b: your own approval rule | `uv run build_your_own_claw/claw_step02b_auto_approve_small_trades.py` |
| 3: scaling capabilities | `uv run build_your_own_claw/claw_step03_scaling_capabilities.py` |
| 4: console host | `uv run build_your_own_claw/claw_step04_production_ready/console_app.py` |
| 4: evals | `uv run build_your_own_claw/claw_step04_production_ready/evals.py` |
| 4: hosted host (Responses on :8088) | `uv run build_your_own_claw/claw_step04_production_ready/hosted.py` |

Each part's lab guide is in [`docs/`](../docs), and [`build_your_own_claw/README.md`](build_your_own_claw/README.md)
has the per-sample details.

## What's here

| Path | What it is |
| --- | --- |
| `build_your_own_claw/` | The claw, Parts 1 to 4, plus the `working/` folder with `portfolio.csv` and the messy `confirmations/` |
| `console/` | The shared harness console (a Textual terminal UI) that every part runs in |
| `preflight.py` | Headless checks of every part against your Foundry project. It auto-approves and prints PASS/FAIL per check |
| `publish_foundry_skill.py` | Publishes a skill from [`../foundry-skills`](../foundry-skills) to Foundry, adds it to the `claw-toolbox` toolbox and writes `FOUNDRY_TOOLBOX_MCP_SERVER_URL` to `.env` |
| `reset_demo.py` | Resets demo state for both tracks: Foundry memory facts, file memory and the `working/` folders |
| `pyproject.toml`, `uv.lock` | Dependencies. The `agent-framework-*` packages are pinned with `==` |
| `requirements.txt` | The same dependency set for pip |

## Packages

| Package | Version | Used for |
| --- | --- | --- |
| `agent-framework-core` | 1.26.0 | The harness, providers, approvals, skills, background agents, evals |
| `agent-framework-foundry` | 1.16.2 | `FoundryChatClient`, Foundry memory, Foundry evals, toolbox |
| `agent-framework-tools` | 1.0.0b261112 | Shell: `LocalShellTool`, `ShellPolicy` (Part 3) |
| `agent-framework-monty` | 1.0.0b261112 | CodeAct with the Monty interpreter (Part 3) |
| `agent-framework-foundry-hosting` | 1.0.0b261112 | `ResponsesHostServer` for Foundry Hosted Agents (Part 4) |
| `agent-framework-purview` | 1.0.0b261112 | Purview policy middleware (Part 4, opt-in) |

Upgrade the `agent-framework-*` pins together, then rerun `uv run preflight.py`.

## Tips

- On Windows, set `$env:PYTHONIOENCODING='utf-8'` if you pipe output, and use Windows Terminal or the VS Code terminal
  for colours and emoji.
- The workshop's changes to the upstream samples are listed in [NOTICE.md](../NOTICE.md).
