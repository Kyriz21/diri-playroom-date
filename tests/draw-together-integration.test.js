import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_CATALOG } from '../js/constants.js';

const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');

 test('Tebak Gambar terdaftar sebagai aktivitas utama dengan identitas baru', () => {
  const game = GAME_CATALOG.find(item => item.id === 'drawtogether');
  assert.ok(game);
  assert.equal(game.title, 'Tebak Gambar');
  assert.match(game.subtitle, /bergiliran/i);
  assert.match(game.description, /kata rahasia/i);
});

test('homepage memakai preview draw-and-guess serta dua aksi buat/gabung sesi', () => {
  const app = read('../js/app.js');
  assert.match(app, /data-game-card="drawtogether"/);
  assert.match(app, /<h2>Tebak Gambar/);
  assert.match(app, /draw-guess-home-preview/);
  assert.match(app, /GAMBAR · TEBAK · TUKAR PERAN/);
  assert.match(app, /data-action="open-draw-create"/);
  assert.match(app, /data-action="open-draw-join"/);
  assert.match(app, /import\('\.\/games\/draw-together\.js\?v=0\.52\.4'\)/);
  assert.doesNotMatch(app, /Gambar Bareng/);
});

test('room service tetap memakai game ID drawtogether agar room lama dan routing kompatibel', () => {
  const service = read('../js/services/room-service.js');
  assert.match(service, /createRoom\(\{ uid, name, gameId = 'photobooth' \}\)/);
  assert.match(service, /selections: \{ host: gameId, guest: '' \}/);
  assert.match(service, /expectedGameId = null/);
  assert.match(service, /lobby\/selections\/guest': room\.lobby\?\.selections\?\.host/);
});

test('Firebase Rules membatasi kata rahasia ke drawer dan hanya menerima tebakan yang cocok', () => {
  const rules = JSON.parse(read('../firebase-database.rules.json'));
  const roomRules = rules.rules.rooms.$roomCode.lobby;
  assert.match(roomRules.selections.$role['.validate'], /drawtogether/);
  assert.match(roomRules.activeSession['.validate'], /drawtogether/);

  const privateRule = rules.rules.privateRooms.$roomCode.$gameId.$sessionId.$uid;
  assert.match(privateRule['.read'], /auth\.uid === \$uid/);
  assert.doesNotMatch(privateRule['.read'], /\$gameId === 'drawtogether'/);
  assert.match(privateRule['.write'], /auth\.uid === \$uid/);
  assert.match(privateRule.rounds.$roundKey['.validate'], /drawtogether/);
  assert.match(privateRule.rounds.$roundKey['.validate'], /turnNumber/);
  assert.match(privateRule.rounds.$roundKey['.validate'], /guest/);

  const drawRules = rules.rules.roomGames.$roomCode.$sessionId.drawTogether;
  for (const key of ['meta', 'ready', 'finished', 'strokes', 'guesses', 'reveals', 'continueReady', 'rematchRequests', 'rematchCleared']) {
    assert.ok(drawRules[key], `missing rule ${key}`);
  }
  assert.match(drawRules.strokes.$turnKey.$uid.$strokeId['.write'], /auth\.uid === \$uid/);
  assert.match(drawRules.guesses.$turnKey.$role['.write'], /!data\.exists\(\)/);
  assert.match(drawRules.guesses.$turnKey.$role['.validate'], /normalized/);
  assert.match(drawRules.reveals.$turnKey['.write'], /drawerRole/);
  assert.match(drawRules.reveals.$turnKey['.write'], /auth\.uid/);
  assert.doesNotMatch(drawRules.reveals.$turnKey['.write'], /\$role/);
  assert.match(drawRules.reveals.$turnKey['.validate'], /privateRooms/);
  assert.match(drawRules.finished.$turnKey.$role['.write'], /!data\.exists\(\)/);
  assert.match(drawRules.finished.$turnKey.$role['.write'], /newData\.val\(\) === true/);
  assert.match(drawRules.continueReady.$role['.write'], /activeSession/);
  assert.match(drawRules.rematchRequests.$role['.write'], /activeSession/);
  assert.match(drawRules.rematchCleared.$role['.write'], /activeSession/);
  assert.doesNotMatch(drawRules.meta['.validate'], /prompt/);
});

test('Tebak Gambar memiliki dua peran, kata rahasia privat, kanvas tunggal, dan form tebakan', () => {
  const game = read('../js/games/draw-together.js');
  assert.match(game, /Tebak Gambar/);
  assert.match(game, /data-dt-secret-card/);
  assert.match(game, /data-dt-guesser-card/);
  assert.match(game, /data-dt-guess-form/);
  assert.match(game, /data-dt-board/);
  assert.match(game, /privateRooms\/\$\{code\}\/drawtogether/);
  assert.match(game, /guesses\/\$\{meta\.turnKey\}\/\$\{role\}/);
  assert.match(game, /phase === 'turn-result'/);
  assert.match(game, /phase === 'result'/);
  assert.doesNotMatch(game, /meta\.prompt/);
});

test('Tebak Gambar menyiapkan kata privat sebelum pemain siap dan mencoba memulai ulang setelah private snapshot tiba', () => {
  const game = read('../js/games/draw-together.js');
  assert.match(game, /ensurePrivatePrompt\(currentMeta\(\)\.turn1Key, 1\)/);
  assert.match(game, /privateRounds\[meta\.turn1Key\]/);
  assert.match(game, /then\(\(\) => tryStartFirstTurn\(\)\)/);
  assert.match(game, /if \(meta\?\.phase === 'ready'\) void tryStartFirstTurn\(\)/);
});

test('Tebak Gambar mengunci gambar, mengizinkan tebakan berulang sampai benar, dan menyelesaikan giliran secara bersama', () => {
  const game = read('../js/games/draw-together.js');
  assert.match(game, /data-dt-action="finish-drawing"/);
  assert.match(game, /data-dt-action="undo"/);
  assert.match(game, /Belum tepat\. Coba lagi/);
  assert.match(game, /completeActiveTurn\('correct'\)/);
  assert.match(game, /completeActiveTurn\('timeout'\)/);
  assert.match(game, /getSharedServerClock/);
});

test('Tebak Gambar menyediakan dua giliran bergantian dan skor berdasarkan jawaban benar', () => {
  const game = read('../js/games/draw-together.js');
  assert.match(game, /createSecondDrawTurn/);
  assert.match(game, /continueReady/);
  assert.match(game, /data-dt-final-canvas="1"/);
  assert.match(game, /data-dt-final-canvas="2"/);
  assert.match(game, /scoreGuessTurns/);
  assert.match(game, /getWinnerFromScores/);
});

test('Tebak Gambar mempertahankan rematch dan slider ukuran kuas', () => {
  const game = read('../js/games/draw-together.js');
  assert.match(game, /data-dt-action="rematch"/);
  assert.match(game, /data-dt-brush-slider/);
  assert.match(game, /type="range" min="1" max="24"/);
  assert.match(game, /requestRematch/);
  assert.match(game, /beginRematchReset/);
  assert.match(game, /clearOwnDataForRematch/);
});

test('brush slider listens to input and displays the selected pixel width', () => {
  const game = read('../js/games/draw-together.js');
  assert.match(game, /root\.addEventListener\('input', inputHandler\)/);
  assert.match(game, /root\.removeEventListener\('input', inputHandler\)/);
  assert.match(game, /\$\{brushWidth\} px/);
});

test('rematch uses a visible reset phase and unique turn keys to isolate prior drawings', () => {
  const game = read('../js/games/draw-together.js');
  const rules = JSON.parse(read('../firebase-database.rules.json')).rules.roomGames.$roomCode.$sessionId.drawTogether;
  assert.match(game, /data-dt-panel="rematching"/);
  assert.match(game, /phase === 'rematching'/);
  assert.match(game, /rematchCleared/);
  assert.match(rules.meta['.write'], /rematchRequests/);
  assert.match(rules.meta['.write'], /rematchCleared/);
  assert.match(rules.meta['.validate'], /rematching/);
  assert.match(rules.rematchRequests.$role['.write'], /auth\.uid/);
  assert.match(rules.rematchRequests.$role['.validate'], /createdAt/);
});
