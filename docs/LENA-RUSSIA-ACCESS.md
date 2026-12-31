# Lena — доступ без VPN из России

Дата: 2026-12-31  
Рабочая ветка: `feature/lena-russia-access`  
Исходная ветка сохранена: `feature/lena-assistant-site`  
Production Cloudflare deployment оставлен без изменений.

## Причина

Cloudflare официально сообщает, что российские интернет-провайдеры ограничивают трафик к сайтам и сервисам, использующим Cloudflare. По наблюдениям Cloudflare, передача может ограничиваться примерно 16 КБ на соединение; из-за этого обычные страницы не загружаются полностью. Cloudflare указывает, что проблема возникает на стороне ISP и не исправляется настройками сайта:  
https://developers.cloudflare.com/support/troubleshooting/general-troubleshooting/service-disruption/

Текущая публикация Лены использует Cloudflare Pages (`lena-assistant.pages.dev`) для сайта, Cloudflare Workers (`workers.dev`) для API и Workers AI для ответов модели. Поэтому симптомы «открывается только с VPN» согласуются с известной сетевой проблемой Cloudflare в России, а не с ошибкой пароля или сборки.

## Что подготовлено в этой ветке

Добавлен переносимый Node.js runtime, который может обслуживать и статический Vite build, и приватный API на одном origin:

- `lena-server/server.js` — Node HTTP API; сохраняет проверку EdDSA JWT по Neon Auth JWKS, issuer и audience.
- Владелец данных берётся только из проверенного JWT `sub`; запросы к conversations/messages/memories по-прежнему ограничиваются owner_id.
- PostgreSQL остаётся отдельной БД Лены; Tora/PulseHome ресурсы не используются.
- Модель вызывается через настраиваемый OpenAI-compatible endpoint, а не Cloudflare Workers AI.
- `lena-server/Dockerfile` и `compose.yaml` — контейнерная сборка фронтенда и API для размещения на обычном VPS.
- Frontend теперь использует текущий origin для API, если `VITE_LENA_API_URL` не задан. Это позволяет держать сайт и API на одном домене.
- `lena-server/server.test.js` проверяет health без раскрытия секретов, отказ анонимному доступу, CORS и preflight.
- `.github/workflows/lena-russia-ci.yml` запускает отдельные проверки этой ветки.

## Что ещё обязательно до запуска

Это подготовка переносимой версии, а не состоявшийся перенос или production deployment.

1. Нужен VPS/хостинг, который доступен из российских сетей, желательно с площадкой и сетевым маршрутом внутри РФ. В DNS домена нельзя оставлять Cloudflare proxy/CDN.
2. Нужен домен или поддомен, указывающий прямо на новый сервер, и TLS-сертификат.
3. Нужно проверить доступность Neon Auth и Neon Postgres из сети Ольги. Они размещены отдельно от Cloudflare; не переносить их вслепую. Если их endpoints также недоступны, потребуется отдельная миграция авторизации и базы с переносом данных и проверкой сессий.
4. Нужен AI provider с OpenAI-compatible API, доступный серверу и Ольге; его API key задаётся только как серверный secret в `lena-server/.env`. Не использовать Workers AI на новом маршруте.
5. После ввода домена нужно добавить его в Neon Auth trusted origins и установить точный `ALLOWED_ORIGIN`.
6. Выполнить live проверки с российской сети: открытие сайта, регистрация/OTP, вход, создание чата, ответ модели, перезагрузка истории, добавление/удаление памяти, отказ второму аккаунту в чтении чужих данных.

## Переменные окружения

Скопировать `lena-server/.env.example` в `lena-server/.env` на VPS и заполнить значения на сервере. Файл с реальными значениями не коммитить.

- `DATABASE_URL` — текущая отдельная Neon БД Лены.
- `NEON_AUTH_JWKS_URL` и `NEON_AUTH_ISSUER` — текущий отдельный Neon Auth.
- `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` — выбранный совместимый AI API.
- `ALLOWED_ORIGIN` — новый HTTPS origin Лены.

## Контрольные ограничения

- Не удалять и не отключать текущие Cloudflare Pages/Worker до полного smoke-test новой площадки.
- Не менять `main`, ветки Торы или PulseHome.
- Не копировать персональный профиль Ольги, чаты или память в Git.
- Не публиковать секреты и не просить пользователя присылать их в чат.
- Не оплачивать VPS, домен или AI API без отдельного согласования стоимости.


## Подготовленный deployment workflow

Добавлен ручной workflow `.github/workflows/lena-vps-deploy.yml`. Он не запускается автоматически и ничего не создаёт в облаке. После подготовки VPS нужно добавить GitHub Actions secrets:

- `LENA_VPS_HOST` — IP или hostname сервера.
- `LENA_VPS_USER` — SSH-пользователь с правом запускать Docker и писать в `/opt/lena`.
- `LENA_VPS_SSH_KEY` — приватный SSH-ключ (только GitHub secret).
- `LENA_VPS_KNOWN_HOSTS` — заранее проверенная SSH host key строка.
- `LENA_VPS_ENV_FILE` — полный приватный файл переменных из `lena-server/.env.example`, заполненный реальными значениями.
- `LENA_DOMAIN` — публичный домен без схемы.

На сервере заранее нужны Docker Engine и Docker Compose plugin, открытые входящие порты TCP 80/443 и DNS A-запись домена на публичный IPv4 сервера. Workflow клонирует эту ветку, безопасно обновляет её fast-forward, устанавливает env-файл с правами 600, запускает Compose с Caddy TLS и проверяет публичный `/health`.

**Не запускай workflow до готовности DNS, сервера и секретов.** Секреты не нужно отправлять в переписку.


## Контрольная точка реализации — 2026-12-31

- Ветка: `feature/lena-russia-access`; все изменения изолированы от `main`, Tora и PulseHome.
- PR: https://github.com/iiman777/Tora-Universe/pull/50 — draft, направлен в `feature/lena-assistant-site`, не слит.
- Node server job CI run `52930256763`: тесты прошли, `node --check server.js` прошёл, production dependency audit прошёл. В этой попытке frontend job был отменён до шага Vite build; сборку фронтенда пока не отмечать как успешную.
- Следующий CI run после изменений Docker/Caddy ожидает выполнения; не считать его успешным до получения conclusion.
- Production не переключался: текущие Pages/Worker остаются как резервный вариант, но для Ольги в российской сети не решают проблему Cloudflare.
- VPS, домен и AI provider не создавались и не оплачивались. Для реального запуска требуются пользовательский аккаунт/доступ к VPS, DNS домена и серверный ключ совместимого AI API.
