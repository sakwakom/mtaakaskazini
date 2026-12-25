# Kaskazini Intel — Design System & UX Principles

- **Editorial Aesthetic**: High-contrast newspaper typography (`headline`, `kicker`, crisp hairline `border-rule` grids, ink/paper palette with emerald accent) supporting light and dark themes.
- **Data Engine Studio (`/agent/visuals`)**: Dark tactical surface (`#101a14` canvas, `#0a0f0c` panels, `#83c68e` accent, `Anton` display + `Space Mono` readouts) exporting 1080×1350 PNG cards cleanly via inline SVG serialization.
- **Zero-Clutter Discipline**: Limit primary choices per screen (e.g., 4-layer leaderboard tabs, 4 visual modes). Prefer accessible tabular numbers (`tabular-nums`) for scores, Elo, ratings, and timestamps.
- **Safe Co-Branding**: Custom logos are embedded inline as base64 data URIs inside the SVG card so Canvas-to-PNG exports stay CORS-safe. White-label mode removes only the heavy diagonal watermark; `"Powered by Kaskazini Intel"` footer attribution stays visible.
- **Embeds**: Partner iframes under `/quiz/embed/:path*` load cleanly with `frame-ancestors *` and compact layout chrome.
