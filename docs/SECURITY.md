# Kaskazini Intel — Security & Safeguarding

## Role & Access Boundaries
- Admin panel lives at **`/Kaskazini`** (never `/admin`).
- Internal DB role slugs (`individual-agent`, `team-agent`, `super-agent`, `agentTier`) remain immutable; admin UI labels only are clarified.
- Commercial roles (`player-scout`, `player-agent`) are strictly denied full match video-tagging workspaces in `rbacFbac.ts` and limited to read-only Lab visuals.
- **Minor Safeguarding**: Paid commercial tiers (`pro` / `enterprise`) **never** bypass `minorSafeguarding.ts`. Viewing under-18 data requires both `verifiedPro === true` AND `canViewMinorData(user, opts)`.
- **Quiz Safe Play**: Players under 13 cannot create `quiz-players` DB records; unverified 13–17 minors default to `publicLeaderboardOptIn: false` and are excluded from public leaderboards and Elo.

## Headers, Embeds & Crawlers
- Non-embed routes keep `X-Frame-Options: DENY` and `frame-ancestors 'none'` in production.
- `/quiz/embed/:path*` omits `X-Frame-Options` and permits `frame-ancestors *` for partner iframes.
- `robots.ts` blocks aggressive AI/scraper user-agents and disallows internal paths (`/agent/`, `/admin-dashboard/`, `/demo/`, `/data-trove/`).

## Media, URLs & SSRF Hygiene
- Co-brand URLs enforce strict public `https://` validation (blocking `localhost`, `127.0.0.1`, `.local`).
- Co-brand logos accept PNG/JPG/WebP ≤ 1 MB and are loaded strictly from the resolved local `media/` directory (path-containment verified) before base64 encoding.

## Incremental `overrideAccess` Hygiene
Prefer passing `user` + `overrideAccess: false` for new user-initiated flows. When server-side automation requires `overrideAccess: true`, wrap mutations with `runAuditedMutation()` in `src/lib/services/safeAudit.ts`.
