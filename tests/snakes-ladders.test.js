import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  CLASSIC_BOARD, COUPLE_CHALLENGES, SQUARE_STORIES, SNAKES_LADDERS_MODE,
  SNAKES_LADDERS_BOARD_SIZE, SNAKES_LADDERS_EMPTY_SQUARES, buildDicePath, buildSnakesLaddersBoardCells,
  createVariedBoard, getSnakesLaddersBoard, getSquareCoordinates,
  hashBoardSeed, resolveSnakesLaddersMove, selectCoupleChallenge, getSquareStory, selectSquareChallenge,
  getSharedDiceFaceIndex
} from '../js/games/snakes-ladders-logic.js';
import { GAME_CATALOG } from '../js/constants.js';
import { isSelectableGameId, needsExplicitLobby } from '../js/room-utils.js';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('Ular Tangga terdaftar aktif dan memakai lobby room eksplisit dengan dua aksi home', async () => {
  const game = GAME_CATALOG.find(item => item.id === 'snakesladders');
  assert.ok(game);
  assert.equal(game.title, 'Ular Tangga Cinta');
  assert.equal(isSelectableGameId('snakesladders'), true);
  assert.equal(needsExplicitLobby('snakesladders'), true);
  const app = await read('../js/app.js');
  assert.match(app, /data-action="open-snake-create"/);
  assert.match(app, /data-action="open-snake-join"/);
  assert.match(app, /data-lobby-setting="snakesladders-mode"/);
  assert.match(app, /snakes-ladders\.js\?v=0\.52\.14/);
  assert.match(app, /50 LANGKAH MENUJU TEMU/);
  assert.match(app, /Ular Tangga Cinta/);
});

test('papan 50 kotak berzigzag 10x5 dari 1 kiri bawah sampai 50 kanan atas', () => {
  assert.equal(SNAKES_LADDERS_BOARD_SIZE, 50);
  const cells = buildSnakesLaddersBoardCells();
  assert.equal(cells.length, 50);
  assert.deepEqual(cells[0], { square: 41, row: 0, col: 0 });
  assert.deepEqual(cells[9], { square: 50, row: 0, col: 9 });
  assert.deepEqual(cells[40], { square: 1, row: 4, col: 0 });
  assert.deepEqual(cells[49], { square: 10, row: 4, col: 9 });
  assert.deepEqual(getSquareCoordinates(1), { row: 4, col: 0, x: 5, y: 45 });
  assert.deepEqual(getSquareCoordinates(50), { row: 0, col: 9, x: 95, y: 5 });
});

test('mode Klasik menggunakan enam tangga dan enam ular pada papan 50 kotak', () => {
  assert.equal(getSnakesLaddersBoard(SNAKES_LADDERS_MODE.CLASSIC, 1234), CLASSIC_BOARD);
  assert.deepEqual(CLASSIC_BOARD.ladders.find(item => item.from === 31), { from: 31, to: 45 });
  assert.deepEqual(CLASSIC_BOARD.snakes.find(item => item.from === 48), { from: 48, to: 38 });
  assert.equal(CLASSIC_BOARD.ladders.length, 6);
  assert.equal(CLASSIC_BOARD.snakes.length, 6);
  assert.ok([...CLASSIC_BOARD.ladders, ...CLASSIC_BOARD.snakes].every(item => item.from <= 50 && item.to <= 50));
});

test('mode Variatif menghasilkan enam ular dan enam tangga deterministik per seed', () => {
  const first = createVariedBoard(987654);
  const second = createVariedBoard(987654);
  assert.deepEqual(first, second);
  assert.equal(first.ladders.length, 6);
  assert.equal(first.snakes.length, 6);
  const endpoints = [...first.ladders, ...first.snakes].flatMap(item => [item.from, item.to]);
  assert.equal(new Set(endpoints).size, endpoints.length);
  assert.ok(first.ladders.every(item => item.from >= 2 && item.to > item.from && item.to <= 49));
  assert.ok(first.snakes.every(item => item.from > item.to && item.to >= 2 && item.from <= 49));
  assert.notDeepEqual(first, getSnakesLaddersBoard(SNAKES_LADDERS_MODE.CLASSIC));
});

test('mode Variatif berubah untuk session seed baru dan memiliki board seed stabil', () => {
  assert.notDeepEqual(createVariedBoard(100), createVariedBoard(101));
  assert.equal(hashBoardSeed('session-alpha'), hashBoardSeed('session-alpha'));
  assert.notEqual(hashBoardSeed('session-alpha'), hashBoardSeed('session-beta'));
});

test('dadu yang melebihi kotak 50 memantul kembali sebanyak kelebihan langkah', () => {
  const move = resolveSnakesLaddersMove(48, 5, { ladders: [], snakes: [] });
  assert.equal(move.rawDestination, 53);
  assert.equal(move.bounced, true);
  assert.equal(move.landedOn, 47);
  assert.equal(move.destination, 47);
  assert.deepEqual(move.path, [49, 50, 49, 48, 47]);
  assert.equal(move.effect, 'bounce');
  assert.equal(move.winner, false);
});

test('mencapai tepat kotak 50 menang, sementara melewati 50 tidak menang', () => {
  assert.equal(resolveSnakesLaddersMove(44, 6, { ladders: [], snakes: [] }).winner, true);
  assert.equal(resolveSnakesLaddersMove(45, 6, { ladders: [], snakes: [] }).destination, 49);
  assert.equal(resolveSnakesLaddersMove(45, 6, { ladders: [], snakes: [] }).winner, false);
});

test('landing pada tangga atau ular menerapkan perpindahan khusus pada papan 50 kotak', () => {
  const board = { ladders: [{ from: 8, to: 31 }], snakes: [{ from: 16, to: 6 }] };
  const ladder = resolveSnakesLaddersMove(5, 3, board);
  assert.equal(ladder.landedOn, 8);
  assert.equal(ladder.destination, 31);
  assert.equal(ladder.effect, 'ladder');
  const snake = resolveSnakesLaddersMove(13, 3, board);
  assert.equal(snake.landedOn, 16);
  assert.equal(snake.destination, 6);
  assert.equal(snake.effect, 'snake');
});

test('lemparan enam memberi giliran tambahan kecuali saat menang', () => {
  assert.equal(resolveSnakesLaddersMove(10, 6, { ladders: [], snakes: [] }).bonusTurn, true);
  assert.equal(resolveSnakesLaddersMove(44, 6, { ladders: [], snakes: [] }).bonusTurn, false);
});

test('bank tantangan pasangan memiliki prompt unik dan variasi kategori', () => {
  assert.ok(COUPLE_CHALLENGES.length >= 40);
  assert.equal(new Set(COUPLE_CHALLENGES.map(item => item.id)).size, COUPLE_CHALLENGES.length);
  assert.equal(new Set(COUPLE_CHALLENGES.map(item => item.prompt)).size, COUPLE_CHALLENGES.length);
  assert.ok(new Set(COUPLE_CHALLENGES.map(item => item.category)).size >= 7);
  assert.ok(COUPLE_CHALLENGES.every(item => item.id && item.category && item.prompt.length > 10));
});

test('tantangan dipilih acak dan tidak mengulang tantangan yang baru saja muncul', () => {
  const first = selectCoupleChallenge('', () => 0.1);
  const next = selectCoupleChallenge(first.id, () => 0.1);
  assert.ok(first.id);
  assert.notEqual(first.id, next.id);
  assert.equal(selectCoupleChallenge('', () => 0).id, COUPLE_CHALLENGES[0].id);
  assert.equal(selectCoupleChallenge('', () => 0.999999).id, COUPLE_CHALLENGES.at(-1).id);
});

test('animasi dadu memakai frame deterministik yang sama untuk request dan waktu server yang sama', () => {
  const frameA = getSharedDiceFaceIndex('roll-session-123', 340, 85);
  const frameB = getSharedDiceFaceIndex('roll-session-123', 340, 85);
  const otherRequest = getSharedDiceFaceIndex('roll-session-456', 340, 85);
  assert.equal(frameA, frameB);
  assert.ok(frameA >= 0 && frameA <= 5);
  assert.ok(otherRequest >= 0 && otherRequest <= 5);
});

test('room menyimpan mode pilihan Host dan mengirimkannya pada activeSession', async () => {
  const service = await read('../js/services/room-service.js');
  assert.match(service, /gameSettings: \{ snakesLadders: \{ mode: 'classic' \} \}/);
  assert.match(service, /export async function setSnakesLaddersMode/);
  assert.match(service, /lobby\/gameSettings\/snakesLadders\/mode/);
  assert.match(service, /settings: \{ mode: room\.lobby\?\.gameSettings\?\.snakesLadders\?\.mode/);
  const app = await read('../js/app.js');
  assert.match(app, /<b>Klasik<\/b>/);
  assert.match(app, /<b>Klasik<\/b>/);
  assert.match(app, /'✦ Variatif'/);
});

test('Firebase Rules mengikat mode, metadata 50 kotak, animasi dadu bersama, dan tantangan per pemain', async () => {
  const rules = JSON.parse(await read('../firebase-database.rules.json'));
  const modeRule = rules.rules.rooms.$roomCode.lobby.gameSettings.snakesLadders.mode;
  assert.match(modeRule['.write'], /host.*auth\.uid/);
  assert.match(modeRule['.validate'], /classic\|varied/);
  const snakeRules = rules.rules.roomGames.$roomCode.$sessionId.snakeLadders;
  assert.match(snakeRules.meta['.write'], /host.*auth\.uid/);
  assert.match(snakeRules.meta['.validate'], /phase.*playing.*challenge.*result/);
  assert.match(snakeRules.meta['.validate'], /positions.*val\(\) <= 50/);
  assert.match(snakeRules.meta['.validate'], /activeChallenge/);
  assert.match(snakeRules.diceAnimation['.write'], /currentTurn/);
  assert.match(snakeRules.diceAnimation['.write'], /rollRequests/);
  assert.match(snakeRules.challengeAcks.$role['.write'], /activeChallenge/);
  assert.match(snakeRules.challengeAcks.$role['.write'], /host.*auth\.uid/);
  assert.match(snakeRules.challengeAcks.$role['.validate'], /challengeId/);
  assert.match(snakeRules.challengeAcks.$role['.validate'], /outcome/);
  assert.match(snakeRules.challengeAcks.$role['.validate'], /done\|declined/);
  assert.match(snakeRules.challengeAcks.$role['.validate'], /confirmed/);
  const rollWrite = snakeRules.rollRequests.$role['.write'];
  assert.match(rollWrite, /currentTurn/);
  assert.match(rollWrite, /!data\.exists\(\)/);
  assert.match(rollWrite, /!newData\.exists\(\)/);
  assert.match(snakeRules.rollRequests.$role['.validate'], /requestId/);
});

test('Ular Tangga memiliki hasil, tantangan setiap pendaratan, animasi dadu bersama, dan kembali ke lobby', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  assert.match(game, /meta\.phase === 'result'/);
  assert.match(game, /data-sl-action="finish"/);
  assert.match(game, /onBack\?\.\(\{ finished: true \}\)/);
  assert.match(game, /selectSquareChallenge\(move\.landedOn, refreshed\.lastChallengeId/);
  assert.match(game, /phase: winner \? 'result' : challenge \? 'challenge' : 'playing'/);
  assert.match(game, /next\.activeChallenge = \{/);
  assert.match(game, /data-sl-action="ack-challenge"/);
  assert.match(game, /challengeAckRef\('host'\)/);
  assert.match(game, /challengeAckRef\('guest'\)/);
  assert.match(game, /onValue\(diceAnimationRef, handleDiceAnimation/);
  assert.match(game, /getSharedDiceFaceIndex/);
  assert.match(game, /roomGames\/\$\{code\}\/\$\{session\.sessionId\}\/snakeLadders/);
});

test('Variatif menghasilkan papan valid pada sepuluh ribu seed tanpa endpoint duplikat', () => {
  for (let seed = 1; seed <= 10_000; seed += 1) {
    const generated = createVariedBoard(seed);
    assert.equal(generated.ladders.length, 6, `jumlah tangga seed ${seed}`);
    assert.equal(generated.snakes.length, 6, `jumlah ular seed ${seed}`);
    const endpoints = [...generated.ladders, ...generated.snakes].flatMap(item => [item.from, item.to]);
    assert.equal(new Set(endpoints).size, endpoints.length, `endpoint duplikat seed ${seed}`);
    assert.ok(generated.ladders.every(item => item.from >= 2 && item.from < item.to && item.to <= 49));
    assert.ok(generated.snakes.every(item => item.to >= 2 && item.to < item.from && item.from <= 49));
  }
});

test('Ular Tangga menggunakan server timestamps pada meta, animasi dadu, dan permintaan', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  assert.match(game, /onValue, serverTimestamp/);
  assert.match(game, /startedAt: serverTimestamp\(\)/);
  assert.match(game, /updatedAt: serverTimestamp\(\)/);
  assert.match(game, /at: serverTimestamp\(\)/);
  assert.match(game, /requestedAt: serverTimestamp\(\)/);
  assert.match(game, /acknowledgedAt: serverTimestamp\(\)/);
});

test('Firebase Rules hanya mengizinkan result jika pemenang mencapai kotak 50', async () => {
  const rules = JSON.parse(await read('../firebase-database.rules.json'));
  const validate = rules.rules.roomGames.$roomCode.$sessionId.snakeLadders.meta['.validate'];
  assert.match(validate, /phase.*result.*winner/);
  assert.match(validate, /winner.*host.*positions.*host.*50/);
  assert.match(validate, /winner.*guest.*positions.*guest.*50/);
});

test('Host membersihkan roll request lama setelah meta berhasil tersimpan agar giliran tidak terkunci', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  assert.match(game, /latest\.lastRoll\?\.requestId === request\.requestId[\s\S]*?await remove\(requestRef\(requestRole\)\)/);
  assert.match(game, /function handleRequest\(requestRole, snapshot\)[\s\S]*?void processRollRequest\(requestRole, snapshot\.val\(\)\)/);
  assert.match(game, /try \{ await remove\(requestRef\(requestRole\)\); \} catch/);
});


test('animasi dadu dibagikan ke Host dan Guest melalui snapshot yang sama dan jam server', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  assert.match(game, /onValue\(diceAnimationRef, handleDiceAnimation/);
  assert.match(game, /function handleDiceAnimation\(snapshot\)/);
  assert.match(game, /function startDiceFaceAnimation\(\)/);
  assert.match(game, /diceFaceFor\(diceAnimation\)/);
  assert.match(game, /getSharedDiceFaceIndex\(animation\.requestId, elapsed, DICE_FRAME_MS\)/);
  assert.match(game, /Kalian melihat kocokan yang sama/);
  assert.match(game, /await wait\(Math\.max\(0, DICE_ANIMATION_MS - elapsed\)\)/);
});

test('setiap pendaratan non-final menerbitkan tantangan untuk pemain yang bergerak dan mengunci giliran', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  assert.match(game, /const challenge = winner \? null : selectSquareChallenge\(move\.landedOn, refreshed\.lastChallengeId, secureRandomUnit\)/);
  assert.match(game, /phase: winner \? 'result' : challenge \? 'challenge' : 'playing'/);
  assert.match(game, /role: requestRole,\s*square: move\.landedOn/);
  assert.match(game, /category: challenge\.category, kind: challenge\.kind, prompt: challenge\.prompt/);
  assert.match(game, /if \(assigned\)/);
  assert.match(game, /hostAck\?\.challengeId !== challenge\.id \|\| guestAck\?\.challengeId !== challenge\.id/);
  assert.match(game, /phase: 'playing', positions, history, currentTurn: latest\.nextTurn/);
});


test('Ular Tangga memakai tema Date Night pada game, papan, tantangan, hasil, dan kartu homepage', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  const css = await read('../css/snakes-ladders.css');
  const app = await read('../js/app.js');
  const constants = await read('../js/constants.js');
  assert.match(game, /DATE NIGHT EDITION/);
  assert.match(game, /Ular Tangga Cinta/);
  assert.match(game, /MISI DI PETAK/);
  assert.match(game, /Jejak langkah kalian/);
  assert.match(game, /sl-romance-result/);
  assert.match(game, /sl-cell-art/);
  assert.match(css, /\.sl-date-night/);
  assert.match(css, /\.sl-cell-heart/);
  assert.match(css, /\.sl-ladder-line/);
  assert.match(app, /Ular Tangga Cinta/);
  assert.match(constants, /Satu papan · dua hati/);
});


test('mode papan dapat dipilih Host meski salah satu pemain sudah Ready dan perubahan mereset Ready keduanya', async () => {
  const app = await read('../js/app.js');
  const service = await read('../js/services/room-service.js');
  assert.match(app, /input type="radio" name="snakesladders-mode" data-lobby-setting="snakesladders-mode" value="classic"/);
  assert.match(app, /value="varied"/);
  const lobbyModeBlock = app.match(/gameId === 'snakesladders' \? `[\s\S]*?` : ''/);
  assert.ok(lobbyModeBlock);
  assert.doesNotMatch(lobbyModeBlock[0], /ready\.host \|\| ready\.guest \? 'disabled'/);
  assert.match(app, /Mengganti mode akan mengatur ulang status Siap kedua pemain/);
  assert.match(app, /inputs\.forEach\(input => \{ input\.disabled = true; \}\)/);
  assert.match(service, /'lobby\/ready\/host': false/);
  assert.match(service, /'lobby\/ready\/guest': false/);
  assert.match(service, /lobby\/gameSettings\/snakesLadders\/mode/);
});

test('papan menampilkan jalur ular/tangga sebagai badge dan daftar pasangan tanpa garis yang menimpa petak', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  const css = await read('../css/snakes-ladders.css');
  assert.match(game, /function buildBoardRouteLegend\(board\)/);
  assert.match(game, /sl-cell-route is-ladder/);
  assert.match(game, /sl-cell-route is-snake/);
  assert.match(game, /JALUR TANGGA/);
  assert.match(game, /JALUR ULAR/);
  assert.match(game, /item\.from/);
  assert.match(game, /item\.to/);
  assert.doesNotMatch(game, /buildSnakesLaddersRouteSvg/);
  assert.doesNotMatch(game, /sl-board-routes/);
  assert.match(css, /\.sl-ldr-edition \.sl-cell-title\s*\{[\s\S]*?overflow:visible/);
  assert.match(css, /\.sl-cell-art,\s*\.sl-ldr-edition \.sl-cell-title/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /\.sl-route-guide/);
  assert.match(css, /\.sl-route-pair/);
});

test('panel tantangan menampilkan Player 1 dan Player 2 dengan nama aktual dan ACK pasangan yang benar', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  assert.match(game, /const assignedRole = challenge\.role === 'guest' \? 'guest' : 'host'/);
  assert.match(game, /const assignedRole = challenge\.role === 'guest' \? 'guest' : 'host'/);
  assert.match(game, /hasAck\('host'\)/);
  assert.match(game, /hasAck\('guest'\)/);
  assert.match(game, /PLAYER 1<\/small><b>\$\{esc\(names\.host\)\}/);
  assert.match(game, /PLAYER 2<\/small><b>\$\{esc\(names\.guest\)\}/);
});


test('papan mobile menyusun 50 kotak dalam 5 kolom x 10 baris dengan jalur zig-zag tetap benar', () => {
  const cells = buildSnakesLaddersBoardCells(5, 10);
  assert.equal(cells.length, 50);
  assert.deepEqual(cells[0], { square: 50, row: 0, col: 0 });
  assert.deepEqual(cells[4], { square: 46, row: 0, col: 4 });
  assert.deepEqual(cells[5], { square: 41, row: 1, col: 0 });
  assert.deepEqual(cells[49], { square: 5, row: 9, col: 4 });
  assert.equal(new Set(cells.map(cell => cell.square)).size, 50);
});

test('game Ular Tangga memilih papan portrait pada viewport sempit dan menggambar ulang saat resize', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  const css = await read('../css/snakes-ladders.css');
  assert.match(game, /window\.matchMedia/);
  assert.match(game, /max-width: 700px/);
  assert.match(game, /buildSnakesLaddersBoardCells\(layout\.columns, layout\.rows\)/);
  assert.match(game, /window.addEventListener\('resize', handleResize/);
  assert.match(game, /window.removeEventListener\('resize', handleResize/);
  assert.match(css, /grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(css, /grid-template-rows:repeat\(10,minmax\(0,1fr\)\)/);
});


test('50 petak LDR memiliki cerita dan kategori yang sesuai dengan edisi Truth or Dare', () => {
  assert.equal(SQUARE_STORIES.length, 50);
  assert.deepEqual(SQUARE_STORIES.map(item => item.square), Array.from({ length: 50 }, (_, index) => index + 1));
  assert.equal(getSquareStory(1).kind, 'start');
  assert.equal(getSquareStory(50).kind, 'finish');
  assert.equal(getSquareStory(3).kind, 'truth');
  assert.equal(getSquareStory(5).kind, 'dare');
  assert.equal(SNAKES_LADDERS_EMPTY_SQUARES.length, 14);
  assert.equal(SQUARE_STORIES.filter(item => item.kind === 'empty').length, 14);
  assert.ok(SQUARE_STORIES.filter(item => item.square > 1 && item.square < 50 && item.kind !== 'empty').every(item => item.pool && ['truth', 'dare', 'activity'].includes(item.kind)));
  assert.ok(SQUARE_STORIES.filter(item => item.kind === 'empty').every(item => !item.title && !item.icon && !item.pool));
  assert.ok(SQUARE_STORIES.some(item => item.title.includes('Video Call')));
  assert.ok(SQUARE_STORIES.some(item => item.title.includes('Bandara') || item.title.includes('airport') || item.title.includes('Airport')));
});

test('setiap petak cerita memiliki bank tantangan acak khusus dan tidak mengulang ID yang sama berturut-turut', () => {
  for (let square = 2; square <= 49; square += 1) {
    const story = getSquareStory(square);
    if (story.kind === 'empty') { assert.equal(selectSquareChallenge(square), null, `petak jeda ${square} tanpa tantangan`); continue; }
    const selected = selectSquareChallenge(square, '', () => 0.1);
    assert.ok(selected, `tantangan petak ${square}`);
    assert.equal(selected.square, square);
    assert.equal(selected.tileTitle, story.title);
    assert.equal(selected.tileKind, story.kind);
    assert.equal(selected.pool, story.pool);
    const next = selectSquareChallenge(square, selected.id, () => 0.1);
    assert.ok(next, `tantangan alternatif petak ${square}`);
    if (COUPLE_CHALLENGES.filter(item => item.pool === story.pool).length > 1) assert.notEqual(next.id, selected.id);
  }
  assert.equal(selectSquareChallenge(1), null);
  assert.equal(selectSquareChallenge(50), null);
});


test('petak jeda tidak mengunci fase challenge dan giliran otomatis diteruskan', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  const logic = await read('../js/games/snakes-ladders-logic.js');
  const css = await read('../css/snakes-ladders.css');
  assert.match(logic, /SNAKES_LADDERS_EMPTY_SQUARES = Object\.freeze\(\[6, 8, 13, 18, 20, 24, 26, 29, 32, 36, 41, 43, 46, 49\]\)/);
  assert.match(logic, /kind: 'empty', pool: ''/);
  assert.match(logic, /if \(!story \|\| !story\.pool\) return null/);
  assert.match(game, /phase: winner \? 'result' : challenge \? 'challenge' : 'playing'/);
  assert.match(game, /positions, currentTurn: challenge \? requestRole : nextTurn/);
  assert.match(game, /tileKind: getSquareStory\(move\.landedOn\)\?\.kind/);
  assert.match(game, /Petak jeda · tanpa tantangan/);
  assert.match(css, /\.sl-cell\.is-empty/);
  assert.match(css, /margin-bottom:calc\(72px \+ env\(safe-area-inset-bottom/);
});

test('daftar rute menampilkan enam pasangan tangga dan enam pasangan ular pada papan Klasik', () => {
  assert.equal(CLASSIC_BOARD.ladders.length, 6);
  assert.equal(CLASSIC_BOARD.snakes.length, 6);
  assert.deepEqual(CLASSIC_BOARD.ladders[0], { from: 2, to: 10 });
  assert.deepEqual(CLASSIC_BOARD.snakes[0], { from: 12, to: 4 });
  for (const route of [...CLASSIC_BOARD.ladders, ...CLASSIC_BOARD.snakes]) {
    assert.ok(route.from >= 1 && route.from <= 50);
    assert.ok(route.to >= 1 && route.to <= 50);
  }
});


test('header memakai ilustrasi LDR referensi dan dipakai juga di preview homepage', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  const app = await read('../js/app.js');
  const css = await read('../css/snakes-ladders.css');
  assert.match(game, /ldr-date-night-header\.webp/);
  assert.match(app, /sl-home-reference-banner/);
  assert.match(app, /ldr-date-night-header\.webp/);
  assert.match(css, /\.sl-ldr-reference-banner/);
  assert.match(css, /aspect-ratio:1 \/ 2/);
  assert.match(css, /grid-template-rows:repeat\(10,minmax\(0,1fr\)\)/);
});


test('pion Ular Tangga memakai karakter/foto dan pilihan avatar tersinkronisasi melalui Firebase', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  const rules = JSON.parse(await read('../firebase-database.rules.json'));
  const avatarRules = rules.rules.roomGames.$roomCode.$sessionId.snakeLaddersAvatars;
  assert.match(game, /snakeLaddersAvatars/);
  assert.match(game, /SL_CHARACTERS = \[/);
  assert.match(game, /Pilih karakter kamu/);
  assert.match(game, /data-sl-character/);
  assert.match(game, /data-sl-avatar-file/);
  assert.match(game, /Pilih foto \/ ambil selfie/);
  assert.match(game, /function avatarFaceMarkup/);
  assert.match(game, /sl-token-face/);
  assert.match(game, /onValue\(avatarsRef/);
  assert.match(game, /await set\(avatarRef, value\)/);
  assert.match(avatarRules['.read'], /gameId.*snakesladders/);
  assert.match(avatarRules.$role['.write'], /auth\.uid/);
  assert.match(avatarRules.$role['.validate'], /data:image/);
  assert.match(avatarRules.$role['.validate'], /character:/);
});

test('animasi pion berjalan per petak dan memiliki transisi khusus pada ular/tangga', async () => {
  const game = await read('../js/games/snakes-ladders.js');
  const css = await read('../css/snakes-ladders.css');
  assert.match(game, /function movingPawnMarkup\(layout, visibleCells\)/);
  assert.match(game, /--pawn-from-x:/);
  assert.match(game, /--pawn-to-x:/);
  assert.match(game, /startedAtPerf/);
  assert.match(game, /const rollStartedAt = Number\(lastRoll\.at\) \|\| clockNow/);
  assert.match(game, /fromSquare: previousSquare, square: destination, kind: 'stepping', duration: 480/);
  assert.match(game, /ladder-jump/);
  assert.match(game, /snake-slide/);
  assert.match(game, /displayPositions\[movingRole\] = step\.square/);
  assert.match(css, /@keyframes sl-pawn-travel/);
  assert.match(css, /@keyframes sl-pawn-ladder-travel/);
  assert.match(css, /@keyframes sl-pawn-snake-travel/);
  assert.match(css, /\.sl-moving-pawn-layer/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});
