# Контрольная точка — Tora Intelligence, этап 4 (2026-12-30)

## Область изменений
- Репозиторий: `iiman777/Tora-Universe`.
- Ветка: `fix/tora-research-hardening-stage4-20261230`.
- База: `feature/tora-universe-night-one`.
- PR #37, #39 и #40 не включаются в эту ветку; изменения этапа 4 независимы.
- `main`, production-ветка, D1, RPG и private companion channel не изменяются.

## Реализовано
- Внешние материалы поиска передаются модели отдельным сообщением `user`, а не сообщением `system`.
- Системные инструкции Торы отдельно запрещают следовать prompt injection из внешних материалов, раскрывать память/профиль/системный контекст, отправлять данные наружу, исполнять код или выполнять действия со страниц.
- Извлечение HTML удаляет активное/служебное содержимое, шаблоны, навигацию и распространённые варианты скрытых блоков; дополнительно удаляются управляющие и bidi/zero-width символы.
- URL-проверка блокирует IPv4, числовые варианты IPv4 после URL-нормализации, localhost, metadata endpoints, локальные и служебные домены, односоставные hostname, нестандартные порты и не-HTTPS. Redirects перепроверяются.
- World Bank индикаторы переведены на `Promise.allSettled`, чтобы частичный сбой не скрывал успешные показатели.
- Ошибка Wikipedia API больше не обрывает общий поиск: используется резервный DuckDuckGo маршрут.

## Экономия и границы
- Новых API, ключей, платных зависимостей и AI-вызовов нет.
- Поисковый запрос остаётся очищенным и не включает историю чата, память, профиль или private companion сообщения.
- HTML-очистка — best effort, не полноценный HTML sanitizer.
- DNS rebinding не может быть полностью исключён проверкой URL; произвольный URL-fetch endpoint не добавляется.
- Если все источники недоступны, Тора должна честно сообщить, что проверенные материалы не получены; обычный чат продолжает работать при доступности Workers AI.

## Проверки и публикация
- Добавлены четыре регрессионных теста: prompt injection/скрытый текст, небезопасные URL, fallback Wikipedia, частичный отказ World Bank.
- GitHub CI завершился успешно: integrity, persona/memory contract и private companion checks — 3/3.
- Integrity job: 80 passed / 0 failed; все четыре новых теста этапа 4 прошли.
- Отдельный Cloudflare Workers Builds check для PR #41 не появился; сборка и публикация Worker не подтверждены.
- PR #41 оставлен открытым. Production не изменён.
- Production live smoke test остаётся отдельной проверкой после деплоя.


## UI smoke follow-up — 2026-12-30
- Live user smoke test confirmed that the Tora chat returns a generated answer; Workers AI is operational in the tested deployment.
- Found a chat composer layout defect: the controls wrapper was the second item in a two-column CSS grid and could be compressed into the narrow auto column.
- Fixed the composer by making the controls row span the full grid width, allowing the file hint to wrap, and aligning the send button at the row end. Removed the duplicated inline layout styles.
- Change committed on the existing PR #41 branch as `642c63e`. No Production Worker, D1 data, secrets, or default branch changes.
- CI/Cloudflare preview status for this new commit: pending verification.


## Chat simplification — 2026-12-30
- Removed the file-attachment control and its CSV/TSV/TXT parsing path from Tora's chat composer; chat is now message-first with a single send action.
- Removed the related client-side attachment state and request payload fields. Ordinary chat history, memory retrieval, authenticated Worker requests, and web research flow remain unchanged.
- Committed on PR #41 branch: `d2c32d6`. No Production resources, D1 data, secrets, or default branch changes.
- CI/Cloudflare preview status for this commit: pending verification.
