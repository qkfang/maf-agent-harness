// Resource-group scoped resources for the workshop. See main.bicep.

param location string
param tags object
param resourceToken string
param principalId string
param principalType string
param chatModelName string
param chatModelVersion string
param chatModelSkuName string
param chatModelCapacity int
param embeddingModelName string
param embeddingModelVersion string
param embeddingModelCapacity int
param deployObservability bool

var accountName = 'aif-claw-${resourceToken}'
var projectName = 'claw-workshop'

// "Foundry User" (formerly "Azure AI User"): read access to the Foundry resource + all data actions
// (model inference, agents, memory stores, evaluations).
var foundryUserRoleId = '53ca6127-db72-4b80-b1b0-d745d6d5456d'

resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2025-02-01' = if (deployObservability) {
  name: 'log-claw-${resourceToken}'
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = if (deployObservability) {
  name: 'appi-claw-${resourceToken}'
  location: location
  tags: tags
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
  }
}

resource account 'Microsoft.CognitiveServices/accounts@2025-06-01' = {
  name: accountName
  location: location
  tags: tags
  kind: 'AIServices'
  sku: {
    name: 'S0'
  }
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    // Required for Foundry projects (accounts/projects child resources).
    allowProjectManagement: true
    customSubDomainName: accountName
    // Entra ID only - the samples authenticate with DefaultAzureCredential / AzureCliCredential.
    disableLocalAuth: true
    publicNetworkAccess: 'Enabled'
    networkAcls: {
      defaultAction: 'Allow'
    }
  }
}

resource project 'Microsoft.CognitiveServices/accounts/projects@2025-06-01' = {
  parent: account
  name: projectName
  location: location
  tags: tags
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    displayName: 'MAF Agent Harness workshop'
    description: 'Foundry project for the "Build your own claw" hands-on session (Microsoft Agent Framework harness).'
  }
}

// Deployments on the same account are serialized to avoid "another operation is in progress" conflicts.
resource chatDeployment 'Microsoft.CognitiveServices/accounts/deployments@2025-06-01' = {
  parent: account
  name: chatModelName
  dependsOn: [
    project
  ]
  sku: {
    name: chatModelSkuName
    capacity: chatModelCapacity
  }
  properties: {
    model: {
      format: 'OpenAI'
      name: chatModelName
      version: chatModelVersion
    }
    versionUpgradeOption: 'OnceNewDefaultVersionAvailable'
  }
}

resource embeddingDeployment 'Microsoft.CognitiveServices/accounts/deployments@2025-06-01' = {
  parent: account
  name: embeddingModelName
  dependsOn: [
    chatDeployment
  ]
  sku: {
    name: 'GlobalStandard'
    capacity: embeddingModelCapacity
  }
  properties: {
    model: {
      format: 'OpenAI'
      name: embeddingModelName
      version: embeddingModelVersion
    }
    versionUpgradeOption: 'OnceNewDefaultVersionAvailable'
  }
}

// Connect Application Insights so Foundry tracing (and hosted agents) send telemetry here.
resource appInsightsConnection 'Microsoft.CognitiveServices/accounts/connections@2025-06-01' = if (deployObservability) {
  parent: account
  name: 'appinsights'
  dependsOn: [
    embeddingDeployment
  ]
  properties: {
    category: 'AppInsights'
    target: appInsights.id
    authType: 'ApiKey'
    isSharedToAll: true
    credentials: {
      key: appInsights!.properties.ConnectionString
    }
    metadata: {
      ApiType: 'Azure'
      ResourceId: appInsights.id
    }
  }
}

// You (the developer running the samples locally).
resource developerFoundryUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (!empty(principalId)) {
  name: guid(account.id, principalId, foundryUserRoleId)
  scope: account
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', foundryUserRoleId)
    principalId: principalId
    principalType: principalType
  }
}

// The project's managed identity (required by Foundry memory to call the chat + embedding models).
resource projectFoundryUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(account.id, project.id, foundryUserRoleId)
  scope: account
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', foundryUserRoleId)
    principalId: project.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

output accountName string = account.name
output projectName string = project.name
output projectResourceId string = project.id
output projectEndpoint string = 'https://${accountName}.services.ai.azure.com/api/projects/${projectName}'
output chatDeploymentName string = chatDeployment.name
output embeddingDeploymentName string = embeddingDeployment.name
output appInsightsResourceId string = deployObservability ? appInsights.id : ''
