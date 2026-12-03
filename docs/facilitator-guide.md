# Facilitator guide

Everything you need to run the one-hour **Agent Harness with Microsoft Agent Framework** session: the run of show,
a pre-session checklist, a demo script per module, fallbacks, and a Q&A crib.

- **Deck:** [`slides/MAF-Agent-Harness-Workshop.pptx`](../slides/MAF-Agent-Harness-Workshop.pptx). There are 33 slides,
  and the speaker notes on each one include timing cues.
- **Lab guides:** [00-setup](00-setup.md) to [04-production-ready](04-production-ready.md). Attendees can follow along
  or go through them afterwards.
- **Format:** you present and demo live while attendees watch, or follow along if they've done the setup. One live
  demo per module, about 6 to 7 minutes each.

## Run of show

| Time | Slides | Segment | Live demo |
| --- | --- | --- | --- |
| 0:00 – 0:05 | 1 – 5 | **Intro**: a claw is just a harness, why now, the running example, setup | — |
| 0:05 – 0:17 | 6 – 10 | **1. Agent harness and claw**: one-call harness, custom tool, web search, plan mode | Part 1 (~6 min) |
| 0:17 – 0:30 | 11 – 16 | **2. Your data, safely**: file access, approvals, your own rule, file + Foundry memory | Part 2 + 2b (~6 min) |
| 0:30 – 0:43 | 17 – 22 | **3. Scaling capabilities**: skills + Foundry skills, shell, CodeAct, background agents | Part 3 + skill switch (~7 min) |
| 0:43 – 0:56 | 23 – 29 | **4. Production-ready**: factory + hosts, observability, governance, hosted agents, evals | Part 4 (~6 min) |
| 0:56 – 1:00 | 30 – 33 | **Wrap-up**: building blocks, field notes, resources, Q&A | — |

**Pick one language for the live demos.** The slides show Python and C# side by side, and both tracks behave the same.
If you present from **Windows on Arm**, use Python: .NET's Hyperlight CodeAct has no win-arm64 build. If you'd rather
use .NET there, set `CODEACT_PROVIDER=local` in `.env`, which runs CodeAct locally and asks for approval on each run.

Running long? Shorten the demos, not the slides. Steps 2b, the background-agent fan-out and the hosted `curl` call can
be skipped without losing the thread.

## Before the session

### The day before

1. **Provision** with `az login` then `./scripts/provision.ps1` (see [00-setup](00-setup.md)), or reuse your project.
   Give new role assignments about 5 minutes to propagate.
2. **Run the pre-flights.** Both should pass:
   ```bash
   cd python && uv run preflight.py               # ~6 min, Parts 1, 2, 2b, 3, 4
   cd dotnet && dotnet run --project Preflight    # ~4 min, Parts 1, 2, 2b, 3
   ```
3. **Capture the "before" eval run.** With the blog's skill wording published (see step 2 of the next checklist), run
   the .NET evals and keep the output. The off-topic check fails, which is the "before" state for the Module 4 story:
   ```bash
   cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Evals
   ```
   Also run `uv run build_your_own_claw/claw_step04_production_ready/evals.py` once and keep the **Foundry report
   link** it prints.
4. **Rehearse** each demo below once.
5. *Optional:* pull the Aspire dashboard image (`docker pull mcr.microsoft.com/dotnet/aspire-dashboard:latest`) if you
   plan to show local traces.

### 30 minutes before

1. `az login` into the right tenant and check it with `az account show`. Expired tokens are the most common live failure.
2. **Publish the blog's original skill wording**, so the Module 3 France question gets answered with "Paris" first:
   ```bash
   cd python
   uv run publish_foundry_skill.py --skill ../foundry-skills/blog-original/financial-agent-rules
   ```
   The script also writes `FOUNDRY_TOOLBOX_MCP_SERVER_URL` to `.env`, which turns Foundry skills on in Parts 3 and 4.
3. **Reset the demo state.** Run `uv run reset_demo.py` from `python/`. It clears the Foundry memory facts left over
   from rehearsals and the file memory folders, and it restores `portfolio.csv` and the messy `confirmations/` folder
   for both tracks.
4. **Warm up.** Run `uv sync` or `dotnet build` so nothing compiles or downloads on stage.
5. **Terminal.** Use Windows Terminal, a dark theme and a font size of 18 or more. Open one tab per part, already in
   `python/` or `dotnet/`.
6. **Browser tabs.** Open the Foundry portal (your project's **Evaluations** and **Tracing** pages), the eval report
   link and the blog series.
7. Silence notifications.

## Demo scripts

The prompts match the demo slides and lab guides. Part 1 starts in **plan** mode, and Parts 2 to 4 start in
**execute** mode. Approval prompts and clarifying questions are pick lists: use the arrow keys and Enter, or press a
number key.

### Part 1: meet your claw (slide 10)

```bash
cd python && uv run build_your_own_claw/claw_step01_meet_your_claw.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step01_MeetYourClaw
```

| Type | Point out |
| --- | --- |
| `/mode execute` | The prompt colour changes from cyan (plan) to green (execute). |
| `What's the price of MSFT?` | The `get_stock_price` tool-call line. The price is mock data: $462.97. |
| `Any recent news on NVDA?` | Hosted web search with citations, which we never coded. |
| `Add MSFT, NVDA and SPY to my watch list` | A `file_memory_*` write to `watchlist.md`. |
| `/mode plan` | Switch back for a bigger task. |
| `Review my watchlist and recommend some stocks to add` | A clarifying pick list, then a plan to approve, then execution. Type `/todos` while it works. |
| `/session-export s.json`, `/exit`, relaunch, `/session-import s.json` | History and the memory links come back. Ask `What's on my watchlist?` |

### Part 2: your data, safely (slide 16)

```bash
cd python && uv run build_your_own_claw/claw_step02_working_with_data.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step02_WorkingWithData
```

| Type | Point out |
| --- | --- |
| `What's in my portfolio?` | `file_access_read` runs without a prompt because the read-only rule auto-approves it. |
| `Write me a short report on my portfolio and save it.` | A write triggers an approval prompt. After you approve, the report is in `working/reports/`. |
| `I'm a conservative investor saving for a house, so I prefer low-risk investments.` | Foundry memory extracts this fact automatically, in the background. Say it early: it can take a minute or two to become available, and the next prompts cover that time. |
| `Buy 10 shares of MSFT.` | The `place_trade` approval prompt. Approve it, buy again and pick **Always approve this tool**, then buy once more: no prompt. |
| `Add SPY to my watchlist.` | File memory again. |
| `/exit`, relaunch, `What do you know about me?` | A brand-new session recalls the fact from Foundry memory. |

Then run **Step 2b** (`claw_step02b_auto_approve_small_trades.py` or `Claw_Step02b_SmallTradeRule`):
`Buy 2 shares of AAPL` (≈ $459) is auto-approved by your rule, and `Buy 10 shares of MSFT` (≈ $4,630) still asks.

### Part 3: scaling capabilities (slide 22)

```bash
cd python && uv run build_your_own_claw/claw_step03_scaling_capabilities.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step03_ScalingCapabilities
```

| Type | Point out |
| --- | --- |
| `Value MSFT for me.` | `load_skill` (valuation), then `read_skill_resource`, then `run_skill_script`, which asks for approval. Pick **Always approve this tool** for `load_skill` to keep things moving. |
| `How risky is my portfolio?` | The risk-scoring skill reads `portfolio.csv`. |
| `/mode plan`, then `Tidy up my trade confirmations.` | The highlight. It inspects the folder, proposes a plan and, once you approve, asks before **each** shell command (PowerShell on Windows). |
| `Work out the total value of my portfolio.` | CodeAct writes and runs Python with `execute_code`. |
| `Research MSFT, NVDA and SPY and summarize the latest news.` | `background_agents_start_task` three times, then wait for the first completion and collect the results. |
| `What's the capital of France?` | The blog's skill wording doesn't load the skill, so the claw answers "Paris". |

**The skill switch.** Leave the claw running. In a second terminal, run `uv run publish_foundry_skill.py` from
`python/` to publish the tightened wording as the new default version. Then ask the **same running claw** an off-topic
question again, such as `What's the tallest mountain in the world?`. It now loads `financial-agent-rules` and politely
declines, with no restart and no redeploy. The takeaway: skill descriptions are routing prompts, so test them.

Afterwards, run `uv run reset_demo.py --keep-memory` to restore the confirmations folder.

### Part 4: production-ready (slide 29)

Start the evals first because they take a couple of minutes:

```bash
cd python && uv run build_your_own_claw/claw_step04_production_ready/evals.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Evals
```

While they run, start the hosted host and call it over the Responses protocol:

```bash
cd python && uv run build_your_own_claw/claw_step04_production_ready/hosted.py      # listens on :8088
# .NET:  dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Hosted --urls http://localhost:8088
#        (on Windows set LOCAL_CODEACT_PYTHON=python first)
```

```powershell
Invoke-RestMethod http://localhost:8088/responses -Method Post -ContentType 'application/json' `
  -Body '{"input": "What is the price of NVDA?"}' | ConvertTo-Json -Depth 10
```

(`bash`: `curl -s http://localhost:8088/responses -H "Content-Type: application/json" -d '{"input": "What is the price of NVDA?"}'`)

Point out:

- The response shows the agent's work: a `function_call`, its output, then the final `message`. It's the same agent
  as the console, just a different host.
- **Evals.** The local checks pass now that the tightened skill is published. Show the "before" .NET run from the day
  before, where the off-topic check failed. Then open the Foundry report: the correct refusal scores **relevance ≈ 2/5**.
  Evaluators don't know your intent.
- **Traces** (optional). Run `docker run --rm -it -p 18888:18888 -p 4317:18889 mcr.microsoft.com/dotnet/aspire-dashboard:latest`,
  set `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317` and run `console_app.py`, then open http://localhost:18888.
- **Deployment.** Walk through `azd ai agent init` + `azd up` on slide 27 rather than deploying live, because a
  deployment takes several minutes. If you deployed beforehand, chat with the agent in the Foundry Agent playground.

## If something goes wrong

| Symptom | What to do |
| --- | --- |
| `401` / `403`, or "does not have permissions" | Run `az login` again, in the right tenant. Keep `AZURE_TOKEN_CREDENTIALS=AzureCliCredential` in `.env`. |
| Slow responses or `429` | Skip the background-agent fan-out, which runs requests in parallel. Before the session, raise `-ChatModelCapacity`. |
| Web search returns nothing | Move on: it's a service-side tool. Show the pre-flight output, which checks web search. |
| Foundry memory doesn't recall the fact | Foundry processes memory in the background, one update after another, so after several quick turns a new fact can take a minute or two to land. Wait 30 s and ask again in a new session. As a fallback, show the file memory folder (`agent-file-memory/<session-id>/`). |
| The agent proposes an odd shell command | **Deny** it. The agent adapts, which makes a good teaching moment for approvals. |
| .NET prints `Hyperlight isn't available ... falling back to LocalCodeAct` | Expected on Windows on Arm. CodeAct runs locally with approval per run; or show CodeAct in Python. |
| The France question already declines in Part 3 | The tightened skill is still published. Publish `blog-original` again (see the 30-minute checklist) or just explain the before and after. |
| Port 8088 in use | Stop the other host, or use `--urls http://localhost:8089` (.NET). |
| A demo fails outright | Run the matching pre-flight. It drives the same scenario headlessly and prints each check. |

## Q&A crib

- **Is this production-ready?** `Microsoft.Agents.AI` / `.Harness` 1.28.0 and `agent-framework-core` 1.26.0 are
  stable releases. The Foundry, hosting, shell, CodeAct, MCP and Purview packages are pre-release (`-preview`,
  `-alpha`, `-rc` and `b` versions). Check [`dotnet/Directory.Packages.props`](../dotnet/Directory.Packages.props)
  and [`python/pyproject.toml`](../python/pyproject.toml). Some Foundry features used here, such as memory, are in
  preview, so check the Foundry docs for their current status.
- **Do I have to use Foundry?** No. The harness takes any chat client (`IChatClient` in .NET), such as Azure OpenAI,
  OpenAI, Anthropic or Ollama. Foundry provides the hosted web search, memory, toolbox skills, evals, hosting and
  App Insights wiring that this session uses.
- **How is this different from a Foundry prompt agent?** This is pro code: you own the loop, the tools, the approval
  UX and the host process. Foundry supplies the model and managed services, and runs the container when you deploy.
- **Is the shell safe?** The deny-list is a UX guardrail, not a security boundary. The real controls are the confined
  working directory and per-command approval. For untrusted input, use `DockerShellExecutor` / `DockerShellTool`.
  The hosted claw has the shell turned off.
- **How do I give each user their own memory?** Scope `FoundryMemoryProvider` to the signed-in user's id instead of
  the sample's fixed `claw-sample-user`. `memory_stores.delete_scope(...)` (see `python/reset_demo.py`) removes a
  user's facts.
- **Why did the skill not load with the blog's wording?** The model routes on the one-line description. "Use this
  skill for all requests" doesn't look relevant to a geography question, so the model skips it. Directive,
  trigger-style descriptions load reliably, so test them like code.
- **What does this cost?** Pay-as-you-go tokens on the GlobalStandard deployments, plus small amounts for memory,
  embeddings and App Insights ingestion, plus compute while a hosted agent is deployed. `scripts/teardown` removes it all.

## After the session

```bash
./scripts/teardown.ps1      # or ./scripts/teardown.sh: deletes rg-maf-harness and purges the Foundry resource
```

Keeping the project for another run? Run `uv run reset_demo.py` instead, and publish whichever skill wording your next
demo needs.
