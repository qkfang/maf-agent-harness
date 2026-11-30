# 02 — Working with your data, safely

> Blog: [Part 2 – Working with your data, safely](https://devblogs.microsoft.com/agent-framework/agent-harness-working-with-your-data-safely/) ·
> Code: `python/build_your_own_claw/claw_step02_working_with_data.py` · `dotnet/BuildYourOwnClaw/Claw_Step02_WorkingWithData` ·
> Extra: `claw_step02b_auto_approve_small_trades.py` · `Claw_Step02b_SmallTradeRule`

The claw can talk about markets but can't touch *your* data, and nothing stops it from acting on a whim. Three harness
abilities fix that: **file access**, **approvals**, and **durable memory**.

## File access

Point the file-access provider at a folder; the agent gets `file_access_*` tools (read, read lines, list, grep, write,
replace, delete) scoped to it. The sample's `working/` folder already holds `portfolio.csv`.

```python
agent = create_harness_agent(
    client=client,
    agent_instructions=FINANCE_INSTRUCTIONS,
    tools=[get_stock_price, place_trade],
    file_access_store=FileSystemAgentFileStore("working"),
)
```

```csharp
AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
{
    FileAccessStore = new FileSystemAgentFileStore(Path.Combine(AppContext.BaseDirectory, "working")),
    ChatOptions = new ChatOptions { Instructions = instructions, Tools = [/* ... */] },
});
```

The instructions tell it *how*: read `portfolio.csv` before portfolio questions, never modify it unless asked, write
reports to Markdown files (e.g. `reports/portfolio-review.md`).

## Approvals for risky actions

Mark a tool approval-required and the harness emits an **approval request** instead of running it:

```python
@tool(approval_mode="always_require")
def place_trade(symbol: str, action: Literal["buy", "sell"], quantity: int) -> str: ...
```

```csharp
public static AIFunction CreatePlaceTradeTool() =>
    new ApprovalRequiredAIFunction(AIFunctionFactory.Create(PlaceTrade, "place_trade"));
```

The console shows four choices:

```text
🔐 Tool approval: place_trade(symbol: "MSFT", action: "buy", quantity: 10)
  > Approve this call
    Always approve this tool (any arguments)
    Always approve this tool with these arguments
    Deny
```

"Always approve" decisions are **standing approvals** stored in the *session* — they last for the session, travel with
`/session-export`, and never leak into a new session.

### Auto-approval rules: keep the safe path frictionless

Every `file_access_*` call needs approval by default. The provider ships a rule that auto-approves the **read-only**
tools while writes, deletes and trades still prompt:

```python
auto_approval_rules=[FileAccessProvider.read_only_tools_auto_approval_rule]
```

```csharp
ToolApprovalAgentOptions = new ToolApprovalAgentOptions
{
    AutoApprovalRules = [FileAccessProvider.ReadOnlyToolsAutoApprovalRule],
},
```

### A rule of your own — auto-approve small trades (Step 2b)

A rule is just a callback over the pending call; rules run in order and the first to return `true` wins.

```python
def auto_approve_small_trades(call: Content) -> bool:
    if call.name != "place_trade":
        return False                                   # not our tool - prompt as usual
    args = call.parse_arguments() or {}
    estimate = int(args.get("quantity", 0)) * float(get_stock_price(args["symbol"])["price"])
    return estimate < 1_000                            # under $1,000 -> auto-approve

auto_approval_rules=[FileAccessProvider.read_only_tools_auto_approval_rule, auto_approve_small_trades]
```

```csharp
// In the released Agent Framework a rule is Func<ToolAutoApprovalRuleContext, ValueTask<bool>>
// (the blog shows the earlier FunctionCallContent-only shape).
public static ValueTask<bool> AutoApproveSmallTrades(ToolAutoApprovalRuleContext context)
{
    FunctionCallContent call = context.FunctionCallContent;
    if (call.Name != "place_trade" || /* parse symbol + quantity */ ...) return ValueTask.FromResult(false);
    decimal estimate = quantity * StockTools.GetStockPrice(symbol).Price;
    return ValueTask.FromResult(estimate < 1_000m);
}

AutoApprovalRules = [FileAccessProvider.ReadOnlyToolsAutoApprovalRule, SmallTradeRule.AutoApproveSmallTrades],
```

> ⚠️ Rules can match by tool name. Make sure no other tool can register under a name an auto-approval rule trusts
> (for example the read-only file tools), or it would bypass the human approval boundary.

## Durable memory — two kinds

| | **File memory** | **Foundry memory** |
| --- | --- | --- |
| Granularity | Coarse — whole files | Fine — individual facts |
| Written by | The agent, explicitly (`file_memory_*` tools) | Microsoft Foundry, automatically (facts extracted) |
| Good for | Documents the agent curates: watchlist, notes, drafts | Ambient facts: "conservative investor", "saving for a house" |
| Lives in | `{cwd}/agent-file-memory/<session-id>/` (or a store you choose) | A managed Foundry memory store, scoped to a user |
| Setup | On by default | Opt-in: `FOUNDRY_MEMORY_STORE` + `FOUNDRY_EMBEDDING_MODEL` (set by `provision`) |

Choose the file-memory folder (Step 2b does this):

```python
file_memory_store=FileSystemAgentFileStore("agent-memory")
```

```csharp
FileMemoryStore = new FileSystemAgentFileStore(Path.Combine(AppContext.BaseDirectory, "agent-memory")),
```

Foundry memory is just another context provider, scoped to a user so facts are recalled in *any* new session:

```python
foundry_memory = FoundryMemoryProvider(project_client=project_client, memory_store_name=store_name,
                                       scope="claw-sample-user", update_delay=0)
agent = create_harness_agent(..., context_providers=[foundry_memory])
```

```csharp
var foundryMemory = new FoundryMemoryProvider(projectClient, memoryStoreName,
    stateInitializer: _ => new(new FoundryMemoryProviderScope("claw-sample-user")),
    new FoundryMemoryProviderOptions { UpdateDelay = 0 });
await foundryMemory.EnsureMemoryStoreCreatedAsync(deploymentName, embeddingModel, "…");
// HarnessAgentOptions: AIContextProviders = [foundryMemory]
```

In production, replace `claw-sample-user` with the signed-in user's id, and batch updates with a delay.

## Run it

```bash
cd python && uv run build_your_own_claw/claw_step02_working_with_data.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step02_WorkingWithData
```

The sample starts in **execute** mode. Try, in order:

1. `What's in my portfolio?` — reads `portfolio.csv` (auto-approved read).
2. `Write me a short report on my portfolio and save it.` — the **write** prompts for approval.
3. `I'm a conservative investor saving for a house in two years.` — a durable fact for Foundry memory.
4. `Buy 10 shares of MSFT.` — approve or deny `place_trade`. Try *Always approve this tool* and buy again.
5. `Add SPY to my watchlist.` — saved to `watchlist.md` in file memory.
6. `/exit`, relaunch, ask `What do you know about me?` — Foundry memory recalls you in a brand-new session.
   For the watchlist, `/session-export` before quitting and `/session-import` after relaunching.

### Step 2b — your own approval rule

```bash
cd python && uv run build_your_own_claw/claw_step02b_auto_approve_small_trades.py
cd dotnet && dotnet run --project BuildYourOwnClaw/Claw_Step02b_SmallTradeRule
```

`Buy 2 shares of AAPL` (≈ $459) goes straight through; `Buy 10 shares of MSFT` (≈ $4,630) still asks.

## Use these building blocks in any agent

| Feature | .NET | Python |
| --- | --- | --- |
| File access | `FileAccessProvider` (`Microsoft.Agents.AI`) | `from agent_framework import FileAccessProvider` |
| Approvals | `ToolApprovalAgent` / `ToolApprovalAgentOptions`, `builder.UseToolApproval(...)` | `from agent_framework import ToolApprovalMiddleware, ToolApprovalRuleCallback` |
| File memory | `FileMemoryProvider` (`Microsoft.Agents.AI`) | `from agent_framework import FileMemoryProvider` |
| Foundry memory | `FoundryMemoryProvider` (`Microsoft.Agents.AI.Foundry`) | `from agent_framework.foundry import FoundryMemoryProvider` |

Next: [03 — Scaling its capabilities](03-scaling-capabilities.md)
