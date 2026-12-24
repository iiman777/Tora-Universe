# Private Companion Channel — design and checkpoint

Дата: 2026-12-24  
Ветка: `feature/private-companion-channel-20261224`  
База: `feature/tora-universe-night-one` (не изменяется)  
Статус: код и черновой PR созданы; не опубликовано и не готово для реального SOS до конфигурации и проверок.

## Product placement

Блок «Связь с Димой» размещён сразу после чата Торы в потоке страницы:
- личный чат двух участников;
- кнопка «Я в беде» с явным подтверждением;
- отображение статуса доставки и подтверждения получения;
- мобильная раскладка в стилистике сайта.

Переписка и SOS хранятся отдельно и никогда не передаются в `tora_memories`, AI prompts или историю Торы.

## Security model

- Ровно два профиля: `dima` и `vlada`.
- Выбор профиля не является аутентификацией; приватные endpoint требуют серверную bearer-сессию.
- Пароли хешируются PBKDF2-HMAC-SHA256 с уникальной солью и Worker-only pepper; пароль не хранится.
- В реализации используется 100 000 итераций PBKDF2 плюс pepper и постоянный D1 per-IP throttle (не более 8 попыток в минуту). Это компромисс для Cloudflare Workers Web Crypto runtime, а не утверждение о соответствии OWASP рекомендуемому числу итераций.
- Сессии — случайные opaque tokens; в D1 хранится только SHA-256 hash, есть срок действия и отзыв.
- Первичная регистрация использует отдельные Worker secrets `CHAT_SETUP_TOKEN_DIMA` и `CHAT_SETUP_TOKEN_VLADA`.
- Каждый человек самостоятельно решает, создавать ли аккаунт. Влада не будет зарегистрирована заочно.
- CORS ограничен origin сайта; POST принимает JSON; сообщения отображаются как текст, не HTML.
- Это приватность между двумя аккаунтами в рамках приложения, но не end-to-end encryption. Не использовать для особо чувствительных секретов до отдельного криптографического аудита.

## SOS email delivery

- SOS отправляется только по явному действию Влады после подтверждения. Геолокация не собирается и фонового отслеживания нет.
- Событие сначала сохраняется в D1 outbox, затем Worker вызывает Resend email API.
- Нужны Worker secrets:
  - `RESEND_API_KEY` — API key Resend;
  - `SOS_TO_EMAIL` — адрес получателя (Димы);
  - `SOS_FROM_EMAIL` — подтверждённый отправитель на домене, настроенном в Resend.
- Временные ошибки повторяются через Worker Cron с ограниченным exponential backoff. Доставка имеет семантику at-least-once: редкий дубль возможен, если провайдер принял письмо, но сетевой ответ потерялся.
- Статус `delivered` означает, что Resend принял письмо, а не что письмо попало во входящие или было прочитано. Только явное подтверждение в приложении переводит SOS в `acknowledged`.
- Если email secrets отсутствуют, SOS останется в приложении, а UI не должен говорить, что письмо отправлено.
- SOS не заменяет местные экстренные службы.

## Data separation

D1 migration: `worker/migrations/0002_private_companion.sql`:
- `companion_users`, `companion_sessions`
- `companion_messages`
- `companion_sos_alerts`
- `companion_auth_limits`

Таблицы не связаны с `tora_memories`; Worker не передаёт их содержимое AI.

## Required configuration before live use

Cloudflare Worker secrets устанавливаются вне Git:
- `CHAT_SETUP_TOKEN_DIMA`
- `CHAT_SETUP_TOKEN_VLADA`
- `CHAT_PASSWORD_PEPPER` (случайная строка не короче 32 символов)
- `RESEND_API_KEY`
- `SOS_TO_EMAIL`
- `SOS_FROM_EMAIL`

Нужно подтвердить домен отправителя в Resend и указать адрес Димы в `SOS_TO_EMAIL`. Секреты и пароли не отправлять в этот чат и не коммитить. Адрес получателя не зашивать в публичный frontend.

## Acceptance checks

1. Без bearer-сессии нельзя читать/отправлять сообщения, создавать SOS или подтверждать его.
2. Дима и Влада аутентифицируются независимо; сессия не может сменить профиль.
3. Истёкшие/отозванные сессии не работают.
4. XSS-пayload отображается как обычный текст.
5. Чат/SOS не попадают в контекст Торы и её память.
6. SOS сохраняется до отправки, повторяется при временном сбое и не сообщает о доставке без ответа Resend.
7. Подтверждение в приложении отдельно от факта принятия письма провайдером.
8. Проверить мобильную раскладку на ширине 360 px и с открытой клавиатурой.

## Checkpoint

- Изолированная ветка `feature/private-companion-channel-20261224` и draft PR #21 созданы от актуальной Pages branch.
- Основная Pages branch не менялась; merge и deployment не выполнялись.
- Email adapter заменил Telegram; код использует Resend API.
- GitHub Actions run #38 (`51491694740`) passed: JavaScript syntax checks and private-channel contract tests.
- Remote D1 migration, Worker secrets, реальная отправка email, browser E2E и mobile QA пока не подтверждены.
- Перед реальным использованием необходимо настроить секреты и выполнить live tests.
