# Lena — подготовка публикации Cloudflare

Публикация запускается GitHub Actions при изменениях сайта/API в ветке `feature/lena-assistant-site`. Основная ветка и сайт Торы не затрагиваются. Если три секрета ещё не добавлены, workflow безопасно пропускает публикацию и не падает.

## 1. Добавить три GitHub Actions secrets

Открой: https://github.com/iiman777/Tora-Universe/settings/secrets/actions

Создай следующие Repository secrets:

| Имя | Значение |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API Token |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID из Cloudflare Dashboard |
| `LENA_DATABASE_URL` | Пуллированная PostgreSQL connection string проекта Neon `lena-assistant-private`, база `lena` |

Ни один секрет не нужно отправлять в чат или коммитить в Git.

## 2. Создать Cloudflare API Token

В Cloudflare Dashboard открой Account API Tokens → Create Token → Custom Token.

Минимально необходимые разрешения для workflow:
- Account — Workers Scripts: Edit
- Account — Workers AI: Read
- Account — Cloudflare Pages: Edit

Ограничь токен только тем Cloudflare account, где будет размещаться Лена. Не используй Global API Key.

Account ID находится в Cloudflare Dashboard в разделе аккаунта.

## 3. Запустить публикацию

После добавления трёх secrets следующий push в `feature/lena-assistant-site` автоматически запустит публикацию. Если изменений нет, попроси меня сделать небольшой безопасный commit в этой ветке — он запустит pipeline. Основная ветка не используется.

Workflow:
1. Установит зависимости и повторит Worker tests.
2. Запишет `LENA_DATABASE_URL` как секрет Worker.
3. Развернёт Worker `lena-private-api`.
4. Получит опубликованный адрес Worker.
5. Соберёт сайт с Neon Auth URL и адресом Worker.
6. Создаст Pages project `lena-assistant`, если его ещё нет.
7. Опубликует сайт на `https://lena-assistant.pages.dev`.

## 4. После публикации

Проверить:
- `https://lena-private-api.<workers-subdomain>.workers.dev/health` возвращает `authConfigured: true` и `databaseConfigured: true`.
- Страница `https://lena-assistant.pages.dev` открывается по HTTPS.
- Регистрация отправляет шестизначный код, подтверждение почты завершается успешно.
- После входа создаётся личный разговор, сообщение получает ответ модели и сохраняется в истории.
- Воспоминания одного аккаунта недоступны другому.

Neon Auth trusted origin для `https://lena-assistant.pages.dev` уже добавлен. JWT Worker проверяет подпись, issuer и audience. Секрет БД не попадает в Git.

## Ограничения, которые workflow не скрывает

- Если workers.dev поддомен не активирован в Cloudflare, Worker deployment остановится с явной ошибкой; нужно один раз включить Workers.dev в Dashboard.
- Shared SMTP Neon подходит для теста; перед регулярным использованием рекомендуется настроить собственный SMTP.
- Пока регистрация открыта, пользователи могут создавать отдельные аккаунты. Данные разделяются по подтверждённому JWT subject; после регистрации Ольги можно закрыть публичную регистрацию.
- Голос, автопредложения воспоминаний и поиск в интернете пока не реализованы.
