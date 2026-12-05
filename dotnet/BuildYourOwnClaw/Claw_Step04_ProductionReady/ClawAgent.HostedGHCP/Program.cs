// Copyright (c) Microsoft. All rights reserved.

// Hosts a Copilot-SDK-backed agent as a Foundry Hosted Agent (Responses API). Unlike the sibling
// ClawAgent.Hosted (which hosts the Agent Framework's own harness), this host's "brain" is the actual
// Microsoft/GitHub Copilot SDK coding-agent runtime - the same engine behind the `copilot` CLI - wrapped
// in a thin Microsoft.Agents.AI.AIAgent adapter (CopilotSdkAgent) so it plugs into the same
// AddFoundryResponses / MapFoundryResponses hosting pipeline as every other agent in this repo.
//
// The Copilot runtime is pointed at THIS project's own Foundry model deployment via BYOK (bring-your-own-
// key), using a Microsoft Entra ID bearer token instead of a GitHub Copilot subscription - see
// CopilotSdkAgent for the provider configuration. GitHub Copilot inference (CAPI) is explicitly disabled.
//
// Session workspace files (and the session's resumability) live under the Copilot data directory on the
// container's local disk - durable for the life of this container instance, not across redeploys, restarts,
// or replicas. See README.md for what that means for "memory" in this agent.

using Azure.Identity;
using ClawAgent.HostedGHCP;
using DotNetEnv;
using Microsoft.Agents.AI.Foundry.Hosting;
using Microsoft.Copilot;

Env.TraversePath().Load();

var builder = WebApplication.CreateBuilder(args);

string projectEndpoint = Environment.GetEnvironmentVariable("FOUNDRY_PROJECT_ENDPOINT")
    ?? throw new InvalidOperationException("FOUNDRY_PROJECT_ENDPOINT is not set.");
string model = Environment.GetEnvironmentVariable("AZURE_AI_MODEL_DEPLOYMENT_NAME") ?? "gpt-5.5";

// The hosted container's app directory (AppContext.BaseDirectory) is read-only - writing there crashes
// startup with "Read-only file system". Default to the OS temp directory instead, which is writable in
// both the hosted container and local dev.
string dataRoot = Environment.GetEnvironmentVariable("COPILOT_DATA_DIR")
    ?? Path.Combine(Path.GetTempPath(), "claw-hosted-ghcp", ".copilot-data");
string workspaceDirectory = Environment.GetEnvironmentVariable("COPILOT_WORKSPACE_DIR")
    ?? Path.Combine(Path.GetTempPath(), "claw-hosted-ghcp", "workspace");
Directory.CreateDirectory(dataRoot);
Directory.CreateDirectory(workspaceDirectory);

// Bundled read-only local Copilot SDK skill (published alongside the app - see the .csproj).
string skillsDirectory = Environment.GetEnvironmentVariable("COPILOT_SKILLS_DIR")
    ?? Path.Combine(AppContext.BaseDirectory, "skills");

// DefaultAzureCredential works for both local `dotnet run` (via `az login`) and the hosted container
// (falls back to the project's managed identity) - see ClawAgent.Hosted's Program.cs for the same choice.
var credential = new DefaultAzureCredential();

var client = new CopilotClient(new CopilotClientOptions
{
    Mode = CopilotClientMode.CodingAgent,
    Runtime = RuntimeConnection.ForInProcess(dataRoot, sessionIdleTimeoutSeconds: null),
});

// Started in the background rather than awaited here: the Copilot runtime (a ~450MB native bundle) can
// take longer to initialize than Foundry's readiness timeout allows, and the container must already be
// listening on its port before that completes. CopilotSdkAgent awaits this same task before its first use.
Task clientStartTask = client.StartAsync(CancellationToken.None);

builder.Services.AddSingleton(client);

var agent = new CopilotSdkAgent(
    client,
    clientStartTask,
    model,
    projectEndpoint,
    credential,
    workspaceDirectory,
    skillsDirectory,
    agentName: "claw-hosted-ghcp",
    agentDescription: "A Foundry hosted agent whose brain is the Microsoft/GitHub Copilot SDK coding-agent "
        + "runtime: it writes small scripts and runs them, and saves Markdown reports to its session workspace.");

// AddFoundryResponses wires up the Responses API host for the agent and auto-applies OpenTelemetry -
// identical to ClawAgent.Hosted, even though the agent's brain is completely different here.
builder.AddFoundryResponses(agent);

var app = builder.Build();

// Map the hosted-agent endpoint that live Foundry calls.
app.MapFoundryResponses();

app.Lifetime.ApplicationStopping.Register(() => client.Dispose());

app.Run();
