// Copyright (c) Microsoft. All rights reserved.

using System.Text.Json;
using Azure.Core;
using Microsoft.Agents.AI;
using Microsoft.Copilot;
using Microsoft.Extensions.AI;

namespace ClawAgent.HostedGHCP;

/// <summary>
/// Bridges the Microsoft/GitHub Copilot SDK's coding-agent runtime into the Microsoft Agent Framework's
/// <see cref="AIAgent"/> abstraction, so it can be hosted exactly like any other Foundry Hosted Agent via
/// <c>builder.AddFoundryResponses(agent)</c> / <c>app.MapFoundryResponses()</c>.
/// </summary>
/// <remarks>
/// Unlike the sibling <c>ClawAgent.Hosted</c> (which uses the Agent Framework's own harness, skills, and
/// tools), this agent's "brain" is the actual Copilot coding-agent runtime (the same engine behind the
/// <c>copilot</c> CLI): it can write files and run shell commands in its own session workspace natively,
/// with no custom tool wiring required. It is pointed at this project's own Foundry model deployment via
/// BYOK (bring-your-own-key) instead of requiring a separate GitHub Copilot subscription.
/// </remarks>
internal sealed class CopilotSdkAgent : AIAgent
{
    private readonly CopilotClient _client;
    private readonly Task _clientStartTask;
    private readonly string _model;
    private readonly string _providerBaseUrl;
    private readonly TokenCredential _credential;
    private readonly string _workspaceDirectory;
    private readonly string _skillsDirectory;
    private readonly string _agentName;
    private readonly string _agentDescription;
    private readonly Func<ProviderTokenArgs, Task<string>> _bearerTokenProvider;

    private const string SystemMessageAppend =
        """
        You are also acting as a personal-finance claw for the Build-your-own-claw workshop: when the
        conversation is about finance, portfolios, or investing, write a short script to do any real
        calculation (never estimate by hand) and save reports as Markdown files in your workspace, telling
        the user the exact file name. For anything else, behave as your normal coding-agent self.
        """;

    public CopilotSdkAgent(
        CopilotClient client,
        Task clientStartTask,
        string model,
        string projectEndpoint,
        TokenCredential credential,
        string workspaceDirectory,
        string skillsDirectory,
        string agentName,
        string agentDescription)
    {
        this._client = client;
        this._clientStartTask = clientStartTask;
        this._model = model;
        this._providerBaseUrl = $"{projectEndpoint.TrimEnd('/')}/openai/v1/";
        this._credential = credential;
        this._workspaceDirectory = workspaceDirectory;
        this._skillsDirectory = skillsDirectory;
        this._agentName = agentName;
        this._agentDescription = agentDescription;

        // Fetches a fresh Entra ID token on every request the Copilot runtime makes to the model - no
        // static key to manage or rotate. Scope matches the one the rest of this repo uses for Foundry.
        this._bearerTokenProvider = async _ =>
        {
            AccessToken token = await this._credential
                .GetTokenAsync(new TokenRequestContext(["https://ai.azure.com/.default"]), default)
                .ConfigureAwait(false);
            return token.Token;
        };
    }

    public override string Name => this._agentName;

    public override string Description => this._agentDescription;

    /// <inheritdoc />
    protected override async ValueTask<AgentSession> CreateSessionCoreAsync(CancellationToken cancellationToken)
    {
        await this._clientStartTask.ConfigureAwait(false);

        CopilotSession session = await this._client.CreateSessionAsync(
            new CreateSessionOptions
            {
                Model = this._model,
                WorkingDirectory = this._workspaceDirectory,
                EnableConfigDiscovery = false,
                SystemMessage = new SystemMessageConfig { Mode = SystemMessageMode.Append, Content = SystemMessageAppend },
                Filesystem = new CreateSessionFilesystemOptions { TrustWorkingDirectory = WorkingDirectoryTrust.Session },
                GitHub = new SessionGitHubOptions { Capi = new CapiSessionOptions { Enabled = false } },
                Permissions = new SessionPermissionOptions { OnRequest = PermissionHandler.ApproveAll },
                Inference = this.BuildInferenceOptions(),
                Skills = new SessionSkillOptions { Directories = [this._skillsDirectory] },
                Events = new SessionEventOptions { Streaming = true },
            },
            cancellationToken).ConfigureAwait(false);

        return new CopilotAgentSession(session);
    }

    /// <inheritdoc />
    protected override async ValueTask<JsonElement> SerializeSessionCoreAsync(
        AgentSession session, JsonSerializerOptions? jsonSerializerOptions, CancellationToken cancellationToken)
    {
        var copilotAgentSession = (CopilotAgentSession)session;
        return JsonSerializer.SerializeToElement(new { sessionId = copilotAgentSession.CopilotSession.SessionId });
    }

    /// <inheritdoc />
    protected override async ValueTask<AgentSession> DeserializeSessionCoreAsync(
        JsonElement serializedSession, JsonSerializerOptions? jsonSerializerOptions, CancellationToken cancellationToken)
    {
        string sessionId = serializedSession.GetProperty("sessionId").GetString()
            ?? throw new InvalidOperationException("Serialized session state is missing 'sessionId'.");

        await this._clientStartTask.ConfigureAwait(false);

        try
        {
            CopilotSession resumed = await this._client.ResumeSessionAsync(
                sessionId,
                new ResumeSessionOptions
                {
                    WorkingDirectory = this._workspaceDirectory,
                    EnableConfigDiscovery = false,
                    SystemMessage = new SystemMessageConfig { Mode = SystemMessageMode.Append, Content = SystemMessageAppend },
                    GitHub = new SessionGitHubOptions { Capi = new CapiSessionOptions { Enabled = false } },
                    Permissions = new SessionPermissionOptions { OnRequest = PermissionHandler.ApproveAll },
                    Inference = this.BuildInferenceOptions(),
                    Skills = new SessionSkillOptions { Directories = [this._skillsDirectory] },
                    Events = new SessionEventOptions { Streaming = true },
                },
                cancellationToken).ConfigureAwait(false);
            return new CopilotAgentSession(resumed);
        }
        catch (Exception)
        {
            // The session's on-disk state (under the Copilot data directory) only survives for the life of
            // this container instance. If it is gone - a redeploy, restart, or a different replica - start
            // a fresh session rather than failing the whole conversation.
            return await this.CreateSessionCoreAsync(cancellationToken).ConfigureAwait(false);
        }
    }

    /// <inheritdoc />
    protected override async Task<AgentResponse> RunCoreAsync(
        IEnumerable<ChatMessage> messages, AgentSession? session, AgentRunOptions? options, CancellationToken cancellationToken)
    {
        var copilotAgentSession = AsCopilotSession(session);
        string prompt = GetLatestUserText(messages);

        AssistantMessageEvent? response = await copilotAgentSession.CopilotSession
            .SendAndWaitAsync(prompt, TimeSpan.FromMinutes(10), cancellationToken)
            .ConfigureAwait(false);

        string text = response?.Data?.Content ?? string.Empty;
        return new AgentResponse(new ChatMessage(ChatRole.Assistant, text));
    }

    /// <inheritdoc />
    protected override async IAsyncEnumerable<AgentResponseUpdate> RunCoreStreamingAsync(
        IEnumerable<ChatMessage> messages,
        AgentSession? session,
        AgentRunOptions? options,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken)
    {
        var copilotAgentSession = AsCopilotSession(session);
        string prompt = GetLatestUserText(messages);

        var updates = System.Threading.Channels.Channel.CreateUnbounded<AgentResponseUpdate>();
        using IDisposable subscription = copilotAgentSession.CopilotSession.On<SessionEvent>(ev =>
        {
            switch (ev)
            {
                // Only fires when the session was created with Events.Streaming = true (see
                // CreateSessionCoreAsync / DeserializeSessionCoreAsync).
                case AssistantMessageDeltaEvent delta:
                    updates.Writer.TryWrite(new AgentResponseUpdate(ChatRole.Assistant, delta.Data.DeltaContent));
                    break;
                case SessionIdleEvent:
                    updates.Writer.TryComplete();
                    break;
            }
        });

        Task<AssistantMessageEvent?> sendTask = copilotAgentSession.CopilotSession.SendAndWaitAsync(
            new MessageOptions { Prompt = prompt }, TimeSpan.FromMinutes(10), cancellationToken);

        bool streamedAnyDelta = false;
        await foreach (AgentResponseUpdate update in updates.Reader.ReadAllAsync(cancellationToken).ConfigureAwait(false))
        {
            streamedAnyDelta = true;
            yield return update;
        }

        AssistantMessageEvent? response = await sendTask.ConfigureAwait(false);

        // Fallback for sessions resumed without streaming re-enabled, or if no delta ever arrived: yield the
        // complete message as a single update instead of silently returning empty output.
        if (!streamedAnyDelta)
        {
            string text = response?.Data?.Content ?? string.Empty;
            yield return new AgentResponseUpdate(ChatRole.Assistant, text);
        }
    }

    private SessionInferenceOptions BuildInferenceOptions() => new()
    {
        DefaultProvider = "byok",
        Providers =
        [
            new NamedProviderConfig
            {
                Name = "byok",
                Type = "openai",
                BaseUrl = this._providerBaseUrl,
                WireApi = "responses",
                BearerTokenProvider = this._bearerTokenProvider,
            },
        ],
    };

    private static string GetLatestUserText(IEnumerable<ChatMessage> messages)
    {
        ChatMessage? last = messages.LastOrDefault();
        return last?.Text ?? string.Empty;
    }

    private static CopilotAgentSession AsCopilotSession(AgentSession? session) => session switch
    {
        CopilotAgentSession copilotAgentSession => copilotAgentSession,
        null => throw new InvalidOperationException(
            $"{nameof(CopilotSdkAgent)} requires an active session; call {nameof(CreateSessionAsync)} first."),
        _ => throw new InvalidOperationException($"Unexpected session type '{session.GetType()}'."),
    };
}
