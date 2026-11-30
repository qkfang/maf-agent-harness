// Copyright (c) Microsoft. All rights reserved.

// "Working with your data, safely" (Post 2) — workshop extra: your own approval rule.
//
// The Post 2 blog shows two snippets that the Step 02 sample doesn't run. This sample makes them runnable:
//   1. "A rule of your own: auto-approve small trades" — an auto-approval rule that approves place_trade calls
//      worth less than $1,000 (estimated with get_stock_price) and lets bigger orders fall through to the normal
//      approval prompt. Rules are evaluated in order; the first to return true wins.
//   2. "File memory in a specific folder" — HarnessAgentOptions.FileMemoryStore instead of the default
//      {cwd}/agent-file-memory.
//
// Note: in the current Agent Framework release a rule is a Func<ToolAutoApprovalRuleContext, ValueTask<bool>>;
// the call being approved is context.FunctionCallContent (the blog post shows the earlier FunctionCallContent
// shape). The rule itself lives in SmallTradeRule.cs.
//
// Try:
//   Buy 2 shares of AAPL.    -> about $459: auto-approved, no prompt
//   Buy 10 shares of MSFT.   -> about $4,630: you're asked to approve

#pragma warning disable OPENAI001 // Suppress experimental API warnings for Responses API usage.
#pragma warning disable MAAI001  // Suppress experimental API warnings for Agents AI experiments.

using System.ClientModel.Primitives;
using Azure.AI.Projects;
using Azure.Identity;
using ClawSample;
using Harness.Shared.Console;
using Harness.Shared.Console.OpenAI;
using Harness.Shared.Console.ToolFormatters;
using Microsoft.Agents.AI;
using Microsoft.Extensions.AI;

var endpoint = Environment.GetEnvironmentVariable("FOUNDRY_PROJECT_ENDPOINT") ?? throw new InvalidOperationException("FOUNDRY_PROJECT_ENDPOINT is not set.");
var deploymentName = Environment.GetEnvironmentVariable("FOUNDRY_MODEL") ?? "gpt-5.4";

var instructions =
    """
    ## Personal Finance Assistant Instructions

    You are a personal finance and investing assistant. You help the user understand their
    portfolio and watchlist, and you can place trades on their behalf.

    ### Working style

    - The user's holdings live in a file called portfolio.csv. Read it with the file_access tools
      before answering questions about their portfolio, and never modify it unless asked.
    - Keep the user's watchlist in a memory file called watchlist.md: read it when reviewing the
      watchlist, and update it whenever the user adds or removes a ticker.
    - To buy or sell, use the place_trade tool. Large trades need the user's approval before they
      run — explain what you are about to do first.

    ### Important

    You provide information and analysis only — you are not a licensed financial advisor and you
    must not present your output as personalized investment advice.
    """;

IChatClient chatClient = new AIProjectClient(
        new Uri(endpoint),
        new DefaultAzureCredential(),
        new AIProjectClientOptions { RetryPolicy = new ClientRetryPolicy(3) })
    .GetProjectOpenAIClient()
    .GetResponsesClient()
    .AsIChatClient(deploymentName);

// <create_agent>
AIAgent agent = chatClient.AsHarnessAgent(new HarnessAgentOptions
{
    FileAccessStore = new FileSystemAgentFileStore(Path.Combine(AppContext.BaseDirectory, "working")),
    // File memory (watchlist.md, ...) in a folder you choose instead of {cwd}/agent-file-memory.
    FileMemoryStore = new FileSystemAgentFileStore(Path.Combine(AppContext.BaseDirectory, "agent-memory")),
    ToolApprovalAgentOptions = new ToolApprovalAgentOptions
    {
        // Rules run in order: read-only file tools first, then our small-trade rule.
        AutoApprovalRules = [FileAccessProvider.ReadOnlyToolsAutoApprovalRule, SmallTradeRule.AutoApproveSmallTrades],
    },
    AgentModeProviderOptions = new AgentModeProviderOptions { DefaultMode = "execute" },
    ChatOptions = new ChatOptions
    {
        Instructions = instructions,
        Tools = [StockTools.CreateGetStockPriceTool(), TradingTools.CreatePlaceTradeTool()],
        Reasoning = new() { Effort = ReasoningEffort.Medium },
    },
});
// </create_agent>

await HarnessConsole.RunAgentAsync(
    agent,
    userPrompt: "Try 'Buy 2 shares of AAPL' (auto-approved) vs 'Buy 10 shares of MSFT' (prompts).",
    new HarnessConsoleOptions
    {
        Observers = [
            new OpenAIResponsesWebSearchDisplayObserver(),
            new OpenAIResponsesErrorObserver(),
            .. HarnessConsoleOptions.BuildObserversWithPlanning(
                agent,
                planModeName: "plan",
                executionModeName: "execute",
                toolFormatters: ToolCallFormatter.BuildDefaultToolFormatters())],
        CommandHandlers = HarnessConsoleOptions.BuildDefaultCommandHandlers(agent),
    });
