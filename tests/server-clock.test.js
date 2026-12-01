import test from 'node:test';
import assert from 'node:assert/strict';
import { createFirebaseOffsetSubscription, createServerClock } from '../js/services/server-clock.js';

function fakeSubscription() {
  let onOffset;
  let onError;
  let unsubscribed = false;
  return {
    subscribe: (next, error) => {
      onOffset = next;
      onError = error;
      return () => { unsubscribed = true; };
    },
    publish(value) { onOffset(value); },
    fail(error) { onError(error); },
    get unsubscribed() { return unsubscribed; }
  };
}

test('server clock aligns devices with different local wall clocks using Firebase offset', () => {
  const hostFeed = fakeSubscription();
  const guestFeed = fakeSubscription();
  let hostWall = 1_000_000;
  let guestWall = 980_000;
  let hostMono = 100;
  let guestMono = 500;

  const host = createServerClock(hostFeed.subscribe, { wallNow: () => hostWall, monotonicNow: () => hostMono });
  const guest = createServerClock(guestFeed.subscribe, { wallNow: () => guestWall, monotonicNow: () => guestMono });

  hostFeed.publish(20_000);
  guestFeed.publish(40_000);

  assert.equal(host.now(), 1_020_000);
  assert.equal(guest.now(), 1_020_000);
  assert.equal(host.now(), guest.now());

  host.destroy();
  guest.destroy();
  assert.equal(hostFeed.unsubscribed, true);
  assert.equal(guestFeed.unsubscribed, true);
});

test('server clock advances monotonically even when the device wall clock jumps', () => {
  const feed = fakeSubscription();
  let wall = 5_000_000;
  let mono = 10_000;
  const clock = createServerClock(feed.subscribe, { wallNow: () => wall, monotonicNow: () => mono });
  feed.publish(12_000);

  const before = clock.now();
  wall += 3_600_000; // User/device clock is changed while the match is running.
  mono += 2_500;
  assert.equal(clock.now(), before + 2_500);

  clock.destroy();
});

test('server clock accepts a refreshed Firebase offset and remains monotonic afterward', () => {
  const feed = fakeSubscription();
  let wall = 2_000_000;
  let mono = 1_000;
  const clock = createServerClock(feed.subscribe, { wallNow: () => wall, monotonicNow: () => mono });
  feed.publish(10_000);
  mono += 1_000;
  assert.equal(clock.now(), 2_011_000);

  // Firebase refreshes its offset after detecting that the client clock moved.
  wall += 50_000;
  feed.publish(-39_000);
  assert.equal(clock.now(), 2_011_000);
  mono += 750;
  assert.equal(clock.now(), 2_011_750);

  clock.destroy();
});

test('waitForSync resolves only after the initial server offset arrives', async () => {
  const feed = fakeSubscription();
  let wall = 100_000;
  let mono = 0;
  const clock = createServerClock(feed.subscribe, { wallNow: () => wall, monotonicNow: () => mono });
  const waiting = clock.waitForSync(1_000);
  feed.publish(2_500);
  assert.equal(await waiting, 102_500);
  assert.equal(clock.isSynced, true);
  clock.destroy();
});


test('Firebase server offset is not treated as synchronized until Realtime Database is connected', () => {
  const handlers = new Map();
  const emitted = [];
  const subscribe = (path, next, error) => {
    handlers.set(path, { next, error });
    return () => handlers.delete(path);
  };
  const subscription = createFirebaseOffsetSubscription({}, (_db, path) => path, subscribe);
  const stop = subscription(value => emitted.push(value), () => {});

  handlers.get('.info/serverTimeOffset').next({ val: () => 12_000 });
  assert.deepEqual(emitted, [], 'default offset cannot sync a disconnected client');

  handlers.get('.info/connected').next({ val: () => true });
  assert.deepEqual(emitted, [12_000]);

  handlers.get('.info/connected').next({ val: () => false });
  handlers.get('.info/serverTimeOffset').next({ val: () => 15_000 });
  assert.deepEqual(emitted, [12_000], 'offset updates while disconnected are held');

  handlers.get('.info/connected').next({ val: () => true });
  assert.deepEqual(emitted, [12_000, 15_000]);
  stop();
  assert.equal(handlers.size, 0);
});
