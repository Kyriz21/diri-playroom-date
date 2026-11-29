# Build Verification — Diri. Playroom Date v0.51.6

- Release: Type Rush two-player typing race.
- Registered `typingrace` as an active game in the catalog, room selection, explicit online/ready lobby, session route, and Firebase Rules allowlists.
- Added 12 original Indonesian typing passages, shared target selection, synchronized 3.5-second countdown, 60-second round, live typing progress, WPM/accuracy metrics, and result comparison.
- Added home preview and create/join actions.
- Firebase public game data uses the existing member-scoped `roomGames/{roomCode}/{sessionId}/public` path. Each client writes only its own progress branch.
- Firebase Rules JSON parses successfully; `typingrace` is included in selection and active-session validation plus presence requirements for Ready/Start. Updated Rules must be published.
- `npm test`: 268/268 passed.
- JavaScript syntax checks, Rules expression balance, ZIP integrity, browser rendering, and two-device Firebase playtest are release checks; the live Firebase/browser tests remain manual.
