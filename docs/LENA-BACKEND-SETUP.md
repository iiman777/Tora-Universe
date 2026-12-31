# Lena private backend — setup and verification

This is a separate application backend. It must not be pointed at the Tora Worker or Tora D1 database.

## Components

- Frontend: Vite static app in the repository root.
- Authentication: dedicated Neon Managed Better Auth project using `@neon/auth`.
- API: Cloudflare Worker in `lena-worker/`.
- Database: dedicated Neon Postgres project `lena-assistant-private`, database `lena`, region `aws-eu-central-1`, PostgreSQL 17.
- Model: Cloudflare Workers AI, configured by the Worker's `AI` binding.

## Provisioned Neon Auth

- Auth base URL: `https://ep-curly-morning-bgeupm7k.neonauth.c-9.eu-central-1.aws.neon.tech/lena/auth`
- JWKS: `https://ep-curly-morning-bgeupm7k.neonauth.c-9.eu-central-1.aws.neon.tech/lena/auth/.well-known/jwks.json`
- Email/password authentication and email verification are enabled.
- Auto sign-in after verification is enabled.
- Before production use, configure a production SMTP provider and trusted frontend origin as appropriate.

## Required environment

Frontend build-time variables (.env.local, never commit):
- `VITE_NEON_AUTH_URL`: already recorded in `.env.example`.
- `VITE_LENA_API_URL`: deployed Lena Worker base URL; currently not set.

Worker configuration in `lena-worker/wrangler.toml`:
- `NEON_AUTH_JWKS_URL` — dedicated Neon Auth JWKS URL.
- `NEON_AUTH_ISSUER` — Neon Auth URL origin (the exact issuer/audience expected in JWTs).
- `ALLOWED_ORIGIN` — exact Pages origin `https://lena-assistant.pages.dev`.
- `DATABASE_URL` — the only secret; provisioned with `wrangler secret put` from GitHub Actions.

The Worker verifies EdDSA JWTs against the configured JWKS and requires the expected issuer. It derives owner_id only from the verified JWT subject. Client-provided owner/profile IDs are never accepted.

## Database

The migration `lena-worker/migrations/0001_private_lena_data.sql` has been applied to the dedicated Neon database. It creates:
- `lena_conversations`
- `lena_messages`
- `lena_memories`
- `lena_rate_limits`

All user-owned records are scoped to the authenticated JWT subject.

## Local frontend

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`; fill `VITE_LENA_API_URL` after Worker deployment.
4. Run `npm run dev`.
5. Run `npm run build` before publishing.

## Worker deployment

Deployment is prepared through `.github/workflows/lena-cloudflare-deploy.yml` and triggers on relevant pushes to `feature/lena-assistant-site`. It safely skips deployment when required repository secrets are absent.
1. Add repository Actions secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `LENA_DATABASE_URL`.
2. The Cloudflare API token needs Account permissions: Workers Scripts Edit, Workers AI Read, and Pages Edit.
3. The workflow installs dependencies, runs Worker tests, uploads `DATABASE_URL` as a Worker secret, deploys `lena-private-api`, builds the Vite site with the resulting Worker URL, creates Pages project `lena-assistant` if missing, and deploys the static site.
4. Neon Auth trusted origin `https://lena-assistant.pages.dev` has already been added.
5. After deployment, verify `/health` reports `authConfigured: true` and `databaseConfigured: true`; test signup + OTP verification + sign-in, and verify cross-account isolation.

## Current limitations

- Neon project, auth, and database migration are provisioned; the Worker is not deployed.
- Cloudflare Pages publication has not been performed.
- No production origin is configured and the frontend API URL is blank.
- The initial API supports private conversation listing/creation, chat, and explicit memory create/list/delete. Automatic memory suggestions, approval, editing, and review UX still need implementation.
- The AI binding is present in Wrangler config, but actual model access and quota have not been verified.
- Email verification, production SMTP, and the final trusted origin must be tested before real use.
- Do not provision Olga's private family profile until her authenticated account exists and the private API is deployed and verified.
- Do not reuse Tora or Leva identity, conversations, memory, Workers, or D1 resources.


## Private invitation access — 2026-12-31

- The public sign-up and password form has been removed from the frontend.
- Private access is granted through a single-use invitation token. The invitation expires after seven days and can be redeemed only once.
- The Worker stores only SHA-256 hashes of invitation and session tokens. The invitation exchange returns a random opaque session token; the browser stores it locally and sends it as a bearer token.
- Each session expires after 30 days. Logout revokes the server-side session.
- The owner identity is assigned by the database invitation record; the browser cannot select or override an owner ID.
- All existing conversation, message, and memory queries continue to scope records to the server-resolved owner ID.
- Additive migration: `lena-worker/migrations/0002_private_link_access.sql`. It was applied to the dedicated Neon `lena` database.
- Neon Auth is no longer used by the frontend or Worker. Its existing project/configuration has not been deleted or otherwise changed.
- Security note: the invitation URL is a bearer credential until its first redemption. Share it privately and do not post it publicly. After redemption, the URL is immediately removed from browser history; the browser retains a 30-day opaque session token. A fresh invitation is required after session expiry or logout.


## Private invite rollout checkpoint — 2026-12-31

- Implemented private, single-use invite redemption in the Lena Worker and removed email/password signup UI.
- Added hashed invite/session tables and server-side owner resolution; no client-supplied owner ID is trusted.
- Added 30-day sessions and server-side logout revocation.
- Applied the additive access-table migration to the dedicated Neon database and inserted one seven-day single-use invitation for the private owner identity.
- Existing Neon Auth project and existing conversation/memory tables were preserved; no rows were deleted.
- CI/deployment still needs to complete before the invitation link can be used against production.
