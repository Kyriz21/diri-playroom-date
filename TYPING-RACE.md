# Type Rush — Two-player typing race

## Gameplay
- One prepared Indonesian passage is selected for each session and shared by both players.
- Both players receive the same absolute `startedAt` timestamp and a 3.5-second synchronized countdown.
- Race duration is 60 seconds.
- Players type into an in-game text area. Correct characters, incorrect characters, progress, WPM, and accuracy update during play.
- A player who completes the full passage is locked and waits for the other player. The result is finalized when both finish or the time limit expires.
- The result compares completion first; when neither player finishes, it compares correct characters, accuracy, then WPM.

## Firebase data
- Public session root: `roomGames/{roomCode}/{sessionId}/public`.
- Shared target: `prompt/{id,category,text}`.
- Shared phase/timestamps: `meta/{phase,startedAt,deadlineAt,durationMs}`.
- Each player writes only their own branch: `progress/host` or `progress/guest`.
- The existing `public` room-game read/write rules scope the data to the two room members and active session ID.
- The room selection and active-session allowlists now include `typingrace`.

## Lobby
Type Rush uses the explicit online/ready lobby. Both players must be online and press Ready; the host starts the race.

## Deployment
Publish the updated `firebase-database.rules.json` from this release to Realtime Database Rules, then deploy the full ZIP to the GitHub Pages repository root.


## Scoring integrity (v0.51.7)
- Each progress update retains the shared `startedAt` timestamp.
- When a player completes the passage, the client also stores `completedAt` and the individual `elapsedMs`.
- Result WPM uses stored `elapsedMs` first, then `completedAt - progress.startedAt`, then `completedAt - public.meta.startedAt`, and finally the final race duration as a safe fallback. It never subtracts an epoch timestamp from zero.
- Result cards display each player's duration and an Indonesian glossary for WPM, accuracy, correct characters, errors, progress, duration, and winner rules.
