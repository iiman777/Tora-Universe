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

Worker variables/secrets:
- `DATABASE_URL` — secret, pooled connection string for the dedicated Lena database.
- `NEON_AUTH_JWKS_URL` — the JWKS URL above.
- `NEON_AUTH_ISSUER` — exact issuer expected in Neon Auth access tokens; verify against a real issued token before deployment.
- `ALLOWED_ORIGIN` — exact frontend origin, no wildcard.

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

From `lena-worker/`:
1. Run `npm install`.
2. Configure the separate Cloudflare Worker named `lena-private-api`.
3. Set the required variables/secrets above using Wrangler secrets/vars; never put values in Git.
4. Verify the exact Neon Auth issuer from an issued token.
5. Deploy with `npm run deploy`.
6. Verify `/health` reports auth and database configuration as present.
7. Test unauthenticated API requests return 401; test one account cannot read another account's conversation or memory.

## Current limitations

- Neon project, auth, and database migration are provisioned; the Worker is not deployed.
- Cloudflare Pages publication has not been performed.
- No production origin is configured and the frontend API URL is blank.
- The initial API supports private conversation listing/creation, chat, and explicit memory create/list/delete. Automatic memory suggestions, approval, editing, and review UX still need implementation.
- The AI binding is present in Wrangler config, but actual model access and quota have not been verified.
- Email verification, production SMTP, and the final trusted origin must be tested before real use.
- Do not provision Olga's private family profile until her authenticated account exists and the private API is deployed and verified.
- Do not reuse Tora or Leva identity, conversations, memory, Workers, or D1 resources.
