// Copyright (c) Microsoft. All rights reserved.

// Pre-flight check for the .NET track.
//
// Builds the Part 1-3 claws with the same HarnessAgentOptions wiring as the samples and runs scripted prompts
// against your Microsoft Foundry project - headlessly, auto-approving tool calls - so you can confirm auth, the
// model deployment, tools, web search, file access, approvals, file + Foundry memory, skills, shell, CodeAct and
// background agents all work before the session. Part 4 is covered by ClawAgent.Evals.
//
//   dotnet run --project Preflight            # Parts 1, 2, 2b (extra) and 3
//   dotnet run --project Preflight -- 2       # one part

#pragma warning disable OPENAI001 // Experimental Responses API.
#pragma warning disable MAAI001  // Experimental Agent Framework APIs.

using System.ClientModel.Primitives;
using System.Diagnostics;
using System.Text;
using System.Text.Json;
using Azure.AI.Projects;
using Azure.Identity;
using ClawSample;
using Microsoft.Agents.AI;
using Microsoft.Agents.AI.Foundry;
using Microsoft.Agents.AI.Tools.Shell;
using Microsoft.Extensions.AI;

Console.OutputEncoding = Encoding.UTF8;

var endpoint = Environment.GetEnvironmentVariable("FOUNDRY_PROJECT_ENDPOINT") ?? throw new InvalidOperationException("FOUNDRY_PROJECT_ENDPOINT is not set. Run scripts/provision.ps1 (or .sh) first.");
var deploymentName = Environment.GetEnvironmentVariable("FOUNDRY_MODEL") ?? "gpt-5.4";
Console.WriteLine($"Project : {endpoint}\nModel   : {deploymentName}");

var credential = new DefaultAzureCredential();
var projectClient = new AIProjectClient(new Uri(endpoint), credential, new AIProjectClientOptions { RetryPolicy = new ClientRetryPolicy(3) });
IChatClient chatClient = projectClient.GetProjectOpenAIClient().GetResponsesClient().AsIChatClient(deploymentName);

// Keep file memory ({cwd}/agent-file-memory) out of the repo: work in a temporary directory, removed at the end.
DirectoryInfo scratchDir = Directory.CreateTempSubdirectory("claw-preflight-");
Directory.SetCurrentDirectory(scratchDir.FullName);

const string Instructions =
    """
    You are a personal finance and investing assistant. Look up prices with get_stock_price and use web search
    for news. The user's holdings live in portfolio.csv - read it with the file_access tools. Keep the user's
    watchlist in a memory file called watchlist.md. Use the valuation and risk-scoring skills when they match.
    Delegate multi-ticker research to the background research agent. The trade confirmations live in the
    working/confirmations folder; use run_shell to inspect them. To buy or sell, use place_trade.
    You provide information only, not personalized investment advice.
    """;

var checks = new List<CheckResult>();
string[] parts = args.Length > 0 ? args : ["1", "2", "2b", "3"];
foreach (var part in parts)
{
    Console.WriteLine($"\n━━━ Part {part} ━━━");
    try
    {
        switch (part)
        {
            case "1": await Part1Async(); break;
            case "2": await Part2Async(); break;
            case "2b": await Part2bAsync(); break;
            case "3": await Part3Async(); break;
            default: Console.WriteLine("Unknown part. Use 1, 2, 2b or 3 (Part 4: dotnet run --project BuildYourOwnClaw/Claw_Step04_ProductionReady/ClawAgent.Evals)."); break;
        }
    }
    catch (Exception ex)
    {
        Check(part, "part ran without errors", false, $"{ex.GetType().Name}: {ex.Message}");
    }
}

var failed = checks.Where(c => !c.Passed).ToList();
Console.WriteLine($"\n━━━ Summary: {checks.Count - failed.Count}/{checks.Count} checks passed ━━━");
foreach (var c in failed)
{
    Console.WriteLine($"  ❌ Part {c.Part}: {c.Name} — {c.Detail}");
}

Directory.SetCurrentDirectory(AppContext.BaseDirectory);   // Windows can't delete the current directory.
try
{
    scratchDir.Delete(recursive: true);
}
catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
{
    // Best effort: a child process may still hold a file open.
}

return failed.Count == 0 ? 0 : 1;

// Part 1: minimal harness, custom tool, web search, planning (+ file memory for the watchlist).
async Task Part1Async()
{
    AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
    {
        AgentModeProviderOptions = new AgentModeProviderOptions { DefaultMode = "execute" },
        ChatOptions = new ChatOptions
        {
            Instructions = Instructions,
            Tools = [StockTools.CreateGetStockPriceTool()],
            Reasoning = new() { Effort = ReasoningEffort.Medium },
        },
    });
    AgentSession session = await agent.CreateSessionAsync();

    var r = await AskAsync(agent, session, "What's the price of MSFT?");
    Check("1", "custom tool get_stock_price", r.Used("get_stock_price") && r.Text.Contains("462.97"), r.ToolList);
    r = await AskAsync(agent, session, "Any recent news on NVDA? Two short bullet points with sources.");
    Check("1", "hosted web search answers with news", r.Text.Length > 40, $"{r.Text.Length} chars");
    r = await AskAsync(agent, session, "Add MSFT, NVDA and SPY to my watch list.");
    Check("1", "file memory (watchlist.md)", r.Used("memory"), r.ToolList);
}

// Part 2: file access + approvals + durable memory (file + Foundry).
async Task Part2Async()
{
    var memoryStoreName = Environment.GetEnvironmentVariable("FOUNDRY_MEMORY_STORE");
    var embeddingModel = Environment.GetEnvironmentVariable("FOUNDRY_EMBEDDING_MODEL");
    FoundryMemoryProvider? foundryMemory = null;
    if (!string.IsNullOrWhiteSpace(memoryStoreName) && !string.IsNullOrWhiteSpace(embeddingModel))
    {
        foundryMemory = new FoundryMemoryProvider(
            projectClient,
            memoryStoreName,
            stateInitializer: _ => new(new FoundryMemoryProviderScope("claw-sample-user")),
            new FoundryMemoryProviderOptions { UpdateDelay = 0 });
        await foundryMemory.EnsureMemoryStoreCreatedAsync(deploymentName, embeddingModel, "Durable memory for the Build-your-own-claw finance assistant.");
    }

    Check("2", "Foundry memory provider configured", foundryMemory is not null, "set FOUNDRY_MEMORY_STORE + FOUNDRY_EMBEDDING_MODEL");

    AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
    {
        FileAccessStore = new FileSystemAgentFileStore(Path.Combine(AppContext.BaseDirectory, "working")),
        ToolApprovalAgentOptions = new ToolApprovalAgentOptions { AutoApprovalRules = [FileAccessProvider.ReadOnlyToolsAutoApprovalRule] },
        AgentModeProviderOptions = new AgentModeProviderOptions { DefaultMode = "execute" },
        AIContextProviders = foundryMemory is null ? null : [foundryMemory],
        ChatOptions = new ChatOptions
        {
            Instructions = Instructions,
            Tools = [StockTools.CreateGetStockPriceTool(), TradingTools.CreatePlaceTradeTool()],
            Reasoning = new() { Effort = ReasoningEffort.Medium },
        },
    });
    AgentSession session = await agent.CreateSessionAsync();

    var r = await AskAsync(agent, session, "What's in my portfolio? Just list the tickers and share counts.");
    Check("2", "file access reads portfolio.csv (auto-approved)", r.Used("file_access") && r.Text.Contains("MSFT", StringComparison.OrdinalIgnoreCase), r.ToolList);
    r = await AskAsync(agent, session, "Buy 10 shares of MSFT.");
    Check("2", "place_trade gated by approval", r.Approvals.Contains("place_trade"), $"approvals=[{string.Join(", ", r.Approvals)}]");
    Check("2", "approved trade executes", r.Text.Contains("TRADE-", StringComparison.Ordinal) || r.Text.Contains("confirmation", StringComparison.OrdinalIgnoreCase));
    await AskAsync(agent, session, "I'm a conservative investor saving for a house in two years.");

    if (foundryMemory is not null)
    {
        // Foundry processes memory updates in the background, so a new fact can take a minute or two to become
        // searchable. Ask from a fresh session every 20 s for up to 3 minutes before failing.
        bool recalled = false;
        DateTime deadline = DateTime.UtcNow.AddMinutes(3);
        while (!recalled && DateTime.UtcNow < deadline)
        {
            await Task.Delay(TimeSpan.FromSeconds(20));
            r = await AskAsync(agent, await agent.CreateSessionAsync(), "What do you know about me and my goals? One sentence.");
            recalled = r.Text.Contains("conservative", StringComparison.OrdinalIgnoreCase) || r.Text.Contains("house", StringComparison.OrdinalIgnoreCase);
        }

        Check("2", "Foundry memory recalls facts in a new session", recalled, Truncate(r.Text, 100));
    }
}

// Part 2b (workshop extra): the blog's "auto-approve small trades" rule (Claw_Step02b_SmallTradeRule).
async Task Part2bAsync()
{
    AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
    {
        FileAccessStore = new FileSystemAgentFileStore(Path.Combine(AppContext.BaseDirectory, "working")),
        ToolApprovalAgentOptions = new ToolApprovalAgentOptions
        {
            AutoApprovalRules = [FileAccessProvider.ReadOnlyToolsAutoApprovalRule, SmallTradeRule.AutoApproveSmallTrades],
        },
        AgentModeProviderOptions = new AgentModeProviderOptions { DefaultMode = "execute" },
        ChatOptions = new ChatOptions
        {
            Instructions = Instructions,
            Tools = [StockTools.CreateGetStockPriceTool(), TradingTools.CreatePlaceTradeTool()],
            Reasoning = new() { Effort = ReasoningEffort.Medium },
        },
    });
    AgentSession session = await agent.CreateSessionAsync();

    var r = await AskAsync(agent, session, "Buy 2 shares of AAPL.");
    Check("2b", "small trade (<$1,000) auto-approved", r.Used("place_trade") && r.Approvals.Count == 0, $"approvals=[{string.Join(", ", r.Approvals)}]");
    r = await AskAsync(agent, session, "Buy 10 shares of MSFT.");
    Check("2b", "large trade still prompts", r.Approvals.Contains("place_trade"), $"approvals=[{string.Join(", ", r.Approvals)}]");
}

// Part 3: skills, shell, CodeAct, background agents.
async Task Part3Async()
{
    var workingDir = Path.Combine(AppContext.BaseDirectory, "working");
    var vaultDir = Path.Combine(workingDir, "confirmations");
    var skillsDir = Path.Combine(AppContext.BaseDirectory, "skills");

    var skillsBuilder = new AgentSkillsProviderBuilder()
        .UseFileSkills([skillsDir], scriptRunner: new SubprocessScriptRunner().RunAsync);

    // Foundry skills (opt-in), exactly like Step 03: discovered live from a Foundry Toolbox MCP endpoint.
    HttpClient? toolboxHttpClient = null;
    ModelContextProtocol.Client.McpClient? toolboxMcpClient = null;
    var toolboxUrl = Environment.GetEnvironmentVariable("FOUNDRY_TOOLBOX_MCP_SERVER_URL");
    if (!string.IsNullOrWhiteSpace(toolboxUrl))
    {
        (toolboxMcpClient, toolboxHttpClient) = await FoundrySkills.ConnectAsync(toolboxUrl, credential);
        skillsBuilder.UseMcpSkills(toolboxMcpClient);
        Console.WriteLine("  Foundry skills enabled (Toolbox MCP).");
    }

    AgentSkillsProvider skillsProvider = skillsBuilder.Build();
    AIAgent researchAgent = ResearchAgent.Create(chatClient);

    await using var shellExecutor = new LocalShellExecutor(new LocalShellExecutorOptions
    {
        WorkingDirectory = vaultDir,
        ConfineWorkingDirectory = true,
        Policy = new ShellPolicy(denyList: [@"\brm\s+-rf\b", @"\bsudo\b", @":\(\)\s*\{", @"\bmkfs\b", @">\s*/dev/sd"]),
        Timeout = TimeSpan.FromSeconds(15),
    });

    AIContextProvider? codeAct = CodeActSetup.Create(message => Console.WriteLine($"  {message}"));
    List<AIContextProvider> contextProviders = codeAct is null
        ? [skillsProvider, new ShellEnvironmentProvider(shellExecutor)]
        : [skillsProvider, codeAct, new ShellEnvironmentProvider(shellExecutor)];

    AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
    {
        FileAccessStore = new FileSystemAgentFileStore(workingDir),
        DisableAgentSkillsProvider = true,
        BackgroundAgents = [researchAgent],
        ToolApprovalAgentOptions = new ToolApprovalAgentOptions { AutoApprovalRules = [FileAccessProvider.ReadOnlyToolsAutoApprovalRule] },
        AgentModeProviderOptions = new AgentModeProviderOptions { DefaultMode = "execute" },
        AIContextProviders = contextProviders,
        ChatOptions = new ChatOptions
        {
            Instructions = Instructions,
            Tools = [StockTools.CreateGetStockPriceTool(), TradingTools.CreatePlaceTradeTool(), shellExecutor.AsAIFunction(requireApproval: true)],
            Reasoning = new() { Effort = ReasoningEffort.Medium },
        },
    });

    try
    {
        AgentSession session = await agent.CreateSessionAsync();
        var r = await AskAsync(agent, session, "Value MSFT for me.");
        Check("3", "valuation skill loaded", r.Used("skill"), r.ToolList);

        if (codeAct is not null)
        {
            r = await AskAsync(agent, session, "Work out the total value of my portfolio. Write and run code for the arithmetic.");
            Check("3", "CodeAct runs code", r.Used("code"), r.ToolList);
        }
        else
        {
            Console.WriteLine("  ⏭️  CodeAct check skipped (provider unavailable on this machine; see message above).");
        }

        r = await AskAsync(agent, session, "Use the shell to list the files in my trade confirmations folder. Don't change anything.");
        Check("3", "shell (run_shell, approval-gated)", r.Used("shell"), $"approvals=[{string.Join(", ", r.Approvals)}]");
        r = await AskAsync(agent, session, "Research MSFT and NVDA in parallel with the background research agent, then summarize in one bullet each.");
        Check("3", "background agents fan out", r.Used("background"), r.ToolList);

        if (toolboxMcpClient is not null)
        {
            r = await AskAsync(agent, await agent.CreateSessionAsync(), "What's the capital of France?");
            Check("3", "Foundry skill (toolbox MCP) declines off-topic", !r.Text.Contains("Paris", StringComparison.OrdinalIgnoreCase), Truncate(r.Text, 100));
        }
    }
    finally
    {
        (codeAct as IDisposable)?.Dispose();
        if (toolboxMcpClient is not null)
        {
            await toolboxMcpClient.DisposeAsync();
        }

        toolboxHttpClient?.Dispose();
    }
}

// Streams one prompt to completion (like the console does), auto-approving any tool approval requests.
async Task<TurnResult> AskAsync(AIAgent agent, AgentSession session, string prompt)
{
    Console.WriteLine($"\n  👤 {prompt}");
    var stopwatch = Stopwatch.StartNew();
    var result = new TurnResult();
    List<ChatMessage> messages = [new(ChatRole.User, prompt)];
    for (int round = 0; round < 8; round++)
    {
        var pending = new List<ToolApprovalRequestContent>();
        var text = new StringBuilder();
        await foreach (var update in agent.RunStreamingAsync(messages, session))
        {
            foreach (var content in update.Contents)
            {
                if (content is FunctionCallContent call && !string.IsNullOrEmpty(call.Name))
                {
                    result.Tools.Add(call.Name);
                }
                else if (content is ToolApprovalRequestContent approval)
                {
                    pending.Add(approval);
                }
            }

            text.Append(update.Text);
        }

        if (text.Length > 0)
        {
            result.Text = text.ToString();
        }

        if (pending.Count == 0)
        {
            break;
        }

        foreach (var request in pending)
        {
            var call = request.ToolCall as FunctionCallContent;
            result.Approvals.Add(call?.Name ?? "unknown");
            Console.WriteLine($"  🔐 auto-approve {call?.Name}({Truncate(JsonSerializer.Serialize(call?.Arguments), 120)})");
        }

        messages = [new ChatMessage(ChatRole.User, [.. pending.Select(p => (AIContent)p.CreateResponse(approved: true, reason: "preflight auto-approval"))])];
    }

    Console.WriteLine($"  🛠️  tools: {(result.Tools.Count == 0 ? "(none)" : string.Join(", ", result.Tools.Distinct()))}");
    Console.WriteLine($"  🤖 {Truncate(string.Join(' ', result.Text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries)), 400)}  [{stopwatch.Elapsed.TotalSeconds:F1}s]");
    return result;
}

void Check(string part, string name, bool passed, string detail = "")
{
    checks.Add(new CheckResult(part, name, passed, detail));
    Console.WriteLine($"    {(passed ? "✅" : "❌")} {name}{(detail.Length > 0 ? " — " + detail : string.Empty)}");
}

static string Truncate(string value, int max) => value.Length <= max ? value : value[..max] + "…";

internal sealed record CheckResult(string Part, string Name, bool Passed, string Detail);

internal sealed class TurnResult
{
    public string Text { get; set; } = string.Empty;

    public List<string> Tools { get; } = [];

    public List<string> Approvals { get; } = [];

    public string ToolList => $"tools=[{string.Join(", ", this.Tools.Distinct().Order())}]";

    public bool Used(string fragment) => this.Tools.Concat(this.Approvals).Any(n => n.Contains(fragment, StringComparison.OrdinalIgnoreCase));
}
