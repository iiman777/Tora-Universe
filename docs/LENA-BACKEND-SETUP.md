# Lena private backend — setup and verification

This is a separate application backend. It must not be pointed at the Tora Worker or Tora D1 database.

## Components

- Frontend: Vite static app in the repository root.
- Authentication: Neon Managed Better Auth, using the @neon/auth browser client.
- API: Cloudflare Worker in lena-worker/.
- Database: a dedicated Neon Postgres project and branch, with lena-worker/migrations/0001_private_lena_data.sql.
- Model: Cloudflare Workers AI, configured by the Worker AI binding.

## Required environment

Frontend build-time variables (.env.local, never commit):
- VITE_NEON_AUTH_URL: Neon Auth base URL for the dedicated Lena branch.
- VITE_LENA_API_URL: deployed Lena Worker base URL.

Worker variables/secrets:
- DATABASE_URL — secret, pooled connection string for the dedicated Lena database.
- NEON_AUTH_JWKS_URL — Neon Auth JWKS URL.
- NEON_AUTH_ISSUER — exact issuer expected in Neon Auth access tokens.
- ALLOWED_ORIGIN — exact frontend origin, no wildcard.

The Worker verifies EdDSA JWTs against the configured JWKS and requires the expected issuer. It derives owner_id only from the verified JWT subject. Client-provided owner/profile IDs are never accepted.

## Local frontend

1. Install Node.js 20 or newer.
2. Run npm install.
3. Copy .env.example to .env.local and fill the two public URLs after the dedicated services are provisioned.
4. Run npm run dev.
5. Run npm run build before publishing.

The API cannot serve private requests until its Neon Auth, database, and origin settings are configured.

## Worker

From lena-worker/:
1. Run npm install.
2. Configure a separate Cloudflare Worker named lena-private-api.
3. Set the required variables/secrets above using Wrangler secrets/vars; never put values in Git.
4. Apply the SQL migration to the dedicated Lena database.
5. Deploy with npm run deploy.
6. Verify /health reports auth and database configuration as present.
7. Test unauthenticated API requests return 401; test one account cannot read another account's conversation or memory.

## Current limitations

- No dedicated Neon project has been provisioned; the existing pulsehome-vlada-demo project is intentionally untouched.
- No Cloudflare Worker deployment has been performed.
- No production origin is configured.
- The initial API supports private conversation listing/creation, chat, and explicit memory create/list/delete. Automatic memory suggestions, editing, and review UX still need implementation.
- The AI binding is expected to use the configured Workers AI model; actual model access and quota have not been verified.
- Email verification and production SMTP settings must be configured and tested before real use.
- Do not enter private family details until authentication and storage isolation have been deployed and tested.
