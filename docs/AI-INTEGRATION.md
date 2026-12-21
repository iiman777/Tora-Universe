# Подключение ИИ Торы

## Архитектура
- Сайт остаётся статическим GitHub Pages: `https://iiman777.github.io/Tora-Universe/`.
- Чат в браузере отправляет последние сообщения на `https://tora-universe-ai.dvorcoveduard8.workers.dev/`.
- Cloudflare Worker: `tora-universe-ai`, исходники в `worker/src/index.js`, конфигурация `worker/wrangler.toml`.
- Модель: `@cf/zai-org/glm-4.7-flash`, binding `AI` в Wrangler.
- Секреты и вызовы модели остаются на стороне Worker; ключ модели в сайт не попадает.

## Ограничения и защита
- Worker принимает запросы только с origin GitHub Pages.
- До 10 сообщений в истории, до 1 200 символов на сообщение, до 8 000 символов на историю.
- Ограничение до 6 запросов за минуту на IP (best-effort в пределах экземпляра Worker).
- Ответ ограничен 450 токенами; фронтенд хранит только короткий контекст текущей вкладки.
- Workers AI Free allocation: 10 000 Neurons в сутки; превышение дневного бесплатного лимита требует платного плана. Не обещать безлимитную бесплатную работу.
- Добавлен публичный диагностический GET `/health`: статус Worker, модель и наличие binding без секретов и пользовательских данных.

## CI/CD и фактический блокер
- `.github/workflows/deploy-worker.yml` автоматически деплоит только изменения `worker/**` в ветке `feature/tora-universe-night-one`.
- Для workflow нужен GitHub repository secret `CLOUDFLARE_API_TOKEN`. Account ID закреплён в `worker/wrangler.toml` (это публичный идентификатор аккаунта, не секрет).
- Исторический запуск Worker workflow `50692373857` завершился ошибкой Cloudflare API `Authentication error [code: 10000]` при доступе к Worker `tora-universe-ai`. Это означает, что токен, сохранённый в GitHub, не имеет нужного доступа к существующему Worker (или выдан для неверного account scope). Worker deployment не подтверждён.
- Нужен новый Cloudflare API token с ролью **Workers Editor** на конкретный существующий Worker `tora-universe-ai` (либо на весь продукт Workers) и **Account Settings Read**, если Cloudflare запрашивает account metadata. Обновить GitHub secret `CLOUDFLARE_API_TOKEN`; секрет в чат не отправлять. Account ID уже задан как `CLOUDFLARE_ACCOUNT_ID`.
- Wrangler в workflow закреплён на версии `4.176.0`.

## Проверки и текущее состояние
- Frontend уже указывает на правильный AI Worker endpoint и содержит чат UI.
- Worker source уже вызывает GLM-4.7-Flash через `env.AI.run`; binding `AI` объявлен в `worker/wrangler.toml`.
- После нового токена необходимо повторно запустить workflow, подтвердить успешный deployment, открыть `https://tora-universe-ai.dvorcoveduard8.workers.dev/health` и отправить реальное тестовое сообщение через чат на Pages.
- До успешного деплоя и реального ответа нельзя говорить, что Тора подключена.
