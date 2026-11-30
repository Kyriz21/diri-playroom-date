import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCADE_STAGES, ARCADE_STAGE_DURATION_MS, ARCADE_AVATARS,
  arcadeHash, createArcadeEntities, createArcadePlayer, getArcadeLane,
  getArcadeEntityPosition, stepArcadePlayer, stepArcadeFrame, ARCADE_PHYSICS_STEP_SECONDS, ARCADE_MAX_FRAME_DELTA_SECONDS, getArcadeRemaining, getArcadeWinner
} from '../js/games/arcade-logic.js';

test('One Tap hanya memiliki satu permainan selama 60 detik', () => {
  assert.equal(ARCADE_STAGES.length, 1);
  assert.equal(ARCADE_STAGES[0].id, 'one-tap');
  assert.equal(ARCADE_STAGES[0].name, 'One Tap');
  assert.equal(ARCADE_STAGES[0].type, 'flappy');
  assert.equal(ARCADE_STAGE_DURATION_MS, 60000);
  assert.match(ARCADE_STAGES[0].hint, /Ketuk arena atau tombol TAP/);
});

test('Arcade menyediakan dua belas avatar cadangan yang aman', () => {
  assert.equal(ARCADE_AVATARS.length, 12);
  assert.equal(new Set(ARCADE_AVATARS.map(item => item.id)).size, 12);
  assert.ok(ARCADE_AVATARS.every(item => item.emoji && item.name));
});

test('kedua pemain menerima urutan pipa deterministik yang sama pada satu jalur bersama', () => {
  const hostA = createArcadeEntities(12345, 0, 'host');
  const hostB = createArcadeEntities(12345, 0, 'host');
  const guest = createArcadeEntities(12345, 0, 'guest');
  assert.deepEqual(hostA, hostB);
  assert.equal(hostA.length, 22);
  assert.equal(guest.length, 22);
  assert.ok(hostA.every(entity => entity.kind === 'gate' && entity.gapSize >= 0.29));
  assert.ok(guest.every(entity => entity.kind === 'gate'));
  assert.deepEqual(hostA, guest, 'pipa host dan guest harus berada pada lintasan dan waktu yang sama');
  assert.ok(hostA.every(entity => entity.startX > 1 && entity.direction < 0));
});

test('hash arena stabil dan berubah jika seed atau nomor pipa berbeda', () => {
  assert.equal(arcadeHash(9, 0, 4), arcadeHash(9, 0, 4));
  assert.notEqual(arcadeHash(9, 0, 4), arcadeHash(10, 0, 4));
  assert.notEqual(arcadeHash(9, 0, 4), arcadeHash(9, 0, 5));
});

test('Player 1 dan Player 2 mulai pada koordinat X yang sama di tengah arena', () => {
  const host = createArcadePlayer('host');
  const guest = createArcadePlayer('guest');
  assert.equal(host.x, 0.5);
  assert.equal(guest.x, 0.5);
  assert.equal(host.y, 0.5);
  assert.equal(guest.y, 0.5);
  assert.equal(host.lives, 3);
  assert.equal(guest.lives, 3);
  assert.ok(getArcadeLane('host').direction < 0);
  assert.equal(getArcadeLane('host').start, getArcadeLane('guest').start);
  assert.equal(getArcadeLane('host').direction, getArcadeLane('guest').direction);
});

test('tap pada One Tap memberi flap ke atas, gravitasi menarik karakter ke bawah', () => {
  const player = createArcadePlayer('host');
  const hopped = stepArcadePlayer({ player, role: 'host', input: { jumpPressed: true }, dt: 1 / 60, now: 1000 }).player;
  assert.ok(hopped.y < player.y);
  const falling = stepArcadePlayer({ player: hopped, role: 'host', input: {}, dt: 0.6, now: 1600 }).player;
  assert.ok(falling.y > hopped.y);
});

test('posisi pipa bergerak melintasi jalur dan berhenti di luar arena setelah masa aktif', () => {
  const entity = createArcadeEntities(99, 0, 'host')[0];
  assert.equal(getArcadeEntityPosition(entity, entity.spawnAt - 1), null);
  const first = getArcadeEntityPosition(entity, entity.spawnAt + 500);
  const later = getArcadeEntityPosition(entity, entity.spawnAt + 1500);
  assert.ok(first && later);
  assert.ok(later.x < first.x);
  assert.equal(later.gapY, entity.gapY);
  assert.equal(getArcadeEntityPosition(entity, entity.spawnAt + entity.lifeMs + 1), null);
});

test('berhasil melewati celah pipa menambah skor sepuluh poin satu kali', () => {
  const player = createArcadePlayer('host');
  const gate = {
    id: 'safe-gate', kind: 'gate', startX: 0.24, direction: -1, distance: 0.1,
    gapY: 0.5, gapSize: 0.6, spawnAt: 0, lifeMs: 1000, value: 10
  };
  const crossed = stepArcadePlayer({ player, role: 'host', entities: [gate], elapsedMs: 900, dt: 0, now: 1000 });
  assert.equal(crossed.player.score, 10);
  assert.equal(crossed.player.gatesPassed, 1);
  const again = stepArcadePlayer({ player: crossed.player, role: 'host', entities: [gate], elapsedMs: 950, dt: 0, now: 1050 });
  assert.equal(again.player.score, 10);
  assert.equal(again.player.gatesPassed, 1);
});

test('menabrak pipa di luar celah mengurangi satu nyawa dan memberi invulnerability singkat', () => {
  const player = createArcadePlayer('host', { y: 0.2 });
  const gate = {
    id: 'hit-gate', kind: 'gate', startX: 0.5, direction: -1, distance: 0.01,
    gapY: 0.5, gapSize: 0.2, spawnAt: 0, lifeMs: 1000, value: 10
  };
  const hit = stepArcadePlayer({ player, role: 'host', entities: [gate], elapsedMs: 10, dt: 0, now: 1000 });
  assert.equal(hit.player.lives, 2);
  assert.ok(hit.player.invulnerableUntil > 1000);
  const protectedHit = stepArcadePlayer({ player: hit.player, role: 'host', entities: [{ ...gate, id: 'second-hit' }], elapsedMs: 20, dt: 0, now: 1200 });
  assert.equal(protectedHit.player.lives, 2);
});

test('menyentuh batas atas atau lantai mengurangi nyawa, tanpa menurunkan nyawa di bawah nol', () => {
  const player = createArcadePlayer('guest', { y: 0.99 });
  const hit = stepArcadePlayer({ player, role: 'guest', dt: 0, now: 1000 });
  assert.equal(hit.player.lives, 2);
  assert.equal(hit.player.y, 0.5);
  const dead = stepArcadePlayer({ player: createArcadePlayer('guest', { lives: 0 }), role: 'guest', input: { jumpPressed: true }, dt: 1, now: 3000 });
  assert.equal(dead.player.lives, 0);
});

test('timer 60 detik dibatasi dan rekap memilih pemenang berdasarkan jumlah gerbang', () => {
  assert.equal(getArcadeRemaining(1000, 60000, 500), 60000);
  assert.equal(getArcadeRemaining(1000, 60000, 1000), 60000);
  assert.equal(getArcadeRemaining(1000, 60000, 61500), 0);
  assert.deepEqual(getArcadeWinner({ host: { score: 90, gatesPassed: 9 }, guest: { score: 80, gatesPassed: 8 } }), {
    hostScore: 90, guestScore: 80, hostGates: 9, guestGates: 8, winner: 'host'
  });
  assert.equal(getArcadeWinner({ host: { score: 50 }, guest: { score: 50 } }).winner, 'draw');
});


test('One Tap mengakhiri pertandingan ketika salah satu pemain kehabisan nyawa', () => {
  assert.equal(getArcadeWinner({ host: { lives: 0, score: 80 }, guest: { lives: 2, score: 20 } }).winner, 'guest');
  assert.equal(getArcadeWinner({ host: { lives: 1, score: 10 }, guest: { lives: 0, score: 90 } }).winner, 'host');
  assert.equal(getArcadeWinner({ host: { lives: 0, score: 90 }, guest: { lives: 0, score: 80 } }).winner, 'draw');
});

test('hasil berbasis skor tetap kompatibel untuk data lama tanpa field lives', () => {
  assert.equal(getArcadeWinner({ host: { score: 90 }, guest: { score: 80 } }).winner, 'host');
  assert.equal(getArcadeWinner({ host: { score: 50 }, guest: { score: 50 } }).winner, 'draw');
});

test('fisika fixed-step 120 Hz menghasilkan lintasan setara pada 30, 60, dan 144 FPS', () => {
  assert.equal(ARCADE_PHYSICS_STEP_SECONDS, 1 / 120);
  assert.equal(ARCADE_MAX_FRAME_DELTA_SECONDS, 0.1);
  const simulate = fps => {
    let player = createArcadePlayer('host');
    let accumulator = 0;
    let jumpQueued = false;
    const frameCount = Math.round(fps * 0.2);
    for (let frame = 0; frame < frameCount; frame += 1) {
      const result = stepArcadeFrame({
        player, role: 'host', frameDt: 1 / fps, accumulator,
        input: { jumpPressed: frame === 0 || jumpQueued },
        elapsedMs: (frame + 1) * 1000 / fps, now: 1000 + (frame + 1) * 1000 / fps
      });
      player = result.player;
      accumulator = result.accumulator;
      jumpQueued = result.jumpQueued;
    }
    return { player, accumulator };
  };
  const at10 = simulate(10).player;
  const at30 = simulate(30).player;
  const at60 = simulate(60).player;
  const at144 = simulate(144).player;
  assert.ok(Math.abs(at10.y - at30.y) < 0.002);
  assert.ok(Math.abs(at10.vy - at30.vy) < 0.002);
  assert.ok(Math.abs(at30.y - at60.y) < 0.002);
  assert.ok(Math.abs(at30.vy - at60.vy) < 0.002);
  assert.ok(Math.abs(at30.y - at144.y) < 0.003);
  assert.ok(Math.abs(at30.vy - at144.vy) < 0.003);
});

test('input jump tersimpan saat frame high-refresh belum mencapai satu physics step', () => {
  const first = stepArcadeFrame({ player: createArcadePlayer('host'), role: 'host', frameDt: 1 / 144, input: { jumpPressed: true } });
  assert.equal(first.steps, 0);
  assert.equal(first.jumpQueued, true);
  const second = stepArcadeFrame({ player: first.player, role: 'host', frameDt: 1 / 144, accumulator: first.accumulator, input: { jumpPressed: first.jumpQueued } });
  assert.equal(second.steps, 1);
  assert.ok(second.player.y < 0.5);
});
