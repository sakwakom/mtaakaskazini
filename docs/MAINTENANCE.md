# Kaskazini Intel — Maintenance & Operations

## Database & Migrations
- `push: false` is enforced in `src/payload.config.ts`. Always use explicit, idempotent migrations under `src/migrations/` and register them in `src/migrations/index.ts`.
- Select columns use `varchar` (matching `beforeSchemaInit`). Globals do **not** get columns in `payload_locked_documents_rels`.
- Apply pending migrations locally or in deployment from VS Code with: `npm run migrate`.

## Caching & External APIs
- `livescores/layout.tsx` and `startups/layout.tsx` intentionally avoid `force-dynamic` so page-level ISR works.
- `cron/livescore/route.ts` revalidates `/livescores` and `/match/[id]`; `StartupRaises.ts` revalidates `/startups` and tag `startup-raises`.
- `src/lib/apiFootball.ts` enforces a 10s `AbortSignal.timeout` and updates `livescore_settings` daily quota atomically via conditional SQL when PostgreSQL pool is active.

## Observability & Alerting
- Admin alerts and cooldown settings are managed in `/Kaskazini` → System & Logs → **Observability Settings** (fallback: `ADMIN_ALERT_EMAILS`).
- Commercial scouting permissions are managed in `/Kaskazini` → Data Engine → **Scouting Tier Permissions**.
- Refer to `lessons.md` at repository root for architectural decisions and past fixes.
