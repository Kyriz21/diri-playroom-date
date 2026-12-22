import { db, ref, get, set, remove, onValue, serverTimestamp } from '../firebase.js?v=0.52.13';
import { createFirebaseOffsetSubscription, getSharedServerClock } from '../services/server-clock.js?v=0.52.6';
import {
  SNAKES_LADDERS_MODE, SNAKES_LADDERS_EMPTY_SQUARES, buildSnakesLaddersBoardCells,
  getSnakesLaddersBoard, resolveSnakesLaddersMove,
  hashBoardSeed, getSharedDiceFaceIndex, getSquareStory, selectSquareChallenge
} from './snakes-ladders-logic.js?v=0.52.13';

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

function buildBoardRouteLegend(board) {
  const pair = (item, kind) => `<span class="sl-route-pair ${kind}"><b>${String(item.from).padStart(2, '0')}</b><i aria-hidden="true">${kind === 'is-ladder' ? '↗' : '↘'}</i><strong>${String(item.to).padStart(2, '0')}</strong></span>`;
  return `<section class="sl-route-guide" aria-label="Daftar jalur ular dan tangga">
    <div class="sl-route-guide-group is-ladder">
      <div class="sl-route-guide-heading"><span aria-hidden="true">🪜</span><div><b>JALUR TANGGA</b><small>Naik ke petak tujuan</small></div></div>
      <div class="sl-route-pairs">${board.ladders.map(item => pair(item, 'is-ladder')).join('')}</div>
    </div>
    <div class="sl-route-guide-group is-snake">
      <div class="sl-route-guide-heading"><span aria-hidden="true">🐍</span><div><b>JALUR ULAR</b><small>Turun ke petak tujuan</small></div></div>
      <div class="sl-route-pairs">${board.snakes.map(item => pair(item, 'is-snake')).join('')}</div>
    </div>
  </section>
  <section class="sl-board-legend" aria-label="Legenda papan Ular Tangga LDR">
    <span><i class="sl-legend-icon is-truth">♡</i><b>TRUTH</b><small>Jawab jujur</small></span>
    <span><i class="sl-legend-icon is-dare">★</i><b>DARE</b><small>Lakukan tantangan</small></span>
    <span><i class="sl-legend-icon is-empty">· ·</i><b>PETAK JEDA</b><small>Tanpa tantangan</small></span>
    <small class="sl-board-count">${board.ladders.length} tangga · ${board.snakes.length} ular · ${SNAKES_LADDERS_EMPTY_SQUARES.length} petak jeda</small>
  </section>`;
}

function ldrHero(code) {
  return `<section class="sl-ldr-hero" aria-label="Ular Tangga Cinta — edisi LDR Truth or Dare, 50 langkah menuju temu">
    <img class="sl-ldr-reference-banner" src="./assets/ldr-date-night-header.webp?v=0.52.13" alt="Ilustrasi pasangan LDR dari rumah melakukan video call hingga akhirnya bertemu di bandara, dengan judul Ular Tangga LDR — Edisi Truth or Dare." decoding="async" fetchpriority="high">
    <span class="sl-hero-caption">DATE NIGHT EDITION · ROOM ${esc(code)} · 50 LANGKAH MENUJU TEMU</span>
  </section>`;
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

  const getBoardLayout = () => {
    const narrow = typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 700px)').matches
      : window.innerWidth <= 700;
    return narrow ? { columns: 5, rows: 10 } : { columns: 10, rows: 5 };
  };
  const getVisibleBoardCells = (layout = getBoardLayout()) =>
    buildSnakesLaddersBoardCells(layout.columns, layout.rows);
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
    const story = getSquareStory(square) || { icon: '', title: '', kind: 'empty', pool: '' };
    const isEmpty = story.kind === 'empty';
    const ladderDestination = laddersFrom.get(square);
    const snakeDestination = snakesFrom.get(square);
    const ladder = Number.isFinite(ladderDestination);
    const snake = Number.isFinite(snakeDestination);
    const tokens = ['host', 'guest'].filter(playerRole => displayPositions[playerRole] === square).map(playerRole => `<span class="sl-token sl-token-${playerRole}" title="${esc(names[playerRole])}">${playerRole === 'host' ? '1' : '2'}</span>`).join('');
    const classes = [
      'sl-cell', `is-${story.kind}`, (square % 2 ? 'is-odd' : 'is-even'),
      square === 1 ? 'is-start' : '', square === 50 ? 'is-finish' : '',
      isEmpty ? 'is-empty' : '', ladder ? 'has-ladder' : '', snake ? 'has-snake' : ''
    ].filter(Boolean).join(' ');
    const marker = ladder
      ? `<span class="sl-cell-route is-ladder" title="Tangga dari kotak ${square} naik ke kotak ${ladderDestination}"><i aria-hidden="true">🪜</i><b>↑ ${ladderDestination}</b></span>`
      : snake
        ? `<span class="sl-cell-route is-snake" title="Ular dari kotak ${square} turun ke kotak ${snakeDestination}"><i aria-hidden="true">🐍</i><b>↓ ${snakeDestination}</b></span>`
        : '';
    const kindLabel = story.kind === 'truth' ? 'TRUTH' : story.kind === 'dare' ? 'DARE' : story.kind === 'start' ? 'MULAI' : story.kind === 'finish' ? 'FINISH' : story.kind === 'empty' ? '' : 'MOMEN';
    const kindIcon = story.kind === 'truth' ? '♡' : story.kind === 'dare' ? '★' : '';
    const content = isEmpty
      ? '<span class="sl-cell-empty-doodle" aria-hidden="true">✧</span>'
      : `<span class="sl-cell-kind">${kindIcon ? `<i>${kindIcon}</i>` : ''}${kindLabel}</span><span class="sl-cell-art" aria-hidden="true">${story.icon}</span><strong class="sl-cell-title">${esc(story.title)}</strong>`;
    return `<div class="sl-cell ${classes}" data-square="${square}" aria-label="Kotak ${square}${isEmpty ? ': petak jeda tanpa tantangan' : `: ${esc(story.title)}`}" ${isEmpty ? 'title="Petak jeda · lanjutkan perjalanan"' : ''}>
      <small class="sl-cell-number">${square}</small>
      ${content}
      ${marker}
      <div class="sl-cell-tokens">${tokens}</div>
    </div>`;
  }

  function challengePanel() {
    const challenge = meta?.activeChallenge;
    if (!challenge) return '';
    const assignedRole = challenge.role === 'guest' ? 'guest' : 'host';
    const ownAck = hasAck(role);
    const hostAck = hasAck('host');
    const guestAck = hasAck('guest');
    const assignedAck = assignedRole === 'host' ? hostAck : guestAck;
    const partnerAck = assignedRole === 'host' ? guestAck : hostAck;
    const assignedOutcome = (assignedRole === 'host' ? challengeAcks.host : challengeAcks.guest)?.outcome || 'done';
    const assigned = role === assignedRole;
    const kind = challenge.kind || (String(challenge.category || '').startsWith('TRUTH') ? 'truth' : String(challenge.category || '').startsWith('DARE') ? 'dare' : 'activity');
    const badgeLabel = kind === 'truth' ? 'TRUTH · JUJUR' : kind === 'dare' ? 'DARE · TANTANGAN' : 'MOMEN LDR';
    const assignedStatus = assignedAck ? (assignedOutcome === 'declined' ? '↩ Dilewati' : '✓ Selesai') : '○ Menunggu';
    const partnerStatus = partnerAck ? '✓ Dikonfirmasi' : '○ Menunggu';
    let actions = '';
    if (assigned) {
      actions = ownAck
        ? `<button class="button button-primary sl-challenge-ack" disabled>${assignedOutcome === 'declined' ? 'Tantangan dilewati' : 'Tantangan selesai ✓'}</button><p class="sl-challenge-wait-copy">Menunggu pasangan mengonfirmasi.</p>`
        : `<div class="sl-challenge-actions"><button class="button button-primary sl-challenge-ack" data-sl-action="ack-challenge" data-challenge-outcome="done">Sudah dilakukan ✓</button><button class="button button-quiet sl-challenge-decline" data-sl-action="decline-challenge">Lewati · mundur 2</button></div>`;
    } else {
      actions = !assignedAck
        ? `<button class="button button-primary sl-challenge-ack" disabled>Menunggu ${esc(names[assignedRole])} menyelesaikan misi</button>`
        : ownAck
          ? `<button class="button button-primary sl-challenge-ack" disabled>Konfirmasi terkirim ✓</button>`
          : `<button class="button button-primary sl-challenge-ack" data-sl-action="ack-challenge" data-challenge-outcome="confirmed">Konfirmasi pasangan ✓</button>`;
    }
    return `<section class="sl-challenge-card" aria-live="polite">
      <div class="sl-challenge-heading"><span>✉ MISI DI PETAK ${Number(challenge.square) || 0}</span><b>${badgeLabel}</b></div>
      <div class="sl-challenge-prompt-wrap"><span class="sl-challenge-stamp">${kind === 'truth' ? '♡ JUJUR' : kind === 'dare' ? '✦ BERANI' : '💌 MOMEN'}</span><h2>${esc(challenge.prompt || 'Ciptakan satu momen manis bersama.')}</h2></div>
      <p>${assigned ? 'Ini giliran misimu. Selesaikan bersama pasangan, lalu konfirmasi.' : `${esc(names[assignedRole])} mendapat misi kali ini. Setelah selesai, konfirmasikan di perangkatmu.`}</p>
      <div class="sl-challenge-status">
        <span class="${hostAck ? 'is-done' : ''}"><small>PLAYER 1</small><b>${esc(names.host)}</b><i>${assignedRole === 'host' ? assignedStatus : partnerStatus}</i></span>
        <span class="${guestAck ? 'is-done' : ''}"><small>PLAYER 2</small><b>${esc(names.guest)}</b><i>${assignedRole === 'guest' ? assignedStatus : partnerStatus}</i></span>
      </div>
      ${actions}
      <small class="sl-challenge-rule">Jika tantangan tidak dilakukan atau dilewati, pemain mundur 2 langkah. Pasangan tetap perlu mengonfirmasi.</small>
    </section>`;
  }

  function boardPanel() {
    const positions = meta?.positions || { host: 1, guest: 1 };
    const turn = currentTurn();
    const roll = meta?.lastRoll?.dice || 0;
    const rolling = isDiceRolling();
    const history = Array.isArray(meta?.history) ? meta.history.slice(-5).reverse() : [];
    const challengeActive = meta?.phase === 'challenge';
    const boardLayout = getBoardLayout();
    const visibleCells = getVisibleBoardCells(boardLayout);
    return `<section class="sl-game-panel">
      <div class="sl-player-strip">
        <article class="sl-player-card is-host ${meta?.phase === 'playing' && turn === 'host' ? 'is-active' : ''}"><span class="sl-player-token sl-token-host">1</span><div><small>PLAYER 1</small><strong>${esc(names.host)}</strong><span>Kotak ${positions.host}</span></div><b>${positions.host === 50 ? 'FINISH' : ''}</b></article>
        <article class="sl-player-card is-guest ${meta?.phase === 'playing' && turn === 'guest' ? 'is-active' : ''}"><span class="sl-player-token sl-token-guest">2</span><div><small>PLAYER 2</small><strong>${esc(names.guest)}</strong><span>Kotak ${positions.guest}</span></div><b>${positions.guest === 50 ? 'FINISH' : ''}</b></article>
      </div>
      <div class="sl-board-head"><div><span class="sl-kicker">PETA PERJALANAN · 50 KOTAK</span><strong>${MODE_LABEL[mode]} · ${board.ladders.length} tangga · ${board.snakes.length} ular · ${SNAKES_LADDERS_EMPTY_SQUARES.length} petak jeda</strong></div><span class="sl-turn-pill">${challengeActive ? 'MISI BERJALAN' : rolling ? 'DADU DIKOCOK' : `GILIRAN ${roleName(turn).toUpperCase()}`}</span></div>
      <div class="sl-board-wrap sl-paper-board" data-theme="ldr-truth-dare"><div class="sl-board-grid">${visibleCells.map(boardCell).join('')}</div></div>${buildBoardRouteLegend(board)}
      ${challengeActive ? challengePanel() : ''}
      <div class="sl-game-controls ${challengeActive ? 'is-challenge-wait' : ''}">
        <div class="sl-dice-zone"><div class="sl-dice ${rolling || busy || animating ? 'is-rolling' : ''}">${rolling ? diceFaceFor(diceAnimation) : roll ? DICE[roll - 1] : '⚄'}</div><div><small>${rolling ? 'DADU CINTA SEDANG DIKOCOK' : 'LEMPARAN TERAKHIR'}</small><strong>${rolling ? 'Mengocok…' : roll || 'Siap menentukan langkah?'}</strong><span>${rolling ? 'Kalian melihat kocokan yang sama.' : meta?.lastRoll?.effect ? effectLabel(meta.lastRoll.effect) : 'Lempar dadu dan lanjutkan cerita kalian.'}</span></div></div>
        <button class="button button-primary sl-roll-button" data-sl-action="roll" ${!ownTurn() || localPending || busy || animating || rolling || challengeActive ? 'disabled' : ''}>${rolling || busy || localPending ? 'Dadu bergulir…' : ownTurn() ? 'Lempar dadu' : 'Menunggu giliran'}</button>
      </div>
      ${meta?.phase === 'playing' ? `<p class="sl-turn-note">${ownTurn() ? 'Giliranmu. Lempar dadu untuk melangkah.' : `Menunggu ${esc(names[turn])} melempar dadu.`}${meta?.lastRoll?.bonusTurn ? ' Lemparan 6 memberi giliran tambahan.' : ''}</p>` : challengeActive ? `<p class="sl-turn-note">Pemain berikutnya menunggu sampai kedua pemain menyelesaikan tantangan.</p>` : ''}
      ${history.length ? `<section class="sl-history"><h3>♡ Jejak langkah kalian</h3><div>${history.map(item => `<p><b>${esc(names[item.role] || roleName(item.role))}</b> melempar ${item.dice} · ${item.from} → ${item.destination} <span>${esc(effectLabel(item.effect))}</span></p>`).join('')}</div></section>` : ''}
    </section>`;
  }

  function effectLabel(effect, tileKind = '') {
    if (tileKind === 'empty' && (!effect || effect === 'none')) return 'Petak jeda · tanpa tantangan';
    const labels = {
      none: 'Langkah biasa', empty: 'Petak jeda · tanpa tantangan', ladder: 'Naik tangga', snake: 'Turun ular', bounce: 'Melewati 50, memantul kembali',
      'bounce-ladder': 'Memantul, lalu naik tangga', 'bounce-snake': 'Memantul, lalu turun ular'
    };
    return labels[effect] || 'Langkah selesai';
  }

  function resultPanel() {
    const winner = meta?.winner || 'draw';
    const winnerName = winner === 'draw' ? 'Seri!' : `${esc(names[winner])} menang!`;
    return `<section class="sl-result-panel sl-romance-result"><div class="sl-result-icon">${winner === 'draw' ? '💞' : '💖'}</div><span class="sl-kicker">EDISI LDR · ${MODE_LABEL[mode].toUpperCase()}</span><h2>${winnerName}</h2><p>${winner === 'draw' ? 'Kalian tiba di tujuan bersama. Tidak ada yang kalah dalam perjalanan ini.' : `${esc(names[winner])} lebih dulu sampai di tujuan. Terima kasih sudah berbagi perjalanan manis ini.`}</p><div class="sl-final-scores"><div><small>PLAYER 1</small><strong>${meta?.positions?.host || 1}</strong><span>${esc(names.host)}</span></div><div><small>PLAYER 2</small><strong>${meta?.positions?.guest || 1}</strong><span>${esc(names.guest)}</span></div></div><button class="button button-primary" data-sl-action="finish">Kembali ke lobi</button></section>`;
  }

  function render() {
    if (destroyed) return;
    const header = `<header class="sl-header sl-reference-topbar"><div class="sl-topbar-copy"><span class="sl-kicker">DIRI. · LONG DISTANCE ROMANCE</span><strong>${esc(names.host)} & ${esc(names.guest)}</strong></div><div class="sl-header-actions"><span class="sl-room-code">${esc(code)}</span><button class="button button-quiet button-small" data-sl-action="back">Kembali</button></div></header>`;
    if (!meta) {
      root.innerHTML = `<section class="sl-shell sl-date-night sl-ldr-edition">${header}${ldrHero(code)}<section class="sl-loading"><span class="sl-loader-die">🎲</span><p>Menyiapkan perjalanan LDR kalian…</p></section></section>`;
      return;
    }
    const status = meta.phase === 'result' ? resultPanel() : boardPanel();
    root.innerHTML = `<section class="sl-shell sl-date-night sl-ldr-edition">${header}${ldrHero(code)}${status}<footer class="sl-ldr-rule-sheet"><div class="sl-rule-doodles">🌷 <span>♡</span> 🕊️</div><div class="sl-rule-copy"><strong>ATURAN PERJALANAN</strong><p>Gunakan 1 dadu. <b>🪜 Tangga</b> = kemajuan LDR · <b>🐍 Ular</b> = rintangan LDR.</p><p><b>TRUTH / DARE</b> wajib dijalankan bersama. Jika menolak atau gagal, pemain mundur 2 langkah.</p></div><div class="sl-rule-cards"><span>♡ TRUTH</span><span>★ DARE</span></div></footer><footer class="sl-footer"><span>✉ 50 langkah menuju temu · dua hati, satu tujuan.</span><br>Jika dadu melewati kotak 50, bidak memantul kembali sesuai kelebihan langkah.</footer></section>`;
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
        effect: move.effect, tileKind: getSquareStory(move.landedOn)?.kind || 'empty', at: serverTimestamp(), bonusTurn: move.bonusTurn,
        path: move.path
      };
      const history = [...(Array.isArray(refreshed.history) ? refreshed.history : []), {
        turn: Number(refreshed.turnCount || 0) + 1, role: requestRole, dice,
        from, destination: move.destination, effect: move.effect, at: now
      }].slice(-100);

      await Promise.all([remove(challengeAckRef('host')), remove(challengeAckRef('guest'))]);
      const challenge = winner ? null : selectSquareChallenge(move.landedOn, refreshed.lastChallengeId, secureRandomUnit);
      const next = {
        ...refreshed,
        phase: winner ? 'result' : challenge ? 'challenge' : 'playing',
        positions, currentTurn: challenge ? requestRole : nextTurn,
        turnCount: Number(refreshed.turnCount || 0) + 1,
        winner, lastRoll, history, updatedAt: serverTimestamp(),
        lastChallengeId: challenge?.id || refreshed.lastChallengeId || ''
      };
      if (challenge) {
        next.activeChallenge = {
          id: challenge.id, role: requestRole, square: move.landedOn,
          category: challenge.category, kind: challenge.kind, prompt: challenge.prompt, createdAt: serverTimestamp()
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

  async function acknowledgeChallenge(outcome = 'done') {
    const challenge = meta?.activeChallenge;
    if (meta?.phase !== 'challenge' || !challenge?.id || hasAck(role)) return;
    const assignedRole = challenge.role === 'guest' ? 'guest' : 'host';
    if (role !== assignedRole && !hasAck(assignedRole)) return;
    const safeOutcome = role === assignedRole
      ? (outcome === 'declined' ? 'declined' : 'done')
      : 'confirmed';
    try {
      await set(challengeAckRef(role), { challengeId: challenge.id, outcome: safeOutcome, acknowledgedAt: serverTimestamp() });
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
      const assignedRole = latest.activeChallenge.role === 'guest' ? 'guest' : 'host';
      const assignedAck = assignedRole === 'host' ? hostAck : guestAck;
      const declined = assignedAck?.outcome === 'declined';
      const positions = { ...(latest.positions || { host: 1, guest: 1 }) };
      let history = Array.isArray(latest.history) ? [...latest.history] : [];
      if (declined) {
        const from = Number(positions[assignedRole] || latest.activeChallenge.square || 1);
        positions[assignedRole] = Math.max(1, from - 2);
        history = [...history, { turn: Number(latest.turnCount || 0), role: assignedRole, event: 'challenge-declined', from, destination: positions[assignedRole], penalty: 2, at: serverNow() }].slice(-100);
      }
      const next = { ...latest, phase: 'playing', positions, history, currentTurn: latest.nextTurn || otherRole(assignedRole), updatedAt: serverTimestamp() };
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
    if (action === 'ack-challenge') void acknowledgeChallenge(button.dataset.challengeOutcome || 'done');
    if (action === 'decline-challenge') void acknowledgeChallenge('declined');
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

  const handleResize = () => render();
  window.addEventListener('resize', handleResize, { passive: true });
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
      window.removeEventListener('resize', handleResize);
    }
  };
}
