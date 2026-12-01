import { db, ref, get, set, onValue, runTransaction } from '../firebase.js';
import { createFirebaseOffsetSubscription, getSharedServerClock } from '../services/server-clock.js';
import {
  TYPE_RACE_DURATION_MS, TYPE_RACE_START_DELAY_MS, chooseTypingPrompt,
  getTypingMetrics, getTypingElapsedMs, compareTypingResults, formatTypingTime
} from './typing-race-logic.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
const roleNames = { host: 'Player 1', guest: 'Player 2' };
const roleAvatars = { host: '🐱', guest: '🐰' };

export function mountTypingRace(root, context) {
  const { code, session, room, role, onBack, toast = () => {} } = context;
  const base = `roomGames/${code}/${session.sessionId}/public`;
  const baseRef = ref(db, base);
  const metaRef = ref(db, `${base}/meta`);
  const serverClock = getSharedServerClock(createFirebaseOffsetSubscription(db, ref, onValue));
  const serverNow = () => serverClock.now();
  const names = { host: room.host?.name || 'Player 1', guest: room.guest?.name || 'Player 2' };
  let pub = {};
  let typedDraft = '';
  let hydrated = false;
  let renderedPhase = '';
  let unsubscribe = null;
  let timer = null;
  let syncTimer = null;
  let myCompletedAt = null;
  let finishing = false;
  let starting = false;
  let destroyed = false;
  let inputFocusedForStart = false;

  const promptText = () => String(pub.prompt?.text || '');
  const myProgress = () => ({ ...(pub.progress?.[role] || {}), typed: typedDraft });
  const startedAt = () => Number(pub.meta?.startedAt || 0);
  const deadlineAt = () => Number(pub.meta?.deadlineAt || (startedAt() + TYPE_RACE_DURATION_MS));

  function localProgressSnapshot() {
    const item = { ...(pub.progress?.[role] || {}), typed: typedDraft };
    if (myCompletedAt) {
      item.startedAt = Number(item.startedAt) || startedAt();
      item.completedAt = Number(item.completedAt) || myCompletedAt;
      item.elapsedMs = Number(item.elapsedMs) || Math.max(1_000, myCompletedAt - (item.startedAt || startedAt()));
    }
    return item;
  }

  function metricsForProgress(item, now = (serverNow() ?? Date.now())) {
    const fallbackElapsed = Math.max(1_000, Math.min(TYPE_RACE_DURATION_MS, now - startedAt()));
    return getTypingMetrics(promptText(), item?.typed, getTypingElapsedMs(item, fallbackElapsed, startedAt()));
  }

  function promptMarkup(target, typed) {
    return [...target].map((character, index) => {
      const entered = typed[index];
      const state = entered === undefined ? (index === typed.length ? 'is-current' : 'is-pending') : entered === character ? 'is-correct' : 'is-error';
      const visible = character === ' ' ? '&nbsp;' : esc(character);
      return `<span class="${state}">${visible}</span>`;
    }).join('');
  }

  function setupPanel() {
    return `<section class="bm-panel tr-setup-panel"><span class="bm-tag">TYPING RACE · 2 PEMAIN</span><h2>Siapa paling cepat dan akurat?</h2><p>Kalian akan menerima teks yang sama. Ketik langsung dari keyboard atau layar sentuh. Huruf yang salah ditandai merah dan bisa diperbaiki dengan Backspace.</p><div class="tr-how-grid"><article><strong>01</strong><b>Teks yang sama</b><span>Kalimat dipilih acak dari bank teks Indonesia.</span></article><article><strong>02</strong><b>Balapan 60 detik</b><span>Mulai bersamaan setelah hitung mundur.</span></article><article><strong>03</strong><b>WPM & akurasi</b><span>Kecepatan dan ketepatan dihitung otomatis.</span></article></div><div class="tr-setup-footer">${role === 'host' ? '<button class="button button-primary" data-tr-action="start" ' + (starting ? 'disabled' : '') + '>Mulai balapan →</button>' : '<span class="tr-waiting-note"><i></i> Menunggu Player 1 memulai balapan…</span>'}<small>Gunakan keyboard fisik untuk pengalaman terbaik. Keyboard HP tetap didukung.</small></div></section>`;
  }

  function playerTrack(playerRole, progress, metrics) {
    const percent = metrics.progress;
    const complete = metrics.completed;
    return `<article class="tr-player-card ${playerRole === 'host' ? 'is-pink' : 'is-blue'}" data-tr-player="${playerRole}"><div class="tr-player-head"><span class="tr-player-avatar">${roleAvatars[playerRole]}</span><div class="tr-player-name"><small>${roleNames[playerRole]}</small><strong>${esc(names[playerRole])}</strong></div><span class="tr-player-state" data-tr-state="${playerRole}">${complete ? 'SELESAI ✓' : percent ? 'MENGETIK' : 'SIAP'}</span></div><div class="tr-race-track"><i class="tr-race-fill" data-tr-fill="${playerRole}" style="width:${percent}%"></i><span class="tr-race-runner" data-tr-runner="${playerRole}" style="left:${Math.min(100, Math.max(0, percent))}%">${roleAvatars[playerRole]}</span></div><div class="tr-player-metrics"><span><b data-tr-wpm="${playerRole}">${metrics.wpm}</b><small>WPM</small></span><span><b data-tr-accuracy="${playerRole}">${metrics.accuracy}%</b><small>AKURASI</small></span><span><b data-tr-chars="${playerRole}">${metrics.correctChars}</b><small>HURUF BENAR</small></span></div></article>`;
  }

  function playPanel() {
    const target = promptText();
    const now = serverNow() ?? Date.now();
    const clockReady = serverClock.isSynced;
    const ownItem = localProgressSnapshot();
    const ownMetrics = metricsForProgress(ownItem, now);
    const progress = pub.progress || {};
    const tracks = ['host', 'guest'].map(playerRole => {
      const item = playerRole === role ? ownItem : (progress[playerRole] || {});
      return playerTrack(playerRole, item, metricsForProgress(item, now));
    }).join('');
    const hasStarted = clockReady && now >= startedAt();
    const isDone = ownMetrics.completed || Boolean(myCompletedAt || pub.progress?.[role]?.completedAt);
    return `<section class="bm-panel tr-play-panel"><div class="tr-race-topline"><div><span class="bm-tag">${esc(pub.prompt?.category || 'TYPING RACE')}</span><strong data-tr-status>${hasStarted ? 'BALAPAN BERLANGSUNG' : 'BERSIAP…'}</strong></div><div class="tr-clock" data-tr-clock>${hasStarted ? formatTypingTime(deadlineAt() - now) : '00:03'}</div></div><div class="tr-race-players">${tracks}</div><div class="tr-prompt-label"><span>KETIK TEKS DI BAWAH INI</span><span>TEKS YANG SAMA UNTUK KEDUA PEMAIN</span></div><div class="tr-prompt" id="tr-prompt">${promptMarkup(target, typedDraft)}</div><label class="tr-input-label" for="tr-input">AREA MENGETIK</label><textarea id="tr-input" class="tr-input" data-tr-input rows="3" maxlength="${target.length}" placeholder="Mulai mengetik di sini…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${!hasStarted || isDone ? 'disabled' : ''}>${esc(typedDraft)}</textarea><div class="tr-input-footer"><span data-tr-help>${isDone ? 'Kamu sudah selesai. Menunggu pasangan…' : hasStarted ? 'Kesalahan ditandai merah · Backspace untuk memperbaiki' : 'Input akan terbuka setelah hitung mundur.'}</span><span><b data-tr-own-progress>${ownMetrics.progress}%</b> selesai</span></div></section>`;
  }

  function resultPanel() {
    const target = promptText();
    const progress = pub.progress || {};
    const elapsed = Math.max(1000, Math.min(TYPE_RACE_DURATION_MS, Number(pub.meta?.finishedAt || (serverNow() ?? Date.now())) - startedAt()));
    const result = compareTypingResults(target, progress.host || {}, progress.guest || {}, elapsed, startedAt());
    const winner = result.winner === 'draw' ? 'Hasil seri!' : `${names[result.winner]} menang!`;
    const cards = ['host', 'guest'].map(playerRole => {
      const metric = result.metrics[playerRole];
      const isWinner = result.winner === playerRole;
      return `<article class="tr-result-player ${playerRole === 'host' ? 'is-pink' : 'is-blue'} ${isWinner ? 'is-winner' : ''}"><span>${roleAvatars[playerRole]} ${roleNames[playerRole]}</span><h3>${esc(names[playerRole])}</h3><strong>${metric.wpm} <small>WPM</small></strong><div class="tr-result-stats"><span>${metric.accuracy}% akurasi</span><span>${metric.correctChars} huruf benar</span><span>${metric.errors} kesalahan</span><span>${formatTypingTime(metric.elapsedMs)} durasi</span></div>${isWinner ? '<b class="tr-winner-label">PEMENANG</b>' : ''}</article>`;
    }).join('');
    return `<section class="bm-panel tr-result-panel"><span class="bm-tag">HASIL TYPE RUSH</span><h2>${winner}</h2><p>Hasil dihitung dari kecepatan, ketepatan, dan waktu penyelesaian masing-masing pemain.</p><div class="tr-result-grid">${cards}</div><details class="tr-result-glossary" open><summary>Memahami hasil pertandingan</summary><div class="tr-glossary-grid"><article><b>WPM (Words Per Minute)</b><p>Perkiraan jumlah kata standar yang diketik per menit. Sistem memakai patokan 5 karakter termasuk spasi sebagai 1 kata, lalu menghitungnya berdasarkan waktu mengetik.</p></article><article><b>Akurasi</b><p>Persentase karakter yang benar dibandingkan seluruh karakter yang sudah diketik. Semakin tinggi persentasenya, semakin tepat ketikanmu.</p></article><article><b>Huruf benar</b><p>Jumlah karakter yang cocok dengan teks target pada posisi yang tepat.</p></article><article><b>Kesalahan</b><p>Jumlah karakter yang tidak cocok dengan teks target pada hasil akhir. Karakter yang sudah diperbaiki dengan Backspace tidak dihitung sebagai kesalahan akhir.</p></article><article><b>Progress</b><p>Persentase panjang teks yang sudah diketik. Progress menunjukkan seberapa jauh kamu mengetik, bukan seberapa banyak yang benar.</p></article><article><b>Waktu penyelesaian</b><p>Lama waktu sejak balapan dimulai sampai seluruh teks berhasil diketik dengan tepat.</p></article></div><p class="tr-glossary-winner"><b>Cara menentukan pemenang:</b> pemain yang menyelesaikan teks lebih dulu menang. Jika hanya satu pemain yang selesai, pemain itu menang. Jika tidak ada yang selesai dalam 60 detik, hasil dibandingkan berdasarkan huruf benar, akurasi, lalu WPM.</p></details><details class="tr-result-text"><summary>Lihat kembali teks balapan</summary><p>${esc(target)}</p></details><div class="bm-result-actions">${role === 'host' ? '<button class="button button-primary" data-tr-action="back">Kembali ke lobi</button>' : '<span class="tr-waiting-note"><i></i> Menunggu pembuat sesi kembali ke lobi…</span>'}</div></section>`;
  }

  function render() {
    if (destroyed) return;
    const phase = pub.meta?.phase || 'loading';
    renderedPhase = phase;
    let content = '';
    if (phase === 'setup') content = setupPanel();
    else if (phase === 'playing') content = playPanel();
    else if (phase === 'finished') content = resultPanel();
    else content = '<section class="bm-panel bm-center-panel"><h2>Menyiapkan Type Rush…</h2><p>Menyinkronkan teks dan ruang balapan.</p></section>';
    root.innerHTML = `<section class="bm-shell tr-shell"><header class="bm-header"><div><span class="bm-kicker">DIRI. · TYPING CHALLENGE</span><h1>Type Rush <span>⌨</span></h1><p>Ketik kalimat yang sama. Jadilah yang tercepat tanpa mengorbankan ketepatan.</p></div><div class="bm-header-actions"><span class="bm-room-code">${esc(code)}</span><button class="button button-quiet button-small" data-tr-action="back">Kembali</button></div></header>${content}</section>`;
    if (phase === 'playing') updateLiveUI();
  }

  function updateLiveUI() {
    if (destroyed || pub.meta?.phase !== 'playing') return;
    const target = promptText();
    if (!target) return;
    const now = serverNow();
    const clock = root.querySelector('[data-tr-clock]');
    const status = root.querySelector('[data-tr-status]');
    const input = root.querySelector('[data-tr-input]');
    const help = root.querySelector('[data-tr-help]');
    if (now === null) {
      if (clock) clock.textContent = '—';
      if (status) status.textContent = 'MENYINKRONKAN WAKTU…';
      if (input) input.disabled = true;
      if (help) help.textContent = 'Menghubungkan jam pertandingan ke server…';
      return;
    }
    const start = startedAt();
    const beforeStart = now < start;
    const timeExpired = now >= deadlineAt();
    const elapsed = Math.max(1_000, Math.min(TYPE_RACE_DURATION_MS, now - start));
    const remaining = beforeStart ? start - now : deadlineAt() - now;
    if (clock) clock.textContent = beforeStart ? `00:0${Math.max(1, Math.ceil(remaining / 1000))}` : formatTypingTime(remaining);
    if (status) status.textContent = beforeStart ? 'BERSIAP…' : 'BALAPAN BERLANGSUNG';
    const ownItem = localProgressSnapshot();
    const own = getTypingMetrics(target, typedDraft, getTypingElapsedMs(ownItem, elapsed, start));
    const ownDone = own.completed || Boolean(myCompletedAt || pub.progress?.[role]?.completedAt);
    if (input) {
      input.disabled = beforeStart || ownDone || timeExpired;
      if (!beforeStart && !ownDone && !inputFocusedForStart) {
        input.focus({ preventScroll: true });
        inputFocusedForStart = true;
      }
    }
    if (help) help.textContent = ownDone ? 'Kamu sudah selesai. Menunggu pasangan…' : timeExpired ? 'Waktu habis. Menyusun hasil balapan…' : beforeStart ? 'Input akan terbuka setelah hitung mundur.' : 'Kesalahan ditandai merah · Backspace untuk memperbaiki';
    const prompt = root.querySelector('#tr-prompt');
    if (prompt) prompt.innerHTML = promptMarkup(target, typedDraft);
    const ownPercent = root.querySelector('[data-tr-own-progress]');
    if (ownPercent) ownPercent.textContent = `${own.progress}%`;

    for (const playerRole of ['host', 'guest']) {
      const item = playerRole === role ? ownItem : (pub.progress?.[playerRole] || {});
      const metrics = getTypingMetrics(target, item.typed, getTypingElapsedMs(item, elapsed, start));
      const fill = root.querySelector(`[data-tr-fill="${playerRole}"]`);
      const runner = root.querySelector(`[data-tr-runner="${playerRole}"]`);
      const wpm = root.querySelector(`[data-tr-wpm="${playerRole}"]`);
      const accuracy = root.querySelector(`[data-tr-accuracy="${playerRole}"]`);
      const chars = root.querySelector(`[data-tr-chars="${playerRole}"]`);
      const state = root.querySelector(`[data-tr-state="${playerRole}"]`);
      if (fill) fill.style.width = `${metrics.progress}%`;
      if (runner) runner.style.left = `${Math.min(100, Math.max(0, metrics.progress))}%`;
      if (wpm) wpm.textContent = metrics.wpm;
      if (accuracy) accuracy.textContent = `${metrics.accuracy}%`;
      if (chars) chars.textContent = metrics.correctChars;
      if (state) state.textContent = metrics.completed ? 'SELESAI ✓' : metrics.typedChars ? 'MENGETIK' : 'SIAP';
    }
    if (!beforeStart && typedDraft.length === target.length && typedDraft === target && !myCompletedAt) {
      myCompletedAt = now;
      void flushProgress();
    }
  }

  async function seedRemote() {
    if (role !== 'host') return;
    const snapshot = await get(baseRef);
    if (snapshot.exists()) return;
    await set(baseRef, {
      meta: { phase: 'setup', createdAt: Date.now() },
      settings: { durationMs: TYPE_RACE_DURATION_MS },
      progress: { host: { typed: '', updatedAt: Date.now() }, guest: { typed: '', updatedAt: Date.now() } }
    });
  }

  async function startRace() {
    if (role !== 'host' || starting || pub.meta?.phase !== 'setup') return;
    starting = true;
    render();
    try {
      await serverClock.waitForSync();
      const synchronizedNow = serverNow();
      if (synchronizedNow === null) throw new Error('Jam server belum siap.');
      const snapshot = await get(baseRef);
      const latest = snapshot.val() || {};
      if (latest.meta?.phase !== 'setup') throw new Error('Balapan sudah dimulai.');
      const prompt = chooseTypingPrompt();
      const beginsAt = synchronizedNow + TYPE_RACE_START_DELAY_MS;
      const initialState = {
        settings: { durationMs: TYPE_RACE_DURATION_MS },
        prompt: { id: prompt.id, category: prompt.category, text: prompt.text },
        meta: { phase: 'playing', startedAt: beginsAt, deadlineAt: beginsAt + TYPE_RACE_DURATION_MS, durationMs: TYPE_RACE_DURATION_MS },
        progress: { host: { typed: '', updatedAt: synchronizedNow, startedAt: beginsAt }, guest: { typed: '', updatedAt: synchronizedNow, startedAt: beginsAt } }
      };
      await set(baseRef, initialState);
      pub = initialState;
      render();
    } catch (error) {
      toast(`Type Rush belum bisa dimulai: ${error.message}`, 'error');
    } finally {
      starting = false;
      if (pub.meta?.phase === 'setup') render();
    }
  }

  async function flushProgress() {
    if (destroyed || pub.meta?.phase !== 'playing' || !promptText()) return;
    const target = promptText();
    const now = serverNow();
    if (now === null) throw new Error('Jam server belum tersinkronisasi.');
    const complete = typedDraft === target;
    if (complete && !myCompletedAt) myCompletedAt = now;
    const payload = { typed: typedDraft, updatedAt: now, startedAt: startedAt() };
    if (complete) {
      payload.completedAt = myCompletedAt;
      payload.elapsedMs = Math.max(1_000, myCompletedAt - startedAt());
    }
    await set(ref(db, `${base}/progress/${role}`), payload).catch(error => {
      toast(`Progres mengetik belum tersimpan: ${error.message}`, 'error');
      throw error;
    });
  }

  function scheduleProgressSync() {
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(() => { void flushProgress(); }, 120);
  }

  async function finishIfReady() {
    if (finishing || pub.meta?.phase !== 'playing') return;
    const now = serverNow();
    if (now === null) return;
    const hostDone = Boolean(pub.progress?.host?.completedAt) || pub.progress?.host?.typed === promptText();
    const guestDone = Boolean(pub.progress?.guest?.completedAt) || pub.progress?.guest?.typed === promptText();
    const bothDone = hostDone && guestDone;
    const timedOut = now >= deadlineAt();
    if (!bothDone && !timedOut) return;
    finishing = true;
    try {
      await runTransaction(metaRef, current => {
        if (!current || current.phase !== 'playing') return;
        const finishedAt = serverNow();
        if (finishedAt === null) return;
        return { ...current, phase: 'finished', finishedAt, finishReason: bothDone ? 'both-completed' : 'time-limit' };
      }, { applyLocally: false });
    } catch (error) {
      toast(`Hasil Type Rush belum bisa ditutup: ${error.message}`, 'error');
    } finally { finishing = false; }
  }

  function inputHandler(event) {
    if (!event.target.matches('[data-tr-input]') || pub.meta?.phase !== 'playing') return;
    const now = serverNow();
    if (now === null || now < startedAt() || now >= deadlineAt() || pub.progress?.[role]?.completedAt || myCompletedAt) return;
    const target = promptText();
    typedDraft = event.target.value.slice(0, target.length);
    if (event.target.value !== typedDraft) event.target.value = typedDraft;
    updateLiveUI();
    scheduleProgressSync();
  }

  function clickHandler(event) {
    const button = event.target.closest('[data-tr-action]');
    if (!button) return;
    event.preventDefault();
    const action = button.dataset.trAction;
    if (action === 'start') void startRace();
    if (action === 'back') onBack?.();
  }

  function tick() {
    if (destroyed || pub.meta?.phase !== 'playing') return;
    updateLiveUI();
    void finishIfReady();
  }

  const unsubscribeClock = serverClock.onSync(() => {
    if (destroyed || pub.meta?.phase !== 'playing') return;
    updateLiveUI();
    void finishIfReady();
  });

  root.addEventListener('click', clickHandler);
  root.addEventListener('input', inputHandler);
  unsubscribe = onValue(baseRef, snapshot => {
    pub = snapshot.val() || {};
    if (!hydrated && pub.progress?.[role]) {
      typedDraft = String(pub.progress[role].typed || '');
      myCompletedAt = Number(pub.progress[role].completedAt) || null;
      hydrated = true;
    }
    if ((pub.meta?.phase || 'loading') !== renderedPhase) render();
    else if (pub.meta?.phase === 'playing') updateLiveUI();
    if (pub.meta?.phase === 'playing') void finishIfReady();
  }, error => toast(`Koneksi Type Rush terputus: ${error.message}`, 'error'));
  void seedRemote().catch(error => toast(`Type Rush belum siap: ${error.message}`, 'error'));
  timer = window.setInterval(tick, 100);

  return {
    destroy() {
      destroyed = true;
      window.clearInterval(timer);
      window.clearTimeout(syncTimer);
      root.removeEventListener('click', clickHandler);
      root.removeEventListener('input', inputHandler);
      unsubscribe?.();
      unsubscribeClock?.();
    }
  };
}
