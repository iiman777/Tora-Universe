# Tora Voice Bridge — контрольная точка 2026-12-30

## Ветка и состояние

- Ветка: feature/tora-voice-bridge
- База: feature/tora-deep-rpg-systems на c3f6e7b
- Отдельный Worker: tora-voice-bridge
- Активный AI Worker tora-universe-ai не менялся и не деплоился.
- Основной frontend пока не изменён напрямую: безопасная идемпотентная PowerShell-патч-команда находится в tools/Enable-ToraVoice.ps1.

## Реализовано в ветке

- voice-bridge/src/index.js: очередь, polling статуса, выдача MP3, bearer-auth агента, lease/retry/TTL и лимиты.
- voice-bridge/migrations/0004_tora_voice_jobs.sql: только новая таблица tora_voice_jobs, существующие таблицы не затрагиваются.
- voice-bridge/wrangler.toml: отдельное имя Worker и существующий D1 tora-universe-memory.
- voice-bridge/agent/tora_voice_agent.py: локально вызывает существующий tora_speak_fish.py, затем кодирует WAV в MP3.
- tora-voice.js: браузерный статус и явная кнопка воспроизведения.
- tools/Enable-ToraVoice.ps1: добавляет endpoint, возвращаемый DOM-узел и подключение скрипта в index.html, предварительно создаёт backup.
- tools/Setup-ToraVoiceAgent.ps1: генерирует случайный секрет, сохраняет его только в C:\ToraVoice\config\voice-agent.json и устанавливает Cloudflare Worker secret.

## Защита и ограничения

- Максимум 1 MiB на MP3, TTL 1 час, lease 420 секунд.
- До 8 запросов за 10 минут на IP; максимум 12 активных задач.
- Секрет агента отсутствует в Git и никогда не передаётся браузеру.
- Озвучка запускается после получения ответа, текст не ждёт TTS.
- iPhone получает кнопку «Слушать ответ» — автозапуск не требуется.
- Не меняются tora-universe-ai, D1-таблицы памяти/личного чата, голосовые эталоны и tora_speak_fish.py.

## Не выполнено / требует локального запуска

1. Проверить PowerShell patcher и node --check на локальном index.html.
2. Применить additive migration 0004 к remote D1.
3. Deploy только voice-bridge/wrangler.toml.
4. Установить secret и endpoint в локальный конфиг.
5. Запустить агента и проверить полный путь от сообщения до MP3 на iPhone.

До этих шагов сервис не считается развёрнутым или проверенным.