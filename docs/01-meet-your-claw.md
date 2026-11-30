# 01 — Meet your agent harness and claw

> Blog: [Part 1 – Meet your agent harness and claw](https://devblogs.microsoft.com/agent-framework/meet-your-agent-harness-and-claw/) ·
> Code: `python/build_your_own_claw/claw_step01_meet_your_claw.py` · `dotnet/BuildYourOwnClaw/Claw_Step01_MeetYourClaw`

A claw is a **model + a harness**: a loop around the model wired up with tools, a plan, memory, approvals,
observability and a way to deploy it. The Agent Framework harness ships those as composable building blocks.
In this module we only supply *what makes our agent ours* — instructions and one custom tool — and get function
invocation, history persistence, planning (todos + plan/execute modes) and web search for free.

## Step 1 — a chat client (Microsoft Foundry, Responses API)

```python
# FoundryChatClient reads FOUNDRY_PROJECT_ENDPOINT and FOUNDRY_MODEL from the environment.
client = FoundryChatClient(credential=AzureCliCredential())
```

```csharp
IChatClient chatClient =
    new AIProjectClient(new Uri(endpoint), new DefaultAzureCredential())
        .GetProjectOpenAIClient()
        .GetResponsesClient()
        .AsIChatClient(deploymentName);
```

The harness works with **any** chat client (Azure OpenAI, OpenAI, Anthropic, Gemini, Ollama, …) — Foundry gives us
hosted web search, memory, skills, evals and hosting later on.

## Step 2 — turn it into a harness

```python
def get_stock_price(symbol: Annotated[str, "The stock ticker symbol, e.g. MSFT or AAPL."]) -> dict[str, object]:
    """Get the latest (delayed, illustrative) stock price for a ticker symbol."""
    ...

agent = create_harness_agent(client=client, agent_instructions=FINANCE_INSTRUCTIONS, tools=get_stock_price)
```

```csharp
AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
{
    ChatOptions = new ChatOptions
    {
        Instructions = instructions,
        Tools = [StockTools.CreateGetStockPriceTool()],   // AIFunctionFactory.Create(GetStockPrice, "get_stock_price")
    },
});
```

The framework generates the tool's JSON schema from the signature and descriptions. That one call adds:

| Built in | What it does |
| --- | --- |
| Function invocation | Runs tool calls in a loop until the model answers |
| Per-service-call history | Persists conversation history as the loop runs |
| `TodoProvider` | `todos_*` tools — the agent writes and tracks a todo list |
| `AgentModeProvider` | `plan` and `execute` modes, switchable by you (`/mode`) or the agent |
| Hosted web search | News and commentary, with citations |
| File memory | `file_memory_*` tools — files per session under `agent-file-memory/<session-id>/` |

## Step 3 — run it in the harness console

```bash
cd python && uv run build_your_own_claw/claw_step01_meet_your_claw.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step01_MeetYourClaw
```

### Try these, in order

1. `/mode execute` — quick lookups don't need a plan.
2. `What's the price of MSFT?` — watch the `get_stock_price` tool call (mock price **$462.97**).
3. `Any recent news on NVDA?` — hosted web search with cited sources.
4. `Add MSFT, NVDA and SPY to my watch list` — the agent writes `watchlist.md` with the file-memory tools.
5. `/mode plan`, then `Review my watchlist and recommend some stocks to add` — it asks clarifying questions
   (pick-list), proposes a plan, asks you to **approve and switch to execute**, then works the todo list.
   Type `/todos` and `/mode` along the way.

### Save and resume a session

1. `/session-export my-session.json` — serializes the `AgentSession` (history + context-provider state, e.g. which
   file-memory folder belongs to this session).
2. `/exit`, relaunch, `/session-import my-session.json`.
3. `/mode execute`, then `What's on my watchlist?` — answered from the restored memory.

## How plan mode works

In **plan** mode the console asks the model for structured output instead of prose
(`options["response_format"] = PlanningResponse` / `ChatResponseFormat.ForJsonSchema<PlanningResponse>()`):

```python
class PlanningResponse(BaseModel):
    type: PlanningResponseType          # "clarification" or "approval"
    questions: list[PlanningQuestion]   # one or more items

class PlanningQuestion(BaseModel):
    message: str                        # the question, or the plan summary
    choices: list[str] | None = None    # suggested options (clarification only)
```

*Clarification* → the console renders pickable choices. *Approval* → "Approve and switch to execute mode", so nothing
runs until you say so. The schema lives in the console sample (`python/console/observers/planning_models.py`,
`dotnet/Harness_Shared_Console/Observers/PlanningResponse.cs`) — copy and tailor it for your own UX.

## Exercise — turn features off

Everything is on by default and individually toggleable. Drop the todo list and web search in Step 1, re-run, and ask
`Any recent news on NVDA?`:

```python
agent = create_harness_agent(
    client=client,
    agent_instructions=FINANCE_INSTRUCTIONS,
    tools=get_stock_price,
    disable_todo=True,
    disable_web_search=True,
)
```

```csharp
AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
{
    DisableTodoProvider = true,
    DisableWebSearch = true,
    ChatOptions = new ChatOptions { Instructions = instructions, Tools = [StockTools.CreateGetStockPriceTool()] },
});
```

Other switches in the released packages (the blog lists a slightly older set):

- .NET `HarnessAgentOptions`: `DisableAgentModeProvider`, `DisableAgentSkillsProvider`, `DisableFileMemory`,
  `DisableCompaction`, `DisableOpenTelemetry`, `DisableToolAutoApproval`. File access is opt-in (set `FileAccessStore`).
- Python `create_harness_agent`: `disable_mode`, `disable_file_memory`, `disable_compaction`,
  `disable_tool_auto_approval`. File access is opt-in (pass `file_access_store`).

## Use these building blocks in any agent

| Feature | .NET | Python |
| --- | --- | --- |
| Web search | `HostedWebSearchTool` (`Microsoft.Extensions.AI`) | `chat_client.get_web_search_tool()` |
| Planning modes | `AgentModeProvider` (`Microsoft.Agents.AI`) | `from agent_framework import AgentModeProvider` |
| Todo lists | `TodoProvider` (`Microsoft.Agents.AI`) | `from agent_framework import TodoProvider` |

Next: [02 — Working with your data, safely](02-working-with-your-data-safely.md)
