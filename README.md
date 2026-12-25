# Kaskazini Intel

Sports data and startup/tech insights for Kenya. Tagline: THE TRUE NORTH FOR INSIGHTS.

Stack: Next.js 15, Payload 3 (admin at `/Kaskazini`), Postgres on Supabase, Tailwind v4.

## Run locally

1. `npm install`
2. Create `.env` with the database URL, `PAYLOAD_SECRET` and `CRON_SECRET` (ask the project owner; never commit it).
3. `npm run dev`, then open http://localhost:3000

## Database changes

`push` is off, so schema changes go through migrations only:
`npx payload migrate:create name`, review the `up` SQL for `DROP`/`DELETE`/`TRUNCATE`, then `npx payload migrate` and `npm run generate:types`. Back up first. Never run `migrate:down`, `refresh` or `fresh`.

## Scheduled jobs

Routes under `/cron/*` need the header `Authorization: Bearer <CRON_SECRET>`.
Notifications run at `/cron/notifications/api`.

## Notes

- See `PROJECT_NOTES.md` for working rules, data rules and open tasks.
- See `lessons.md` for engineering decisions, gotchas and archived operational script lessons.
- See `docs/` for architecture, design, security and maintenance notes.