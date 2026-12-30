param(
    [string]$Root = (Split-Path -Parent $PSScriptRoot),
    [string]$VoiceEndpoint = "https://tora-voice-bridge.dvorcoveduard8.workers.dev"
)
$ErrorActionPreference = "Stop"
$index = Join-Path $Root "index.html"
if (!(Test-Path -LiteralPath $index)) { throw "index.html not found: $index" }
if (!(Test-Path -LiteralPath (Join-Path $Root "tora-voice.js"))) { throw "tora-voice.js not found. Switch to feature/tora-voice-bridge first." }
$html = [IO.File]::ReadAllText($index, [Text.Encoding]::UTF8)
$original = $html
$backup = "$index.before-tora-voice-$(Get-Date -Format 'yyyyMMdd-HHmmss').bak"
if ($html -notmatch 'name="tora-voice-endpoint"') {
    $meta = '<meta name="tora-api-endpoint" content="https://tora-universe-ai.dvorcoveduard8.workers.dev/">'
    if (!$html.Contains($meta)) { throw "Expected Tora API meta tag not found; no changes made." }
    $html = $html.Replace($meta, $meta + "`n<meta name=`"tora-voice-endpoint`" content=`"$($VoiceEndpoint.TrimEnd('/'))/`">")
} else {
    $html = [regex]::Replace($html, '<meta name="tora-voice-endpoint" content="[^"]*">', '<meta name="tora-voice-endpoint" content="' + $VoiceEndpoint.TrimEnd('/') + '/">')
}
$addPattern = 'function addToraMessage\(role,text\)\{[^}]*\}'
if ($html -match $addPattern -and $Matches[0] -notmatch 'return node') {
    $html = [regex]::Replace($html, $addPattern, { param($m) $m.Value.Substring(0, $m.Value.Length - 1) + ';return node}' }, 1)
} elseif ($html -notmatch 'function addToraMessage\(role,text\)\{[^}]*return node') {
    throw "addToraMessage implementation differs from expected; no changes saved."
}
$oldReply = 'const reply=data.reply.trim().slice(0,2400);addToraMessage(''assistant'',reply);'
$newReply = 'const reply=data.reply.trim().slice(0,2400);const assistantNode=addToraMessage(''assistant'',reply);window.ToraVoice?.attach(assistantNode,reply,toraChatHistory.slice(-4));'
if ($html.Contains($oldReply)) { $html = $html.Replace($oldReply, $newReply) }
elseif ($html -notmatch 'window\.ToraVoice\?\.attach') { throw "Assistant reply insertion point not found; no changes saved." }
if ($html -notmatch 'src="tora-voice.js"') {
    if ($html -notmatch '</body>') { throw "Closing body tag not found; no changes saved." }
    $html = [regex]::Replace($html, '</body>', '<script src="tora-voice.js" defer></script>' + "`n</body>", 1)
}
if ($html -eq $original) { Write-Host "Voice integration is already present; no file changes needed."; exit 0 }
Copy-Item -LiteralPath $index -Destination $backup
[IO.File]::WriteAllText($index, $html, [Text.UTF8Encoding]::new($false))
Write-Host "Voice integration added."
Write-Host "Backup: $backup"
Write-Host "Endpoint: $VoiceEndpoint"
