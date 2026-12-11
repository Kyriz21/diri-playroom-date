import { db, ref, get, set, remove, onValue, runTransaction } from '../firebase.js?v=0.52.4';
import { createFirebaseOffsetSubscription, getSharedServerClock } from '../services/server-clock.js?v=0.52.4';
import {
  chooseDrawWord, chooseDifferentDrawWord, normalizeGuess, createGuessDrawMatch, createSecondDrawTurn,
  getRemainingSeconds, formatDrawTime, sortStrokesByTime, sanitizeStroke, canStartRematch,
  canFinishRematch, normalizeBrushWidth, oppositeRole, scoreGuessTurns, getWinnerFromScores
} from './draw-together-logic.js?v=0.14.0';

const PALETTE = ['#25232b', '#3778d8', '#ed5b9d', '#9867d5', '#35a77b', '#f49a35', '#f1c433', '#e54f4f'];
const TURN_DURATION_SECONDS = 90;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const uidPath = value => String(value).replace(/[.#$\[\]/]/g, '_');
const makeId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function mountDrawTogether(root, context) {
  const { code, session, room, role, player, onBack, toast = () => {} } = context;
  const { host, guest } = room;
  const myUid = player.uid;
  const opponentRole = oppositeRole(role);
  const basePath = `roomGames/${code}/${session.sessionId}/drawTogether`;
  const privateBasePath = `privateRooms/${code}/drawtogether/${session.sessionId}/${myUid}/rounds`;
  const myStrokeRoot = turnKey => `${basePath}/strokes/${turnKey}/${uidPath(myUid)}`;
  const metaRef = ref(db, `${basePath}/meta`);
  const drawRef = ref(db, basePath);
  const privateRoundsRef = ref(db, privateBasePath);
  const serverClock = getSharedServerClock(createFirebaseOffsetSubscription(db, ref, onValue));
  const serverNow = () => serverClock.now();

  let data = {};
  let privateRounds = {};
  let readyBusy = false;
  let guessBusy = false;
  let actionBusy = false;
  let phaseBusy = false;
  let rematchBusy = false;
  let rematchResetBusy = false;
  let rematchClearBusy = false;
  let localContinueKey = '';
  let localRematchRound = null;
  let localClearedRound = null;
  let timerHandle = 0;
  let unsubscribe = null;
  let unsubscribePrivate = null;
  let unsubscribeClock = null;
  let resizeObserver = null;
  let activeStroke = null;
  let activeCanvas = null;
  let selectedColor = PALETTE[0];
  let brushWidth = 6;
  let activeTool = 'pen';
  let writeQueue = Promise.resolve();
  let lastWriteAt = 0;
  let lastRenderedPhase = '';
  let guessAttempts = 0;
  let destroyed = false;
  let canvasSizes = new WeakMap();

  const names = {
    host: host?.name || 'Player 1',
    guest: guest?.name || 'Player 2'
  };
  const myName = names[role];
  const opponentName = names[opponentRole];
  const playerUid = playerRole => room[playerRole]?.uid;
  const currentMeta = () => data.meta || null;
  const currentTurnKey = () => currentMeta()?.turnKey || '';
  const currentDrawerRole = () => currentMeta()?.drawerRole || 'host';
  const currentDrawerUid = () => playerUid(currentDrawerRole());
  const isMyDrawerTurn = () => currentDrawerRole() === role;
  const currentPrivatePrompt = () => privateRounds[currentTurnKey()] || null;
  const hasCorrectGuess = turnKey => Boolean(data.guesses?.[turnKey]?.[oppositeRole(data.meta?.drawerRole || 'host')]);

  function buildShell() {
    root.innerHTML = `
      <section class="draw-together-shell draw-guess-shell">
        <header class="dt-header">
          <div><span class="dt-kicker">DIRI. · MINI GAME 01</span><h1>Tebak Gambar</h1><p>Satu pemain menggambar, satu pemain menebak. Setelah itu, giliran bertukar.</p></div>
          <div class="dt-header-actions"><span class="dt-room-code">${esc(code)}</span><button class="button button-quiet button-small" data-dt-action="back">Kembali</button></div>
        </header>

        <section class="dt-waiting-card" data-dt-panel="waiting">
          <div class="dt-game-icon">✎</div>
          <span class="dt-kicker">SIAPKAN PERMAINAN</span>
          <h2 data-dt-wait-title>Giliran pertama: Player 1 menggambar</h2>
          <p>Game berlangsung dua giliran. Pada giliran pertama Player 1 menggambar dan Player 2 menebak. Di giliran kedua, peran kalian bertukar.</p>
          <div class="dt-ready-people">
            <div class="dt-ready-person"><span class="dt-avatar">♡</span><strong>${esc(names.host)}</strong><small data-dt-ready="host">Belum siap</small></div>
            <div class="dt-ready-divider">✦</div>
            <div class="dt-ready-person"><span class="dt-avatar">✿</span><strong>${esc(names.guest)}</strong><small data-dt-ready="guest">Belum siap</small></div>
          </div>
          <button class="button button-primary dt-ready-button" data-dt-action="ready">Aku siap bermain</button>
          <p class="dt-small-note">Setiap giliran berlangsung maksimal 90 detik. Kata rahasia hanya terlihat oleh pemain yang menggambar.</p>
        </section>

        <section class="dt-play-area" data-dt-panel="playing" hidden>
          <div class="dt-prompt-bar">
            <div><span class="dt-kicker" data-dt-turn-label>GILIRAN 1 DARI 2</span><strong data-dt-role-title>Giliranmu</strong><small data-dt-role-note></small></div>
            <div class="dt-timer" data-dt-timer>1:30</div>
          </div>
          <div class="dt-secret-card" data-dt-secret-card hidden><span class="dt-kicker">KATA RAHASIA · GAMBAR INI</span><strong data-dt-secret-word>Menyiapkan kata…</strong><small>Jangan ucapkan atau kirim kata ini kepada pasangan.</small></div>
          <div class="dt-guesser-card" data-dt-guesser-card hidden><span class="dt-kicker">TUGASMU · TEBAK GAMBAR</span><strong>Apa yang sedang digambar pasangan?</strong><small>Ketik tebakanmu. Kamu bisa mencoba berkali-kali sampai benar atau waktu habis.</small></div>
          <article class="dt-canvas-card dt-main-board-card">
            <div class="dt-canvas-heading"><div><strong data-dt-board-name>${esc(names.host)}</strong><small data-dt-board-subtitle>Gambar sedang dibuat</small></div><span class="dt-live-pill" data-dt-board-status>LIVE</span></div>
            <canvas class="dt-canvas dt-guess-board" data-dt-board aria-label="Kanvas Tebak Gambar"></canvas>
          </article>
          <section class="dt-tools" data-dt-drawing-tools>
            <div class="dt-tool-row"><strong>Warna</strong><div class="dt-palette">${PALETTE.map((color,index)=>`<button class="dt-color ${index===0?'selected':''}" data-dt-color="${color}" style="--swatch:${color}" aria-label="Warna ${index+1}" title="Warna ${index+1}"></button>`).join('')}</div></div>
            <div class="dt-tool-row dt-brush-row"><strong>Ukuran kuas</strong><div class="dt-brush-control"><input class="dt-brush-slider" data-dt-brush-slider type="range" min="1" max="24" step="1" value="6" aria-label="Ukuran kuas"><output data-dt-brush-value>6 px</output></div><button class="dt-brush" data-dt-tool="eraser">Penghapus</button></div>
            <div class="dt-tool-actions"><button class="button button-quiet" data-dt-action="undo">↶ Urungkan</button><span class="dt-my-status" data-dt-my-status>Gambarkan kata rahasia.</span><button class="button button-primary" data-dt-action="finish-drawing">Kunci gambar</button></div>
          </section>
          <form class="dt-guess-form" data-dt-guess-form hidden>
            <label for="dt-guess-input">Tebakanmu</label>
            <div class="dt-guess-entry"><input id="dt-guess-input" name="guess" type="text" maxlength="60" autocomplete="off" placeholder="Ketik jawaban di sini…" required><button class="button button-primary" type="submit" data-dt-submit-guess>Tebak</button></div>
            <p class="dt-guess-feedback" data-dt-guess-feedback aria-live="polite">Perhatikan gambar dan masukkan jawabanmu.</p>
          </form>
          <p class="dt-small-note" data-dt-playing-note>Kalau kata berhasil ditebak, giliran langsung selesai. Jika waktu habis, jawaban akan dibuka.</p>
        </section>

        <section class="dt-turn-result-card" data-dt-panel="turn-result" hidden>
          <span class="dt-kicker">GILIRAN 1 SELESAI</span>
          <h2 data-dt-turn-result-title>Jawabannya terungkap!</h2>
          <p data-dt-turn-result-copy>Menampilkan hasil giliran pertama…</p>
          <div class="dt-turn-result-word"><small>KATA YANG DIGAMBAR</small><strong data-dt-turn-word>Menunggu pengungkapan…</strong></div>
          <canvas class="dt-result-canvas dt-turn-result-canvas" data-dt-turn-result-canvas></canvas>
          <div class="dt-turn-result-score" data-dt-turn-result-score></div>
          <div class="dt-ready-people dt-continue-people">
            <div class="dt-ready-person"><span class="dt-avatar">♡</span><strong>${esc(names.host)}</strong><small data-dt-continue="host">Belum siap</small></div>
            <div class="dt-ready-divider">✦</div>
            <div class="dt-ready-person"><span class="dt-avatar">✿</span><strong>${esc(names.guest)}</strong><small data-dt-continue="guest">Belum siap</small></div>
          </div>
          <button class="button button-primary dt-ready-button" data-dt-action="continue-turn">Siap bertukar peran</button>
          <p class="dt-small-note" data-dt-continue-note>Kedua pemain perlu menekan tombol untuk memulai giliran kedua.</p>
        </section>

        <section class="dt-result-card dt-guess-final-card" data-dt-panel="result" hidden>
          <span class="dt-kicker">PERMAINAN SELESAI</span>
          <h2 data-dt-final-title>Hasil Tebak Gambar</h2>
          <p>Dua giliran selesai. Berikut hasil gambar dan tebakan kalian.</p>
          <div class="dt-final-turns">
            <article class="dt-final-turn-card"><span class="dt-kicker">GILIRAN 1 · PLAYER 1 MENGGAMBAR</span><canvas class="dt-result-canvas" data-dt-final-canvas="1"></canvas><strong data-dt-final-word="1">Kata: —</strong><small data-dt-final-status="1"></small></article>
            <article class="dt-final-turn-card"><span class="dt-kicker">GILIRAN 2 · PLAYER 2 MENGGAMBAR</span><canvas class="dt-result-canvas" data-dt-final-canvas="2"></canvas><strong data-dt-final-word="2">Kata: —</strong><small data-dt-final-status="2"></small></article>
          </div>
          <div class="dt-final-scoreboard"><div><small>${esc(names.host)}</small><strong data-dt-final-score="host">0</strong><em>poin</em></div><span>SKOR</span><div><small>${esc(names.guest)}</small><strong data-dt-final-score="guest">0</strong><em>poin</em></div></div>
          <p class="dt-final-explanation" data-dt-final-explanation></p>
          <div class="dt-result-actions"><button class="button button-primary dt-rematch-button" data-dt-action="finish">Kembali ke lobi</button><button class="button button-quiet" data-dt-action="download">Unduh hasil gambar</button></div>
        </section>

        <section class="dt-rematching-card" data-dt-panel="rematching" hidden>
          <div class="dt-game-icon">✦</div><span class="dt-kicker">RONDE BARU</span><h2>Menyiapkan kata dan kanvas…</h2>
          <p>Kami sedang menyiapkan pertandingan baru. Kata rahasia setiap giliran tetap disimpan secara privat.</p>
          <div class="dt-ready-people"><div class="dt-ready-person"><span class="dt-avatar">♡</span><strong>${esc(names.host)}</strong><small data-dt-cleared="host">Menyiapkan…</small></div><div class="dt-ready-divider">✦</div><div class="dt-ready-person"><span class="dt-avatar">✿</span><strong>${esc(names.guest)}</strong><small data-dt-cleared="guest">Menyiapkan…</small></div></div>
        </section>
      </section>`;

    root.addEventListener('click', clickHandler);
    root.addEventListener('input', inputHandler);
    root.addEventListener('submit', submitHandler);
    window.addEventListener('resize', onResize, { passive: true });
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(() => redrawVisibleCanvases());
      root.querySelectorAll('canvas').forEach(canvas => resizeObserver.observe(canvas));
    }
    attachCanvasEvents();
  }

  function canvasContext(canvas) {
    return canvas?.getContext('2d', { alpha: false }) || null;
  }

  function setCanvasSize(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    return { width, height };
  }

  function drawStroke(ctx, stroke, width, height) {
    const clean = sanitizeStroke(stroke);
    if (!clean) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = clean.width * Math.min(window.devicePixelRatio || 1, 2);
    ctx.strokeStyle = clean.tool === 'eraser' ? '#ffffff' : clean.color;
    ctx.beginPath();
    ctx.moveTo(clean.points[0].x * width, clean.points[0].y * height);
    if (clean.points.length === 1) ctx.lineTo(clean.points[0].x * width + 0.01, clean.points[0].y * height + 0.01);
    else for (let index = 1; index < clean.points.length; index += 1) ctx.lineTo(clean.points[index].x * width, clean.points[index].y * height);
    ctx.stroke();
    ctx.restore();
  }

  function drawStrokesToCanvas(canvas, turnKey, drawerUid, includeActive = false) {
    if (!canvas) return;
    const size = setCanvasSize(canvas);
    if (!size) return;
    const ctx = canvasContext(canvas);
    if (!ctx) return;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size.width, size.height);
    const strokeMap = data?.strokes?.[turnKey]?.[uidPath(drawerUid)] || {};
    sortStrokesByTime({ [drawerUid]: strokeMap }).forEach(stroke => drawStroke(ctx, stroke, size.width, size.height));
    if (includeActive && activeStroke && activeCanvas === canvas) drawStroke(ctx, activeStroke, size.width, size.height);
  }

  function redrawVisibleCanvases() {
    if (destroyed) return;
    const meta = currentMeta();
    if (meta?.turnKey) drawStrokesToCanvas(root.querySelector('[data-dt-board]'), meta.turnKey, currentDrawerUid(), true);
    if (meta?.phase === 'turn-result') {
      drawStrokesToCanvas(root.querySelector('[data-dt-turn-result-canvas]'), meta.turnKey, currentDrawerUid());
    }
    if (meta?.phase === 'result') {
      drawStrokesToCanvas(root.querySelector('[data-dt-final-canvas="1"]'), meta.turn1Key, playerUid('host'));
      drawStrokesToCanvas(root.querySelector('[data-dt-final-canvas="2"]'), meta.turn2Key, playerUid('guest'));
    }
  }

  function onResize() { redrawVisibleCanvases(); }

  function pointFromEvent(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height)))
    };
  }

  function enqueueStrokeWrite(stroke, ended = false) {
    const meta = currentMeta();
    if (!meta?.turnKey || !isMyDrawerTurn()) return Promise.resolve();
    const payload = {
      color: stroke.color, width: stroke.width, tool: stroke.tool,
      points: stroke.points.slice(-400), createdAt: stroke.createdAt, ended
    };
    const path = `${basePath}/strokes/${meta.turnKey}/${uidPath(myUid)}/${stroke.id}`;
    writeQueue = writeQueue.then(() => set(ref(db, path), payload)).catch(error => {
      toast(`Goresan belum tersinkron: ${error.message}. Periksa koneksi lalu coba lagi.`, 'error');
    });
    return writeQueue;
  }

  function attachCanvasEvents() {
    const canvas = root.querySelector('[data-dt-board]');
    if (!canvas) return;
    canvas.addEventListener('pointerdown', event => {
      const meta = currentMeta();
      if (!meta || meta.phase !== 'drawing' || !isMyDrawerTurn() || data.finished?.[meta.turnKey]?.[role] || activeStroke || !serverNow()) return;
      event.preventDefault();
      canvas.setPointerCapture?.(event.pointerId);
      activeCanvas = canvas;
      activeStroke = {
        id: makeId(), color: selectedColor, width: brushWidth, tool: activeTool,
        points: [pointFromEvent(event, canvas)], createdAt: serverNow()
      };
      redrawVisibleCanvases();
      lastWriteAt = 0;
      enqueueStrokeWrite(activeStroke, false);
    }, { passive: false });
    canvas.addEventListener('pointermove', event => {
      if (!activeStroke || activeCanvas !== canvas) return;
      event.preventDefault();
      const point = pointFromEvent(event, canvas);
      const previous = activeStroke.points.at(-1);
      if (!previous || Math.hypot(point.x - previous.x, point.y - previous.y) > 0.0015) activeStroke.points.push(point);
      if (activeStroke.points.length > 400) activeStroke.points = activeStroke.points.filter((_, index) => index % 2 === 0);
      redrawVisibleCanvases();
      const now = serverNow() || 0;
      if (now - lastWriteAt >= 90) {
        lastWriteAt = now;
        enqueueStrokeWrite(activeStroke, false);
      }
    }, { passive: false });
    const finishStroke = () => {
      if (!activeStroke || activeCanvas !== canvas) return;
      const finalStroke = activeStroke;
      activeStroke = null;
      activeCanvas = null;
      enqueueStrokeWrite(finalStroke, true);
      redrawVisibleCanvases();
    };
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
    canvas.addEventListener('lostpointercapture', finishStroke);
  }

  async function ensureMeta() {
    if (role !== 'host') return;
    const now = serverNow();
    if (!now) throw new Error('Jam server belum tersinkron. Coba lagi setelah koneksi stabil.');
    const initial = createGuessDrawMatch(now);
    await runTransaction(metaRef, current => current || initial, { applyLocally: false });
  }

  async function ensurePrivatePrompt(turnKey, turnNumber, previousWord = '') {
    if (role !== (Number(turnNumber) === 2 ? 'guest' : 'host')) {
      throw new Error('Hanya pemain yang mendapat giliran menggambar yang dapat menyiapkan kata rahasia.');
    }
    const path = `${privateBasePath}/${turnKey}`;
    const promptRef = ref(db, path);
    const now = serverNow();
    if (!now) throw new Error('Jam server belum siap. Coba lagi.');
    const answer = chooseDifferentDrawWord(previousWord);
    const result = await runTransaction(promptRef, current => current || ({
      answer,
      normalized: normalizeGuess(answer),
      turnNumber: Number(turnNumber),
      createdAt: now
    }), { applyLocally: false });
    const saved = result.snapshot.val();
    if (!saved?.answer || !saved?.normalized) throw new Error('Kata rahasia belum berhasil disimpan.');
    privateRounds[turnKey] = saved;
    return saved;
  }

  async function markReady() {
    if (readyBusy || data.ready?.[role] || currentMeta()?.phase !== 'ready') return;
    readyBusy = true;
    updateButtons();
    try {
      if (role === 'host' && !privateRounds[currentMeta()?.turn1Key]) {
        await ensurePrivatePrompt(currentMeta().turn1Key, 1);
      }
      await set(ref(db, `${basePath}/ready/${role}`), true);
      toast('Status siap tersimpan.', 'success');
    } catch (error) {
      toast(`Belum bisa menyimpan kesiapan: ${error.message}`, 'error');
    } finally {
      readyBusy = false;
      updateButtons();
    }
  }

  async function tryStartFirstTurn() {
    const meta = currentMeta();
    if (role !== 'host' || phaseBusy || !meta || meta.phase !== 'ready' || !data.ready?.host || !data.ready?.guest) return;
    if (!privateRounds[meta.turn1Key]?.normalized) return;
    const now = serverNow();
    if (!now) return;
    phaseBusy = true;
    try {
      await runTransaction(metaRef, current => {
        if (!current || current.phase !== 'ready' || current.turnNumber !== 1) return;
        return { ...current, phase: 'drawing', startedAt: now, endedAt: 0, resultReason: '' };
      }, { applyLocally: false });
    } catch (error) {
      toast(`Permainan belum bisa dimulai: ${error.message}`, 'error');
    } finally {
      phaseBusy = false;
    }
  }

  async function completeActiveTurn(reason = 'timeout') {
    const meta = currentMeta();
    if (phaseBusy || !meta || meta.phase !== 'drawing') return;
    const correct = Boolean(data.guesses?.[meta.turnKey]?.[oppositeRole(meta.drawerRole)]);
    const now = serverNow();
    if (!now) return;
    if (!correct && now < Number(meta.startedAt) + Number(meta.durationSeconds) * 1000) return;
    phaseBusy = true;
    try {
      await runTransaction(metaRef, current => {
        if (!current || current.phase !== 'drawing' || current.turnKey !== meta.turnKey) return;
        const hasGuess = Boolean(data.guesses?.[current.turnKey]?.[oppositeRole(current.drawerRole)]);
        const timedOut = now >= Number(current.startedAt) + Number(current.durationSeconds) * 1000;
        if (!hasGuess && !timedOut) return;
        return {
          ...current,
          phase: Number(current.turnNumber) === 1 ? 'turn-result' : 'result',
          endedAt: now,
          resultReason: hasGuess ? 'correct' : 'timeout'
        };
      }, { applyLocally: false });
    } catch (error) {
      toast(`Giliran belum berhasil diselesaikan: ${error.message}`, 'error');
    } finally {
      phaseBusy = false;
    }
  }

  async function publishReveal() {
    const meta = currentMeta();
    if (!meta || !['turn-result', 'result'].includes(meta.phase) || meta.drawerRole !== role) return;
    if (data.reveals?.[meta.turnKey]) return;
    const secret = privateRounds[meta.turnKey];
    if (!secret?.answer || !secret?.normalized) return;
    try {
      await set(ref(db, `${basePath}/reveals/${meta.turnKey}`), {
        answer: secret.answer,
        normalized: secret.normalized,
        drawerRole: role,
        turnNumber: Number(meta.turnNumber),
        revealedAt: serverNow() || Date.now()
      });
    } catch (error) {
      toast(`Kata belum bisa dibuka: ${error.message}`, 'error');
    }
  }

  async function continueToSecondTurn() {
    const meta = currentMeta();
    if (actionBusy || !meta || meta.phase !== 'turn-result' || Number(meta.turnNumber) !== 1) return;
    if (data.continueReady?.[role] === meta.turnKey || localContinueKey === meta.turnKey) return;
    actionBusy = true;
    updateButtons();
    try {
      if (role === 'guest') {
        const previous = data.reveals?.[meta.turn1Key]?.answer || '';
        await ensurePrivatePrompt(meta.turn2Key, 2, previous);
      }
      await set(ref(db, `${basePath}/continueReady/${role}`), meta.turnKey);
      localContinueKey = meta.turnKey;
      toast('Siap untuk bertukar peran. Menunggu pasangan…', 'success');
    } catch (error) {
      toast(`Belum bisa menyiapkan giliran kedua: ${error.message}`, 'error');
    } finally {
      actionBusy = false;
      updateButtons();
    }
  }

  async function tryStartSecondTurn() {
    const meta = currentMeta();
    if (role !== 'host' || phaseBusy || !meta || meta.phase !== 'turn-result' || Number(meta.turnNumber) !== 1) return;
    if (data.continueReady?.host !== meta.turnKey || data.continueReady?.guest !== meta.turnKey) return;
    const now = serverNow();
    if (!now) return;
    phaseBusy = true;
    try {
      await runTransaction(metaRef, current => {
        if (!current || current.phase !== 'turn-result' || Number(current.turnNumber) !== 1) return;
        if (data.continueReady?.host !== current.turnKey || data.continueReady?.guest !== current.turnKey) return;
        return createSecondDrawTurn(current, now);
      }, { applyLocally: false });
    } catch (error) {
      toast(`Giliran kedua belum bisa dimulai: ${error.message}`, 'error');
    } finally {
      phaseBusy = false;
    }
  }

  async function finishDrawing() {
    const meta = currentMeta();
    if (!meta || meta.phase !== 'drawing' || !isMyDrawerTurn() || data.finished?.[meta.turnKey]?.[role] || actionBusy) return;
    actionBusy = true;
    updateButtons();
    try {
      await writeQueue;
      await set(ref(db, `${basePath}/finished/${meta.turnKey}/${role}`), true);
      toast('Gambar dikunci. Pasangan masih punya waktu untuk menebak.', 'success');
    } catch (error) {
      toast(`Gambar belum bisa dikunci: ${error.message}`, 'error');
    } finally {
      actionBusy = false;
      updateButtons();
    }
  }

  async function undoStroke() {
    const meta = currentMeta();
    if (!meta || !isMyDrawerTurn() || meta.phase !== 'drawing' || data.finished?.[meta.turnKey]?.[role]) return;
    await writeQueue;
    const mine = data?.strokes?.[meta.turnKey]?.[uidPath(myUid)] || {};
    const last = Object.entries(mine).sort((a, b) => (Number(a[1]?.createdAt) || 0) - (Number(b[1]?.createdAt) || 0)).at(-1);
    if (!last) return;
    try { await remove(ref(db, `${myStrokeRoot(meta.turnKey)}/${last[0]}`)); }
    catch (error) { toast(`Goresan belum bisa diurungkan: ${error.message}`, 'error'); }
  }

  async function submitGuess(event) {
    event.preventDefault();
    const meta = currentMeta();
    if (guessBusy || !meta || meta.phase !== 'drawing' || isMyDrawerTurn() || hasCorrectGuess(meta.turnKey)) return;
    const input = root.querySelector('[name="guess"]');
    const answer = normalizeGuess(input?.value);
    if (!answer) {
      root.querySelector('[data-dt-guess-feedback]').textContent = 'Tulis tebakan terlebih dahulu.';
      return;
    }
    const now = serverNow();
    if (!now) {
      root.querySelector('[data-dt-guess-feedback]').textContent = 'Menunggu sinkronisasi waktu. Coba lagi sebentar.';
      return;
    }
    guessBusy = true;
    updateButtons();
    try {
      await set(ref(db, `${basePath}/guesses/${meta.turnKey}/${role}`), { answer, submittedAt: now });
      root.querySelector('[data-dt-guess-feedback]').textContent = 'Tebakan benar! Giliran segera diselesaikan. ✓';
      if (input) input.value = '';
    } catch (error) {
      if (String(error?.code || '').toLowerCase().includes('permission') || String(error?.message || '').toLowerCase().includes('permission_denied')) {
        guessAttempts += 1;
        root.querySelector('[data-dt-guess-feedback]').textContent = `Belum tepat. Coba lagi! (${guessAttempts} percobaan)`;
        if (input) { input.select(); }
      } else {
        root.querySelector('[data-dt-guess-feedback]').textContent = `Tebakan belum terkirim: ${error.message}`;
      }
    } finally {
      guessBusy = false;
      updateButtons();
    }
  }

  async function requestRematch() {
    const meta = currentMeta();
    const roundKey = Number(meta?.createdAt);
    if (rematchBusy || meta?.phase !== 'result' || !Number.isFinite(roundKey)) return;
    if (Number(data.rematchRequests?.[role]) === roundKey || localRematchRound === roundKey) return;
    rematchBusy = true;
    updateButtons();
    try {
      await set(ref(db, `${basePath}/rematchRequests/${role}`), roundKey);
      localRematchRound = roundKey;
      toast('Permintaan main lagi terkirim. Menunggu pasangan…', 'success');
    } catch (error) {
      toast(`Belum bisa meminta main lagi: ${error.message}`, 'error');
    } finally {
      rematchBusy = false;
      updateButtons();
    }
  }

  async function beginRematchReset() {
    const meta = currentMeta();
    if (role !== 'host' || rematchResetBusy || meta?.phase !== 'result' || !canStartRematch(meta, data.rematchRequests)) return;
    rematchResetBusy = true;
    try {
      await runTransaction(metaRef, current => {
        if (!current || current.phase !== 'result' || Number(current.createdAt) !== Number(meta.createdAt)) return;
        return { ...current, phase: 'rematching' };
      }, { applyLocally: false });
    } catch (error) {
      toast(`Persiapan main lagi gagal: ${error.message}`, 'error');
    } finally {
      rematchResetBusy = false;
    }
  }

  async function clearOwnDataForRematch() {
    const meta = currentMeta();
    if (rematchClearBusy || meta?.phase !== 'rematching') return;
    const roundKey = Number(meta.createdAt);
    if (Number(data.rematchCleared?.[role]) === roundKey || localClearedRound === roundKey) return;
    rematchClearBusy = true;
    try {
      await writeQueue;
      const ownTurnKey = role === 'host' ? meta.turn1Key : meta.turn2Key;
      await remove(ref(db, `${privateBasePath}/${ownTurnKey}`));
      await set(ref(db, `${basePath}/ready/${role}`), false);
      await set(ref(db, `${basePath}/rematchCleared/${role}`), roundKey);
      localClearedRound = roundKey;
    } catch (error) {
      toast(`Persiapan ulang belum selesai: ${error.message}`, 'error');
    } finally {
      rematchClearBusy = false;
    }
  }

  async function finishRematchReset() {
    const meta = currentMeta();
    if (role !== 'host' || rematchResetBusy || meta?.phase !== 'rematching' || !canFinishRematch(meta, data.rematchCleared)) return;
    rematchResetBusy = true;
    try {
      const now = serverNow();
      if (!now) throw new Error('Jam server belum tersinkron.');
      const next = createGuessDrawMatch(Math.max(now, Number(meta.createdAt) + 1));
      const result = await runTransaction(metaRef, current => {
        if (!current || current.phase !== 'rematching' || Number(current.createdAt) !== Number(meta.createdAt)) return;
        return next;
      }, { applyLocally: false });
      if (result.committed) {
        await ensurePrivatePrompt(next.turn1Key, 1);
        toast('Pertandingan baru siap. Kedua pemain tekan Siap.', 'success');
      }
    } catch (error) {
      toast(`Ronde baru belum bisa disiapkan: ${error.message}`, 'error');
    } finally {
      rematchResetBusy = false;
    }
  }

  function updateButtons() {
    const meta = currentMeta();
    const readyButton = root.querySelector('[data-dt-action="ready"]');
    if (readyButton) {
      readyButton.disabled = Boolean(data.ready?.[role] || readyBusy || meta?.phase !== 'ready');
      readyButton.textContent = data.ready?.[role] ? 'Kamu sudah siap ✓' : readyBusy ? 'Menyimpan…' : 'Aku siap bermain';
    }
    const isDrawer = Boolean(meta && meta.drawerRole === role);
    const drawingDone = Boolean(meta && data.finished?.[meta.turnKey]?.[role]);
    const drawingTools = root.querySelector('[data-dt-drawing-tools]');
    if (drawingTools) drawingTools.hidden = !isDrawer || meta?.phase !== 'drawing';
    const finishButton = root.querySelector('[data-dt-action="finish-drawing"]');
    if (finishButton) {
      finishButton.disabled = !isDrawer || drawingDone || actionBusy || meta?.phase !== 'drawing';
      finishButton.textContent = drawingDone ? 'Gambar terkunci ✓' : 'Kunci gambar';
    }
    const undo = root.querySelector('[data-dt-action="undo"]');
    if (undo) undo.disabled = !isDrawer || drawingDone || !Object.keys(data.strokes?.[meta?.turnKey]?.[uidPath(myUid)] || {}).length;
    const guessForm = root.querySelector('[data-dt-guess-form]');
    if (guessForm) guessForm.hidden = !meta || isDrawer || meta.phase !== 'drawing';
    const guessButton = root.querySelector('[data-dt-submit-guess]');
    if (guessButton) {
      guessButton.disabled = guessBusy || meta?.phase !== 'drawing' || isDrawer || hasCorrectGuess(meta?.turnKey);
      guessButton.textContent = guessBusy ? 'Memeriksa…' : hasCorrectGuess(meta?.turnKey) ? 'Tebakan benar ✓' : 'Tebak';
    }
    const continueButton = root.querySelector('[data-dt-action="continue-turn"]');
    if (continueButton) {
      const ready = Boolean(meta && data.continueReady?.[role] === meta.turnKey || (meta && localContinueKey === meta.turnKey));
      continueButton.disabled = ready || actionBusy || meta?.phase !== 'turn-result';
      continueButton.textContent = ready ? 'Menunggu pasangan…' : actionBusy ? 'Menyiapkan…' : 'Siap bertukar peran';
    }
    const rematchButton = root.querySelector('[data-dt-action="rematch"]');
    if (rematchButton) {
      const requested = Number(data.rematchRequests?.[role]) === Number(meta?.createdAt) || localRematchRound === Number(meta?.createdAt);
      rematchButton.disabled = requested || rematchBusy || meta?.phase !== 'result';
      rematchButton.textContent = requested ? 'Menunggu pasangan…' : rematchBusy ? 'Mengirim…' : 'Main lagi';
    }
    const board = root.querySelector('[data-dt-board]');
    if (board) board.classList.toggle('is-locked', !isDrawer || drawingDone || meta?.phase !== 'drawing');
  }

  function renderWaiting(meta) {
    if (!meta) return;
    const title = root.querySelector('[data-dt-wait-title]');
    if (title) title.textContent = `Giliran pertama: ${names.host} menggambar`;
    root.querySelector('[data-dt-ready="host"]').textContent = data.ready?.host ? 'Siap ✓' : 'Belum siap';
    root.querySelector('[data-dt-ready="guest"]').textContent = data.ready?.guest ? 'Siap ✓' : 'Belum siap';
  }

  function renderPlaying(meta) {
    const isDrawer = meta.drawerRole === role;
    const drawerName = names[meta.drawerRole];
    const guesserName = names[opponentRole];
    const turnLabel = root.querySelector('[data-dt-turn-label]');
    const roleTitle = root.querySelector('[data-dt-role-title]');
    const roleNote = root.querySelector('[data-dt-role-note]');
    const secretCard = root.querySelector('[data-dt-secret-card]');
    const guesserCard = root.querySelector('[data-dt-guesser-card]');
    const secretWord = root.querySelector('[data-dt-secret-word]');
    const boardName = root.querySelector('[data-dt-board-name]');
    const boardSubtitle = root.querySelector('[data-dt-board-subtitle]');
    const boardStatus = root.querySelector('[data-dt-board-status]');
    const myStatus = root.querySelector('[data-dt-my-status]');
    const note = root.querySelector('[data-dt-playing-note]');
    const timer = root.querySelector('[data-dt-timer]');
    const guessFeedback = root.querySelector('[data-dt-guess-feedback]');
    const isFinished = Boolean(data.finished?.[meta.turnKey]?.[meta.drawerRole]);
    if (turnLabel) turnLabel.textContent = `GILIRAN ${meta.turnNumber} DARI 2 · ${drawerName.toUpperCase()} MENGGAMBAR`;
    if (roleTitle) roleTitle.textContent = isDrawer ? 'Kamu yang menggambar' : 'Kamu yang menebak';
    if (roleNote) roleNote.textContent = isDrawer ? 'Gambar kata rahasia tanpa menuliskan hurufnya.' : 'Perhatikan setiap goresan dan tebak kata yang dimaksud.';
    if (secretCard) secretCard.hidden = !isDrawer;
    if (guesserCard) guesserCard.hidden = isDrawer;
    if (secretWord) secretWord.textContent = isDrawer ? (currentPrivatePrompt()?.answer || 'Menyiapkan kata rahasia…') : '';
    if (boardName) boardName.textContent = drawerName;
    if (boardSubtitle) boardSubtitle.textContent = isDrawer ? 'Kanvas gambarmu' : 'Kanvas pasangan · terlihat langsung';
    if (boardStatus) boardStatus.textContent = isFinished ? 'TERKUNCI' : 'LIVE';
    if (myStatus) myStatus.textContent = isFinished ? 'Gambar dikunci. Pasangan masih bisa menebak.' : 'Gambar akan terlihat langsung oleh pasangan.';
    if (note) note.textContent = isDrawer ? 'Pemain yang menebak memiliki waktu sampai 90 detik atau sampai jawabannya benar.' : 'Kamu bisa mengirim beberapa tebakan. Giliran berakhir saat tebakan benar atau waktu habis.';
    if (timer) timer.textContent = formatDrawTime(getRemainingSeconds(meta.startedAt, meta.durationSeconds, serverNow() || Date.now()));
    if (guessFeedback && !hasCorrectGuess(meta.turnKey) && !guessAttempts) guessFeedback.textContent = 'Perhatikan gambar dan masukkan jawabanmu.';
  }

  function renderTurnResult(meta) {
    const reveal = data.reveals?.[meta.turnKey];
    const correct = Boolean(data.guesses?.[meta.turnKey]?.[oppositeRole(meta.drawerRole)]);
    root.querySelector('[data-dt-turn-result-title]').textContent = correct ? 'Tebakan berhasil! 🎉' : 'Waktu menebak habis';
    root.querySelector('[data-dt-turn-result-copy]').textContent = `${names[meta.drawerRole]} menggambar dan ${names[oppositeRole(meta.drawerRole)]} menebak.`;
    root.querySelector('[data-dt-turn-word]').textContent = reveal?.answer || 'Sedang membuka kata…';
    root.querySelector('[data-dt-turn-result-score]').textContent = correct ? `${names[oppositeRole(meta.drawerRole)]} mendapat 1 poin.` : 'Belum ada poin pada giliran ini.';
    for (const playerRole of ['host', 'guest']) {
      const status = root.querySelector(`[data-dt-continue="${playerRole}"]`);
      if (status) status.textContent = data.continueReady?.[playerRole] === meta.turnKey ? 'Siap bertukar peran ✓' : 'Belum siap';
    }
    const note = root.querySelector('[data-dt-continue-note]');
    if (note) {
      const mine = data.continueReady?.[role] === meta.turnKey || localContinueKey === meta.turnKey;
      const partner = data.continueReady?.[opponentRole] === meta.turnKey;
      note.textContent = mine && partner ? 'Memulai giliran kedua…' : mine ? 'Menunggu pasangan siap…' : partner ? 'Pasangan sudah siap. Tekan tombol untuk melanjutkan.' : 'Kedua pemain perlu siap sebelum peran bertukar.';
    }
  }

  function renderFinalResult(meta) {
    const scores = scoreGuessTurns(meta, data.guesses || {});
    const winner = getWinnerFromScores(scores);
    root.querySelector('[data-dt-final-title]').textContent = winner === 'draw' ? 'Kalian seri! ♡' : `${names[winner]} menang! ♡`;
    root.querySelector('[data-dt-final-score="host"]').textContent = String(scores.host);
    root.querySelector('[data-dt-final-score="guest"]').textContent = String(scores.guest);
    const turnOneReveal = data.reveals?.[meta.turn1Key];
    const turnTwoReveal = data.reveals?.[meta.turn2Key];
    root.querySelector('[data-dt-final-word="1"]').textContent = `Kata: ${turnOneReveal?.answer || 'Belum dibuka'}`;
    root.querySelector('[data-dt-final-word="2"]').textContent = `Kata: ${turnTwoReveal?.answer || 'Belum dibuka'}`;
    const turnOneCorrect = Boolean(data.guesses?.[meta.turn1Key]?.guest);
    const turnTwoCorrect = Boolean(data.guesses?.[meta.turn2Key]?.host);
    root.querySelector('[data-dt-final-status="1"]').textContent = turnOneCorrect ? `${names.guest} berhasil menebak.` : `${names.guest} belum berhasil menebak.`;
    root.querySelector('[data-dt-final-status="2"]').textContent = turnTwoCorrect ? `${names.host} berhasil menebak.` : `${names.host} belum berhasil menebak.`;
    const explanation = root.querySelector('[data-dt-final-explanation]');
    if (explanation) explanation.textContent = winner === 'draw'
      ? 'Masing-masing mendapatkan jumlah poin yang sama. Coba lagi untuk menentukan pemenang.'
      : `${names[winner]} mendapat lebih banyak tebakan benar.`;
  }

  function render() {
    if (destroyed) return;
    const meta = currentMeta();
    const phase = meta?.phase || 'loading';
    for (const [panel, visiblePhase] of [['waiting', 'ready'], ['playing', 'drawing'], ['turn-result', 'turn-result'], ['result', 'result'], ['rematching', 'rematching']]) {
      const element = root.querySelector(`[data-dt-panel="${panel}"]`);
      if (element) element.hidden = phase !== visiblePhase;
    }
    if (!meta) {
      const waitingTitle = root.querySelector('[data-dt-wait-title]');
      if (waitingTitle) waitingTitle.textContent = 'Menyiapkan permainan…';
      return;
    }
    if (phase === 'ready') renderWaiting(meta);
    if (phase === 'drawing') renderPlaying(meta);
    if (phase === 'turn-result') renderTurnResult(meta);
    if (phase === 'result') renderFinalResult(meta);
    if (phase === 'rematching') {
      for (const playerRole of ['host', 'guest']) {
        const status = root.querySelector(`[data-dt-cleared="${playerRole}"]`);
        if (status) status.textContent = Number(data.rematchCleared?.[playerRole]) === Number(meta.createdAt) ? 'Siap ✓' : 'Menyiapkan…';
      }
    }
    updateButtons();
    requestAnimationFrame(redrawVisibleCanvases);
  }

  async function submitGuessHandler(event) {
    if (!event.target.matches('[data-dt-guess-form]')) return;
    await submitGuess(event);
  }

  function submitHandler(event) {
    if (event.target.matches('[data-dt-guess-form]')) void submitGuessHandler(event);
  }

  function inputHandler(event) {
    const slider = event.target.closest('[data-dt-brush-slider]');
    if (!slider) return;
    brushWidth = normalizeBrushWidth(slider.value);
    const output = root.querySelector('[data-dt-brush-value]');
    if (output) output.textContent = `${brushWidth} px`;
    slider.style.setProperty('--brush-progress', `${((brushWidth - 1) / 23) * 100}%`);
  }

  function clickHandler(event) {
    const action = event.target.closest('[data-dt-action]');
    const colorButton = event.target.closest('[data-dt-color]');
    const toolButton = event.target.closest('[data-dt-tool]');
    if (colorButton) {
      selectedColor = colorButton.dataset.dtColor;
      activeTool = 'pen';
      root.querySelectorAll('[data-dt-color]').forEach(button => button.classList.toggle('selected', button === colorButton));
      root.querySelectorAll('[data-dt-tool]').forEach(button => button.classList.remove('selected'));
      return;
    }
    if (toolButton) {
      activeTool = 'eraser';
      root.querySelectorAll('[data-dt-tool]').forEach(button => button.classList.toggle('selected', button === toolButton));
      root.querySelectorAll('[data-dt-color]').forEach(button => button.classList.remove('selected'));
      return;
    }
    if (!action) return;
    event.preventDefault();
    const name = action.dataset.dtAction;
    if (name === 'ready') void markReady();
    if (name === 'finish-drawing') void finishDrawing();
    if (name === 'undo') void undoStroke();
    if (name === 'continue-turn') void continueToSecondTurn();
    if (name === 'finish') onBack?.({ finished: true });
    if (name === 'back') onBack?.();
    if (name === 'download') downloadResult();
  }

  function updateTimer() {
    const meta = currentMeta();
    if (!meta || meta.phase !== 'drawing') return;
    const now = serverNow();
    if (!now) return;
    const remaining = getRemainingSeconds(meta.startedAt, meta.durationSeconds, now);
    const timer = root.querySelector('[data-dt-timer]');
    if (timer) timer.textContent = formatDrawTime(remaining);
    if (hasCorrectGuess(meta.turnKey)) void completeActiveTurn('correct');
    else if (remaining <= 0) void completeActiveTurn('timeout');
  }

  function drawResultPanel(ctx, turnKey, drawerUid, x, y, width, height) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, width, height);
    ctx.save();
    ctx.translate(x, y);
    const strokeMap = data?.strokes?.[turnKey]?.[uidPath(drawerUid)] || {};
    sortStrokesByTime({ [drawerUid]: strokeMap }).forEach(stroke => drawStroke(ctx, stroke, width, height));
    ctx.restore();
  }

  function downloadResult() {
    try {
      const meta = currentMeta();
      if (!meta || meta.phase !== 'result') return;
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1260;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas tidak tersedia pada browser ini.');
      ctx.fillStyle = '#fff4fa'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#282331'; ctx.textAlign = 'center'; ctx.font = 'bold 48px system-ui'; ctx.fillText('Tebak Gambar · Diri.', 800, 80);
      const first = data.reveals?.[meta.turn1Key]?.answer || 'Tidak terungkap';
      const second = data.reveals?.[meta.turn2Key]?.answer || 'Tidak terungkap';
      ctx.textAlign = 'left'; ctx.font = 'bold 25px system-ui'; ctx.fillText(`Giliran 1 · ${names.host} menggambar · ${first}`, 80, 150);
      ctx.fillText(`Giliran 2 · ${names.guest} menggambar · ${second}`, 80, 690);
      drawResultPanel(ctx, meta.turn1Key, playerUid('host'), 80, 170, 1440, 470);
      drawResultPanel(ctx, meta.turn2Key, playerUid('guest'), 80, 710, 1440, 470);
      canvas.toBlob(blob => {
        if (!blob) { toast('Gambar belum berhasil disiapkan. Coba unduh sekali lagi.', 'error'); return; }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `diri-tebak-gambar-${code}.png`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }, 'image/png');
    } catch (error) { toast(`Hasil gambar belum bisa diunduh: ${error.message}`, 'error'); }
  }

  async function init() {
    await serverClock.waitForSync(10000);
    unsubscribeClock = serverClock.onSync(() => updateTimer());
    unsubscribePrivate = onValue(privateRoundsRef, snapshot => {
      privateRounds = snapshot.val() || {};
      const meta = currentMeta();
      if (meta?.phase === 'ready' && role === 'host') {
        if (!privateRounds[meta.turn1Key]) {
          void ensurePrivatePrompt(meta.turn1Key, 1).then(() => tryStartFirstTurn()).catch(error => toast(error.message, 'error'));
        } else {
          void tryStartFirstTurn();
        }
      }
      if (meta?.phase === 'turn-result' && Number(meta.turnNumber) === 1 && role === 'guest' && localContinueKey === meta.turnKey && !privateRounds[meta.turn2Key]) {
        const previous = data.reveals?.[meta.turn1Key]?.answer || '';
        void ensurePrivatePrompt(meta.turn2Key, 2, previous).catch(error => toast(error.message, 'error'));
      }
      if (meta?.phase === 'turn-result' || meta?.phase === 'result') void publishReveal();
      render();
    }, error => toast(`Kata privat tidak dapat dimuat: ${error.message}`, 'error'));

    unsubscribe = onValue(drawRef, snapshot => {
      data = snapshot.val() || {};
      const meta = currentMeta();
      if (meta?.phase === 'ready') void tryStartFirstTurn();
      if (meta?.phase === 'drawing') {
        if (hasCorrectGuess(meta.turnKey)) void completeActiveTurn('correct');
        else if (serverNow() && getRemainingSeconds(meta.startedAt, meta.durationSeconds, serverNow()) <= 0) void completeActiveTurn('timeout');
      }
      if (meta?.phase === 'turn-result') {
        if (role === meta.drawerRole) void publishReveal();
        if (canAdvanceTurn(meta)) void tryStartSecondTurn();
      }
      if (meta?.phase === 'result') {
        if (role === meta.drawerRole) void publishReveal();
        if (canStartRematch(meta, data.rematchRequests)) void beginRematchReset();
      }
      if (meta?.phase === 'rematching') {
        void clearOwnDataForRematch();
        if (canFinishRematch(meta, data.rematchCleared)) void finishRematchReset();
      }
      const phase = meta?.phase || 'loading';
      if (phase !== lastRenderedPhase) {
        lastRenderedPhase = phase;
        activeStroke = null;
        activeCanvas = null;
        if (phase === 'drawing') guessAttempts = 0;
        if (phase === 'drawing' || phase === 'turn-result' || phase === 'result') redrawVisibleCanvases();
      }
      render();
    }, error => toast(`Koneksi Tebak Gambar terputus: ${error.message}`, 'error'));

    if (role === 'host') {
      await ensureMeta();
      const snapshot = await get(metaRef);
      const meta = snapshot.val();
      if (meta?.phase === 'ready' && Number(meta.turnNumber) === 1) await ensurePrivatePrompt(meta.turn1Key, 1);
    }
    timerHandle = window.setInterval(updateTimer, 250);
  }

  function canAdvanceTurn(meta) {
    return Boolean(meta && meta.phase === 'turn-result' && Number(meta.turnNumber) === 1 && data.continueReady?.host === meta.turnKey && data.continueReady?.guest === meta.turnKey);
  }

  function downloadMetaResultText() {
    const meta = currentMeta();
    return meta ? `${code}:${meta.matchId || meta.createdAt}` : code;
  }

  buildShell();
  void init().catch(error => toast(`Tebak Gambar gagal disiapkan: ${error.message}`, 'error'));

  return {
    destroy() {
      destroyed = true;
      unsubscribe?.();
      unsubscribePrivate?.();
      unsubscribeClock?.();
      if (timerHandle) clearInterval(timerHandle);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      root.removeEventListener('click', clickHandler);
      root.removeEventListener('input', inputHandler);
      root.removeEventListener('submit', submitHandler);
    }
  };
}
