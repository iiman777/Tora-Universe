$ErrorActionPreference = "Stop"

$expectedAccountId = "0365c74e09a22ac19a034ee14ed4192b"
$workerDir = Join-Path $PSScriptRoot "..\worker"
if (-not (Test-Path (Join-Path $workerDir "wrangler.toml"))) {
  throw "Не найден worker/wrangler.toml. Запусти скрипт из репозитория Tora-Universe."
}

Push-Location $workerDir
try {
  Write-Host "Проверяю авторизацию Wrangler и Cloudflare account..." -ForegroundColor Cyan
  $identity = (& npx --yes wrangler@4.176.0 whoami --config wrangler.toml 2>&1 | Out-String)
  if ($LASTEXITCODE -ne 0) { throw "Wrangler не авторизован. Сначала выполни: npx wrangler login" }
  if ($identity -notmatch [regex]::Escape($expectedAccountId)) {
    Write-Host $identity
    throw "Активный Cloudflare account не совпадает с account_id проекта. Секреты не изменены."
  }

  function New-Secret([int]$size) {
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try {
      $bytes = New-Object byte[] $size
      $rng.GetBytes($bytes)
      return [Convert]::ToBase64String($bytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
    } finally { $rng.Dispose() }
  }

  function Set-WorkerSecret([string]$name, [string]$value) {
    $tempFile = Join-Path $env:TEMP ("tora-" + [guid]::NewGuid().ToString("N") + ".txt")
    [IO.File]::WriteAllText($tempFile, $value, (New-Object System.Text.UTF8Encoding($false)))
    try {
      $command = "npx --yes wrangler@4.176.0 secret put $name --config wrangler.toml < `"$tempFile`""
      cmd.exe /d /s /c $command
      if ($LASTEXITCODE -ne 0) { throw "Не удалось установить Worker secret: $name" }
      Write-Host "Установлен Worker secret: $name" -ForegroundColor Green
    } finally {
      Remove-Item -LiteralPath $tempFile -Force -ErrorAction SilentlyContinue
    }
  }

  $dimaCode = New-Secret 32
  $vladaCode = New-Secret 32
  $pepper = New-Secret 48

  Set-WorkerSecret "CHAT_PASSWORD_PEPPER" $pepper
  Set-WorkerSecret "CHAT_SETUP_TOKEN_DIMA" $dimaCode
  Set-WorkerSecret "CHAT_SETUP_TOKEN_VLADA" $vladaCode

  Write-Host ""
  Write-Host "Секреты установлены. Сохрани два одноразовых кода подключения:" -ForegroundColor Cyan
  Write-Host "Код подключения Димы:  $dimaCode"
  Write-Host "Код подключения Влады: $vladaCode"
  Write-Host ""
  Write-Host "Передай Владе её код лично, только если она согласна создать аккаунт."
  Write-Host "Не отправляй эти коды в публичные чаты и не добавляй их в Git."
} finally {
  Pop-Location
}
