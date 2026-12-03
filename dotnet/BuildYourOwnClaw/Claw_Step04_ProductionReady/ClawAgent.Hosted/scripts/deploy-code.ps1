#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Deploys ClawAgent.Hosted to Foundry as a code-based hosted agent: publish, zip, upload. No container image.

.DESCRIPTION
    1. `dotnet publish` (linux-x64, framework-dependent) into bin/code-deploy/publish.
    2. Zips the publish output flat at the zip root (bundled dependency resolution).
    3. Creates the agent (or a new version of it) over the Foundry REST API with `code_configuration`
       (runtime dotnet_10) and waits until the version is `active`.

    Settings default to the environment or the repo-root .env (see scripts/provision.ps1).
    Requires: .NET 10 SDK, Azure CLI (`az login`), curl, and the Foundry Project Manager role on the project.

.EXAMPLE
    ./scripts/deploy-code.ps1

.EXAMPLE
    ./scripts/deploy-code.ps1 -AgentName personal-finance-claw -SkipPublish
#>
[CmdletBinding()]
param(
    [string]$ProjectEndpoint = $env:FOUNDRY_PROJECT_ENDPOINT,
    [string]$AgentName = 'personal-finance-claw',
    [string]$ModelDeploymentName = $env:AZURE_AI_MODEL_DEPLOYMENT_NAME,
    [string]$ToolboxMcpServerUrl = $env:TOOLBOX_MCP_SERVER_URL,
    [string]$PurviewClientAppId = $env:PURVIEW_CLIENT_APP_ID,
    [string]$Cpu = '1',
    [string]$Memory = '2Gi',
    [string]$Description = 'Personal finance claw (Agent Framework harness) hosted from source code.',
    [switch]$SkipPublish
)

$ErrorActionPreference = 'Stop'
$projectDir = Split-Path -Parent $PSScriptRoot
$repoRoot = (Resolve-Path (Join-Path $projectDir '../../../..')).Path
# Under bin/ so the SDK's default globs (and git) ignore it.
$outDir = Join-Path $projectDir 'bin/code-deploy'
$publishDir = Join-Path $outDir 'publish'
$zipPath = Join-Path $outDir "$AgentName.zip"
$apiVersion = 'v1'

# Fall back to the repo-root .env written by scripts/provision.ps1.
$envFile = Join-Path $repoRoot '.env'
if (Test-Path $envFile) {
    $dotenv = @{}
    foreach ($line in Get-Content $envFile) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') { $dotenv[$Matches[1]] = $Matches[2].Trim() }
    }
    if (-not $ProjectEndpoint) { $ProjectEndpoint = $dotenv['FOUNDRY_PROJECT_ENDPOINT'] }
    if (-not $ModelDeploymentName) { $ModelDeploymentName = $dotenv['AZURE_AI_MODEL_DEPLOYMENT_NAME'] }
    if (-not $ToolboxMcpServerUrl) { $ToolboxMcpServerUrl = $dotenv['TOOLBOX_MCP_SERVER_URL'] }
    if (-not $PurviewClientAppId) { $PurviewClientAppId = $dotenv['PURVIEW_CLIENT_APP_ID'] }
}
if (-not $ProjectEndpoint) { throw 'Set FOUNDRY_PROJECT_ENDPOINT (or pass -ProjectEndpoint).' }
$ProjectEndpoint = $ProjectEndpoint.TrimEnd('/')

New-Item -ItemType Directory -Force $outDir | Out-Null

# 1. Publish
if (-not $SkipPublish) {
    if (Test-Path $publishDir) { Remove-Item $publishDir -Recurse -Force }
    Write-Host "Publishing $projectDir (linux-x64, framework-dependent)..."
    dotnet publish $projectDir -c Release -f net10.0 -r linux-x64 --self-contained false -o $publishDir
    if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed.' }
}
if (-not (Test-Path (Join-Path $publishDir 'ClawAgent.Hosted.dll'))) {
    throw "No publish output in $publishDir. Run without -SkipPublish."
}

# 2. Zip flat at the root with forward-slash entry names (Compress-Archive on Windows PowerShell 5 writes backslashes).
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::Open($zipPath, [IO.Compression.ZipArchiveMode]::Create)
try {
    $root = (Resolve-Path $publishDir).Path.TrimEnd('\', '/')
    foreach ($file in Get-ChildItem $root -Recurse -File) {
        $entryName = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $entryName, [IO.Compression.CompressionLevel]::Optimal)
    }
} finally { $zip.Dispose() }
$sha = (Get-FileHash $zipPath -Algorithm SHA256).Hash.ToLower()
Write-Host ("Zipped {0:N1} MB, sha256 {1}" -f ((Get-Item $zipPath).Length / 1MB), $sha)

# 3. Create the agent, or add a version to it
$envVars = [ordered]@{ AF_DEMO_NONINTERACTIVE = '1' }
if ($ModelDeploymentName) { $envVars['AZURE_AI_MODEL_DEPLOYMENT_NAME'] = $ModelDeploymentName }
if ($ToolboxMcpServerUrl) { $envVars['TOOLBOX_MCP_SERVER_URL'] = $ToolboxMcpServerUrl }
if ($PurviewClientAppId) { $envVars['PURVIEW_CLIENT_APP_ID'] = $PurviewClientAppId }

$metadata = [ordered]@{
    description = $Description
    definition  = [ordered]@{
        kind                  = 'hosted'
        protocol_versions     = @(@{ protocol = 'responses'; version = '2.0.0' })
        cpu                   = $Cpu
        memory                = $Memory
        code_configuration    = [ordered]@{
            runtime               = 'dotnet_10'
            entry_point           = @('dotnet', 'ClawAgent.Hosted.dll')
            dependency_resolution = 'bundled'
        }
        environment_variables = $envVars
    }
}
$metadataPath = Join-Path $outDir 'metadata.json'
[IO.File]::WriteAllText($metadataPath, ($metadata | ConvertTo-Json -Depth 10), [Text.UTF8Encoding]::new($false))

$token = az account get-access-token --resource https://ai.azure.com --query accessToken -o tsv
if (-not $token) { throw "Could not get a token. Run 'az login' first." }
$auth = "Authorization: Bearer $token"

$existing = curl.exe -s -o NUL -w '%{http_code}' -H $auth "$ProjectEndpoint/agents/${AgentName}?api-version=$apiVersion"
$headers = @('-H', $auth, '-H', 'Accept: application/json', '-H', "x-ms-code-zip-sha256: $sha")
if ($existing -eq '200') {
    Write-Host "Agent '$AgentName' exists; uploading a new version..."
    $url = "$ProjectEndpoint/agents/$AgentName/versions?api-version=$apiVersion"
} else {
    Write-Host "Creating agent '$AgentName'..."
    $url = "$ProjectEndpoint/agents?api-version=$apiVersion"
    $headers += @('-H', "x-ms-agent-name: $AgentName")
}

$responseJson = curl.exe -s -S --fail-with-body -X POST $url @headers `
    -F "metadata=@$metadataPath;type=application/json" `
    -F "code=@$zipPath;type=application/zip;filename=$AgentName.zip"
if ($LASTEXITCODE -ne 0) { throw "Upload failed:`n$responseJson" }

$response = $responseJson | ConvertFrom-Json
$version = if ($response.version) { $response.version } else { $response.versions.latest.version }
if (-not $version) { throw "Could not read the version from the response:`n$responseJson" }
Write-Host "Created version $version. Waiting for it to become active..."

# 4. Poll until active
$deadline = (Get-Date).AddMinutes(10)
while ($true) {
    $v = Invoke-RestMethod -Headers @{ Authorization = "Bearer $token" } `
        -Uri "$ProjectEndpoint/agents/$AgentName/versions/$($version)?api-version=$apiVersion"
    Write-Host "  status: $($v.status)"
    if ($v.status -eq 'active') { break }
    if ($v.status -eq 'failed') { throw "Provisioning failed: $($v.error | ConvertTo-Json -Depth 5)" }
    if ((Get-Date) -gt $deadline) { throw 'Timed out waiting for the version to become active.' }
    Start-Sleep -Seconds 5
}

Write-Host "`nDeployed '$AgentName' version $version."
Write-Host "Invoke: POST $ProjectEndpoint/agents/$AgentName/endpoint/protocols/openai/responses?api-version=v1"
