import { db, ref, get, set, remove, onValue, serverTimestamp } from '../firebase.js?v=0.52.7';
import { createFirebaseOffsetSubscription, getSharedServerClock } from '../services/server-clock.js?v=0.52.6';
import {
  SNAKES_LADDERS_MODE, buildSnakesLaddersBoardCells,
  getSnakesLaddersBoard, getSquareCoordinates, resolveSnakesLaddersMove,
  hashBoardSeed, selectCoupleChallenge, getSharedDiceFaceIndex
} from './snakes-ladders-logic.js?v=0.52.7';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const otherRole = role => role === 'host' ? 'guest' : 'host';
const roleName = role => role === 'host' ? 'Player 1' : 'Player 2';
const DICE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const MODE_LABEL = { classic: 'Klasik', varied: 'Variatif' };
const DICE_ANIMATION_MS = 1100;
const DICE_FRAME_MS = 85;

function secureRandomUnit() {
  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] / 4294967296;
  }
  return Math.random();
}

function secureDiceRoll() {
  return Math.min(5, Math.floor(secureRandomUnit() * 6)) + 1;
}

const wait = milliseconds => new Promise(resolve => window.setTimeout(resolve, Math.max(0, milliseconds)));

function buildBoardSvg(board) {
  const ladders = (board.ladders || []).map(({ from, to }) => {
    const a = getSquareCoordinates(from), b = getSquareCoordinates(to);
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    const px = (-dy / length) * 0.75, py = (dx / length) * 0.75;
    const x1 = a.x + px, y1 = a.y + py, x2 = b.x + px, y2 = b.y + py;
    const x3 = a.x - px, y3 = a.y - py, x4 = b.x - px, y4 = b.y - py;
    const rungs = [0.18, 0.38, 0.58, 0.78].map(t => {
      const lx = a.x + dx * t, ly = a.y + dy * t;
      return `<line x1="${lx + px}" y1="${ly + py}" x2="${lx - px}" y2="${ly - py}"/>`;
    }).join('');
    return `<g class="sl-ladder-line"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line x1="${x3}" y1="${y3}" x2="${x4}" y2="${y4}"/>${rungs}</g>`;
  }).join('');
  const snakes = (board.snakes || []).map(({ from, to }, index) => {
    const a = getSquareCoordinates(from), b = getSquareCoordinates(to);
    const dx = b.x - a.x, dy = b.y - a.y;
    const offset = index % 2 ? 7 : -7;
    const c1x = a.x + dx * 0.34 + offset, c1y = a.y + dy * 0.34 - offset;
    const c2x = a.x + dx * 0.68 - offset, c2y = a.y + dy * 0.68 + offset;
    return `<g class="sl-snake-line"><path d="M ${a.x} ${a.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${b.x} ${b.y}"/><circle cx="${a.x}" cy="${a.y}" r="1.2"/><circle class="sl-snake-tail" cx="${b.x}" cy="${b.y}" r=".8"/></g>`;
  }).join('');
  return `<svg class="sl-board-links" viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true">${ladders}${snakes}</svg>`;
}

export function mountSnakesLadders(root, context) {
  const { code, session, room, role, player, onBack, toast = () => {} } = context;
  const mode = session.settings?.mode === SNAKES_LADDERS_MODE.VARIED ? SNAKES_LADDERS_MODE.VARIED : SNAKES_LADDERS_MODE.CLASSIC;
  const boardSeed = hashBoardSeed(session.sessionId);
  const board = getSnakesLaddersBoard(mode, boardSeed);
  const names = { host: room.host?.name || 'Player 1', guest: room.guest?.name || 'Player 2' };
  const base = `roomGames/${code}/${session.sessionId}/snakeLadders`;
  const metaRef = ref(db, `${base}/meta`);
  const requestRef = playerRole => ref(db, `${base}/rollRequests/${playerRole}`);
  const challengeAckRef = playerRole => ref(db, `${base}/challengeAcks/${playerRole}`);
  const diceAnimationRef = ref(db, `${base}/diceAnimation`);
  const serverClock = getSharedServerClock(createFirebaseOffsetSubscription(db, ref, onValue));
  const serverNow = () => serverClock.now();

  let meta = null;
  let diceAnimation = null;
  let challengeAcks = { host: null, guest: null };
  let localPending = false;
  let busy = false;
  let destroyed = false;
  let initialized = false;
  let processingRequestId = '';
  let completingChallengeId = '';
  let displayPositions = { host: 1, guest: 1 };
  let animating = false;
  let animationTimers = [];
  let diceFaceTimer = null;
  let unsubscribeMeta = null;
  let unsubscribeOwnRequest = null;
  let unsubscribeRequests = [];
  let unsubscribeAcks = [];
  let unsubscribeDiceAnimation = null;
  let unsubscribeClock = null;
  let lastSeenRollId = '';

  const cells = buildSnakesLaddersBoardCells();
  const laddersFrom = new Map(board.ladders.map(item => [item.from, item.to]));
  const snakesFrom = new Map(board.snakes.map(item => [item.from, item.to]));
  const currentTurn = () => meta?.currentTurn || 'host';
  const ownTurn = () => meta?.phase === 'playing' && currentTurn() === role;
  const isDiceRolling = () => Boolean(diceAnimation?.requestId);
  const isOwnChallenge = () => meta?.phase === 'challenge' && meta.activeChallenge?.role === role;
  const hasAck = playerRole => challengeAcks[playerRole]?.challengeId === meta?.activeChallenge?.id;

  function diceFaceFor(animation) {
    if (!animation?.requestId) return DICE[Math.max(0, Number(meta?.lastRoll?.dice || 0) - 1)] || '⚄';
    const current = serverNow() ?? Date.now();
    const elapsed = Math.max(0, current - Number(animation.startedAt || current));
    return DICE[getSharedDiceFaceIndex(animation.requestId, elapsed, DICE_FRAME_MS)];
  }

  function stopDiceFaceAnimation() {
    if (diceFaceTimer !== null) window.clearInterval(diceFaceTimer);
    diceFaceTimer = null;
  }

  function startDiceFaceAnimation() {
    stopDiceFaceAnimation();
    if (!diceAnimation?.requestId) return;
    const update = () => {
      if (destroyed || !diceAnimation) return stopDiceFaceAnimation();
      const node = root.querySelector('.sl-dice');
      if (node) node.textContent = diceFaceFor(diceAnimation);
    };
    update();
    diceFaceTimer = window.setInterval(update, 65);
  }

  function boardCell(cell) {
    const square = cell.square;
    const ladder = laddersFrom.has(square);
    const snake = snakesFrom.has(square);
    const tokens = ['host', 'guest'].filter(playerRole => displayPositions[playerRole] === square).map(playerRole => `<span class="sl-token sl-token-${playerRole}" title="${esc(names[playerRole])}">${playerRole === 'host' ? '1' : '2'}</span>`).join('');
    const classes = ['sl-cell', (Math.floor((square - 1) / 10) + square) % 2 ? 'is-even' : 'is-odd', square === 1 ? 'is-start' : '', square === 50 ? 'is-finish' : '', ladder ? 'has-ladder' : '', snake ? 'has-snake' : ''].filter(Boolean).join(' ');
    const marker = ladder ? '<span class="sl-cell-marker is-ladder" title="Tangga kenangan">♡</span>' : snake ? '<span class="sl-cell-marker is-snake" title="Ular drama">〰</span>' : '';
    const special = square === 1 ? '<span class="sl-cell-special is-start" aria-label="Mulai kisah">💌</span>' : square === 50 ? '<span class="sl-cell-special is-finish" aria-label="Tujuan bersama">💞</span>' : '';
    const romanticMark = [6, 12, 18, 24, 30, 36, 42, 48].includes(square) ? '<span class="sl-cell-heart" aria-hidden="true">♡</span>' : '';
    return `<div class="${classes}" data-square="${square}"><small>${square}</small>${marker}${special}${romanticMark}<div class="sl-cell-tokens">${tokens}</div></div>`;
  }

  function challengePanel() {
    const challenge = meta?.activeChallenge;
    if (!challenge) return '';
    const ownAck = hasAck(role);
    const assignedAck = hasAck(challenge.role);
    const partnerRole = otherRole(role);
    const partnerAck = hasAck(partnerRole);
    const canAcknowledge = role === challenge.role || assignedAck;
    const buttonLabel = ownAck ? 'Konfirmasi terkirim ✓' : role === challenge.role ? 'Tantangan selesai' : assignedAck ? 'Konfirmasi pasangan' : 'Menunggu tantangan dilakukan';
    return `<section class="sl-challenge-card" aria-live="polite">
      <div class="sl-challenge-heading"><span>💌 MISI KENCAN</span><b>KOTAK ${Number(challenge.square) || 0}</b></div>
      <span class="sl-challenge-category">${esc(challenge.category || 'Tantangan')}</span>
      <h2>${esc(challenge.prompt || 'Lakukan tantangan kecil bersama pasangan.')}</h2>
      <p>${isOwnChallenge() ? 'Momen kecil untuk kalian berdua. Selesaikan misinya, lalu tandai sudah dilakukan.' : `${esc(names[challenge.role] || roleName(challenge.role))} mendapat misi kali ini. Beri dukungan dan konfirmasi setelah selesai.`}</p>
      <div class="sl-challenge-status"><span class="${assignedAck ? 'is-done' : ''}">${assignedAck ? '✓' : '○'} ${esc(roleName(challenge.role))}</span><span class="${partnerAck ? 'is-done' : ''}">${partnerAck ? '✓' : '○'} ${esc(roleName(partnerRole))}</span></div>
      <button class="button button-primary sl-challenge-ack" data-sl-action="ack-challenge" ${ownAck || !canAcknowledge ? 'disabled' : ''}>${buttonLabel}</button>
      <small>Dua hati, dua konfirmasi. Setelah itu petualangan berlanjut.</small>
    </section>`;
  }

  function boardPanel() {
    const positions = meta?.positions || { host: 1, guest: 1 };
    const turn = currentTurn();
    const roll = meta?.lastRoll?.dice || 0;
    const rolling = isDiceRolling();
    const history = Array.isArray(meta?.history) ? meta.history.slice(-5).reverse() : [];
    const challengeActive = meta?.phase === 'challenge';
    return `<section class="sl-game-panel">
      <div class="sl-player-strip">
        <article class="sl-player-card is-host ${meta?.phase === 'playing' && turn === 'host' ? 'is-active' : ''}"><span class="sl-player-token sl-token-host">1</span><div><small>PLAYER 1</small><strong>${esc(names.host)}</strong><span>Kotak ${positions.host}</span></div><b>${positions.host === 50 ? 'FINISH' : ''}</b></article>
        <article class="sl-player-card is-guest ${meta?.phase === 'playing' && turn === 'guest' ? 'is-active' : ''}"><span class="sl-player-token sl-token-guest">2</span><div><small>PLAYER 2</small><strong>${esc(names.guest)}</strong><span>Kotak ${positions.guest}</span></div><b>${positions.guest === 50 ? 'FINISH' : ''}</b></article>
      </div>
      <div class="sl-board-head"><div><span class="sl-kicker">PETA KENCAN · 50 KOTAK</span><strong>${MODE_LABEL[mode]} · ${board.ladders.length} tangga kenangan · ${board.snakes.length} ular drama</strong></div><span class="sl-turn-pill">${challengeActive ? 'TANTANGAN' : rolling ? 'MENGOCOK DADU' : `GILIRAN ${roleName(turn).toUpperCase()}`}</span></div>
      <div class="sl-board-wrap" data-theme="date-night"><div class="sl-board-grid">${cells.map(boardCell).join('')}</div>${buildBoardSvg(board)}</div>
      ${challengeActive ? challengePanel() : ''}
      <div class="sl-game-controls ${challengeActive ? 'is-challenge-wait' : ''}">
        <div class="sl-dice-zone"><div class="sl-dice ${rolling || busy || animating ? 'is-rolling' : ''}">${rolling ? diceFaceFor(diceAnimation) : roll ? DICE[roll - 1] : '⚄'}</div><div><small>${rolling ? 'DADU CINTA SEDANG DIKOCOK' : 'LEMPARAN TERAKHIR'}</small><strong>${rolling ? 'Mengocok…' : roll || 'Siap menentukan langkah?'}</strong><span>${rolling ? 'Kalian melihat kocokan yang sama.' : meta?.lastRoll?.effect ? effectLabel(meta.lastRoll.effect) : 'Lempar dadu dan lanjutkan cerita kalian.'}</span></div></div>
        <button class="button button-primary sl-roll-button" data-sl-action="roll" ${!ownTurn() || localPending || busy || animating || rolling || challengeActive ? 'disabled' : ''}>${rolling || busy || localPending ? 'Dadu bergulir…' : ownTurn() ? 'Lempar dadu' : 'Menunggu giliran'}</button>
      </div>
      ${meta?.phase === 'playing' ? `<p class="sl-turn-note">${ownTurn() ? 'Giliranmu. Lempar dadu untuk melangkah.' : `Menunggu ${esc(names[turn])} melempar dadu.`}${meta?.lastRoll?.bonusTurn ? ' Lemparan 6 memberi giliran tambahan.' : ''}</p>` : challengeActive ? `<p class="sl-turn-note">Pemain berikutnya menunggu sampai kedua pemain menyelesaikan tantangan.</p>` : ''}
      ${history.length ? `<section class="sl-history"><h3>♡ Jejak langkah kalian</h3><div>${history.map(item => `<p><b>${esc(names[item.role] || roleName(item.role))}</b> melempar ${item.dice} · ${item.from} → ${item.destination} <span>${esc(effectLabel(item.effect))}</span></p>`).join('')}</div></section>` : ''}
    </section>`;
  }

  function effectLabel(effect) {
    const labels = {
      none: 'Langkah biasa', ladder: 'Naik tangga', snake: 'Turun ular', bounce: 'Melewati 50, memantul kembali',
      'bounce-ladder': 'Memantul, lalu naik tangga', 'bounce-snake': 'Memantul, lalu turun ular'
    };
    return labels[effect] || 'Langkah selesai';
  }

  function resultPanel() {
    const winner = meta?.winner || 'draw';
    const winnerName = winner === 'draw' ? 'Seri!' : `${esc(names[winner])} menang!`;
    return `<section class="sl-result-panel sl-romance-result"><div class="sl-result-icon">${winner === 'draw' ? '💞' : '💖'}</div><span class="sl-kicker">DATE NIGHT EDITION · ${MODE_LABEL[mode].toUpperCase()}</span><h2>${winnerName}</h2><p>${winner === 'draw' ? 'Kalian tiba di tujuan bersama. Tidak ada yang kalah dalam perjalanan ini.' : `${esc(names[winner])} lebih dulu sampai di tujuan. Terima kasih sudah berbagi perjalanan manis ini.`}</p><div class="sl-final-scores"><div><small>PLAYER 1</small><strong>${meta?.positions?.host || 1}</strong><span>${esc(names.host)}</span></div><div><small>PLAYER 2</small><strong>${meta?.positions?.guest || 1}</strong><span>${esc(names.guest)}</span></div></div><button class="button button-primary" data-sl-action="finish">Kembali ke lobi</button></section>`;
  }

  function render() {
    if (destroyed) return;
    if (!meta) {
      root.innerHTML = `<section class="sl-shell sl-date-night"><header class="sl-header"><div class="sl-title-block"><span class="sl-kicker">♡ DATE NIGHT EDITION · MAIN BARENG</span><h1>Ular Tangga Cinta <span>💗</span></h1><p>Naiki tangga kenangan, hadapi ular drama, dan kumpulkan momen manis bersama.</p></div><span class="sl-room-code">${esc(code)}</span></header><section class="sl-loading"><span class="sl-loader-die">🎲</span><p>Menyiapkan perjalanan kalian…</p></section></section>`;
      return;
    }
    const status = meta.phase === 'result' ? resultPanel() : boardPanel();
    root.innerHTML = `<section class="sl-shell sl-date-night"><header class="sl-header"><div class="sl-title-block"><span class="sl-kicker">♡ DATE NIGHT EDITION · MINI GAME 06</span><h1>Ular Tangga Cinta <span>💗</span></h1><p>Setiap kotak punya cerita. Setiap tantangan jadi momen kecil untuk lebih dekat.</p><div class="sl-theme-chips"><span>♡ Couple challenge</span><span>✦ 50 langkah cerita</span><span>🎲 Dadu bersama</span></div></div><div class="sl-header-actions"><span class="sl-room-code">${esc(code)}</span><button class="button button-quiet button-small" data-sl-action="back">Kembali</button></div></header>${status}<footer class="sl-footer"><span>♡ Satu papan, dua hati, banyak cerita.</span><br>Jika dadu melewati 50, bidak memantul kembali sesuai kelebihan langkah. Tantangan di setiap pendaratan membantu kalian menciptakan momen bersama.</footer></section>`;
  }

  function animateRoll(lastRoll) {
    if (!lastRoll || !lastRoll.requestId || lastRoll.requestId === lastSeenRollId) return;
    lastSeenRollId = lastRoll.requestId;
    const movingRole = lastRoll.role;
    const path = [...(lastRoll.path || [])];
    if (!path.length) path.push(lastRoll.landedOn);
    if (lastRoll.destination !== lastRoll.landedOn) path.push(lastRoll.destination);
    animating = true;
    animationTimers.forEach(clearTimeout);
    animationTimers = [];
    path.forEach((square, index) => {
      const timerId = window.setTimeout(() => {
        if (destroyed) return;
        displayPositions[movingRole] = square;
        render();
        if (index === path.length - 1) {
          animating = false;
          render();
        }
      }, 130 * (index + 1));
      animationTimers.push(timerId);
    });
  }

  async function initializeGame() {
    if (initialized || role !== 'host') return;
    initialized = true;
    try {
      await serverClock.waitForSync();
      const snapshot = await get(metaRef);
      if (snapshot.exists() || destroyed) return;
      const startedAt = serverTimestamp();
      const initial = {
        phase: 'playing', mode, boardSeed,
        positions: { host: 1, guest: 1 },
        currentTurn: 'host', turnCount: 0, winner: '', lastChallengeId: '',
        startedAt, updatedAt: startedAt,
        lastRoll: { requestId: '', role: '', dice: 0, from: 1, landedOn: 1, destination: 1, effect: 'none', at: serverTimestamp(), bonusTurn: false },
        history: []
      };
      await set(metaRef, initial);
    } catch (error) {
      initialized = false;
      toast(`Ular Tangga belum dapat dimulai: ${error.message}`, 'error');
    }
  }

  async function waitForDiceAnimation(requestId) {
    let animationSnapshot = await get(diceAnimationRef);
    let animation = animationSnapshot.val();
    if (!animation || animation.requestId !== requestId) {
      if (animation) await remove(diceAnimationRef);
      await set(diceAnimationRef, { requestId, role: meta?.currentTurn || 'host', startedAt: serverTimestamp() });
      animationSnapshot = await get(diceAnimationRef);
      animation = animationSnapshot.val();
    }
    const current = serverNow();
    if (current === null) throw new Error('Jam server belum tersinkronisasi.');
    const startedAt = Number(animation?.startedAt) || current;
    const elapsed = Math.max(0, current - startedAt);
    await wait(Math.max(0, DICE_ANIMATION_MS - elapsed));
  }

  async function processRollRequest(requestRole, request) {
    if (role !== 'host' || !request?.requestId || processingRequestId || destroyed) return;
    processingRequestId = request.requestId;
    try {
      const latestSnapshot = await get(metaRef);
      const latest = latestSnapshot.val();
      if (!latest) {
        await remove(requestRef(requestRole));
        return;
      }
      if (latest.lastRoll?.requestId === request.requestId) {
        await remove(requestRef(requestRole));
        const animation = (await get(diceAnimationRef)).val();
        if (animation?.requestId === request.requestId) await remove(diceAnimationRef);
        return;
      }
      if (latest.phase !== 'playing' || latest.currentTurn !== requestRole) {
        await remove(requestRef(requestRole));
        return;
      }

      await waitForDiceAnimation(request.requestId);
      if (destroyed) return;
      const refreshedSnapshot = await get(metaRef);
      const refreshed = refreshedSnapshot.val();
      if (!refreshed || refreshed.phase !== 'playing' || refreshed.currentTurn !== requestRole || refreshed.lastRoll?.requestId === request.requestId) {
        await remove(requestRef(requestRole));
        return;
      }

      const from = Number(refreshed.positions?.[requestRole] || 1);
      const dice = secureDiceRoll();
      const move = resolveSnakesLaddersMove(from, dice, board);
      const positions = { ...refreshed.positions, [requestRole]: move.destination };
      const winner = move.winner ? requestRole : '';
      const nextTurn = winner ? requestRole : move.bonusTurn ? requestRole : otherRole(requestRole);
      const now = serverNow();
      const lastRoll = {
        requestId: request.requestId, role: requestRole, dice, from,
        landedOn: move.landedOn, destination: move.destination,
        effect: move.effect, at: serverTimestamp(), bonusTurn: move.bonusTurn,
        path: move.path
      };
      const history = [...(Array.isArray(refreshed.history) ? refreshed.history : []), {
        turn: Number(refreshed.turnCount || 0) + 1, role: requestRole, dice,
        from, destination: move.destination, effect: move.effect, at: now
      }].slice(-100);

      await Promise.all([remove(challengeAckRef('host')), remove(challengeAckRef('guest'))]);
      const challenge = winner ? null : selectCoupleChallenge(refreshed.lastChallengeId, secureRandomUnit);
      const next = {
        ...refreshed,
        phase: winner ? 'result' : 'challenge',
        positions, currentTurn: requestRole,
        turnCount: Number(refreshed.turnCount || 0) + 1,
        winner, lastRoll, history, updatedAt: serverTimestamp(),
        lastChallengeId: challenge?.id || refreshed.lastChallengeId || ''
      };
      if (challenge) {
        next.activeChallenge = {
          id: challenge.id, role: requestRole, square: move.destination,
          category: challenge.category, prompt: challenge.prompt, createdAt: serverTimestamp()
        };
        next.nextTurn = nextTurn;
      } else {
        delete next.activeChallenge;
        delete next.nextTurn;
      }
      await set(metaRef, next);
      await remove(diceAnimationRef);
      await remove(requestRef(requestRole));
    } catch (error) {
      toast(`Lemparan dadu gagal disimpan: ${error.message}`, 'error');
      try { await remove(diceAnimationRef); } catch { /* retry after reconnect */ }
      try { await remove(requestRef(requestRole)); } catch { /* retry after reconnect */ }
    } finally {
      processingRequestId = '';
    }
  }

  async function acknowledgeChallenge() {
    const challenge = meta?.activeChallenge;
    if (meta?.phase !== 'challenge' || !challenge?.id || hasAck(role)) return;
    if (role !== challenge.role && !hasAck(challenge.role)) return;
    try {
      await set(challengeAckRef(role), { challengeId: challenge.id, acknowledgedAt: serverTimestamp() });
    } catch (error) {
      toast(`Konfirmasi tantangan belum tersimpan: ${error.message}`, 'error');
    }
  }

  async function finishChallengeIfReady() {
    const challenge = meta?.activeChallenge;
    if (role !== 'host' || meta?.phase !== 'challenge' || !challenge?.id || completingChallengeId) return;
    completingChallengeId = challenge.id;
    try {
      const [latestSnapshot, hostAckSnapshot, guestAckSnapshot] = await Promise.all([
        get(metaRef), get(challengeAckRef('host')), get(challengeAckRef('guest'))
      ]);
      const latest = latestSnapshot.val();
      const hostAck = hostAckSnapshot.val();
      const guestAck = guestAckSnapshot.val();
      if (latest?.phase !== 'challenge' || latest.activeChallenge?.id !== challenge.id || hostAck?.challengeId !== challenge.id || guestAck?.challengeId !== challenge.id) return;
      const next = { ...latest, phase: 'playing', currentTurn: latest.nextTurn || otherRole(latest.activeChallenge.role), updatedAt: serverTimestamp() };
      delete next.activeChallenge;
      delete next.nextTurn;
      await set(metaRef, next);
      await Promise.all([remove(challengeAckRef('host')), remove(challengeAckRef('guest'))]);
    } catch (error) {
      toast(`Tantangan belum dapat diselesaikan: ${error.message}`, 'error');
    } finally {
      completingChallengeId = '';
    }
  }

  async function retryPendingRolls() {
    if (role !== 'host' || destroyed || processingRequestId) return;
    for (const requestRole of ['host', 'guest']) {
      try {
        const snapshot = await get(requestRef(requestRole));
        if (snapshot.exists()) {
          void processRollRequest(requestRole, snapshot.val());
          break;
        }
      } catch { /* A later connection/clock event can retry. */ }
    }
  }

  async function requestRoll() {
    if (!ownTurn() || localPending || busy || animating || isDiceRolling() || destroyed) return;
    localPending = true;
    busy = true;
    render();
    try {
      const now = serverNow();
      if (now === null) throw new Error('Jam server belum tersinkronisasi. Periksa koneksi internet.');
      const requestId = globalThis.crypto?.randomUUID?.() || `roll-${role}-${Math.floor(Math.random() * 1e9)}-${now}`;
      await set(requestRef(role), { requestId, requestedAt: serverTimestamp() });
    } catch (error) {
      localPending = false;
      busy = false;
      toast(`Tidak dapat meminta lemparan dadu: ${error.message}`, 'error');
      render();
    }
  }

  function handleClick(event) {
    const button = event.target.closest('[data-sl-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.slAction;
    if (action === 'roll') void requestRoll();
    if (action === 'ack-challenge') void acknowledgeChallenge();
    if (action === 'back') onBack?.({ finished: false });
    if (action === 'finish' && meta?.phase === 'result') onBack?.({ finished: true });
  }

  async function handleMeta(snapshot) {
    const next = snapshot.val();
    if (!next) { render(); return; }
    if (!meta) {
      meta = next;
      displayPositions = { ...(next.positions || { host: 1, guest: 1 }) };
      lastSeenRollId = next.lastRoll?.requestId || '';
      render();
      return;
    }
    const previousRequestId = meta.lastRoll?.requestId;
    meta = next;
    if (previousRequestId !== next.lastRoll?.requestId && next.lastRoll?.requestId) animateRoll(next.lastRoll);
    if (!animating) displayPositions = { ...(next.positions || displayPositions) };
    render();
    if (role === 'host' && next.phase === 'challenge') void finishChallengeIfReady();
  }

  function handleDiceAnimation(snapshot) {
    const next = snapshot.val();
    const previousId = diceAnimation?.requestId || '';
    const nextId = next?.requestId || '';
    if (previousId === nextId && Number(diceAnimation?.startedAt) === Number(next?.startedAt)) return;
    stopDiceFaceAnimation();
    diceAnimation = next || null;
    if (diceAnimation?.requestId) {
      busy = true;
      render();
      startDiceFaceAnimation();
    } else {
      if (!localPending) busy = false;
      render();
    }
  }

  function handleRequest(requestRole, snapshot) {
    if (role !== 'host' || !snapshot.exists()) return;
    void processRollRequest(requestRole, snapshot.val());
  }

  function handleChallengeAck(playerRole, snapshot) {
    challengeAcks[playerRole] = snapshot.val() || null;
    render();
    if (role === 'host') void finishChallengeIfReady();
  }

  function startSubscriptions() {
    unsubscribeMeta = onValue(metaRef, handleMeta, error => toast(`Koneksi Ular Tangga bermasalah: ${error.message}`, 'error'));
    unsubscribeDiceAnimation = onValue(diceAnimationRef, handleDiceAnimation, error => toast(`Animasi dadu bermasalah: ${error.message}`, 'error'));
    unsubscribeOwnRequest = onValue(requestRef(role), snapshot => {
      localPending = snapshot.exists();
      if (!localPending && !isDiceRolling()) busy = false;
      render();
    }, error => toast(error.message, 'error'));
    unsubscribeRequests = ['host', 'guest'].map(requestRole => onValue(requestRef(requestRole), snapshot => handleRequest(requestRole, snapshot), error => toast(error.message, 'error')));
    unsubscribeAcks = ['host', 'guest'].map(playerRole => onValue(challengeAckRef(playerRole), snapshot => handleChallengeAck(playerRole, snapshot), error => toast(error.message, 'error')));
    unsubscribeClock = serverClock.onSync(() => {
      if (role === 'host') {
        void initializeGame();
        void retryPendingRolls();
        if (meta?.phase === 'challenge') void finishChallengeIfReady();
      }
    });
    if (serverClock.isSynced && role === 'host') {
      void initializeGame();
      void retryPendingRolls();
    }
  }

  root.addEventListener('click', handleClick);
  render();
  startSubscriptions();

  return {
    destroy() {
      destroyed = true;
      animationTimers.forEach(clearTimeout);
      stopDiceFaceAnimation();
      unsubscribeMeta?.();
      unsubscribeOwnRequest?.();
      unsubscribeRequests.forEach(unsubscribe => unsubscribe?.());
      unsubscribeAcks.forEach(unsubscribe => unsubscribe?.());
      unsubscribeDiceAnimation?.();
      unsubscribeClock?.();
      root.removeEventListener('click', handleClick);
    }
  };
}
