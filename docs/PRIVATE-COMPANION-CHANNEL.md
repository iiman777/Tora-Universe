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

После настройки секретов Worker публикуется workflow `.github/workflows/deploy-worker.yml`. Перед deploy он применяет D1 migrations командой `wrangler d1 migrations apply tora-universe-memory --remote`, затем выполняет `wrangler deploy`. Для этого требуется GitHub Actions secret `CLOUDFLARE_API_TOKEN`, уже используемый текущим deploy workflow.

Для установки трёх секретов без ручного копирования значений в Cloudflare подготовлен скрипт `tools/setup-private-chat-secrets.ps1`. Он проверяет Cloudflare account ID из Wrangler config, генерирует случайные токены и pepper, записывает их через Wrangler напрямую в Worker и показывает два кода первичной регистрации. Запускать из локального checkout ветки после `npx wrangler login`:

```powershell
.\tools\setup-private-chat-secrets.ps1
```

Секреты и пароли не отправлять в этот чат и не коммитить. Два setup-кода передавать соответствующим людям лично; после создания обоих аккаунтов setup secrets можно удалить.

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
- GitHub Actions run #59 подтвердил JS syntax checks и private channel contract tests.
- Workflow deploy-worker обновлён: на следующем deploy он применит D1 migrations до публикации Worker.
- Локальная SQLite-проверка подтвердила, что migration 0002 выполняется повторно без ошибки, создаёт четыре ожидаемые таблицы и индексы; ограничение sender CHECK работает.
- Remote D1 migration, Worker secrets, live auth/chat tests, browser E2E и mobile QA пока не подтверждены.

## Password recovery / change — 2026-12-30

- Added authenticated `POST /companion/change-password`: the current password is verified against the existing profile hash before a new random salt and PBKDF2 hash are stored.
- The active session that performs the change remains valid; other active sessions for that same profile are revoked.
- The route updates only `companion_users`; it does not delete or rewrite `companion_messages`, user rows, or the other profile.
- Added a password-change panel inside the authenticated chat. The user must know the current password and choose a new password of 16–128 characters.
- Removed Vlada's invite secret from the public `companion-client.js` asset. Existing accounts log in with their existing password; invite codes are not password-recovery tokens.
- User flow: select Vlada → sign in with the code she used as her password → open “Сменить пароль” → enter current code and a new password twice.
- Frontend cache version for `companion-client.js` bumped to `v=2` so browsers fetch the new password-change handler.
