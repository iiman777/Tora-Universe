param(
    [string]$Root = (Split-Path -Parent $PSScriptRoot),
    [string]$Endpoint = "https://tora-voice-bridge.dvorcoveduard8.workers.dev"
)
$ErrorActionPreference = "Stop"
$python = "C:\ToraVoice\Scripts\python.exe"
$script = "C:\ToraVoice\tora_speak_fish.py"
$ffmpeg = (Get-Command ffmpeg -ErrorAction Stop).Source
if (!(Test-Path -LiteralPath $python)) { throw "Python not found: $python" }
if (!(Test-Path -LiteralPath $script)) { throw "Tora Fish script not found: $script" }
$configDir = "C:\ToraVoice\config"
New-Item -ItemType Directory -Force $configDir | Out-Null
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try {
    $rng.GetBytes($bytes)
}
finally {
    $rng.Dispose()
}
$token = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
$config = @{
    endpoint = $Endpoint.TrimEnd('/')
    token = $token
    python = $python
    script = $script
    output_dir = "C:\ToraVoice\output\agent"
    ffmpeg = $ffmpeg
} | ConvertTo-Json
$configPath = Join-Path $configDir "voice-agent.json"
[IO.File]::WriteAllText($configPath, $config, [Text.UTF8Encoding]::new($false))
Push-Location $Root
try {
    $token | npx wrangler secret put TORA_VOICE_AGENT_TOKEN --config voice-bridge/wrangler.toml
    if ($LASTEXITCODE -ne 0) { throw "Could not set Cloudflare secret. Local config is saved at $configPath; retry secret upload." }
} finally {
    Pop-Location
}
Write-Host "Agent configuration saved outside the repository: $configPath"
Write-Host "Secret installed in the voice Worker."
Write-Host "Start agent with: python $Root\voice-bridge\agent\tora_voice_agent.py"
