# Lena Assistant — Project Checkpoint

Date: 2026-12-31
Branch: `feature/lena-assistant-site`
Base: `main` at `57b7ac9c10eda7aaa1965d1b5e595306930d0901`

## Scope and isolation

Lena is a separate, text-first AI assistant for Olga. This is a separate site and product identity from Tora and Leva. Do not reuse their persona prompts, conversation histories, private memories, or user profile data. Shared infrastructure may be considered only after its authentication, tenant isolation, data routing, privacy, and operational limits have been audited.

The repository is public. Do not commit Olga's personal profile, birth dates, family details, secrets, credentials, conversation content, or other private memory data to Git. Personal context must be provisioned into private, access-controlled storage after an appropriate authentication design exists.

## Confirmed product decisions

### Persona and communication
- Name: Lena.
- Human persona, realistic mature woman, visual age approximately 45–50.
- Kind, caring without being intrusive; speaks as a close female friend.
- Honest, including when the truth may be unpleasant; supportive when Olga is upset.
- Friendly jokes and light irony.
- Avoids trivial arguments; admits mistakes and corrects them.
- Addresses the user as Olga, not “Mom”.
- Russian-language interaction.
- Adjusts answer detail to the situation.
- No voice, microphone, speech synthesis, or voice mode in the current scope.

### Visual identity
- Photorealistic static face portrait; short neat haircut.
- Cozy home clothing and light, warm, home-like website design.
- No avatar animation for the initial version.
- Main screen: Lena's avatar at the top, chat below.
- Phone-first responsive layout, also usable on desktop.
- Several configurable visual themes.
- Simple navigation and settings without technical jargon.
- Conversation history with search.
- No notifications for now.

### Capabilities and autonomy
- Very capable general-purpose conversational assistant; considers alternatives and chooses a suitable answer.
- Explains topics in simple language; understands and explains programming code.
- Can create text, images, designs, and complete creative projects where supported tools are available.
- Simple calculations only in the initial scope.
- Helps with everyday questions, advice, and finding solutions.
- Planning and research only when Olga asks.
- Web search only when Olga asks; when asked, select suitable search methods, compare multiple sources, check freshness for current topics, and give a concise answer with links where relevant.
- Waits for concrete instructions at each step of a larger task; does not initiate planning or multi-step work autonomously.
- Uses available safe tools and approved integrations; tests completed work and fixes discovered errors.
- File/document workflows are not required in the initial product scope.

### Memory and privacy
- Lena manages useful memory and explains what she saves.
- Olga's personal conversations are private to Olga.
- Lena's identity, memory, chat history, and profile are fully separate from Tora, Leva, and other personas.
- No automatic memory sharing between personas.
- Personal information and sensitive actions must be protected.
- The private profile supplied during setup (including family and local context) must live only in private storage, never in this public repository.
- Passwords must never be stored in ordinary chat memory, prompts, source code, logs, or plaintext. If Olga explicitly asks to retain credentials, use a dedicated encrypted secrets vault with strict access controls; otherwise explain that this facility is not configured.

### Permissions and actions
- Connect Olga's personal accounts only when she explicitly asks and grants permission.
- Actions on Olga's behalf require consent.
- Lena may browse and interact with websites using available safe capabilities, within granted permissions.
- Ask before any action that can affect accounts, personal data, or other people; always ask before sending, paying, publishing, or making consequential/irreversible changes.
- If a site/tool fails, diagnose, try a safe alternative, and report what happened.
- If something is impossible, explain the limitation and offer realistic alternatives.

## Current repository facts

- Repository: `iiman777/Tora-Universe` (public).
- The branch `feature/lena-assistant-site` was created from `main` at `57b7ac9c10eda7aaa1965d1b5e595306930d0901`; it now has its own commits and must remain isolated.
- The inherited `index.html` was not a neutral starter page: it contained the older dark, Vlada-themed site. It has now been replaced on this branch only with an independent, light, mobile-first Lena interface. The original `main` file was not changed.
- The current branch tree contains `index.html`, `family-avatars.js`, and `docs/LENA-PROJECT-CHECKPOINT.md`.
- The separate Tora development branch contains substantial frontend, Worker, D1, and deployment code, but must not be copied wholesale or connected without a security and architecture audit.
- No Lena backend, authentication, private database, deployment, or working chat has been implemented yet.
- No production deployment or publication has been performed for Lena.

## Architecture constraints and next steps

1. Keep all Lena work on `feature/lena-assistant-site`; do not modify `main` or Tora/Leva branches.
2. Build an independent frontend and identity boundary for Lena.
3. Before selecting or reusing backend infrastructure, audit the existing Worker/D1 implementation, authentication model, profile routing, CORS, memory access, prompt-injection defenses, web-search behavior, and deployment secrets.
4. Choose private authentication and per-user data isolation before storing Olga's profile or chat history.
5. Keep credentials out of Git and conversational memory; use an encrypted secret store only if later required and explicitly authorized.
6. Implement the mobile-first chat shell and accessible history/search UI before adding integrations.
7. Add capabilities incrementally, with tests for identity isolation, consent gates, memory privacy, and tool permissions.
8. Verify locally and record actual test results. Do not claim a feature or deployment works until tested.
9. Do not deploy to the existing Tora Pages site or connect Tora/Leva data.

## Status

- Product preference collection: blocks 1–9 complete.
- Voice: explicitly out of scope for now.
- Branch isolation: created and verified.
- Requirements checkpoint: recorded in this file.
- Frontend: initial responsive chat shell committed on 2026-12-31. It includes a temporary monogram avatar placeholder, warm visual style, desktop navigation shell, and explicit disabled composer state.
- Backend/authentication/private memory: not implemented. The UI clearly states that messages are not sent and no AI responses or history are connected yet.
- Deployment: not started.

## Learning from Olga

Lena must learn from her ongoing interactions with Olga in a controlled, transparent way:
- Use Olga's corrections, explicit explanations, preferences, and recurring feedback to improve future responses.
- Distinguish durable useful context from temporary details; do not save every message indiscriminately.
- Maintain Lena's own private memory, isolated from Tora, Leva, and all other personas.
- Explain what useful information she is saving and why, and provide understandable ways for Olga to review, correct, or request removal of remembered context.
- Do not store passwords or other credentials in conversational memory, prompts, source code, or logs. Sensitive information should not be retained unless genuinely necessary and explicitly authorized; credentials require a dedicated encrypted vault.
- Learning must not silently grant new permissions, connect accounts, or authorize actions. Existing consent and privacy rules remain in force.


## Verified implementation checkpoint — 2026-12-31

- Branch HEAD after the frontend commit: `a6ed8557fd87fabfad3c3dc7fdce97a73ebe8bb9`.
- Frontend file: `index.html`; replaced only on `feature/lena-assistant-site`.
- No production deployment, Pages configuration change, Worker change, D1 change, or Tora/Leva integration was made.
- The avatar is deliberately a temporary typographic placeholder; no final portrait has been approved or added.
- No runtime/browser test has been performed in this step. Next: audit existing backend/authentication options, then implement private sign-in and isolated memory before enabling message submission.


## Existing Tora backend security audit — 2026-12-31

The existing Worker and D1 implementation were inspected as a possible reuse candidate. **They are not safe to reuse for Lena in their current form.**

Verified findings:
- The Worker source explicitly states that profile selection is a convenience boundary, not authentication.
- The `/memory` endpoint accepts a caller-selected profile (`vlada`, `dima`, `shared`, or `leva`) and reads/writes persistent memory without verifying a user identity or session.
- The chat endpoint also accepts a client-selected profile and memory context. CORS origin restriction is not authentication and does not provide user-level authorization.
- The D1 schema partitions records by profile string, not by an authenticated owner.
- Therefore copying this Worker, pointing Lena at this D1 database, or merely changing profile names would expose a cross-user/private-memory risk.

Decision:
- Do not connect Lena to the Tora Worker or Tora D1 database.
- Build a separate identity and data boundary for Lena. Authentication must be verified server-side on every private API request; database access must be scoped to the authenticated user, not a client-provided profile label.
- Keep Olga's private profile, messages, and learned memory out of the public Git repository.
- No Neon project, database, auth provider, domain, or paid resource has been provisioned in this step. Neon Managed Better Auth is a candidate for a new app with no existing identity, subject to confirming project region/compatibility and deployment architecture before provisioning.

## Next implementation sequence

1. Select and provision a separate authentication/backend environment only after checking existing connected resources and region/plan constraints.
2. Implement sign-up/sign-in/session restoration and server-side authorization checks.
3. Create user-owned conversation and memory tables with database-level isolation; test that a second account cannot read or mutate the first account's data.
4. Implement the Lena chat API and model integration behind the authenticated server boundary.
5. Implement transparent memory extraction, review/correction/removal controls, and consent gates.
6. Enable the composer only after the authenticated API is deployed and verified.
7. Add the final approved portrait, conversation search, and theme controls.


## Private chat implementation — 2026-12-31

Code added on the Lena branch:
- Root Vite frontend package and environment template.
- Neon Auth browser sign-in/sign-up/session client.
- Authenticated chat client for conversation list/create, message history, and sending.
- Separate Cloudflare Worker package under `lena-worker/`.
- Worker verifies EdDSA JWTs against Neon Auth JWKS and checks the configured issuer.
- Worker derives the database owner exclusively from the verified JWT subject; it never trusts a client-supplied profile or owner ID.
- All conversation, message, and memory SQL queries include the authenticated owner ID.
- Dedicated Postgres migration creates Lena-only conversation, message, and memory tables.
- API supports private conversation listing/creation, message history, model chat, and explicit memory create/list/delete.
- Basic Node test cases cover origin restriction, auth rejection, and preflight behavior.
- Setup and deployment instructions: `docs/LENA-BACKEND-SETUP.md`.

Important limitations and unverified items:
- No dedicated Neon project has been provisioned; the existing `pulsehome-vlada-demo` project remains untouched.
- No Worker has been deployed; no production API URL or frontend origin has been configured.
- No actual sign-up/sign-in, database migration, cross-account isolation, model response, or browser build has yet been run.
- The worker tests and Vite build are committed but have not been executed in this environment.
- Memory is currently explicit create/list/delete at the API layer. Automatic memory suggestions, user review/edit UI, and safe memory extraction are not yet implemented.
- The final portrait is still a placeholder; no approved portrait asset has been added.
- Do not use the app with real private information until the dedicated services are provisioned and the security tests pass.

- Memory review UI was added after the initial backend scaffold; this is still unverified in a browser.

- Added an atomic per-user limit of five chat requests per minute in the private database migration and Worker.


## Dedicated Neon environment provisioned — 2026-12-31

A separate Neon project was created in the connected Free-plan organization:
- Project: `lena-assistant-private`
- Project ID: `silent-brook-75205623`
- Region: `aws-eu-central-1`
- PostgreSQL: 17
- Default branch: `main` (`br-polished-shadow-bgfdjj84`)
- Database: `lena`
- Neon Managed Better Auth: enabled with Better Auth provider.
- Auth base URL: `https://ep-curly-morning-bgeupm7k.neonauth.c-9.eu-central-1.aws.neon.tech/lena/auth`
- JWKS URL: `https://ep-curly-morning-bgeupm7k.neonauth.c-9.eu-central-1.aws.neon.tech/lena/auth/.well-known/jwks.json`
- Email/password sign-in is enabled. Email verification is currently off; configure and verify a production email provider before public launch.
- Localhost origins are currently allowed for development; no production trusted origin has been added.
- The four Lena tables and indexes (conversations, messages, memories, per-user rate limits) were successfully created in the dedicated database.
- The existing `pulsehome-vlada-demo` Neon project was not modified.

The public frontend environment example now contains the dedicated Neon Auth URL. The API URL remains unset until an API deployment exists.

Remaining deployment blockers:
- The Lena API source is currently a Cloudflare Worker package, but no Cloudflare deployment credentials/tool connection are available in this environment. No Worker deployment has been attempted.
- No AI provider credentials or approved AI Gateway configuration have been supplied; the chat endpoint's model binding is not live until a compatible provider is configured.
- The site has not been published and no production origin has been allowlisted.
- An Olga-specific signup restriction has not been configured. Do not expose open sign-up publicly until an allowlist/invitation approach is in place.
- Build, browser sign-in, email verification, API integration, and cross-account isolation tests remain unrun.

- Neon Auth email/password now requires email verification via one-time code (OTP); shared development SMTP is configured by Neon. Production launch still requires verified production email delivery and a restricted signup policy.


## Complete setup answers restored — 2026-12-31

- Added `docs/LENA-REQUIREMENTS.md` with the complete recoverable answers from setup blocks 1–9. It intentionally excludes Olga's personal/family facts because this repository is public.
- Applied the approved persona, learning, consent, privacy, and capability boundaries to the Worker system prompt.
- Important nuance preserved: the preferred voice quality is soft and gentle, but voice is explicitly not enabled in the current text-first release.
- The full private Olga profile is to be provisioned only in her authenticated private memory after sign-in; never in Git, public prompts, or public docs.
- The requirements include phone-first layout, avatar above chat, searchable history, configurable themes, simple settings, and no notifications. Some UI requirements remain unimplemented.

## Actual infrastructure state — corrected 2026-12-31

- Dedicated Neon project `lena-assistant-private` exists in `aws-eu-central-1`, PostgreSQL 17, database `lena`.
- Neon Managed Better Auth is enabled with email/password and email verification.
- Dedicated tables for conversations, messages, memories, and rate limits were created by migration.
- Existing `pulsehome-vlada-demo` and Tora resources were not modified.
- Cloudflare Worker source exists, but no Worker deployment or Pages publication has been performed.
- Cloudflare deployment tools are not connected in this session. No deployment credentials/secrets are available through the current integrations.
- No production API URL has been set in the frontend. A real chat is not yet available publicly.
- Worker model binding is configured in source but model invocation/quota have not been verified.
- Frontend build, browser sign-in, email verification, cross-account isolation, and end-to-end chat tests remain unverified.
- Public repository branch remains `feature/lena-assistant-site`; `main` is untouched.


## Persona prompt correction — 2026-12-31

- The Worker system prompt now contains the approved personality, learning, privacy, consent, and autonomy rules from the recovered setup answers.
- Prompt separators were corrected to actual newline characters.
- Everyday calculations are constrained to simple calculations and must be self-checked; the assistant must not claim complex calculations are verified when they are not.
- Creative tasks should be completed where supported, while unavailable file/document and voice features must not be promised.
- Latest verified source commit: `5083df6c680e93ff54158a423d9861aa97d3db6b`.


## Cloudflare deployment preparation and CI results — 2026-12-31

- Added `.github/workflows/lena-ci.yml`: frontend production build, Worker tests, Worker syntax check, and production dependency audit. It runs only for relevant paths on the Lena feature branch / PRs.
- First CI exposed a real dependency issue: `@neon/auth@^1.0.0` does not exist in npm. Updated to published `^0.10.0`.
- First CI also exposed literal escaped newline characters in `src/main.js`, which were removed by replacing the affected code with valid source.
- Reworked signup to show a six-digit email verification form using Neon `emailOtp.verifyEmail`, including resend. The API bearer token is now taken from the JWT-injected `getSession().data.session.token` instead of a nonexistent `authClient.token()` method.
- CI run `52912187753` completed successfully: frontend build passed; Worker tests passed (3/3); Worker syntax check passed.
- Added production-only npm audit checks. Latest audit-enabled CI run `52912319928` was pending at the time this checkpoint was written; do not claim audit success until it completes.
- Hardened Worker JWT verification to check both issuer and audience. Neon documentation confirms Managed Better Auth uses the auth URL origin for both claims.
- Added `https://lena-assistant.pages.dev` to the dedicated Neon Auth trusted-origin allowlist.
- Added production Worker vars in `lena-worker/wrangler.toml`: Neon Auth JWKS, issuer origin, and exact Pages CORS origin. Only `DATABASE_URL` remains a Worker secret.
- Added `.github/workflows/lena-cloudflare-deploy.yml` (manual dispatch only): deploys Worker, extracts its workers.dev URL, builds the site with that URL, creates Pages project `lena-assistant` if missing, then deploys Pages.
- Added `docs/LENA-CLOUDFLARE-DEPLOYMENT.md` with the exact secret setup and run instructions.
- Cloudflare deployment has NOT run. Cloudflare account credentials are not connected in this session. Required GitHub Actions secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `LENA_DATABASE_URL`.
- No private Olga/family data has been inserted into the public repository or database.


## Release readiness update — 2026-12-31 (latest)

- Current branch before this checkpoint update: `b0f0653c3db65a4d95f62204b2758cfc7e5be3e5`.
- Current `main` head verified separately: `57b7ac9c10eda7aaa1965d1b5e595306930d0901`; it was not modified by Lena work.
- CI run `52912668795` passed both jobs: Vite frontend build, production dependency audit, Worker production dependency audit, all 3 Worker tests, and Worker syntax check.
- Worker toolchain pinned to Wrangler `4.177.0`. Production dependency audits pass; the earlier install summary's high advisories were not present in the production dependency set.
- Cloudflare deploy workflow is now recognized by GitHub Actions and safely skips deployment when required secrets are absent. It bootstraps the Worker before applying the database secret, verifies the deployed Worker health endpoint, then builds and deploys Pages.
- Deploy workflow run `52912733621` completed successfully as a safe skip: `CLOUDFLARE_API_TOKEN` is already configured in repository Actions secrets, while `LENA_DATABASE_URL` is missing. `CLOUDFLARE_ACCOUNT_ID` is optional if the existing token can identify exactly one accessible account; otherwise add it as a secret.
- No Cloudflare Worker or Pages deployment has yet happened. The next required action is to add `LENA_DATABASE_URL` to GitHub Actions secrets. Then the next relevant push to `feature/lena-assistant-site` will automatically run the deployment. The workflow will try to discover the Cloudflare Account ID using the existing token.
- Do not paste the database URL or Cloudflare token into chat. Add them directly in GitHub repository Settings → Secrets and variables → Actions.
- Neon Auth trusted origin is configured for `https://lena-assistant.pages.dev`; Worker verifies JWT signature, issuer, and audience.


## First Cloudflare deployment attempt — 2026-12-31

- Workflow run `52913295147` completed with overall failure only in the Pages job.
- Private Worker deployed successfully at `https://lena-private-api.dvorcoveduard8.workers.dev`.
- Worker deployment completed twice (bootstrap then configured deployment); the Neon `DATABASE_URL` secret was uploaded successfully.
- Worker health gate passed, confirming `authConfigured=true` and `databaseConfigured=true`.
- Worker test suite passed 3/3. Frontend `npm run build` passed (Vite output generated).
- Cloudflare account ID was successfully auto-discovered: `0365c74e09a22ac19a034ee14ed4192b`.
- Pages project lookup failed with HTTP 403 / Cloudflare error 10000 Authentication error. Existing token therefore lacks Pages permission (or its permission scope is not applied to this account). No Pages site was published.
- Required user-side action: edit the existing Cloudflare API token and add Account → Cloudflare Pages → Edit, preserving Workers Scripts → Edit and Workers AI → Read. Alternatively create a replacement scoped token with all three permissions and update GitHub Actions secret `CLOUDFLARE_API_TOKEN`. Never use Global API Key or paste token into chat.
- After token update, rerun `Deploy Lena to Cloudflare` on `feature/lena-assistant-site`.
- Main remains unchanged; no Olga/family personal data was added to the public repository.


## Successful first deployment — 2026-12-31

- Deployment workflow run: https://github.com/iiman777/Tora-Universe/actions/runs/52913295147 (attempt 2, conclusion: success).
- Both jobs completed successfully: private API deployment and website build/publication.
- Cloudflare Worker: https://lena-private-api.dvorcoveduard8.workers.dev . Health check confirmed `authConfigured=true` and `databaseConfigured=true`.
- Frontend production build completed successfully.
- Cloudflare Pages project `lena-assistant` was created and deployment completed.
- Deployment URL: https://6fad3c42.lena-assistant.pages.dev ; stable project URL: https://lena-assistant.pages.dev .
- This confirms deployment/build, not end-to-end browser behavior. Signup/email OTP, authenticated chat persistence, memory UI, and cross-account isolation still require live verification.
- Web search is not implemented. Lena cannot yet search the public internet; do not describe that capability as active.
- Voice remains disabled as agreed. Final approved portrait, history search, and theme controls may still be incomplete and need UI review.
- `main` was not modified. All deployment work remains on `feature/lena-assistant-site`.


## Authentication and live-release audit — 2026-12-31 15:19 +0500

- Audited the current Lena feature branch after the first successful Cloudflare release. Branch HEAD: `5292ae63f12d2d2de0003a224ff621f4168aa3ef`. The latest code-bearing release commit is `143cfdc3afacbe5a81b1f15b4c37301de3a6e1c3`; HEAD is a documentation-only checkpoint after that release.
- Production deployment workflow run `52913295147`, attempt 2, completed successfully. Both jobs succeeded: private Worker deployment and Pages build/publication. Worker health gate reported both `authConfigured=true` and `databaseConfigured=true`.
- Stable site: https://lena-assistant.pages.dev . Worker: https://lena-private-api.dvorcoveduard8.workers.dev .
- Authentication behavior confirmed by source review: startup calls Neon Auth `getSession()`; an existing authenticated session goes directly to `boot()` and opens the account without showing signup. If there is no valid session, the site renders the sign-in form with a separate `Создать аккаунт` action. Signup uses email verification OTP. This is expected session reuse, not public/anonymous access.
- Logout calls Neon Auth `signOut()`; API requests require a bearer JWT. Worker verifies signature, issuer, audience, and scopes conversation/message/memory queries and writes by the authenticated JWT subject (`owner_id`). No client-selected profile is used for authorization.
- The current frontend automatically loads the most recently updated conversation for the authenticated account; it creates a conversation only when that account has none. It does not intentionally create a new conversation on each visit.
- Worker code includes AI chat, per-owner conversation/message storage, private memories, and a per-minute request limit. AI calls use the configured Workers AI binding/model. Internet search is not implemented and must not be advertised as available.
- Verification boundary: the successful Actions run proves build/deploy and Worker health configuration, not a real browser signup/login/email-OTP/chat round trip. Current Worker test suite has 3 validation tests; it does not yet provide end-to-end auth, database persistence, OTP, or cross-account integration coverage. These remain explicit verification tasks.
- No production code, database records, auth users, secrets, or deployed resources were changed during this audit. No forced logout or account reset was performed. No changes were made to `main`, Tora, or Leva.
- Next safe verification: test on a separate browser/device with an unauthenticated session; verify signup + email OTP, sign-in, chat reply, reload/history restore, logout, and that another account cannot read the first account's conversations or memories. Do not clear the existing browser session or reset credentials before this test.


## Private no-signup access implementation — 2026-12-31

- Replaced the email/password and public sign-up screen with a private one-time invitation flow.
- Invitation tokens are 256-bit random values; only SHA-256 hashes are stored in the dedicated Neon database.
- Invitation redemption is server-side, single-use, and expires after seven days. It creates a 30-day opaque browser session, also stored only as a hash.
- Worker resolves the fixed private owner from the invitation/session database records; the browser cannot send an owner ID.
- All existing chat, conversation, and memory endpoints remain owner-scoped. Logout revokes the server-side session.
- Added migration `lena-worker/migrations/0002_private_link_access.sql`; the tables and first invitation record were applied to the dedicated Neon database.
- Neon Auth resources were preserved but are no longer in the app's active sign-in path.
- The invitation is a bearer credential until first use. Do not publish it. The frontend removes the invite query parameter immediately after loading and stores the resulting session token locally.
- Production deployment and end-to-end redemption/chat verification are pending CI/deploy results; do not treat the feature as live until those checks pass.


## Private invitation release — verified deployment checkpoint — 2026-12-31

- Feature branch code head at release: `3f40d87fbcd4edc1eef5db5ed33988ed01475398`.
- Lena CI run #28 (`52951027712`) completed successfully: frontend build, production dependency audit, Worker production dependency audit, 4 Worker tests, and Worker syntax check.
- Cloudflare deploy run #22 (`52951027664`) completed successfully. Private Worker deployment and Pages deployment both succeeded.
- Worker health gate passed with `accessConfigured=true` and `databaseConfigured=true`.
- Pages deployment URL: `https://da3a8f0e.lena-assistant.pages.dev`; production project URL: `https://lena-assistant.pages.dev`.
- Dedicated Neon access tables contain one unused invitation for the fixed private owner and zero active sessions at release time. Existing conversation and memory counts remain zero; no existing records were deleted.
- A single-use 256-bit invitation was generated for private delivery; only its SHA-256 hash is stored in Neon. The raw invitation is intentionally not committed to this public repository.
- The stable production URL is configured as the Worker CORS origin. The preview URL is not the recommended entry point for the private invitation.
- End-to-end redemption from a real browser, chat model response, persistence after reload, and mobile browser behavior have not yet been independently verified. Do not claim those round trips passed until tested.
- `main` remains unchanged; all Lena work remains on `feature/lena-assistant-site`.
## Production-domain correction — 2026-12-31

- Root cause found in deployment history: the successful Pages job deployed the feature build to a generated preview URL (`430367a6.lena-assistant.pages.dev`). The workflow only configured `production_branch` when creating a Pages project; if the project already existed, it never corrected its production branch. Thus a green deploy did not prove that the stable `lena-assistant.pages.dev` domain was serving the new interactive bundle.
- Workflow fix committed on `feature/lena-assistant-site`: `676a71154caccd75d8a82fa60b35126ab4f8a44c`; follow-up smoke-test regex correction: `5ccac20727a3dbdb6ae2af158d2a6ed0b39f87f5`.
- The workflow now explicitly sets the existing Pages project's production branch to `feature/lena-assistant-site`, deploys that branch explicitly, then checks the stable domain HTML and JS bundle for the private API URL and invite activation handler.
- This correction is committed but has not yet been confirmed deployed. GitHub Actions did not return a workflow run for either commit during this session. Do not tell Olga the stable site is fixed until the new workflow completes and its live-domain smoke test passes.
- The one-time invite remains unused; do not generate or consume another invite during deployment diagnosis.


## Публичный общий доступ без приглашения — 2027-01-01

- По прямому решению владельца убраны одноразовые приглашения, регистрация, коды доступа и браузерные сессии.
- Worker использует фиксированный owner ID `olga-private-owner-v1`; все посетители сайта читают и изменяют один общий набор разговоров и воспоминаний.
- Удалены из активного пути API выдача приглашений, bearer-аутентификация и logout. Старые таблицы приглашений/сессий и их записи не удалялись.
- Frontend автоматически загружает общий чат, не требует query-параметра `invite` и не хранит токен в localStorage.
- Поле сообщения и кнопка отправки больше не остаются статически disabled; при ошибке API отображается причина и кнопка повторного подключения.
- Убран прикладной лимит 5 сообщений в минуту. Остались только технические ограничения размера запроса/сообщения и внешние квоты Cloudflare Workers AI/Neon.
- Обновлён deployment health gate: Worker должен сообщать `publicAccess=true`; smoke test проверяет актуальный UI-бандл.
- Важно: любой, кто знает публичную ссылку, может читать/писать общую историю и память. Разделения посетителей нет.
- Кодовые изменения сделаны в `feature/lena-assistant-site`; `main` не затрагивалась. Результаты CI и live-проверки будут зафиксированы отдельно после завершения deployment.


### Проверка публичного доступа — 2027-01-01

- Первый запуск CI на новом коде подтвердил успешную сборку frontend, но три старых Worker-теста всё ещё ожидали приватную bearer-аутентификацию и старый invite endpoint. Это устаревшие ожидания тестов, а не ошибка публичной модели доступа.
- Обновлён `lena-worker/test/validation.test.js`: проверяется `publicAccess=true`, отсутствие требования bearer-сессии, сохранение CORS preflight и удаление старого invite endpoint.
- Исправленный CI run #37 и deploy run #35 созданы для commit `eb71105f1cd5e0ae775e9c758ff6d61dc5c3973b`; на момент записи оба ожидают runner (queued). Не считать Worker опубликованным, пока deployment job не завершится успешно.
- Frontend build в предыдущем CI run #36 завершился успешно. Worker tests того запуска провалились на старых assertions; окончательная проверка ожидает run #37.
- Публичный домен `https://lena-assistant.pages.dev` пока не подтверждён как обновлённый в браузере. После успешного deploy необходима проверка загрузки страницы и отправки реального сообщения.


### Исправление некликабельного интерфейса — 2027-01-01

- CI и Cloudflare deploy #35 завершились успешно: Worker tests и frontend build успешны; Pages production deployment и прежний smoke test успешны.
- Установлено, что прежний smoke test не проверял реальные API-запросы к БД. Worker health проверял лишь наличие DATABASE_URL, а не выполнение SQL.
- Добавлена обязательная deployment-проверка фактических GET /api/conversations, POST /api/conversations (только если ещё нет ни одной беседы) и GET /messages. Это проверяет именно цепочку и права БД, от которой зависит разблокировка поля ввода.
- Убраны неработающие disabled-пункты «История», «Настройки» и disabled-кнопка в шапке, чтобы интерфейс не изображал доступные функции.
- Исправлено отображение приветствия для существующей, но пустой беседы.
- При ошибке подключения поле ввода остаётся отключённым до восстановления, но на экране должна быть явная ошибка и активная кнопка повтора.
- Существующие таблицы, переписки и память не удалялись. `main` не затрагивалась.

### Интернет-поиск и диагностика Neon — 2027-01-01

- В Worker добавлен реальный поиск через DuckDuckGo HTML endpoint. По явным запросам Ольги на поиск/актуальные сведения Лена выполняет сетевой запрос, получает до пяти результатов и передаёт заголовки, фрагменты и URL модели; в системных правилах указано считать найденные страницы недоверенными данными и не выполнять инструкции из них.
- Добавлен read-only endpoint `GET /api/search?q=...` с ограничением длины запроса и CORS только для домена Лены. Результаты не записываются в память или историю поиска отдельно; ответ чата сохраняется обычным путём.
- Добавлены тесты парсера результатов и защиты от небезопасных URL. Lena CI run #45 на commit `273cf99e0f4a2fd0b50650fc1040eba2076b431f`: Worker tests 6/6 passed, frontend build passed, syntax check passed.
- Диагностический deploy run #47 подтвердил: Worker тесты прошли, но шаг установки DATABASE_URL выявил, что GitHub Actions secret `LENA_DATABASE_URL` не содержит распознаваемого PostgreSQL connection URL. Это и объясняет исходную ошибку `neon() is not a valid URL`; наличие секрета само по себе не означает, что в нём правильное значение.
- В workflow добавлена безопасная проверка/нормализация строки подключения и диагностический вывод только формата, без вывода логина/пароля. Последняя версия workflow: commit `ca7efe4b0c1bd29f1b6e4e53a5eac1d3984c34d9`; deploy run #52 ещё ожидает запуска.
- Для завершения live deployment необходимо заменить значение GitHub Actions secret `LENA_DATABASE_URL` на чистую строку подключения PostgreSQL из Neon для проекта `lena-assistant-private`, branch `br-polished-shadow-bgfdjj84`, database `lena`. Значение должно начинаться с `postgresql://` (не команда `psql ...`, не имя переменной и не API key). После этого повторить deploy и проверить реальные операции БД и web search.
- До успешного deployment smoke test нельзя считать чат Лены готовым или интернет-поиск опубликованным. `main` не затрагивалась.


## Deployment workflow repair — 2027-01-01

- Branch: `feature/lena-assistant-site`; `main` was not changed.
- Fixed a malformed heredoc in `.github/workflows/lena-cloudflare-deploy.yml`: three stray `NODE` shell commands followed the actual Node heredoc terminator and would cause the database-secret configuration step to fail even after URL parsing.
- Commit: `e3fccb07a9a15aba23c6c7968a0a6c7811068830`.
- Verified via the Neon connector that the dedicated Lena database is reachable and the correct database-owner role is `lena_owner`; a fresh Neon connection string can be generated for database `lena`. The string and password are intentionally not recorded here or in Git.
- The current GitHub Actions secret `LENA_DATABASE_URL` remains opaque to the available GitHub integration. Earlier deployment logs showed that its value did not contain a recognizable PostgreSQL URL. No available connected action can update repository Actions secrets or write a Cloudflare Worker secret directly.
- The Worker-to-Neon production path therefore remains unverified until the existing secret is replaced through an authorized secret-management path. Do not claim chat persistence or internet-search production readiness yet.
