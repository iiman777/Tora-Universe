param(
    [string]$Root = (Split-Path -Parent $PSScriptRoot),
    [string]$Python = "C:\ToraVoice\Scripts\python.exe",
    [string]$Config = "C:\ToraVoice\config\voice-agent.json"
)
$ErrorActionPreference = "Stop"
$agentUrl = "https://raw.githubusercontent.com/iiman777/Tora-Universe/feature/tora-universe-night-one/voice-bridge/agent/tora_voice_agent.py"
if (!(Test-Path -LiteralPath $Python)) { throw "Tora Python runtime not found: $Python" }
if (!(Test-Path -LiteralPath $Config)) { throw "Voice agent config not found: $Config" }
$configData = Get-Content -LiteralPath $Config -Raw | ConvertFrom-Json
foreach ($key in @("endpoint", "token", "python", "script", "output_dir", "ffmpeg")) {
    if (!$configData.$key) { throw "Voice agent config is missing: $key" }
}
if ($configData.endpoint -ne "https://tora-voice-bridge.dvorcoveduard8.workers.dev") {
    throw "Unexpected voice bridge endpoint in config. No files or secrets were changed."
}
$tempAgent = Join-Path $env:TEMP "tora_voice_agent_latest.py"
Write-Host "Fetching the current voice agent from the merged project branch..."
Invoke-WebRequest -Uri $agentUrl -OutFile $tempAgent
if ((Get-Item -LiteralPath $tempAgent).Length -lt 1000) { throw "Downloaded agent source is unexpectedly small." }
$env:TORA_VOICE_CONFIG = $Config
Write-Host "Starting Tora voice agent. Existing models, voice settings and credentials are reused."
& $Python $tempAgent
exit $LASTEXITCODE
