# Production-ready claw (Post 4) — .NET

Post 4 restructures the Step 03 claw into a shared agent library plus three thin hosts.

## Projects

- [`ClawAgent`](./ClawAgent/README.md) — shared factory that builds the full Step 03 HarnessAgent, adds a stable OpenTelemetry source name, and enables Purview only when `PURVIEW_CLIENT_APP_ID` is set.
- [`ClawAgent.Console`](./ClawAgent.Console/README.md) — local interactive console host with console and OTLP OpenTelemetry exporters.
- [`ClawAgent.Hosted`](./ClawAgent.Hosted/README.md) — ASP.NET Responses host for Foundry Hosted Agent deployment. Observability is wired automatically by the hosting runtime; file access and shell are disabled on the container.
- [`ClawAgent.Evals`](./ClawAgent.Evals/README.md) — local finance checks and optional Foundry quality evals.
- [`ClawAgent.HostedGHCP`](./ClawAgent.HostedGHCP/README.md) — sibling of `ClawAgent.Hosted` with a different brain: still a `kind: hosted` container deployed the same way (`scripts/deploy-code.ps1`), but its Responses endpoint is backed by the Microsoft/GitHub Copilot SDK's coding-agent runtime (`Microsoft.Copilot.SDK`) instead of the Agent Framework harness, pointed at this project's own model deployment via BYOK. Deployed as Foundry agent `claw-hosted-ghcp`.
- [`ClawAgent.PromptGHCP`](./ClawAgent.PromptGHCP/README.md) — Foundry Managed Harness Prompt Agent (`kind: prompt` + the GitHub Copilot harness), declared entirely in `azure.yaml` and deployed as Foundry agent `claw-prompt-ghcp` with `azd deploy`. No C# project; gets filesystem/shell tools and a Foundry Skill instead of the Agent Framework harness. Distinct from `ClawAgent.HostedGHCP`'s `kind: hosted` container agent.

## Common configuration

```bash
export FOUNDRY_PROJECT_ENDPOINT="https://your-project.services.ai.azure.com/api/projects/your-project"
export AZURE_AI_MODEL_DEPLOYMENT_NAME="gpt-5.4" # optional
export TOOLBOX_MCP_SERVER_URL="https://.../mcp?api-version=v1" # optional Foundry skills
export PURVIEW_CLIENT_APP_ID="<app-id>" # optional Purview governance
```

OpenTelemetry uses source and meter name `BuildYourOwnClaw.ProductionReady.Claw`. Hosts choose exporters.
