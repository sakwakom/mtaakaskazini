# 🏆 Kaskazini Data Engine: Master Architecture & Implementation Guide

## 1. The Core Philosophy & Ecosystem
The platform is a decentralized, crowdsourced data collection engine. The barrier to entry is zero. **Any user can create an account, create a fixture, and collect data immediately.** The Admin does not gatekeep data entry; they curate the data.

*   **Frictionless Onboarding**: Users can instantly become data collectors. No waiting for verification just to start recording.
*   **The Global vs. Shadow Architecture**: 
    *   **Global Layer** (`Matches`, `Competitions`): The source of truth for the public site. Only approved data lives here.
    *   **Shadow Layer** (`AgentMatches`, `AgentCompetitions`): Where users collect data. This data is strictly private to the user who created it and the Admin.
*   **Admin as Curator**: Admins review Shadow data. If they click "Approve", the data is promoted to the Global layer, instantly updating the public livescores.

## 2. The Role Hierarchy
Payload's `Users` collection will use a `hasMany` array for roles, allowing a user to be a `reader`, `author`, and `team-agent` simultaneously.

*   **Team Agent (Default for new collectors)**: Can create private fixtures, collect data, and manage events.
*   **Super Agent**: Any user who creates a Tournament or a Club Account. They can verify/invite other Team Agents to collect data for their specific tournament or team.
*   **Admin**: Sees all Shadow and Global data. Approves data for public consumption.
*   **Author/Editor**: Can write and publish articles to the site.

---

## 3. The Event Engine & Data Dictionary
The data collection engine is built as a Progressive Web App (PWA). It handles both **Football** and **Rugby**, utilizing strict definitions extracted from the Tisini Metrics Manual.

### A. Football Metrics (The Dictionary)
Data entry is broken down into **Events** and **Sub-Events**.
*   **Goals**: Open play, Set-piece (Corner, Freekick, Throw-in, Penalty).
*   **Shots**: In-box, Out-box (Outcomes: On Target, Off Target, Blocked).
*   **Crosses**: Cross Left, Cross Right (Complete, Incomplete, Blocked).
*   **Goalkeeping**: 
    *   *Claims*: Catch, Punch, Miss, Drop.
    *   *Goal Kicks*: Short/Long, Complete/Incomplete.
    *   *Throw-outs / Kick-outs*: Complete, Incomplete.
    *   *Run-outs*: Successful, Unsuccessful.
*   **Distribution**: Progressive Passes, Key Passes, Assists, Ball Won/Lost.
*   **Defense**: Tackle (Won/Lost), Interception (Own/Opp Half), Clearance, Aerial Duel (Won/Lost), Blocks.
*   **Other**: Box Touch, Box Carry, Foul (Won/Committed), Cards, Offsides, Corners.

### B. Rugby Metrics
*   **Scoring**: Try, Conversion, Penalty Goal, Drop Goal.
*   **Play**: Lineout (Won/Lost), Scrum (Won/Lost), Turnover Won, Handling Error, Tackle (Completed/Missed).
*   **Discipline**: Penalty Conceded, Yellow Card, Red Card.

---

## 4. Data Assurance & Reconciliation (The "Hash & Salt" of Events)

Because multiple agents can collect data for the same match (e.g., one for the Home team, one for the Away team), we enforce **Strict Event Dependencies**.

### The Dual-Entry Workflow
1.  **Agent A (Home Team)** taps a player and records a **Shot on Target**.
2.  The system marks this event as `pending_outcome`.
3.  **Agent B (Away Team)** receives a live prompt on their device: *"Opponent recorded a Shot on Target. Record Goalkeeper action."*
4.  Agent B taps their Goalkeeper to record a **Save** (or Goal).
5.  The system links the two events using a `linkedEventId`, marking both as `resolved`.

### Single-Team Mode
If only one agent is collecting data, the UI forces them to record both sides of an action. They tap "Shot on Target", and the UI immediately prompts: *"Who saved it?"* They must select the opposing Goalkeeper before the event can be saved.

### The Five Ledger Rules (Database Integrity)
1.  **Append-Only**: Events are never edited or deleted. To correct a mistake, an agent adds a "Revoke" or "Correction" event.
2.  **Monotonic IDs**: Every event is assigned a UUIDv7 (time-ordered) to prevent duplication during offline syncs.
3.  **Balanced**: The match score is *derived* from the events (e.g., counting 'Goal' events), not typed manually.
4.  **Exact**: Timestamps (minutes) cannot regress.
5.  **Audit**: Every event logs the `userId` and a strict timestamp.

---

## 5. The PWA & UI/UX (Applying the 20 Guidelines)
The Agent dashboard is a mobile-first PWA designed for high-speed, accurate input in a stadium environment.

*   **Visual Pitch**: Instead of dropdowns, agents see a visual football/rugby pitch with both teams mapped out. They tap the player to trigger the event modal.
*   **Massive Touch Targets**: Event buttons (Goal, Card, Sub) are large, thumb-friendly, and color-coded.
*   **Clean Modals**: Modals are stripped of noise. E.g., Tapping "Shot" opens a clean modal with 3 options: `Complete`, `Incomplete`, `Blocked`.
*   **Offline-First Architecture**:
    *   **Cache First**: The PWA downloads the match details and player rosters to IndexedDB before the match.
    *   **Background Sync**: If the stadium has no internet, events are queued in IndexedDB. A Service Worker pushes them to Payload when connectivity is restored.
    *   **Stale-While-Revalidate**: The public livescore pages use Next.js caching to serve data instantly while fetching updates in the background.

---

## 6. Reporting & Analytics
Data collected by agents is visualized in two ways:

### A. The PDF Match Report (Tisini Style)
Using Puppeteer, we generate a headless HTML page that recreates the Tisini PDF format.
*   **Page 1**: Team Totals (Pass Accuracy, Shots on Target), Time-series charts (Shots/Chances 1-15, 16-30...), and a detailed Player Ratings table.
*   **Page 2**: Defensive Action charts and individual player metrics (Tackles, Interceptions, Clearances).

### B. Frontend Charts & CSV Exports
*   **Charts**: The `matchStats` are exposed via Recharts on the public site (Possession Donuts, Shot accuracy bars).
*   **CSV**: Admins and Super Agents can export the raw event ledger for deep analysis.

---

## 7. Backend & DevOps Architecture (Enterprise Scale)
To handle global usage, high match-day concurrency, and absolute data integrity, the backend is built on the following principles:

*   **API Gateways & Reverse Proxies**: Nginx or Traefik sit in front of the app to handle SSL, routing, and **Rate Limiting** (preventing spam).
*   **Message Queues (BullMQ / Redis)**: When an agent syncs 50 offline events, the API responds `200 OK` immediately and pushes the payload to a queue. A background worker processes the events into Postgres, preventing database locks.
*   **Distributed Transactions (Saga Pattern)**: When an Admin approves a Match, a Saga process updates the Match, the Team Standings, and the Player Stats. If one step fails, compensating rollbacks are triggered.
*   **Idempotency**: The API checks the UUIDv7 of incoming events. If a background sync sends the same goal twice, the second request is ignored.
*   **Circuit Breakers & Exponential Backoff**: The PWA handles network drops gracefully. If the server is down, it retries at 2s, 4s, 8s, etc.
*   **Docker & Kubernetes (K8s)**: The Payload API and Postgres database are containerized. K8s handles load balancing and auto-scaling during heavy traffic (e.g., 3 PM on a Saturday).
*   **CI/CD**: GitHub Actions handles testing, building Docker images, and deploying to the cluster.

---

## 8. Future Monetization Tiers
*   **Free Agent**: Basic data collection, private fixtures, CSV export.
*   **Pro Agent**: Create tournaments, PDF/Excel exports, priority syncing.
*   **Enterprise (Clubs/Leagues)**: Team Accounts with unlimited agent verifications, full API access, and custom analytics dashboards.