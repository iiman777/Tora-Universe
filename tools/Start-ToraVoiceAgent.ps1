param(
    [string]$Python = "C:\ToraVoice\Scripts\python.exe",
    [string]$Config = "C:\ToraVoice\config\voice-agent.json"
)
$ErrorActionPreference = "Stop"
$agentUrl = "https://raw.githubusercontent.com/iiman777/Tora-Universe/feature/tora-universe-night-one/voice-bridge/agent/tora_voice_agent.py?v=1010-fix-20261231"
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
$agentSource = Get-Content -LiteralPath $tempAgent -Raw
if ($agentSource -notmatch 'ToraVoiceAgent/1\.0' -or $agentSource -notmatch 'Cloudflare rejected the client signature') {
    throw "Downloaded agent is stale or incomplete. No agent was started. Try again later; local models and credentials were not changed."
}
$agentHash = (Get-FileHash -LiteralPath $tempAgent -Algorithm SHA256).Hash
Write-Host "Verified updated agent source: $agentHash"
$env:TORA_VOICE_CONFIG = $Config
Write-Host "Starting Tora voice agent. Existing models, voice settings and credentials are reused."
& $Python $tempAgent
exit $LASTEXITCODE
