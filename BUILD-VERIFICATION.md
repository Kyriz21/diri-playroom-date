# Build Verification — v0.52.7

## Automated tests
- Command: `npm test`
- Result: **338 passed, 0 failed, 0 skipped**.
- Coverage includes 50-cell 10×5 serpentine board, Classic/Variatif mapping, deterministic varied boards, overshoot bounce at 50, exact-50 win, snake/ladder movement, six bonus turn, Host mode settings, Firebase Rules, post-game lobby, server timestamps, couple challenges, two-player shared dice animation, and Host request recovery.
- The Variatif board generator is stress-tested across 10,000 seeds.

## Static checks
- All 40 JavaScript files pass `node --check`.
- `firebase-database.rules.json` parses as JSON; all rule expressions pass balanced-parenthesis checks.
- App, game module, logic module, and stylesheet cache references use v0.52.7 for changed assets.
- ZIP integrity is verified after extraction.
- Standalone Rules file is byte-identical to the Rules file inside the ZIP.

## Not performed
- Firebase Realtime Database Emulator authorization tests.
- Live Firebase project test.
- Browser end-to-end test on two physical devices.

Passing automated tests does not replace runtime Rules verification or live multiplayer testing.
