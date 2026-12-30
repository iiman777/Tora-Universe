param(
    [string]$Root = (Split-Path -Parent $PSScriptRoot),
    [string]$VoiceEndpoint = "https://tora-voice-bridge.dvorcoveduard8.workers.dev"
)
$ErrorActionPreference = "Stop"
$index = Join-Path $Root "index.html"
if (!(Test-Path -LiteralPath $index)) { throw "index.html not found: $index" }
if (!(Test-Path -LiteralPath (Join-Path $Root "tora-voice.js"))) { throw "tora-voice.js not found. Run this from the voice-bridge worktree." }
$html = [IO.File]::ReadAllText($index, [Text.Encoding]::UTF8)
$original = $html
$backup = "$index.before-tora-voice-$(Get-Date -Format 'yyyyMMdd-HHmmss').bak"

$apiMeta = [regex]::Match($html, '<meta name="tora-api-endpoint" content="[^"]*">')
if (!$apiMeta.Success) { throw "Tora API endpoint meta tag not found; no changes made." }
$voiceMeta = '<meta name="tora-voice-endpoint" content="' + $VoiceEndpoint.TrimEnd('/') + '/">'
if ($html -match 'name="tora-voice-endpoint"') {
    $html = [regex]::Replace($html, '<meta name="tora-voice-endpoint" content="[^"]*">', $voiceMeta, 1)
} else {
    $html = $html.Insert($apiMeta.Index + $apiMeta.Length, [Environment]::NewLine + $voiceMeta)
}

$functionStart = $html.IndexOf("function addToraMessage(")
if ($functionStart -lt 0) { throw "addToraMessage not found; no changes saved." }
$openBrace = $html.IndexOf("{", $functionStart)
if ($openBrace -lt 0) { throw "addToraMessage opening brace not found; no changes saved." }
$depth = 0
$closeBrace = -1
for ($i = $openBrace; $i -lt $html.Length; $i++) {
    if ($html[$i] -eq '{') { $depth++ }
    elseif ($html[$i] -eq '}') {
        $depth--
        if ($depth -eq 0) { $closeBrace = $i; break }
    }
}
if ($closeBrace -lt 0) { throw "Could not locate addToraMessage end; no changes saved." }
$functionText = $html.Substring($functionStart, $closeBrace - $functionStart)
if ($functionText -notmatch 'return node') {
    $html = $html.Insert($closeBrace, [Environment]::NewLine + " return node;" + [Environment]::NewLine)
}

$replyPattern = "addToraMessage\('assistant',reply(?:,data\.sources,data\.webSearch)?\);"
if ($html -notmatch 'window\.ToraVoice\?\.attach') {
    if ($html -notmatch $replyPattern) { throw "Assistant reply insertion point not found; no changes saved." }
    $html = [regex]::Replace($html, $replyPattern, {
        param($m)
        $call = $m.Value.Substring(0, $m.Value.Length - 1)
        "const assistantNode=$call;window.ToraVoice?.attach(assistantNode,reply,toraChatHistory.slice(-4));"
    }, 1)
}

if ($html -notmatch 'src="tora-voice.js"') {
    if ($html -notmatch '</body>') { throw "Closing body tag not found; no changes saved." }
    $html = [regex]::Replace($html, '</body>', '<script src="tora-voice.js" defer></script>' + [Environment]::NewLine + '</body>', 1)
}
if ($html -eq $original) {
    Write-Host "Voice integration is already present; no changes needed."
    exit 0
}
Copy-Item -LiteralPath $index -Destination $backup
[IO.File]::WriteAllText($index, $html, [Text.UTF8Encoding]::new($false))
Write-Host "Voice integration added."
Write-Host "Backup: $backup"
Write-Host "Endpoint: $VoiceEndpoint"
