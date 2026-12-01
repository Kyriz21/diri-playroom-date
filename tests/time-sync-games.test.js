import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('Type Rush uses the shared Firebase server clock for countdown, input, completion, and result transitions', async () => {
  const game = await read('js/games/typing-race.js');
  assert.match(game, /getSharedServerClock/);
  assert.match(game, /createFirebaseOffsetSubscription/);
  assert.match(game, /await serverClock\.waitForSync\(\)/);
  assert.match(game, /const now = serverNow\(\);/);
  assert.match(game, /myCompletedAt = now/);
  assert.match(game, /finishedAt, finishReason/);
  assert.match(game, /if \(now === null\).*?return/s);
  assert.doesNotMatch(game, /myCompletedAt = Date\.now\(\)/);
});

test('Color Match uses synchronized server time for remote preview duration and phase changes while solo practice stays local', async () => {
  const game = await read('js/games/color-match.js');
  assert.match(game, /getSharedServerClock/);
  assert.match(game, /await serverClock\.waitForSync\(\)/);
  assert.match(game, /const elapsed = now - Number\(pub\.meta\?\.startedAt/);
  assert.match(game, /guessStartedAt: now/);
  assert.match(game, /finishedAt \}\)/);
  assert.match(game, /local\.previewStartedAt = Date\.now\(\)/, 'solo practice remains device-local');
  assert.match(game, /if \(now === null\) return/);
});

test('IQ Duel uses synchronized server time for remote question timers and host advancement while solo practice stays local', async () => {
  const game = await read('js/games/iq-duel.js');
  assert.match(game, /getSharedServerClock/);
  assert.match(game, /await serverClock\.waitForSync\(\)/);
  assert.match(game, /const transactionNow = serverNow\(\)/);
  assert.match(game, /const now = serverNow\(\)/);
  assert.match(game, /Number\(pub\.meta\.startedAt \|\| now\) \+ ROUND_SECONDS \* 1000 - now/);
  assert.match(game, /local\.startedAt \+ ROUND_SECONDS \* 1000 - Date\.now\(\)/, 'solo practice remains device-local');
  assert.doesNotMatch(game, /Number\(pub\.meta\.startedAt \|\| Date\.now\(\)\) \+ ROUND_SECONDS \* 1000 - Date\.now\(\)/);
});

test('all multiplayer timers share one app-level clock service and Firebase Rules are unchanged', async () => {
  const [clock, typing, color, iq, rules] = await Promise.all([
    read('js/services/server-clock.js'), read('js/games/typing-race.js'),
    read('js/games/color-match.js'), read('js/games/iq-duel.js'), read('firebase-database.rules.json')
  ]);
  assert.match(clock, /export function getSharedServerClock/);
  assert.match(clock, /\.info\/connected/);
  assert.match(clock, /\.info\/serverTimeOffset/);
  assert.match(clock, /performance\?\.now/);
  for (const source of [typing, color, iq]) assert.match(source, /getSharedServerClock/);
  assert.doesNotMatch(rules, /serverTimeOffset/);
});
