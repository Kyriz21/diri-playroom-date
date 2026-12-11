import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRAW_PROMPTS,
  chooseDrawPrompt,
  normalizePoint,
  sanitizeStroke,
  getRemainingSeconds,
  formatDrawTime,
  sortStrokesByTime,
  canStartRematch,
  canFinishRematch,
  createNextDrawRound,
  normalizeBrushWidth,
  chooseDifferentDrawPrompt
} from '../js/games/draw-together-logic.js';

test('prompt bank contains varied prompts and seeded selection is stable', () => {
  assert.ok(DRAW_PROMPTS.length >= 25);
  assert.equal(chooseDrawPrompt(() => 0), DRAW_PROMPTS[0]);
  assert.equal(chooseDrawPrompt(() => 0.999999), DRAW_PROMPTS.at(-1));
});

test('drawing coordinates are normalized and clamped', () => {
  assert.deepEqual(normalizePoint({ x: 0.25, y: 0.75 }), { x: 0.25, y: 0.75 });
  assert.deepEqual(normalizePoint({ x: -3, y: 2 }), { x: 0, y: 1 });
  assert.equal(normalizePoint({ x: 'bad', y: 0.5 }), null);
});

test('stroke input is sanitized and bounded', () => {
  const clean = sanitizeStroke({ color: '#aabbcc', width: 99, tool: 'eraser', points: [{ x: 0.2, y: 0.3 }, { x: 3, y: -1 }] });
  assert.equal(clean.color, '#aabbcc');
  assert.equal(clean.width, 24);
  assert.equal(clean.tool, 'eraser');
  assert.deepEqual(clean.points, [{ x: 0.2, y: 0.3 }, { x: 1, y: 0 }]);
  assert.equal(sanitizeStroke({ points: [] }), null);
});

test('shared timer calculates remaining time without going negative', () => {
  assert.equal(getRemainingSeconds(1000, 120, 1000), 120);
  assert.equal(getRemainingSeconds(1000, 120, 61500), 60);
  assert.equal(getRemainingSeconds(1000, 120, 999999), 0);
  assert.equal(formatDrawTime(125), '2:05');
  assert.equal(formatDrawTime(-1), '0:00');
});

test('strokes are sorted chronologically and retain player ownership', () => {
  const sorted = sortStrokesByTime({
    uidA: { later: { color: '#000000', width: 4, points: [{ x: 0, y: 0 }], createdAt: 20 }, first: { color: '#ff0000', width: 4, points: [{ x: 1, y: 1 }], createdAt: 10 } },
    uidB: { other: { color: '#00ff00', width: 6, points: [{ x: 0.5, y: 0.5 }], createdAt: 15 } }
  });
  assert.deepEqual(sorted.map(stroke => `${stroke.uid}:${stroke.id}`), ['uidA:first', 'uidB:other', 'uidA:later']);
});


test('rematch requires both players to vote for the current round only', () => {
  const meta = { phase: 'result', createdAt: 12345 };
  assert.equal(canStartRematch(meta, { host: 12345, guest: 12345 }), true);
  assert.equal(canStartRematch(meta, { host: 12345 }), false);
  assert.equal(canStartRematch(meta, { host: 12345, guest: 12344 }), false);
  assert.equal(canStartRematch({ ...meta, phase: 'playing' }, { host: 12345, guest: 12345 }), false);
});

test('next rematch round gets a fresh prompt, timer, and round timestamp', () => {
  const next = createNextDrawRound({ phase: 'result', createdAt: 1000 }, 'Kucing lucu', 2000);
  assert.deepEqual(next, { prompt: 'Kucing lucu', durationSeconds: 120, createdAt: 2000, startedAt: 0, phase: 'ready' });
  assert.ok(createNextDrawRound({ createdAt: 2000 }, 'Bunga', 1500).createdAt > 2000);
});

test('brush slider is clamped to supported widths 1 through 24', () => {
  assert.equal(normalizeBrushWidth(1), 1);
  assert.equal(normalizeBrushWidth(16.6), 17);
  assert.equal(normalizeBrushWidth(99), 24);
  assert.equal(normalizeBrushWidth(-3), 1);
  assert.equal(normalizeBrushWidth('bad'), 6);
});


test('rematch prompt picker avoids repeating the previous prompt', () => {
  const previous = DRAW_PROMPTS[0];
  assert.notEqual(chooseDifferentDrawPrompt(previous, () => 0), previous);
});


test('rematch cleanup requires both players to confirm their own canvas is cleared', () => {
  const meta = { phase: 'rematching', createdAt: 4321 };
  assert.equal(canFinishRematch(meta, { host: 4321, guest: 4321 }), true);
  assert.equal(canFinishRematch(meta, { host: 4321 }), false);
  assert.equal(canFinishRematch({ ...meta, phase: 'result' }, { host: 4321, guest: 4321 }), false);
});

test('draw guessing word bank contains concise Indonesian nouns and supports deterministic selection', async () => {
  const logic = await import('../js/games/draw-together-logic.js');
  assert.ok(logic.DRAW_GUESS_WORDS.length >= 30);
  assert.equal(logic.chooseDrawWord(() => 0), logic.DRAW_GUESS_WORDS[0]);
  assert.equal(logic.chooseDrawWord(() => 0.999999), logic.DRAW_GUESS_WORDS.at(-1));
});

test('guess normalization ignores letter case, accents, punctuation, and repeated spaces', async () => {
  const { normalizeGuess } = await import('../js/games/draw-together-logic.js');
  assert.equal(normalizeGuess('  Kucing!!  '), 'KUCING');
  assert.equal(normalizeGuess('Es   Krim'), 'ES KRIM');
  assert.equal(normalizeGuess('jerapáh'), 'JERAPAH');
});

test('draw guessing match creates unique keys and assigns Host to the first drawing turn', async () => {
  const { createGuessDrawMatch, drawerRoleForTurn, getTurnKey } = await import('../js/games/draw-together-logic.js');
  const meta = createGuessDrawMatch(1700000000000, 'testmatch');
  assert.equal(meta.phase, 'ready');
  assert.equal(meta.turnNumber, 1);
  assert.equal(meta.drawerRole, 'host');
  assert.equal(meta.turnKey, meta.turn1Key);
  assert.equal(meta.turn2Key, getTurnKey(meta.matchId, 2));
  assert.equal(drawerRoleForTurn(1), 'host');
  assert.equal(drawerRoleForTurn(2), 'guest');
  assert.notEqual(meta.turn1Key, meta.turn2Key);
});

test('second draw turn switches drawer role to Guest and starts a fresh timer', async () => {
  const { createGuessDrawMatch, createSecondDrawTurn } = await import('../js/games/draw-together-logic.js');
  const first = createGuessDrawMatch(1700000000000, 'turntest');
  const result = { ...first, phase: 'turn-result', endedAt: 1700000009000, resultReason: 'correct' };
  const second = createSecondDrawTurn(result, 1700000010000);
  assert.equal(second.turnNumber, 2);
  assert.equal(second.drawerRole, 'guest');
  assert.equal(second.turnKey, first.turn2Key);
  assert.equal(second.startedAt, 1700000010000);
  assert.equal(second.phase, 'drawing');
  assert.equal(createSecondDrawTurn(first, 1700000010000), null);
});

test('turn outcome prioritizes a correct guess and otherwise completes only at timeout', async () => {
  const { getTurnOutcome } = await import('../js/games/draw-together-logic.js');
  assert.equal(getTurnOutcome({ guessExists: true, now: 1000, startedAt: 1000, durationSeconds: 90 }), 'correct');
  assert.equal(getTurnOutcome({ guessExists: false, now: 90999, startedAt: 1000, durationSeconds: 90 }), 'playing');
  assert.equal(getTurnOutcome({ guessExists: false, now: 91000, startedAt: 1000, durationSeconds: 90 }), 'timeout');
});

test('scores award one point to the guesser for each correct alternating turn', async () => {
  const { createGuessDrawMatch, scoreGuessTurns, getWinnerFromScores } = await import('../js/games/draw-together-logic.js');
  const meta = createGuessDrawMatch(1700000000000, 'scoretest');
  assert.deepEqual(scoreGuessTurns(meta, { [meta.turn1Key]: { guest: { answer: 'KUCING' } } }), { host: 0, guest: 1 });
  assert.deepEqual(scoreGuessTurns(meta, { [meta.turn1Key]: { guest: { answer: 'KUCING' } }, [meta.turn2Key]: { host: { answer: 'ROKET' } } }), { host: 1, guest: 1 });
  assert.equal(getWinnerFromScores({ host: 2, guest: 1 }), 'host');
  assert.equal(getWinnerFromScores({ host: 1, guest: 2 }), 'guest');
  assert.equal(getWinnerFromScores({ host: 1, guest: 1 }), 'draw');
});

test('alternate word picker does not repeat the first turn answer', async () => {
  const { chooseDifferentDrawWord, DRAW_GUESS_WORDS } = await import('../js/games/draw-together-logic.js');
  const first = DRAW_GUESS_WORDS[0];
  const next = chooseDifferentDrawWord(first, () => 0);
  assert.notEqual(next, first);
});
