# Tora Voice Bridge — контрольная точка 2026-12-30

## Ветка и состояние
- Ветка: feature/tora-voice-bridge-live
- База: feature/tora-universe-night-one (текущая ветка публикации Pages).
- Отдельный Worker: tora-voice-bridge.
- Активный AI Worker tora-universe-ai не менялся и не деплоился.
- index.html подключается отдельным безопасным PowerShell-патчером после локальной проверки; он поддерживает текущий addToraMessage с sources/webSearch и старый вариант.

## Реализовано
- voice-bridge/src/index.js: очередь, polling статуса, выдача MP3, bearer-auth агента, lease/retry/TTL и лимиты.
- voice-bridge/migrations/0004_tora_voice_jobs.sql: только новая таблица tora_voice_jobs.
- voice-bridge/wrangler.toml: отдельный Worker и существующий D1 tora-universe-memory.
- voice-bridge/agent/tora_voice_agent.py: вызывает существующий tora_speak_fish.py, конвертирует WAV в MP3.
- tora-voice.js: браузерный статус и кнопка воспроизведения.
- tools/Enable-ToraVoice.ps1: точечное изменение index.html с backup.
- tools/Setup-ToraVoiceAgent.ps1: локальный secret/config без помещения секрета в Git.

## Не менялось
- AI-провайдер и активный Worker tora-universe-ai.
- Приватная переписка, память, push subscriptions и их таблицы.
- Fish/Qwen пайплайн, make_prompt и эталонные WAV.

## Не выполнено
Локальные проверки, миграция 0004, deploy voice bridge, установка secret, запуск агента и end-to-end проверка ещё не выполнены. До этого озвучка не считается работающей.