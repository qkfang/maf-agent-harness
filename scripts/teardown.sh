#!/usr/bin/env bash
# Deletes the workshop resource group (rg-<ENVIRONMENT_NAME>) and purges the soft-deleted Foundry resource.
set -euo pipefail

ENVIRONMENT_NAME="${ENVIRONMENT_NAME:-maf-harness}"
RG="rg-${ENVIRONMENT_NAME}"

ACCOUNTS="$(az cognitiveservices account list -g "${RG}" --query "[].[name, location]" -o tsv 2>/dev/null || true)"
echo "Deleting resource group '${RG}'..."
az group delete --name "${RG}" --yes

# Foundry (Cognitive Services) resources are soft-deleted; purge so the name can be reused immediately.
while read -r NAME LOC; do
  [ -z "${NAME}" ] && continue
  echo "Purging soft-deleted Foundry resource '${NAME}'..."
  az cognitiveservices account purge --name "${NAME}" --resource-group "${RG}" --location "${LOC}"
done <<< "${ACCOUNTS}"
echo "Done."
