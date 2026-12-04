// Copyright (c) Microsoft. All rights reserved.

using Microsoft.Agents.AI;

namespace ClawAgent.HostedGHCP;

/// <summary>
/// Wraps a live Copilot SDK <see cref="CopilotSession"/> as an Agent Framework <see cref="AgentSession"/>,
/// so <see cref="CopilotSdkAgent"/> can hand it back and forth between <c>RunCoreAsync</c> calls.
/// </summary>
internal sealed class CopilotAgentSession : AgentSession
{
    public CopilotAgentSession(Microsoft.Copilot.CopilotSession copilotSession)
    {
        this.CopilotSession = copilotSession;
    }

    /// <summary>
    /// Gets the underlying Copilot SDK session. Its <c>SessionId</c> is the only thing persisted across
    /// turns (see <see cref="CopilotSdkAgent.SerializeSessionCoreAsync"/>) - the Copilot runtime, not this
    /// class, owns the actual conversation and workspace state.
    /// </summary>
    public Microsoft.Copilot.CopilotSession CopilotSession { get; }
}
