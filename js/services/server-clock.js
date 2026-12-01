/**
 * Shared server-aligned clock for multiplayer games.
 *
 * Firebase exposes an estimated serverTimeOffset at /.info/serverTimeOffset.
 * We capture that estimate once and advance it with a monotonic clock so local
 * wall-clock changes (manual clock edits, carrier/NTP corrections) do not alter
 * an active match countdown.
 */
let sharedClock = null;


/**
 * Firebase offset subscription gated by Realtime Database connectivity.
 * The SDK can expose a default offset before a server connection is ready;
 * do not mark that default sample as synchronized until /.info/connected is true.
 */
export function createFirebaseOffsetSubscription(database, makeRef, subscribe) {
  if (!database || typeof makeRef !== 'function' || typeof subscribe !== 'function') {
    throw new TypeError('createFirebaseOffsetSubscription requires database, ref, and onValue adapters.');
  }

  return (onOffset, onError) => {
    let connected = false;
    let offsetValue = null;
    const emitIfReady = () => {
      if (connected && offsetValue !== null) onOffset(offsetValue);
    };
    const stopConnected = subscribe(
      makeRef(database, '.info/connected'),
      snapshot => {
        connected = snapshot.val() === true;
        emitIfReady();
      },
      onError
    );
    const stopOffset = subscribe(
      makeRef(database, '.info/serverTimeOffset'),
      snapshot => {
        const value = Number(snapshot.val());
        offsetValue = Number.isFinite(value) ? value : null;
        emitIfReady();
      },
      onError
    );

    return () => {
      try { stopConnected?.(); } finally { stopOffset?.(); }
    };
  };
}

export function createServerClock(subscribeOffset, {
  wallNow = () => Date.now(),
  monotonicNow = () => globalThis.performance?.now?.() ?? Date.now()
} = {}) {
  if (typeof subscribeOffset !== 'function') {
    throw new TypeError('createServerClock requires a Firebase offset subscription function.');
  }

  let synchronized = false;
  let offsetMs = 0;
  let anchorServerMs = 0;
  let anchorMonotonicMs = 0;
  let lastError = null;
  let closed = false;
  const syncListeners = new Set();
  const errorListeners = new Set();

  const now = () => {
    if (!synchronized || closed) return null;
    return Math.round(anchorServerMs + Math.max(0, monotonicNow() - anchorMonotonicMs));
  };

  const handleOffset = value => {
    const nextOffset = Number(value);
    if (!Number.isFinite(nextOffset) || closed) return;

    const monotonicSample = monotonicNow();
    const serverSample = wallNow() + nextOffset;
    // Re-anchor whenever Firebase refreshes its offset estimate. Between
    // updates, now() advances from performance.now(), not Date.now().
    anchorServerMs = serverSample;
    anchorMonotonicMs = monotonicSample;
    offsetMs = nextOffset;
    synchronized = true;
    lastError = null;

    const snapshot = { now: now(), offsetMs, synchronized: true };
    for (const listener of [...syncListeners]) {
      try { listener(snapshot); } catch { /* A UI listener must not break the clock. */ }
    }
  };

  const handleError = error => {
    lastError = error instanceof Error ? error : new Error(String(error || 'Firebase clock subscription failed.'));
    for (const listener of [...errorListeners]) {
      try { listener(lastError); } catch { /* Error observers are isolated. */ }
    }
  };

  const unsubscribe = subscribeOffset(handleOffset, handleError);

  function onSync(listener) {
    if (typeof listener !== 'function') return () => {};
    syncListeners.add(listener);
    if (synchronized) listener({ now: now(), offsetMs, synchronized: true });
    return () => syncListeners.delete(listener);
  }

  function onError(listener) {
    if (typeof listener !== 'function') return () => {};
    errorListeners.add(listener);
    if (lastError) listener(lastError);
    return () => errorListeners.delete(listener);
  }

  function waitForSync(timeoutMs = 8000) {
    if (synchronized) return Promise.resolve(now());
    if (closed) return Promise.reject(new Error('Server clock sudah dihentikan.'));

    return new Promise((resolve, reject) => {
      let settled = false;
      let stop = () => {};
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        stop();
        const suffix = lastError?.message ? ` (${lastError.message})` : '';
        reject(new Error(`Belum dapat menyinkronkan waktu dengan Firebase${suffix}. Periksa koneksi internet lalu coba lagi.`));
      }, Math.max(250, Number(timeoutMs) || 8000));

      stop = onSync(snapshot => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        stop();
        resolve(snapshot.now);
      });
    });
  }

  function destroy() {
    if (closed) return;
    closed = true;
    try { unsubscribe?.(); } catch { /* Ignore unsubscribe errors during teardown. */ }
    syncListeners.clear();
    errorListeners.clear();
  }

  return {
    now,
    onSync,
    onError,
    waitForSync,
    destroy,
    get isSynced() { return synchronized && !closed; },
    get offsetMs() { return offsetMs; },
    get lastError() { return lastError; }
  };
}

/** Return one app-wide clock instance so all active games share one offset feed. */
export function getSharedServerClock(subscribeOffset) {
  if (!sharedClock) sharedClock = createServerClock(subscribeOffset);
  return sharedClock;
}
