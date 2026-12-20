# Подключение Торы к Cloudflare Workers AI

Дата: 2026-12-21  
Модель: `@cf/zai-org/glm-4.7-flash`  
Рабочая ветка: `feature/tora-universe-night-one`

## Что уже подготовлено

- `worker/src/index.js` — Worker endpoint для чата Торы.
- `worker/wrangler.toml` — конфигурация с AI binding `AI`.
- Сайт отправляет только историю чата после явного нажатия кнопки отправки.
- Worker не записывает сообщения в базу или файлы.
- Системная инструкция задаёт характер Торы и сохраняет самостоятельность основной сказки о путешествии Влады.
- Проверяются Origin, HTTP-метод, Content-Type, размер тела, роли, число и длина сообщений.
- Ограничен ответ модели до 450 токенов; добавлен простой временный лимит на IP (до 6 запросов/минуту на один экземпляр Worker).
- Ошибки и исчерпание бесплатной квоты возвращают понятное сообщение; секреты не нужны и не помещаются в браузер.

Важно: ограничение запросов в памяти одного экземпляра Worker — дополнительная защита, а не глобальный лимитер. Origin/CORS тоже не являются аутентификацией: публичный endpoint технически можно вызвать вне браузера. Дневная квота Workers AI остаётся главным бесплатным ограничителем расходов. Не подключать платный тариф, prepaid credits или AI Gateway billing.

## Развёртывание через Cloudflare Dashboard (без терминала)

1. Открой https://dash.cloudflare.com/ и выбери свой аккаунт.
2. Перейди в **Compute → Workers & Pages** (в некоторых вариантах интерфейса пункт находится в меню **Workers & Pages**).
3. Нажми **Create** / **Create application**, затем выбери **Worker**.
4. Создай Worker с именем `tora-universe-ai`. Если имя занято, выбери другое и запомни его.
5. После создания открой Worker и выбери **Edit code**.
6. Замени демонстрационный код полностью содержимым файла `worker/src/index.js` из этой ветки GitHub. Сохрани и выполни Deploy.
7. Открой **Settings → Bindings** (или **Bindings**). Нажми **Add binding** → **Workers AI**.
8. Укажи variable name `AI`, выбери Workers AI и сохрани binding. После изменения binding нажми Deploy, если Dashboard попросит.
9. Открой URL Worker вида `https://tora-universe-ai.<твой-поддомен>.workers.dev`. Корневой URL может отвечать `Method not allowed` или `Origin is not allowed` — это нормально: endpoint принимает POST только с сайта.
10. Скопируй полный URL Worker и пришли его сюда. Не присылай API tokens, пароли или секреты.

## Подключение сайта

После получения URL Worker обновим в `index.html` значение:

```html
<meta name="tora-api-endpoint" content="https://ИМЯ.ПОДДОМЕН.workers.dev">
```

Затем проверим GitHub Actions / Pages deployment и сделаем тестовый запрос из сайта. До этого чат останется в безопасном fallback-режиме.

## Бесплатный тариф и лимиты

- Workers AI Free включает 10 000 Neurons в сутки; квота сбрасывается в 00:00 UTC.
- После исчерпания квоты новые запросы должны завершаться ошибкой, а не автоматически переводиться на оплату.
- Не нажимай **Upgrade**, **Buy credits**, не подключай prepaid credits и не добавляй платёжный метод ради этой интеграции.
- Модель GLM-4.7-Flash указана Cloudflare среди моделей, доступных на Workers Free.
- Бесплатные лимиты и доступность могут измениться; перед развёртыванием проверяй текущую страницу тарифа.

Официальные страницы:
- Модель и пример `env.AI.run`: https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/
- Привязка Workers AI: https://developers.cloudflare.com/workers-ai/configuration/bindings/
- Квоты и тарифы: https://developers.cloudflare.com/workers-ai/platform/pricing/

## Проверки и ограничения

До публикации endpoint можно выполнить локальную синтаксическую проверку Worker. Реальный вызов модели требует созданного Worker и привязки AI. Пока URL не внесён в сайт, подключение не считается завершённым.
