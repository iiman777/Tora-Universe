# Новогодняя публикация Tora-Universe — контрольная точка

Дата: 2026-12-29

## Основание и ветки
- Основная Pages branch: `feature/tora-universe-night-one`.
- PR #21 (личный канал) объединён squash-коммитом `66ea60a79da38b7186a11912de6043b4ee979eea`.
- Новогодние изменения перенесены в отдельную ветку от актуальной Pages branch и опубликованы через PR #23.
- PR #22 закрыт как устаревший stacked PR; его исходная ветка сохранена.
- PR #23 объединён squash-коммитом `135442eece66bcf7c6fef954f587016ffa6d8b25`.

## Опубликовано на Pages
- Новогодние декорации, снег и приветствие.
- Праздничная шапочка и шарфик Торы.
- Личный чат Дима↔Влада размещён под чатом Торы.
- Pages workflow #95 завершился success.
- Публичный адрес: https://iiman777.github.io/Tora-Universe/

## Код и проверки
- В system prompt Worker добавлена сезонная поддержка новогодних разговоров без давления и выдумывания событий.
- Исправлены контрактные тесты, чтобы корректно загружать Worker ES module и проверять праздничную разметку.
- Integrity workflow #14: 40 тестов пройдено, 0 ошибок.
- Тесты подтверждают контракты и разметку; полноценный ручной mobile/browser E2E отдельно не проводился.

## Блокер Worker / D1
- Worker deployment workflow #13 остановился на удалённой D1 migration.
- Cloudflare API вернул code 7403: account invalid или API token не имеет доступа к этому аккаунту/сервису.
- В логах указан account ID `0365c74e09a22ac19a034ee14ed4192b`.
- Из-за ошибки миграция D1 не применена, шаг deploy Worker пропущен.
- Поэтому новый сезонный prompt и API личного чата ещё не активированы на Worker; текущая опубликованная frontend-разметка сама по себе не делает личный чат рабочим.

## Следующие обязательные шаги
1. Обновить GitHub Actions secret `CLOUDFLARE_API_TOKEN` на токен правильного Cloudflare account с правами D1 Edit и Workers Scripts Edit (или исправить account ID в `worker/wrangler.toml`, если он неверен).
2. Повторно запустить workflow Deploy Tora AI Worker; он сначала применит D1 migrations, затем опубликует Worker.
3. Локально выполнить `tools/setup-private-chat-secrets.ps1` после `npx wrangler login`, чтобы установить `CHAT_SETUP_TOKEN_DIMA`, `CHAT_SETUP_TOKEN_VLADA` и `CHAT_PASSWORD_PEPPER`. Секреты и пароли не отправлять в чат.
4. После успешного Worker deploy проверить `/health`, вход и обмен сообщениями; передать коды первичной регистрации участникам лично.
