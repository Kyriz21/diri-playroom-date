import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  TYPE_RACE_DURATION_MS, TYPE_RACE_START_DELAY_MS, TYPE_RACE_PROMPTS,
  chooseTypingPrompt, getTypingMetrics, getTypingElapsedMs, compareTypingResults, formatTypingTime
} from '../js/games/typing-race-logic.js';

const root = new URL('../', import.meta.url);

const read = path => readFile(new URL(path, root), 'utf8');

test('Type Rush has a prepared Indonesian prompt bank and deterministic prompt selection can be tested', () => {
  assert.ok(TYPE_RACE_PROMPTS.length >= 10);
  assert.equal(new Set(TYPE_RACE_PROMPTS.map(item => item.id)).size, TYPE_RACE_PROMPTS.length);
  assert.equal(chooseTypingPrompt(() => 0).id, TYPE_RACE_PROMPTS[0].id);
  assert.equal(chooseTypingPrompt(() => 0.999999).id, TYPE_RACE_PROMPTS.at(-1).id);
  assert.ok(TYPE_RACE_PROMPTS.every(item => item.text.length > 100 && item.category));
});

test('Type Rush calculates character progress, WPM, accuracy, errors, and completion', () => {
  const target = 'ketik cepat dan tepat';
  const complete = getTypingMetrics(target, target, 60_000);
  assert.equal(complete.completed, true);
  assert.equal(complete.progress, 100);
  assert.equal(complete.accuracy, 100);
  assert.equal(complete.correctChars, target.length);
  assert.equal(complete.errors, 0);
  assert.equal(complete.wpm, Math.round(target.length / 5));

  const partial = getTypingMetrics('abcd', 'abXd', 30_000);
  assert.equal(partial.completed, false);
  assert.equal(partial.correctChars, 3);
  assert.equal(partial.errors, 1);
  assert.equal(partial.accuracy, 75);
  assert.equal(partial.progress, 100, 'progress tracks typed position while accuracy tracks mistakes');
  assert.equal(getTypingMetrics('abcd', 'abX', 30_000).progress, 75);
});


test('Type Rush restores a completed player WPM from the shared start when progress.startedAt was overwritten', () => {
  const target = 'x'.repeat(271);
  const completedAt = 40_000;
  const sharedStartedAt = 10_000;
  const result = compareTypingResults(target,
    { typed: target, completedAt },
    { typed: 'x'.repeat(154), updatedAt: completedAt },
    60_000,
    sharedStartedAt
  );
  assert.equal(result.metrics.host.wpm, 108, '271 correct characters in 30 seconds is about 108 standard WPM');
  assert.notEqual(result.metrics.host.wpm, 0);
  assert.equal(result.metrics.host.completed, true);
  assert.equal(result.winner, 'host');
});

test('Type Rush prefers a saved per-player elapsed duration and safely falls back when timing metadata is missing', () => {
  const target = 'x'.repeat(271);
  assert.equal(getTypingElapsedMs({ elapsedMs: 30_000, completedAt: 40_000 }, 60_000, 10_000), 30_000);
  assert.equal(getTypingElapsedMs({ completedAt: 40_000 }, 60_000, 10_000), 30_000);
  assert.equal(getTypingElapsedMs({ completedAt: 40_000 }, 45_000, 0), 45_000, 'missing shared and player start times use the result fallback, never epoch time');
  const metric = getTypingMetrics(target, target, getTypingElapsedMs({ completedAt: 40_000 }, 60_000, 10_000));
  assert.equal(metric.wpm, 108);
});

test('Type Rush selects a winner by completion, then correct characters, accuracy, and WPM', () => {
  const target = 'kalimat yang sama';
  const first = compareTypingResults(target,
    { typed: target, startedAt: 1000, completedAt: 11000 },
    { typed: target, startedAt: 1000, completedAt: 13000 }, 60_000);
  assert.equal(first.winner, 'host');

  const partial = compareTypingResults(target,
    { typed: 'kalimat yang', startedAt: 1000 },
    { typed: 'kalimat yang sa', startedAt: 1000 }, 60_000);
  assert.equal(partial.winner, 'guest');
});

test('Type Rush uses a 60-second race and a shared synchronized countdown', async () => {
  const logic = await read('js/games/typing-race-logic.js');
  const game = await read('js/games/typing-race.js');
  assert.equal(TYPE_RACE_DURATION_MS, 60_000);
  assert.equal(TYPE_RACE_START_DELAY_MS, 3_500);
  assert.match(game, /meta: \{ phase: 'playing', startedAt: beginsAt, deadlineAt: beginsAt \+ TYPE_RACE_DURATION_MS/);
  assert.match(game, /roomGames\/\$\{code\}\/\$\{session\.sessionId\}\/public/);
  assert.match(game, /progress\/\$\{role\}/);
  assert.match(game, /startedAt: startedAt\(\)/, 'each progress overwrite preserves the shared race start');
  assert.match(game, /payload\.elapsedMs = Math\.max/);
  assert.match(game, /compareTypingResults\(target, progress\.host \|\| \{\}, progress\.guest \|\| \{\}, elapsed, startedAt\(\)\)/);
  assert.match(game, /runTransaction\(metaRef/);
  assert.match(game, /data-tr-input/);
  assert.match(logic, /correctChars/);
});

test('Type Rush is registered as an active two-player game and has only create/join home actions', async () => {
  const [constants, app, roomService, rulesText, html] = await Promise.all([
    read('js/constants.js'), read('js/app.js'), read('js/services/room-service.js'),
    read('firebase-database.rules.json'), read('index.html')
  ]);
  const rules = JSON.parse(rulesText);
  const cards = app.slice(app.indexOf('data-game-card="typingrace"'));
  assert.match(constants, /id: 'typingrace',[\s\S]{0,220}state: 'active'/);
  assert.match(app, /needsExplicitLobby/);
  assert.match(roomService, /needsExplicitLobby/);
  assert.match(app, /open-type-create/);
  assert.match(app, /open-type-join/);
  assert.match(app, /import\('\.\/games\/typing-race\.js\?v=0\.52\.4'/);
  assert.equal((cards.match(/data-action="open-type-(?:create|join)"/g) || []).length, 2);
  assert.match(rules.rules.rooms.$roomCode.lobby.selections.$role['.validate'], /typingrace/);
  assert.match(rules.rules.rooms.$roomCode.lobby.ready.$role['.write'], /presence/);
  assert.match(rules.rules.rooms.$roomCode.lobby.ready.$role['.write'], /newData\.val\(\) === false/);
  assert.match(rules.rules.rooms.$roomCode.lobby.activeSession['.validate'], /typingrace/);
  assert.match(rules.rules.rooms.$roomCode.lobby.activeSession['.write'], /selections.*host/);
  assert.match(rules.rules.rooms.$roomCode.lobby.activeSession['.write'], /presence/);
  assert.match(html, /typing-race\.css\?v=0\.52\.0/);
});

test('Type Rush time formatting is stable for countdowns and elapsed time', () => {
  assert.equal(formatTypingTime(60_000), '1:00');
  assert.equal(formatTypingTime(1_250), '0:02');
  assert.equal(formatTypingTime(-50), '0:00');
});


test('Type Rush result screen explains the metrics and winner rules in player-friendly Indonesian', async () => {
  const game = await read('js/games/typing-race.js');
  for (const term of ['WPM (Words Per Minute)', 'Akurasi', 'Huruf benar', 'Kesalahan', 'Progress', 'Waktu penyelesaian', 'Cara menentukan pemenang']) {
    assert.ok(game.includes(term), `result glossary should explain ${term}`);
  }
});
