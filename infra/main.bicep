// Provisions everything the "Build your own claw" workshop needs to run locally:
//   * a resource group
//   * a Microsoft Foundry resource (AIServices) + Foundry project (both with managed identities)
//   * a GPT-5.x chat deployment (harness, web search, background agents, Foundry memory extraction)
//   * a text-embedding-3-small deployment (Foundry memory, Part 2)
//   * Log Analytics + Application Insights connected to the project (observability, Part 4)
//   * "Foundry User" role for you (local dev) and for the project identity (Foundry memory)
//
// Deploy with ../scripts/provision.ps1 (or provision.sh), which also writes ../.env.
targetScope = 'subscription'

@minLength(1)
@maxLength(40)
@description('Short name for this workshop environment. Used to name the resource group and to derive unique resource names.')
param environmentName string = 'maf-harness'

@description('Azure region. Must support Foundry Agent Service, hosted agents, Foundry memory, web search, and the selected models.')
param location string = 'australiaeast'

@description('Object ID of the user (or service principal) that will run the samples. Granted the Foundry User role on the Foundry resource.')
param principalId string = ''

@allowed([
  'User'
  'ServicePrincipal'
  'Group'
])
@description('Principal type of principalId.')
param principalType string = 'User'

@description('Chat model name. Also used as the deployment name (FOUNDRY_MODEL / AZURE_AI_MODEL_DEPLOYMENT_NAME).')
param chatModelName string = 'gpt-5.5'

@description('Chat model version.')
param chatModelVersion string = '2026-04-24'

@description('Chat deployment SKU.')
param chatModelSkuName string = 'GlobalStandard'

@description('Chat deployment capacity in thousands of tokens per minute. The harness sends large prompts and background agents run in parallel, so keep this generous.')
param chatModelCapacity int = 250

@description('Embedding model name (used by Foundry memory in Part 2).')
param embeddingModelName string = 'text-embedding-3-small'

@description('Embedding model version.')
param embeddingModelVersion string = '1'

@description('Embedding deployment capacity in thousands of tokens per minute.')
param embeddingModelCapacity int = 100

@description('Deploy Log Analytics + Application Insights and connect them to the Foundry project.')
param deployObservability bool = true

var resourceToken = toLower(uniqueString(subscription().id, environmentName, location))
var tags = {
  'azd-env-name': environmentName
  workload: 'maf-agent-harness-workshop'
}

resource rg 'Microsoft.Resources/resourceGroups@2024-03-01' = {
  name: 'rg-${environmentName}'
  location: location
  tags: tags
}

module foundry 'resources.bicep' = {
  name: 'foundry-${resourceToken}'
  scope: rg
  params: {
    location: location
    tags: tags
    resourceToken: resourceToken
    principalId: principalId
    principalType: principalType
    chatModelName: chatModelName
    chatModelVersion: chatModelVersion
    chatModelSkuName: chatModelSkuName
    chatModelCapacity: chatModelCapacity
    embeddingModelName: embeddingModelName
    embeddingModelVersion: embeddingModelVersion
    embeddingModelCapacity: embeddingModelCapacity
    deployObservability: deployObservability
  }
}

output AZURE_SUBSCRIPTION_ID string = subscription().subscriptionId
output AZURE_TENANT_ID string = tenant().tenantId
output AZURE_LOCATION string = location
output AZURE_RESOURCE_GROUP string = rg.name
output FOUNDRY_ACCOUNT_NAME string = foundry.outputs.accountName
output FOUNDRY_PROJECT_NAME string = foundry.outputs.projectName
output FOUNDRY_PROJECT_RESOURCE_ID string = foundry.outputs.projectResourceId
output FOUNDRY_PROJECT_ENDPOINT string = foundry.outputs.projectEndpoint
output FOUNDRY_MODEL string = foundry.outputs.chatDeploymentName
output AZURE_AI_MODEL_DEPLOYMENT_NAME string = foundry.outputs.chatDeploymentName
output FOUNDRY_EMBEDDING_MODEL string = foundry.outputs.embeddingDeploymentName
output APPLICATIONINSIGHTS_RESOURCE_ID string = foundry.outputs.appInsightsResourceId
