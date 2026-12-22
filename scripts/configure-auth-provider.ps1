param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('Google', 'GitHub', 'LinkedIn')]
  [string]$Provider
)
$ErrorActionPreference = 'Stop'
if (-not (Get-Command npx -ErrorAction SilentlyContinue)) { throw 'Install Node.js and authenticate Wrangler first.' }
$prefix = $Provider.ToUpperInvariant()
$clientId = Read-Host "$Provider OAuth client ID"
if ([string]::IsNullOrWhiteSpace($clientId)) { throw 'Client ID is required.' }
$secureSecret = Read-Host "$Provider OAuth client secret" -AsSecureString
$credential = [System.Net.NetworkCredential]::new('', $secureSecret)
try {
  if ([string]::IsNullOrWhiteSpace($credential.Password)) { throw 'Client secret is required.' }
  $clientId | & npx wrangler pages secret put "${prefix}_CLIENT_ID" --project-name job-match-lab
  if ($LASTEXITCODE -ne 0) { throw 'Could not save the client ID.' }
  $credential.Password | & npx wrangler pages secret put "${prefix}_CLIENT_SECRET" --project-name job-match-lab
  if ($LASTEXITCODE -ne 0) { throw 'Could not save the client secret.' }
  Write-Host 'Provider secrets saved. Redeploy the production Pages project to activate them.'
} finally {
  $credential = $null
  $secureSecret.Dispose()
  $clientId = $null
}
