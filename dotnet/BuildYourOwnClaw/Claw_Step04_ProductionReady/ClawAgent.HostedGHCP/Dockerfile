# Dockerfile for the ClawAgent.HostedGHCP Foundry Hosted Agent.
#
# Like its sibling ClawAgent.Hosted, this project depends on the repo's Central Package Management
# (dotnet/Directory.Packages.props, dotnet/Directory.Build.props), so a standard in-container
# `dotnet restore`/`publish` cannot resolve everything from this folder alone. Instead, PRE-PUBLISH the
# app on your machine (inside the full repo, where package versions resolve) and COPY the output in:
#
#   # 1. Build and publish separately, targeting the container runtime (glibc x64). This also downloads
#   #    the linux-x64 Copilot CLI/runtime bundle that Microsoft.Copilot.SDK needs (~450MB unpacked).
#   dotnet publish -c Release -f net10.0 -r linux-x64 --self-contained false -o out
#
#   # 2. Then build the image from the pre-published output:
#   docker build -t claw-hosted-ghcp .
#
#   # 3. (Optional) run it locally:
#   docker run --rm -p 8088:8088 --env-file .env claw-hosted-ghcp
#
# `azd deploy` performs step 2 for you (building remotely in Azure Container Registry) — but you must
# still run step 1 (publish to ./out) first. See README.md; the code-deploy path (no image) is simpler
# and is this project's default - see scripts/deploy-code.ps1.
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

COPY out/ .
EXPOSE 8088
ENV ASPNETCORE_URLS=http://+:8088
# The container is non-interactive: never block on a console prompt for a missing setting.
ENV AF_DEMO_NONINTERACTIVE=1
ENTRYPOINT ["dotnet", "ClawAgent.HostedGHCP.dll"]
