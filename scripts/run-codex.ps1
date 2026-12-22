param(
  [Parameter(Mandatory = $true)][string]$Stage,
  [Parameter(Mandatory = $true)][string]$Prompt,
  [Parameter(Mandatory = $true)][ValidateNotNullOrEmpty()][string]$Reason,
  [Parameter(Mandatory = $true)][ValidateNotNullOrEmpty()][string]$Acceptance,
  [string]$Model = "",
  [ValidateSet("", "low", "medium", "high", "xhigh")][string]$Effort = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  if (-not (Get-Command codex -ErrorAction SilentlyContinue)) { throw "Codex CLI is not installed." }
  git check-ignore -q .evidence-private/session.jsonl
  if ($LASTEXITCODE -ne 0) { throw "The private evidence directory must be ignored by Git." }
  $folder = Join-Path $root ".evidence-private"
  New-Item -ItemType Directory -Force -Path $folder | Out-Null
  $id = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssfffZ")
  $arguments = @("exec", "--json", "--sandbox", "workspace-write")
  if ($Model) { $arguments += @("--model", $Model) }
  if ($Effort) { $arguments += @("-c", ("model_reasoning_effort='" + $Effort + "'")) }
  $arguments += $Prompt
  $started = (Get-Date).ToUniversalTime().ToString("o")
  @{
    startedAt = $started; stage = $Stage; requestedModel = $Model
    configuredEffort = $Effort; rationale = $Reason; acceptance = $Acceptance
  } | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $folder "$id.plan.json")
  $Prompt | Set-Content -Encoding utf8 (Join-Path $folder "$id.prompt.txt")
  & codex @arguments | ForEach-Object { Write-Host $_; $_ } | Set-Content -Encoding utf8 (Join-Path $folder "$id.jsonl")
  $exitCode = $LASTEXITCODE
  $metadata = @{
    id = $id; stage = $Stage; prompt = $Prompt; requestedModel = $Model
    rationale = $Reason; acceptance = $Acceptance
    configuredEffort = $Effort; startedAt = $started
    endedAt = (Get-Date).ToUniversalTime().ToString("o"); exitCode = $exitCode
  }
  $metadata | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $folder "$id.meta.json")
  node scripts/import-evidence.mjs $id
  if ($LASTEXITCODE -ne 0) { throw "Evidence draft generation failed." }
  if ($exitCode -ne 0) { Write-Warning "Codex exited with code $exitCode. Its partial evidence was retained." }
} finally {
  Pop-Location
}
