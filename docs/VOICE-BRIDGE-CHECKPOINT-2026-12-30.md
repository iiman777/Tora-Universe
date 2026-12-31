# Tora Voice Bridge — контрольная точка 2026-12-30

## Ветка и публикация
- PR #44 merged в `feature/tora-universe-night-one`.
- Merge commit: `cddd8fa5d3f81dd324e2b10b8bc97742f82bff27`.
- Pages deployment для коммита `e0b82741a999e5a5571a84dc0213ad232cf1b2df` завершился успешно (GitHub Actions run `52804976654`, deploy job success).
- Локальная рабочая копия пользователя не сбрасывалась и не очищалась.

## Инфраструктура — подтверждено
- D1 migration `0004_tora_voice_jobs.sql` применена к `tora-universe-memory`; добавлена только таблица `tora_voice_jobs`.
- Отдельный Worker `tora-voice-bridge` развернут, version `aebe4a39-3ab7-43ab-aa62-019a1b083c63`.
- Secret `TORA_VOICE_AGENT_TOKEN` установлен.
- Локальный конфиг создан: `C:\\ToraVoice\\config\\voice-agent.json`.
- Агент стартует, но его запросы к `GET /agent/next` пока завершаются HTTPError; точный статус не получен.

## Реализация
- `index.html` подключает `tora-voice.js`: текстовый ответ появляется сразу, затем — кнопка воспроизведения.
- Локальный агент использует существующий `C:\\ToraVoice\\tora_speak_fish.py`, конвертирует WAV в MP3 и отправляет результат в Worker.
- Агент дополнен выводом HTTP-кода и ответа Worker вместо общего сообщения HTTPError.
- Setup исправлен на совместимый с прежним .NET API генератор криптографического токена.

## Сохранено
- AI Worker `tora-universe-ai`, его модель и конфигурация не изменялись.
- Существующие таблицы памяти, приватный чат и push не менялись.
- Fish/Qwen пайплайн, `make_prompt`, эталонные WAV и одобренные выходные аудиофайлы сохранены.
- Основная локальная рабочая копия и её незакоммиченные файлы не затрагивались.

## Осталось до подтверждения результата
1. Запускать актуальный агент через `tools/Start-ToraVoiceAgent.ps1`: скрипт получает свежую версию из merged ветки во временный файл, не перезаписывая локальные файлы проекта.
2. Если Worker продолжит отвечать ошибкой, агент выведет HTTP-код и тело ответа; по ним исправить точную причину без повторной настройки моделей.
3. Проверить генерацию MP3 и воспроизведение на опубликованном сайте, включая iPhone.

## Исправление Cloudflare 1010
- Причина установлена по точному ответу `403 error code: 1010`: Cloudflare Browser Integrity Check блокировал стандартный User-Agent `Python-urllib` ещё до Worker. Это не ошибка токена и не ошибка D1.
- В `voice-bridge/agent/tora_voice_agent.py` добавлен описательный `User-Agent: ToraVoiceAgent/1.0 (+https://github.com/iiman777/Tora-Universe)` и `Accept: application/json` (commit `b92d0a70cbb847784a2c9ca3d732cbab8e66f6ff`). Повторные запросы при таком non-retryable 1010 прекращаются.
- Источник причины и рекомендуемого решения: документация Cloudflare Error 1010 — https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1010/.
- Следующее подтверждение: перезапустить локальный агент через launcher и убедиться, что он получает пустую очередь без 403; затем отправить тестовое сообщение Торе и подтвердить генерацию MP3.

## Последующее улучшение запуска
- Добавлен `tools/Start-ToraVoiceAgent.ps1` (commit `917889f45129d19739899a446ac62d51a8c06683`): проверяет существующий конфиг, не читает и не выводит токен, загружает актуальный Python-агент из основной ветки во временный файл и запускает существующим Python runtime.
