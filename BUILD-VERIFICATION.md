# Build Verification — v0.52.14

- Source baseline: v0.52.13.
- 50 board cells retained; the 14 rest tiles remain free of story text, category, and challenge prompt.
- Six ladder routes and six snake routes remain in the game board data for Classic and Variatif modes.
- The game renderer no longer inserts a full-board SVG route layer. Each source tile shows a clear direction badge; the route guide below the board lists all six start-to-destination pairs for ladders and snakes.
- Challenge titles remain un-clamped and use normal word wrapping; no ellipsis is applied.
- Desktop layout remains 10×5; mobile layout remains 5×10 with portrait sizing and bottom safe-area spacing.
- Dice synchronization, challenge acknowledgement, player turns, and post-game lobby logic are unchanged.
- Player pawns now support 12 built-in characters or compressed player photos; each member can write only their own role avatar, while both room members can read the two avatars.
- Pawns are rendered as floating avatar/photo overlays that travel from cell center to cell center; each normal step uses 480 ms and ladder/snake transitions use a distinct 980 ms path animation. Movement scheduling is anchored to the server timestamp in the shared roll result.
- Firebase Rules add only `snakeLaddersAvatars` at the active session scope; emulator authorization still needs runtime verification.
- `npm test`: 351 tests; the exact pass/fail result is recorded after the release test run.
- All JavaScript source files pass `node --check`.
- Firebase Emulator, production Firebase authorization, and physical mobile browser verification were not performed.
