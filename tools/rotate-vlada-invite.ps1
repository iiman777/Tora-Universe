$ErrorActionPreference = "Stop"

$expectedAccountId = "0365c74e09a22ac19a034ee14ed4192b"
$workerDir = Join-Path $PSScriptRoot "..\worker"
if (-not (Test-Path (Join-Path $workerDir "wrangler.toml"))) {
  throw "Не найден worker/wrangler.toml. Запусти скрипт из репозитория Tora-Universe."
}

Push-Location $workerDir
try {
  $identity = (& npx --yes wrangler@4.176.0 whoami --config wrangler.toml 2>&1 | Out-String)
  if ($LASTEXITCODE -ne 0) { throw "Wrangler не авторизован. Сначала выполни: npx wrangler login" }
  if ($identity -notmatch [regex]::Escape($expectedAccountId)) {
    Write-Host $identity
    throw "Активный Cloudflare account не совпадает. Секрет не изменён."
  }

  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $bytes = New-Object byte[] 32
    $rng.GetBytes($bytes)
    $secret = [Convert]::ToBase64String($bytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
  } finally { $rng.Dispose() }

  $tempFile = Join-Path $env:TEMP ("tora-vlada-invite-" + [guid]::NewGuid().ToString("N") + ".txt")
  [IO.File]::WriteAllText($tempFile, $secret, ([System.Text.UTF8Encoding]::new($false)))
  try {
    $command = "npx --yes wrangler@4.176.0 secret put CHAT_SETUP_TOKEN_VLADA --config wrangler.toml < `"$tempFile`""
    cmd.exe /d /s /c $command
    if ($LASTEXITCODE -ne 0) { throw "Не удалось обновить CHAT_SETUP_TOKEN_VLADA." }
  } finally {
    Remove-Item -LiteralPath $tempFile -Force -ErrorAction SilentlyContinue
  }

  Write-Host "Код приглашения Влады заменён. Сам секрет не выводился и не записывался в репозиторий." -ForegroundColor Green
  Write-Host "После публикации защищённого Worker войди как Дима и скопируй личную ссылку-приглашение из формы регистрации."
} finally {
  Pop-Location
}
