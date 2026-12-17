# Deployment & Database Migrations

## Prerequisites
- PostgreSQL 15+ reachable via `DATABASE_URL`
- Node.js 22+
- Required runtime environment variables configured (see `.env.production.example`)

## Required Production Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (`postgresql://user:password@host:5432/kaskazini`)
- `PAYLOAD_SECRET`: Random 32+ character signing key (`openssl rand -hex 32`)
- `NEXT_PUBLIC_SITE_URL`: Public HTTPS origin (e.g., `https://kaskazini.co.ke`)
- `CRON_SECRET`: Shared bearer token for `/cron/*` and `/api/data-engine/outbox/drain`
- `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: Cloudflare Turnstile keys

## Build & Migrations
`payload.config.ts` sets `push: false`, so schema changes are always applied via explicit migrations:

```bash
# 1. Verify migrations are non-destructive and registered
node scripts/migration-guard.mjs

# 2. Apply pending Postgres migrations
npm run migrate

# 3. Build standalone Next.js output
# Note: set CSP_ENFORCE=true BEFORE running build once report-only console checks pass
npm run build
```

The `Dockerfile` builds with `output: 'standalone'` and executes `payload migrate` before starting `server.js`.
When running in Kubernetes, execute `npm run migrate` inside a pre-deploy init container or release job before rolling out new pods.

## Health & Readiness Probes
- Liveness: `GET /healthz` -> `200 { ok: true }`
- Readiness: `GET /readyz` -> checks production secret, PostgreSQL (`SELECT 1`), and outbox reachability (`200` / `503`)
