#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Deletes the workshop resource group (rg-<EnvironmentName>) and purges the soft-deleted Foundry resource.
#>
[CmdletBinding()]
param(
    [string]$EnvironmentName = 'maf-harness'
)

$ErrorActionPreference = 'Stop'
$rg = "rg-$EnvironmentName"

$accounts = az cognitiveservices account list -g $rg --query "[].{name:name, location:location}" -o json 2>$null | ConvertFrom-Json
Write-Host "Deleting resource group '$rg'..."
az group delete --name $rg --yes
if ($LASTEXITCODE -ne 0) { throw "Failed to delete $rg." }

# Foundry (Cognitive Services) resources are soft-deleted; purge so the name can be reused immediately.
foreach ($a in $accounts) {
    Write-Host "Purging soft-deleted Foundry resource '$($a.name)'..."
    az cognitiveservices account purge --name $a.name --resource-group $rg --location $a.location
}
Write-Host 'Done.'
