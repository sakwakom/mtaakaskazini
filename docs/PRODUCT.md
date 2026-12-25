# Kaskazini Intel — Product Architecture

## Surfaces
- **Editorial & News**: Articles, categories, tags, newsletters, comments, SEO/OpenGraph, RSS.
- **Sports & Livescores**: Match centres, API-Football sync windows (`Africa/Nairobi`), manual lock-score protection, lineups, standings, rugby & football completeness scoring (`src/lib/dataEngine/matchCompleteness.ts`).
- **Startups & Funding Tracker**: Startups, `startup-raises`, instruments (equity/debt/grant), duplicate-tranche guard, QA checks, ISR cache invalidation on `afterChange`.
- **Quiz Arena**:
  - Public non-prize anonymous play + registered profiles (`Kurutu → Stude → Master → Otero`, 16 badges, streaks, KI Points ledger, helpers disabled in competitive modes).
  - **4-Layer Ratings**: Site-Wide Solo Skill Rating (active Day 1), Specific Quiz High Scores (score + speed), Group/League Standings & aggregate Kenya Counties, and 1v1 Arena Elo (rolling 7-day active player gate, auto-settles when both finish).
  - **Safe Play & Safeguarding**: Neutral birth-year gate (`under13`, `13-17`, `18+`), Zero-PII Guest Safe Play for under-13, `publicLeaderboardOptIn: false` by default for minors.
  - **Growth**: Curated Quests, Live Trivia Night, partner embeds (`/quiz/embed/[slug]`).
- **Data Engine & Scouting Studio**:
  - Internal tagging roles preserved in DB: `individual-agent` (`Data Tagging Operator`), `team-agent` (`Club Data Operator`), `super-agent` (`Lead Data Supervisor`).
  - Commercial read-only roles: `player-scout` (`Player Scout`), `player-agent` (`Player Agent`).
  - Dynamic feature toggles via `scouting-tier-permissions` global (`Free`, `Pro`, `Enterprise`), co-branding API with CORS-safe base64 logos, and mandatory KI attribution.

## Legacy Script Policy
Historical one-off migration/backfill scripts previously under `scripts/archive/` have been distilled into `lessons.md` and removed from the working tree (still recoverable in Git history). Never execute ad-hoc scripts in production without reading them first and verifying against `scripts/migration-guard.mjs`.
