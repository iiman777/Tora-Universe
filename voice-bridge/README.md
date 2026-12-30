# Tora Voice Bridge

Отдельный Worker для очереди озвучки. Он не заменяет и не деплоит `tora-universe-ai`.

## Что делает

- Браузер отправляет уже готовый текст ответа Торы в `/voice/enqueue`.
- Локальный агент забирает одну задачу через авторизованный `/agent/next`.
- Агент вызывает существующий `tora_speak_fish.py` (Qwen — только режиссёр эмоций, Fish Audio — синтез, текущий `--purr auto` сохраняется).
- MP3 загружается в D1; браузер получает статус и воспроизводит звук по явному нажатию пользователя.

## Развёртывание

Из корня репозитория:

```powershell
npx wrangler d1 migrations apply tora-universe-memory --remote --config voice-bridge/wrangler.toml
npx wrangler deploy --config voice-bridge/wrangler.toml
```

Затем сгенерировать секрет и сохранить его локально (не в репозитории):

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$token = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
$configDir = 'C:\\ToraVoice\\config'
New-Item -ItemType Directory -Force $configDir | Out-Null
$config = @{
  endpoint = 'https://tora-voice-bridge.<your-workers-subdomain>.workers.dev'
  token = $token
  python = 'C:\\ToraVoice\\Scripts\\python.exe'
  script = 'C:\\ToraVoice\\tora_speak_fish.py'
  output_dir = 'C:\\ToraVoice\\output\\agent'
  ffmpeg = 'ffmpeg'
} | ConvertTo-Json
[IO.File]::WriteAllText((Join-Path $configDir 'voice-agent.json'), $config, [Text.UTF8Encoding]::new($false))
$token | npx wrangler secret put TORA_VOICE_AGENT_TOKEN --config voice-bridge/wrangler.toml
```

Уточнить адрес Worker после deploy: `npx wrangler deployments list --config voice-bridge/wrangler.toml` или посмотреть URL в выводе deploy. В config `endpoint` должен быть корнем URL без завершающего слэша.

Запуск агента:

```powershell
C:\\ToraVoice\\Scripts\\python.exe voice-bridge/agent/tora_voice_agent.py
```

## Важные ограничения

- Лимит MP3 — 1 MiB на задачу; срок хранения задачи и аудио — 1 час.
- Лимиты очереди: 8 задач за 10 минут на IP, максимум 12 активных задач.
- Секрет агента хранится только в Cloudflare Worker secret и локальном файле вне Git.
- Не запускайте `wrangler deploy` из `worker/`: это другой, уже работающий AI Worker.
- Миграция 0004 добавляет только `tora_voice_jobs`; существующие таблицы не меняются.
