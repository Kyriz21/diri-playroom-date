import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GAME_CATALOG } from '../js/constants.js';
import { needsExplicitLobby, isSelectableGameId } from '../js/room-utils.js';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

 test('every selectable shared activity uses the same explicit room lobby', () => {
  const active = GAME_CATALOG.filter((game) => game.state === 'active');
  assert.ok(active.length >= 9);
  for (const game of active) {
    assert.equal(needsExplicitLobby(game.id), true, `${game.id} should use the room lobby`);
  }
  for (const game of GAME_CATALOG.filter((item) => item.state !== 'active')) {
    assert.equal(needsExplicitLobby(game.id), false, `${game.id} is archived`);
  }
});

test('starting a rematch clears the previous result and pending return request', async () => {
  const source = await read('../js/services/room-service.js');
  const start = source.slice(source.indexOf('export async function startSelectedGame'), source.indexOf('export async function requestReturnToLobby'));
  assert.match(start, /'lobby\/activeSession': session/);
  assert.match(start, /'lobby\/lastResult': null/);
  assert.match(start, /'lobby\/returnRequest': null/);
  assert.match(start, /'lobby\/ready\/host'\] = false/);
  assert.match(start, /'lobby\/ready\/guest'\] = false/);
});

test('guest requests a shared return while host performs the actual lobby transition', async () => {
  const source = await read('../js/services/room-service.js');
  const request = source.slice(source.indexOf('export async function requestReturnToLobby'), source.indexOf('export async function returnToLobby'));
  const transition = source.slice(source.indexOf('export async function returnToLobby'), source.indexOf('export async function leaveRoom'));
  assert.match(request, /getPlayerRole\(room, uid\) !== 'guest'/);
  assert.match(request, /lobby\/returnRequest/);
  assert.match(transition, /getPlayerRole\(room, uid\) !== 'host'/);
  assert.match(transition, /cleanupDeferred: true/);
  assert.doesNotMatch(transition, /remove\(/);
  assert.match(transition, /'lobby\/activeSession': null/);
  assert.match(transition, /'lobby\/lastResult':/);
  assert.match(transition, /'lobby\/ready\/host': false/);
  assert.match(transition, /'lobby\/ready\/guest': false/);
});

test('leaving a room gives Host and Guest distinct safe actions', async () => {
  const source = await read('../js/services/room-service.js');
  const leave = source.slice(source.indexOf('export async function leaveRoom'), source.indexOf('export async function clearLobbyAfterGuestDeparture'));
  assert.match(leave, /if \(role === 'host'\)/);
  assert.match(leave, /remove\(roomRef\(code\)\)/);
  assert.match(leave, /guest: null/);
  assert.match(leave, /'lobby\/ready\/guest': false/);
  assert.match(leave, /'lobby\/ready\/host': false/);
  assert.doesNotMatch(leave, /'lobby\/lastResult': null/);
});

test('lobby UI exposes replay readiness and room close/leave after a result', async () => {
  const app = await read('../js/app.js');
  assert.match(app, /brain-lobby-postgame/);
  assert.match(app, /Saya siap main ulang/);
  assert.match(app, /current\.role === 'host' \? 'Bubarkan room' : 'Keluar room'/);
  assert.match(app, /data-action="start-room-game"/);
  assert.match(app, /data-action="leave-room"/);
});

test('Host handles Guest return requests and Guest does not delete the shared room', async () => {
  const app = await read('../js/app.js');
  assert.match(app, /returnRequest\?\.sessionId === activeSession\.sessionId/);
  assert.match(app, /backend\.rooms\.returnToLobby/);
  assert.match(app, /backend\.rooms\.requestReturnToLobby/);
  const service = await read('../js/services/room-service.js');
  const leaveFunction = service.slice(service.indexOf('export async function leaveRoom'), service.indexOf('export async function clearLobbyAfterGuestDeparture'));
  const guestLeave = leaveFunction.slice(leaveFunction.indexOf('await update(roomRef(code)'));
  assert.doesNotMatch(guestLeave, /remove\(roomRef\(code\)\)/);
});

test('Firebase Rules allow only the owner or a one-way reset to change readiness', async () => {
  const rules = JSON.parse(await read('../firebase-database.rules.json'));
  const readyWrite = rules.rules.rooms.$roomCode.lobby.ready.$role['.write'];
  assert.match(readyWrite, /newData\.val\(\) === false/);
  assert.match(readyWrite, /host.*auth\.uid/);
  assert.match(readyWrite, /guest.*auth\.uid/);
  const resultWrite = rules.rules.rooms.$roomCode.lobby.lastResult['.write'];
  assert.match(resultWrite, /host.*auth\.uid/);
  assert.doesNotMatch(resultWrite, /guest/);
});

test('all multiplayer game result screens expose a return-to-lobby action', async () => {
  const cases = [
    ['../js/games/draw-together.js', /data-dt-action="finish"/, /onBack\?\.\(\{ finished: true \}\)/],
    ['../js/games/guess-partner.js', /data-gp-action="finish"/, /onBack\?\.\(\{ finished: true \}\)/],
    ['../js/games/bomb-storm.js', /data-bs-action="finish"/, /onBack\?\.\(\{finished:true\}\)/],
    ['../js/games/balloon-pop.js', /data-bp-action="finish"/, /onBack\?\.\(\{finished:true\}\)/],
    ['../js/games/love-match.js', /local \? 'replay' : 'finish'/, /action === 'finish'.*onBack\?\.\(\{ finished: true \}\)/s],
    ['../js/games/color-match.js', /standalone \? 'replay' : 'finish'/, /action === 'finish'.*onBack\?\.\(\{ finished: true \}\)/s],
    ['../js/games/iq-duel.js', /localResult \? 'replay' : 'finish'/, /action === 'finish'.*onBack\?\.\(\{ finished: true \}\)/s],
    ['../js/games/arcade.js', /data-ar-action="back-to-lobby"/, /onBack\?\.\(\{ finished: true \}\)/],
    ['../js/games/typing-race.js', /data-tr-action="finish"/, /onBack\?\.\(\{ finished: true \}\)/],
    ['../js/games/engine.js', /data-action="finish-room"/, /onBack\?\.\(\{finished:true\}\)/],
    ['../js/games/bomber-arena.js', /data-ba-action="finish"/, /onBack\?\.\(\{ finished: true \}\)/],
    ['../js/games/elemental-duo.js', /data-ed-action="finish"/, /onBack\?\.\(\{ finished: true \}\)/]
  ];
  for (const [path, markupPattern, handlerPattern] of cases) {
    const source = await read(path);
    assert.match(source, markupPattern, `${path} needs a result button`);
    assert.match(source, handlerPattern, `${path} needs a finished lobby callback`);
  }
});

test('host can delete the ended room game payload before a new session starts', async () => {
  const rules = JSON.parse(await read('../firebase-database.rules.json'));
  const roomGameRoomRule = rules.rules.roomGames.$roomCode['.write'];
  const privateRoomRule = rules.rules.privateRooms.$roomCode['.write'];
  assert.match(roomGameRoomRule, /host.*auth\.uid/);
  assert.match(roomGameRoomRule, /!newData\.exists\(\)/);
  assert.match(privateRoomRule, /host.*auth\.uid/);
  assert.match(privateRoomRule, /!newData\.exists\(\)/);
});

test('old session payload is preserved in post-game lobby and cleaned before rematch', async () => {
  const source = await read('../js/services/room-service.js');
  const transition = source.slice(source.indexOf('export async function returnToLobby'), source.indexOf('export async function leaveRoom'));
  assert.match(transition, /'lobby\/activeSession': null/);
  assert.match(transition, /cleanupDeferred: true/);
  assert.doesNotMatch(transition, /remove\(/);
  const start = source.slice(source.indexOf('export async function startSelectedGame'), source.indexOf('export async function requestReturnToLobby'));
  assert.match(start, /if \(room\.lobby\?\.lastResult\)/);
  assert.match(start, /remove\(ref\(db, `roomGames/);
  assert.match(start, /remove\(ref\(db, `privateRooms/);
  const cleanup = source.slice(source.indexOf('export async function clearLobbyAfterGuestDeparture'), source.indexOf('export async function clearDisconnectedGuest'));
  assert.match(cleanup, /room\.lobby\?\.lastResult/);
  assert.match(cleanup, /remove\(ref\(db, `roomGames/);
  const app = await read('../js/app.js');
  assert.match(app, /backend\.rooms\.requestReturnToLobby/);
});

test('guest join and leave preserve the previous result marker until Host cleanup or rematch', async () => {
  const source = await read('../js/services/room-service.js');
  const join = source.slice(source.indexOf('export async function joinRoom'), source.indexOf('export async function readRoom'));
  const leave = source.slice(source.indexOf('export async function leaveRoom'), source.indexOf('export async function clearLobbyAfterGuestDeparture'));
  assert.doesNotMatch(join, /'lobby\/lastResult': null/);
  const guestBranch = leave.slice(leave.indexOf('await update(roomRef(code)'));
  assert.doesNotMatch(guestBranch, /'lobby\/lastResult': null/);
  const start = source.slice(source.indexOf('export async function startSelectedGame'), source.indexOf('export async function requestReturnToLobby'));
  assert.match(start, /'lobby\/lastResult': null/);
});
