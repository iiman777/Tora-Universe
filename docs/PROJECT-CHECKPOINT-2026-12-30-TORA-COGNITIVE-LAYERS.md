# Контрольная точка — Tora cognitive layers (2026-12-30)

## Репозиторий и публикация
- Repository: iiman777/Tora-Universe
- Target branch: `feature/tora-universe-night-one`
- `main` не менялась.
- PR #35: https://github.com/iiman777/Tora-Universe/pull/35 — merged squash.
- Merge commit: `73da966dfe638bb0cb8bb94f2afdbc3915f91cd6`.
- Post-merge docs follow-up commit: `8c6d07813723188873af88d2f66ef74a2f0cc433`.
- Existing separate PR #34 (broader Bing RSS experiment) is not part of this merge.

## Реализовано
- Persona: Тора остаётся кошкой Влады; добавлено наследие мышления AI-ученицы, самостоятельность, честность и бережный разговор.
- Hidden canon: роботизированная природа Торы; редкие неясные фрагменты; авторское имя создателя Астер оставлено только в документации и не передаётся runtime prompt.
- Worker: безопасный арифметический парсер без eval/Function; базовые функции и степени; преобразования единиц; °C/°F; описательная статистика.
- Research: специализированные маршруты Wikipedia MediaWiki API и OpenAlex; сохранены общие поисковые источники, новости и Open-Meteo.
- Data: UI-прикрепление CSV/TSV/TXT/Markdown до 8 000 символов; Worker анализирует до 40 строк и 20 столбцов. Вложение передаётся только после явной отправки, маркируется как недоверенные данные и не сохраняется в долговременной памяти.
- Размеры: request body 24 KB; message 5 000 chars; aggregate context 20 000 chars.
- Companion private channel, D1 memory and RPG state are not modified by the feature.

## Проверки
- PR contract workflow run #57: success.
- PR private companion workflow run #120: success.
- PR integrity workflow run #68: success (tests: persona, pages wiring, web search, RPG deep systems, shared progression).
- Post-merge integrity run #68: success.
- GitHub Pages deploy run #109: success.
- Cloudflare Worker deploy run #21: success; D1 migration step and Deploy Worker both success.
- Direct live HTTP smoke test from the assistant's web environment was unavailable (endpoint returned an access/internal error), so do not claim independent live request verification. Deployment success is confirmed by GitHub Actions.

## Ограничения
- PDF/DOCX/XLSX ingestion is intentionally out of scope; Tora's priority is research, reasoning and source evaluation, while document workflows remain with Vlada's own tools.
- OpenAlex returns bibliographic metadata, not guaranteed full text.
- Wikipedia/OpenAlex/Google News availability is external and best-effort.
- No new model, no additional AI inference call, no paid API introduced.
- No live end-to-end conversational test on an actual iPhone/Android device was performed.

## Следующие шаги
1. Smoke-test public Tora chat with arithmetic, Russian unit conversion, a CSV attachment, an encyclopedia query and a scientific-paper query.
2. Verify actual live search results and source links from the deployed Worker.
3. If desired, implement PDF/DOCX/XLSX ingestion with isolated parsing and stricter file-size limits.
4. Extend source triangulation and Russian-language query understanding with contract tests; keep free specialist APIs intent-specific.


## Уточнение направления — интеллект и исследование (2026-12-30)
- Пользователь уточнил, что Торе не требуется становиться файловым обработчиком или заменять устройства/инструменты Влады. Основной приоритет — интернет-ориентация, проверка источников, аналитика и рассуждение.
- Ветка `feat/tora-documents-economics-research` создана от post-PR35 checkpoint; экспериментальные изменения PDF/DOCX/XLSX и несвязанные файлы были отменены в этой ветке.
- Добавлена `docs/TORA-INTELLIGENCE-ROADMAP.md` с пятью этапами и критериями готовности.
- Текущий кодовый этап добавляет OpenAlex + arXiv для научных публикаций, Frankfurter для датированных справочных курсов и World Bank для макроэкономических рядов. Все источники бесплатные, без API-ключей; дополнительных вызовов модели нет.
- Добавлены контрактные тесты на объединение научных источников, частичный отказ одного источника, валютный курс и год статистического наблюдения. Проверки CI ещё не запущены на момент записи; до их завершения ничего не считается готовым к публикации.
