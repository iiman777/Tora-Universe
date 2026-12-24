# Private Dima ↔ Vlada chat — design and checkpoint

Дата: 2026-12-24  
Ветка: `feature/private-companion-channel-20261224`  
База: `feature/tora-universe-night-one` (не изменяется)  
Статус: личный чат реализован в отдельной ветке; не опубликован и не готов к live-использованию до настройки Worker и D1.

## Product placement

Блок «Связь с Димой ♡» размещён сразу после чата Торы:
- два отдельных аккаунта: Дима и Влада;
- личные сообщения один на один;
- история сообщений сохраняется в D1;
- обновление переписки автоматически каждые 20 секунд, пока вкладка активна;
- мобильная раскладка в стилистике сайта.

SOS-кнопка, email-уведомления, Telegram и интеграция Resend полностью исключены из этой версии.

## Security model

- Ровно два профиля: `dima` и `vlada`.
- Выбор профиля не является аутентификацией; приватные endpoint требуют серверную bearer-сессию.
- Пароли хешируются PBKDF2-HMAC-SHA256 с уникальной солью и Worker-only pepper; пароль не хранится.
- В реализации используется 100 000 итераций PBKDF2 плюс pepper и постоянный D1 per-IP throttle (не более 8 попыток в минуту). Это компромисс для Cloudflare Workers Web Crypto runtime.
- Сессии — случайные opaque tokens; в D1 хранится только SHA-256 hash, есть срок действия и отзыв.
- Первичная регистрация использует отдельные Worker secrets `CHAT_SETUP_TOKEN_DIMA` и `CHAT_SETUP_TOKEN_VLADA`.
- Каждый человек самостоятельно решает, создавать ли аккаунт. Влада не регистрируется заочно.
- CORS ограничен origin сайта; POST принимает JSON; сообщения отображаются как текст, не HTML.
- Это приватность между двумя аккаунтами в рамках приложения, но не end-to-end encryption.

## Data separation

D1 migration: `worker/migrations/0002_private_companion.sql`:
- `companion_users`, `companion_sessions`
- `companion_messages`
- `companion_auth_limits`

Личные сообщения не передаются в AI prompt Торы, не сохраняются в `tora_memories` и не доступны API памяти Торы.

## Required configuration before live use

Cloudflare Worker secrets устанавливаются вне Git:
- `CHAT_SETUP_TOKEN_DIMA`
- `CHAT_SETUP_TOKEN_VLADA`
- `CHAT_PASSWORD_PEPPER` (случайная строка не короче 32 символов)

Секреты и пароли не отправлять в этот чат и не коммитить.

## Acceptance checks

1. Без bearer-сессии нельзя читать или отправлять сообщения.
2. Дима и Влада аутентифицируются независимо; сессия не может сменить профиль.
3. Истёкшие/отозванные сессии не работают.
4. XSS-payload отображается как обычный текст.
5. Личный чат не попадает в контекст Торы и её память.
6. Чат располагается ниже чата Торы; существующий AI endpoint Торы остаётся подключён.
7. Проверить мобильную раскладку на ширине 360 px и с открытой клавиатурой.

## Checkpoint

- Изолированная ветка `feature/private-companion-channel-20261224` и draft PR #21 созданы от Pages branch.
- Основная Pages branch не менялась; merge и deployment не выполнялись.
- В этой версии оставлен только личный чат; SOS/email/Resend/Telegram удалены из frontend, Worker и миграции до её применения.
- GitHub Actions run #38 ранее подтвердил базовые проверки; после изменений требуется новый прогон.
- Remote D1 migration, Worker secrets, live auth/chat tests, browser E2E и mobile QA пока не подтверждены.
