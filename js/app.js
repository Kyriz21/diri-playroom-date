import { canStartGame, getPlayerRole, isRoomExpired, normalizeRoomCode, roleLabel, isSelectableGameId, needsExplicitLobby } from './room-utils.js?v=0.52.10';
import { GAME_LABELS } from './constants.js?v=0.52.10';
import { saveRoomCode, loadRoomCode, clearRoomCode, saveDisplayName, loadDisplayName } from './services/room-session.js';

const appRoot = document.querySelector('#app');
const dialog = document.querySelector('#room-dialog');
const dialogTitle = document.querySelector('#dialog-title');
const createForm = document.querySelector('#create-form');
const joinForm = document.querySelector('#join-form');
const dialogError = document.querySelector('#dialog-error');
const toastRegion = document.querySelector('#toast-region');
const ENGINE_GAME_IDS = new Set(['tictactoe', 'lovequiz', 'thisorthat', 'truthordare', 'memorycard', 'connectfour', 'drawguess', 'tebakkata']);

const state = {
  player: null,
  currentRoom: null,
  isBusy: false,
  startingSession: false,
  expiring: false,
  recoveringRoom: false,
  returningToLobbySession: null,
  clearingEmptyLobby: false,
  mountedGame: null,
  loadingGameKey: null,
  pendingGameId: 'photobooth'
};

let backendPromise = null;
let backend = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function friendlyError(error) {
  const code = String(error?.code ?? '');
  const message = String(error?.message ?? 'Terjadi kesalahan yang tidak diketahui.');
  if (code.includes('unauthorized-domain')) return 'Domain GitHub Pages belum didaftarkan di Firebase Authentication → Authorized domains.';
  if (code.includes('operation-not-allowed')) return 'Anonymous Authentication belum diaktifkan di Firebase Console.';
  if (code.toLowerCase().includes('permission') || message.toLowerCase().includes('permission_denied')) {
    return 'Akses Firebase ditolak. Periksa konfigurasi project dan Realtime Database Rules.';
  }
  if (code.includes('network') || message.toLowerCase().includes('network')) return 'Koneksi internet bermasalah. Periksa jaringan lalu coba lagi.';
  if (message.includes('FIREBASE_NOT_CONFIGURED') || message.includes('PASTE_') || message.includes('REPLACE_')) return 'Firebase project baru belum dihubungkan. Isi konfigurasi Web App pada js/firebase.js terlebih dahulu.';
  return message;
}

async function ensureBackend() {
  if (!backendPromise) {
    backendPromise = Promise.all([
      import('./firebase.js'),
      import('./services/auth-service.js'),
      import('./services/presence-service.js'),
      import('./services/room-service.js?v=0.52.6')
    ]).then(([firebase, auth, presence, rooms]) => {
      if (!firebase.isFirebaseConfigured) {
        throw new Error('FIREBASE_NOT_CONFIGURED: Isi konfigurasi Web App project baru pada js/firebase.js sebelum membuat atau bergabung ke sesi.');
      }
      backend = { firebase, auth, presence, rooms };
      return backend;
    }).catch((error) => {
      backendPromise = null;
      throw error;
    });
  }
  return backendPromise;
}

function showToast(message, type = 'default') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 4800);
}

function setDialogError(message = '') {
  dialogError.textContent = message;
  dialogError.hidden = !message;
}

function setFormBusy(form, busy) {
  const button = form.querySelector('button[type="submit"]');
  if (!button) return;
  if (busy) {
    button.dataset.originalText ??= button.textContent;
    button.disabled = true;
    button.textContent = 'Mohon tunggu…';
  } else {
    button.disabled = false;
    if (button.dataset.originalText) button.textContent = button.dataset.originalText;
  }
}

function openDialog(mode, gameId = 'photobooth') {
  setDialogError('');
  state.pendingGameId = gameId;
  const createMode = mode === 'create';
  const activityName = GAME_LABELS[gameId] || 'Photobooth';
  dialog.querySelector('.eyebrow').textContent = `${activityName.toUpperCase()} BERDUA`;
  dialogTitle.textContent = createMode ? `Buat sesi ${activityName}` : `Gabung ${activityName}`;
  createForm.querySelector('button[type="submit"]').innerHTML = `Buat sesi ${activityName} <span>♡</span>`;
  joinForm.querySelector('button[type="submit"]').innerHTML = `Gabung ${activityName} <span>→</span>`;
  createForm.hidden = !createMode;
  joinForm.hidden = createMode;
  const savedName = loadDisplayName();
  document.querySelector('#create-name').value = savedName;
  document.querySelector('#join-name').value = savedName;
  document.querySelector('#join-code').value = '';
  if (!dialog.open) dialog.showModal();
  window.setTimeout(() => (createMode ? document.querySelector('#create-name') : document.querySelector('#join-code')).focus(), 30);
}

function closeDialog() {
  if (dialog.open) dialog.close();
  setDialogError('');
}

function disposeMountedGame() {
  if (state.mountedGame?.destroy) state.mountedGame.destroy();
  state.mountedGame = null;
  state.loadingGameKey = null;
}

function clearCurrentRoom({ clearStorage = true } = {}) {
  disposeMountedGame();
  const current = state.currentRoom;
  if (current?.unsubscribe) current.unsubscribe();
  if (current?.presenceCleanup) void current.presenceCleanup();
  state.currentRoom = null;
  state.startingSession = false;
  state.expiring = false;
  state.recoveringRoom = false;
  state.returningToLobbySession = null;
  state.clearingEmptyLobby = false;
  if (clearStorage) clearRoomCode();
}

async function enterRoom({ code, role }) {
  closeDialog();
  clearCurrentRoom({ clearStorage: false });
  saveRoomCode(code);
  state.currentRoom = { code, role, room: null, unsubscribe: null, presenceCleanup: null };
  render();
  state.currentRoom.unsubscribe = backend.rooms.subscribeRoom(code, (room) => {
    void handleRoomSnapshot(code, room);
  }, (error) => {
    console.error(error);
    showToast(friendlyError(error), 'error');
  });
  state.currentRoom.presenceCleanup = backend.presence.attachPresence(code, role);
}

async function handleRoomSnapshot(sourceCode, room) {
  const current = state.currentRoom;
  if (!current || current.code !== sourceCode) return;
  if (!room) {
    clearCurrentRoom();
    renderLanding();
    showToast('Sesi sudah ditutup atau tidak lagi tersedia.', 'error');
    return;
  }
  const role = getPlayerRole(room, state.player?.uid);
  if (!role) {
    clearCurrentRoom();
    renderLanding();
    showToast('Identitas perangkat ini tidak lagi terdaftar di sesi. Gabung kembali menggunakan kode terbaru.', 'error');
    return;
  }
  current.role = role;
  current.room = room;
  if (!room.lobby?.activeSession) {
    state.recoveringRoom = false;
    state.returningToLobbySession = null;
  }
  render();

  const activeSession = room.lobby?.activeSession;
  const returnRequest = room.lobby?.returnRequest;
  if (role === 'host' && activeSession?.sessionId && returnRequest?.sessionId === activeSession.sessionId && state.returningToLobbySession !== activeSession.sessionId) {
    state.returningToLobbySession = activeSession.sessionId;
    try {
      await backend.rooms.returnToLobby({ code: current.code, uid: state.player.uid, status: returnRequest.status || 'finished' });
      showToast('Kalian sudah kembali ke lobi room.', 'success');
    } catch (error) {
      state.returningToLobbySession = null;
      showToast(friendlyError(error), 'error');
    }
    return;
  }

  if (isRoomExpired(room) && role === 'host' && !state.expiring) {
    state.expiring = true;
    try {
      await backend.rooms.removeExpiredRoom({ code: current.code, uid: state.player.uid });
      if (state.currentRoom?.code === sourceCode) {
        clearCurrentRoom();
        renderLanding();
        showToast('Sesi lama telah kedaluwarsa dan dibersihkan.', 'error');
      }
    } catch (error) {
      state.expiring = false;
      showToast(friendlyError(error), 'error');
    }
    return;
  }

  // If no guest remains after a match or lobby departure, reset the Host's
  // Ready flag and clear the old result/request so a future guest starts clean.
  const emptyLobbyNeedsCleanup = role === 'host' && !room.guest && !room.lobby?.activeSession
    && (room.lobby?.ready?.host === true || Boolean(room.lobby?.lastResult) || Boolean(room.lobby?.returnRequest));
  if (emptyLobbyNeedsCleanup && !state.clearingEmptyLobby) {
    state.clearingEmptyLobby = true;
    try {
      await backend.rooms.clearLobbyAfterGuestDeparture({ code: current.code, uid: state.player.uid });
    } catch (error) {
      state.clearingEmptyLobby = false;
      showToast(friendlyError(error), 'error');
    }
    return;
  }
  if (!emptyLobbyNeedsCleanup) state.clearingEmptyLobby = false;

  // If the guest leaves during an active session, only the host may clear the
  // host-owned activeSession path. Return to the invite screen before accepting
  // another guest.
  if (role === 'host' && !room.guest && room.lobby?.activeSession && !state.recoveringRoom) {
    state.recoveringRoom = true;
    try {
      await backend.rooms.returnToLobby({ code: current.code, uid: state.player.uid, status: 'stopped' });
    } catch (error) {
      state.recoveringRoom = false;
      showToast(friendlyError(error), 'error');
    }
    return;
  }

  // Legacy fallback for any future activity intentionally configured without an explicit lobby.
  if (role === 'host' && canStartGame(room) && !needsExplicitLobby(room.lobby?.selections?.host) && !state.startingSession) {
    state.startingSession = true;
    try {
      await backend.rooms.startSelectedGame({ code: current.code, uid: state.player.uid });
    } catch (error) {
      showToast(friendlyError(error), 'error');
    } finally {
      state.startingSession = false;
    }
  }
}

function renderLanding() {
  const hasSavedRoom = normalizeRoomCode(loadRoomCode()).length === 6;
  appRoot.innerHTML = `
    <section class="date-hero">
      <div class="date-copy">
        <span class="date-kicker"><i></i> RUANG KECIL UNTUK KITA</span>
        <p class="date-label">Diri. Playroom Date</p>
        <h1>Jarak boleh jauh.<br><em>Momen tetap dekat.</em></h1>
        <p class="date-description">Tempat kecil untuk menyimpan momen, berfoto, dan bermain bersama—dari dua tempat yang berbeda.</p>
        <div class="date-primary-actions">
          <button class="date-action date-action-dark" data-action="open-create"><span><b>Buat sesi berdua</b><small>Mulai Photobooth dengan pasangan</small></span><i>↗</i></button>
          <button class="date-action date-action-light" data-action="open-join"><span><b>Gabung sesi</b><small>Masukkan kode dari pasangan</small></span><i>→</i></button>
        </div>
        <div class="date-divider"><span>ATAU MULAI SENDIRI</span></div>
        <button class="date-solo-card" data-action="open-solo">
          <span class="date-solo-icon" aria-hidden="true">📸</span>
          <span><b>Foto sendiri</b><small>Langsung masuk Photobooth. Tidak perlu membuat ruang.</small></span>
          <i>→</i>
        </button>
        ${hasSavedRoom ? '<button class="date-resume" data-action="resume-room">Ada sesi sebelumnya? <u>Lanjutkan sesi</u></button>' : ''}
        <p class="date-footnote"><span>♡</span> Dibuat untuk dua orang, bisa dimulai dari satu.</p>
      </div>
      <div class="date-visual" aria-label="Ilustrasi strip foto empat bingkai">
        <div class="date-sparkle sparkle-a">✦</div><div class="date-sparkle sparkle-b">♡</div>
        <div class="date-camera-top"></div>
        <div class="date-film-strip">
          <div class="date-film-cell scene-one"><span>01</span><i>♡</i></div>
          <div class="date-film-cell scene-two"><span>02</span><i>✦</i></div>
          <div class="date-film-cell scene-three"><span>03</span><i>♡</i></div>
          <div class="date-film-cell scene-four"><span>04</span><i>✿</i></div>
          <div class="date-film-caption">TWO PLACES · ONE MEMORY</div>
        </div>
        <div class="date-visual-note"><span>✧</span> simpan yang sederhana</div>
      </div>
    </section>
    <section class="game-catalog-section" aria-labelledby="game-catalog-title">
      <div class="game-catalog-heading">
        <span class="date-kicker">MINI GAME BERDUA</span>
        <h2 id="game-catalog-title">Pilih permainan kalian</h2>
        <p>Semua permainan dimainkan bersama melalui satu sesi. Buat sesi baru atau gabung menggunakan kode pasangan.</p>
      </div>
      <div class="game-catalog-list">
        <article class="game-catalog-card" data-game-card="drawtogether">
          <div class="game-catalog-index"><span>MINI GAME 01</span></div>
          <div class="game-catalog-info"><h2>Tebak Gambar <i>✎</i></h2><p>Satu pemain menggambar kata rahasia, pasangannya menebak. Setelah itu, tukar peran dan lihat siapa yang berhasil menebak.</p></div>
          <div class="game-catalog-preview"><div class="landing-game-preview draw-guess-home-preview" aria-hidden="true"><div class="lhp-top"><span>DRAW & GUESS</span><span>2 GILIRAN</span></div><div class="draw-guess-home-flow"><div class="draw-guess-home-secret"><small>KATA RAHASIA</small><strong>● ● ● ● ●</strong></div><span class="draw-guess-home-arrow">→</span><div class="draw-guess-home-paper"><i></i><b>?</b></div><span class="draw-guess-home-arrow">→</span><div class="draw-guess-home-answer"><small>TEBAKAN</small><strong>???</strong></div></div><div class="lhp-bottom"><i></i> GAMBAR · TEBAK · TUKAR PERAN</div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-draw-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-draw-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="guesspartner">
          <div class="game-catalog-index"><span>MINI GAME 02</span></div>
          <div class="game-catalog-info"><h2>Tebak Pasangan <i>♡</i></h2><p>Jawab pertanyaan tentang dirimu, lalu tebak jawaban pasangan. Cocokkan jawaban dan lihat seberapa baik kalian saling mengenal.</p></div>
          <div class="game-catalog-preview"><div class="landing-game-preview guess-home-preview" aria-hidden="true"><div class="lhp-top"><span>PERTANYAAN 04 / 20</span><span>♡ MATCH</span></div><div class="guess-home-question">Siapa yang paling sering memulai obrolan?</div><div class="guess-home-answers"><div><b>PLAYER 1</b><span>Jawaban pribadi</span><i>♡</i></div><div><b>PLAYER 2</b><span>Tebakan pasangan</span><i>?</i></div></div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-guess-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-guess-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="bombstorm">
          <div class="game-catalog-index"><span>MINI GAME 03</span></div>
          <div class="game-catalog-info"><h2>Bomb Storm <i>☄</i></h2><p>Gerakkan karaktermu untuk menghindari bom yang jatuh dan mengumpulkan hati. Bertahan selama mungkin untuk meraih skor tertinggi.</p></div>
          <div class="game-catalog-preview"><div class="landing-game-preview bomb-home-preview" aria-hidden="true"><div class="lhp-top"><span>BOMB STORM</span><span>SURVIVE</span></div><div class="bomb-home-sky"><i class="bomb-home-star s1">✦</i><i class="bomb-home-star s2">·</i><i class="bomb-home-fall f1">●</i><i class="bomb-home-fall f2">●</i><i class="bomb-home-heart h1">♥</i><i class="bomb-home-heart h2">♥</i><span class="bomb-home-player">🐱</span></div><div class="lhp-bottom"><i></i> HINDARI BOM · KUMPULKAN HATI</div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-bomb-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-bomb-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="balloonpop">
          <div class="game-catalog-index"><span>MINI GAME 04</span></div>
          <div class="game-catalog-info"><h2>Balloon Pop <i>🎈</i></h2><p>Pecahkan balon untuk mengumpulkan poin. Ambil balon hati dan emas, tetapi hindari bom agar skor tidak hilang.</p></div>
          <div class="game-catalog-preview"><div class="landing-game-preview balloon-home-preview" aria-hidden="true"><div class="lhp-top"><span>BALLOON POP</span><span>+10 POINTS</span></div><div class="balloon-home-sky"><i class="balloon-orb a">♥</i><i class="balloon-orb b">✦</i><i class="balloon-orb c">●</i><i class="balloon-orb d">♥</i><i class="balloon-home-bomb">💣</i><span class="balloon-home-tap">TAP!</span></div><div class="lhp-bottom"><i></i> POP · SCORE · AVOID BOMBS</div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-balloon-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-balloon-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="arcade">
          <div class="game-catalog-index"><span>MINI GAME 05</span></div>
          <div class="game-catalog-info"><h2>One Tap <i>✦</i></h2><p>Ketuk layar agar karaktermu mengepak dan melewati pipa di satu jalur bersama. Raih skor tertinggi dalam 60 detik.</p></div>
          <div class="game-catalog-preview"><div class="arcade-preview-screen" aria-label="Pratinjau One Tap untuk Player 1 dan Player 2"><div class="arcade-preview-top"><span>ONE TAP</span><span>SHARED LANE · 60s</span></div><div class="arcade-preview-arena"><i class="arcade-preview-stars"></i><i class="arcade-preview-pipe p1"></i><i class="arcade-preview-pipe p2"></i><i class="arcade-preview-pipe p3"></i><i class="arcade-preview-pipe bottom p1"></i><i class="arcade-preview-pipe bottom p2"></i><i class="arcade-preview-pipe bottom p3"></i><i class="arcade-preview-floor"></i><span class="arcade-preview-character host">🐱</span><span class="arcade-preview-character guest">🐰</span><span class="arcade-preview-heart h1">♥</span><span class="arcade-preview-heart h2">♥</span><span class="arcade-preview-coin">✦</span></div><div class="arcade-preview-score"><b>PLAYER 1</b><span>ONE LANE</span><b>PLAYER 2</b></div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-arcade-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-arcade-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="snakesladders">
          <div class="game-catalog-index"><span>MINI GAME 06 · DATE NIGHT EDITION</span></div>
          <div class="game-catalog-info"><h2>Ular Tangga Cinta <i>💗</i></h2><p>Jalani 50 langkah cerita bersama. Naiki tangga kenangan, hadapi ular drama, dan temukan misi romantis di setiap pendaratan.</p></div>
          <div class="game-catalog-preview"><div class="sl-home-preview" aria-hidden="true"><img class="sl-home-reference-banner" src="./assets/ldr-date-night-header.webp?v=0.52.13" alt=""><div class="sl-home-top"><span>♡ LDR · TRUTH OR DARE</span><span>1—50</span></div><div class="sl-home-board"><i class="sl-home-ladder l1">↗</i><i class="sl-home-ladder l2">↗</i><i class="sl-home-snake s1">〰</i><i class="sl-home-snake s2">〰</i><b class="is-empty">41</b><b>42</b><b class="is-empty">43</b><b>44</b><b>45</b><b class="is-empty">46</b><b>47</b><b>48</b><b class="is-empty">49</b><b>50</b><b>40</b><b>39</b><b>38</b><b>37</b><b class="is-empty">36</b><b>35</b><b>34</b><b>33</b><b class="is-empty">32</b><b>31</b><b>21</b><b>22</b><b>23</b><b class="is-empty">24</b><b>25</b><b class="is-empty">26</b><b>27</b><b>28</b><b class="is-empty">29</b><b>30</b><b class="is-empty">20</b><b>19</b><b class="is-empty">18</b><b>17</b><b>16</b><b>15</b><b>14</b><b class="is-empty">13</b><b>12</b><b>11</b><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b><b class="is-empty">6</b><b>7</b><b class="is-empty">8</b><b>9</b><b>10</b><span class="sl-home-token one">1</span><span class="sl-home-token two">2</span></div><div class="sl-home-bottom"><span>💌 TRUTH · DARE · MOMEN LDR</span><strong>50 LANGKAH MENUJU TEMU</strong></div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-snake-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-snake-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="lovematch">
          <div class="game-catalog-index"><span>MINI GAME 07</span></div>
          <div class="game-catalog-info"><h2>Love Match <i>♡</i></h2><p>Pilih mode 16, 32, atau 80 pertanyaan dari bank 240 soal. Kenali profil masing-masing dan bandingkan jawaban kalian.</p></div>
          <div class="game-catalog-preview"><div class="brain-game-preview love-preview" aria-hidden="true"><div class="brain-progress-top"><span>01 / 80 MAX</span><i></i></div><div class="love-preview-question">Akhir pekan idealmu lebih seperti…</div><div class="love-preview-answers"><span>Waktu tenang berdua</span><span>Menjelajah tempat baru</span></div><div class="love-preview-match"><b>♡</b><span>PRIVATE ANSWERS · SHARED REVEAL</span><b>♡</b></div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-love-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-love-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="colormatch">
          <div class="game-catalog-index"><span>MINI GAME 08</span></div>
          <div class="game-catalog-info"><h2>Color Match <i>◉</i></h2><p>Ingat warna yang ditampilkan, lalu susun kembali menggunakan slider merah, hijau, dan biru. Tebakan yang paling mendekati mendapat skor tertinggi.</p></div>
          <div class="game-catalog-preview"><div class="brain-game-preview color-preview" aria-hidden="true"><div class="color-preview-top"><span>ROUND 1 OF 5</span><span>00:03</span></div><div class="color-preview-swatch"></div><div class="color-preview-sliders"><i></i><i></i><i></i></div><div class="color-preview-caption">REMEMBER THE COLOR</div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-color-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-color-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="iqduel">
          <div class="game-catalog-index"><span>MINI GAME 09</span></div>
          <div class="game-catalog-info"><h2>IQ Duel <i>✦</i></h2><p>Jawab tantangan pola, logika, deret angka, analogi, dan hitung cepat. Kumpulkan poin sebanyak mungkin sebelum waktu habis.</p></div>
          <div class="game-catalog-preview"><div class="brain-game-preview iq-preview" aria-hidden="true"><div class="iq-preview-top"><span>QUESTION 1 OF 12</span><span>30s</span></div><p>Which tile completes the grid?</p><div class="iq-preview-grid"><span>•</span><span>••</span><span>•••</span><span>••</span><span>•••</span><span>••••</span><span>•••</span><span>••••</span><span>?</span></div><div class="iq-preview-options"><i>••</i><i>•••</i><i>••••</i><i>•••••</i></div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-iq-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-iq-join">Gabung sesi</button></div>
        </article>
        <article class="game-catalog-card" data-game-card="typingrace">
          <div class="game-catalog-index"><span>MINI GAME 10 · BARU</span></div>
          <div class="game-catalog-info"><h2>Type Rush <i>⌨</i></h2><p>Ketik kalimat yang sama secepat dan setepat mungkin. Bandingkan kecepatan mengetik, akurasi, dan waktu penyelesaian.</p></div>
          <div class="game-catalog-preview"><div class="tr-home-preview" aria-hidden="true"><div class="tr-home-top"><span>TYPE RUSH</span><span>60s · 2 PLAYERS</span></div><div class="tr-home-passage"><b>Kecepatan</b> bukan segalanya. <i>Ketepatan</i> juga penting saat mengetik.</div><div class="tr-home-progress"><span><i></i></span><b>PLAYER 1</b><strong>48 WPM</strong></div><div class="tr-home-progress blue"><span><i></i></span><b>PLAYER 2</b><strong>52 WPM</strong></div><div class="tr-home-keys"><i>Q</i><i>W</i><i>E</i><i>R</i><i>T</i><i>Y</i><i>U</i><i>I</i><i>O</i><i>P</i></div></div></div>
          <div class="game-catalog-actions"><button class="button button-primary button-small" data-action="open-type-create">Buat sesi</button><button class="button button-secondary button-small" data-action="open-type-join">Gabung sesi</button></div>
        </article>
      </div>
    </section>`;
}

function renderWaitingRoom(room, current) {
  const roleText = roleLabel(current.role);
  const guestJoined = Boolean(room.guest?.uid);
  const gameId = room.lobby?.selections?.host || 'photobooth';
  const activityName = GAME_LABELS[gameId] || 'Photobooth';
  if (!isSelectableGameId(gameId)) {
    appRoot.innerHTML = `<section class="date-waiting panel"><button class="button button-quiet" data-action="leave-room">← Keluar</button><span class="date-kicker">AKTIVITAS DIARSIPKAN</span><div class="date-waiting-icon">⏸</div><h1>${escapeHtml(activityName)} sedang dinonaktifkan</h1><p>Permainan ini sementara tidak tersedia untuk sesi baru. Implementasinya tetap disimpan, tetapi room ini tidak dapat memulainya.</p><p class="date-small-note">Keluar dari room ini, lalu buat sesi baru dengan permainan yang masih aktif.</p></section>`;
    return;
  }
  if (needsExplicitLobby(gameId)) {
    const ready = room.lobby?.ready || {};
    const membersJoined = Boolean(room.host?.uid && room.guest?.uid);
    const online = { host: room.presence?.host?.connected === true, guest: room.presence?.guest?.connected === true };
    const bothOnline = membersJoined && online.host && online.guest;
    const bothReady = bothOnline && ready.host === true && ready.guest === true;
    const playerCard = (playerRole, player, tone) => {
      const slotLabel = gameId === 'arcade' || gameId === 'typingrace' ? (playerRole === 'host' ? 'PLAYER 1' : 'PLAYER 2') : (playerRole === 'host' ? 'PEMBUAT SESI' : 'PEMAIN KEDUA');
      const memberJoined = Boolean(player?.uid);
      const isOnline = online[playerRole];
      const isReady = ready[playerRole] === true;
      const isSelf = current.role === playerRole;
      const status = !memberJoined ? 'Belum bergabung' : !isOnline ? 'Terdaftar · menghubungkan perangkat' : isReady ? 'Online · siap bermain ✓' : 'Online · belum siap';
      return `<article class="brain-lobby-player ${tone} ${isOnline ? 'is-present' : 'is-waiting'}"><span class="brain-lobby-avatar">${playerRole === 'host' ? '♡' : '✦'}</span><div><small>${slotLabel}</small><strong>${escapeHtml(player?.name || (playerRole === 'guest' ? 'Menunggu pasangan' : 'Pembuat sesi'))}</strong><span class="brain-lobby-status ${isReady && isOnline ? 'is-ready' : ''}">${status}</span></div>${isSelf && memberJoined ? `<span class="brain-lobby-you">KAMU</span>` : ''}</article>`;
    };
    appRoot.innerHTML = `
      <section class="brain-room-lobby panel">
        ${!room.lobby?.lastResult ? `<button class="button button-quiet" data-action="leave-room">← ${current.role === 'host' ? 'Bubarkan room' : 'Keluar room'}</button>` : ''}
        <div class="brain-lobby-head"><span class="date-kicker">LOBI PEMAIN · ${activityName.toUpperCase()}</span><div class="brain-lobby-symbol">♡</div><h1>${bothOnline ? (room.lobby?.lastResult ? 'Mau bermain lagi?' : 'Pastikan kedua pemain siap') : membersJoined ? 'Menghubungkan kedua perangkat' : 'Menunggu pasangan bergabung'}</h1><p>${bothOnline ? (room.lobby?.lastResult ? 'Hasil pertandingan sudah disimpan. Tandai kesiapan kalian untuk memulai pertandingan baru.' : 'Periksa nama dan status online. Masing-masing tekan tombol Siap. Permainan baru dimulai setelah pembuat sesi menekan Mulai.') : 'Kedua perangkat harus terhubung dan terdeteksi online sebelum permainan dapat dimulai.'}</p></div>
        <div class="brain-lobby-code"><small>KODE UNDANGAN</small><strong>${escapeHtml(current.code)}</strong><button class="button button-secondary button-small" data-action="copy-code">Salin kode</button></div>
        ${room.lobby?.lastResult ? `<section class="brain-lobby-postgame"><span class="date-kicker">SESI SEBELUMNYA</span><h2>${escapeHtml(GAME_LABELS[room.lobby.lastResult.gameId] || activityName)} ${room.lobby.lastResult.status === 'stopped' ? 'dihentikan' : 'selesai'}</h2><p>Ingin mengulang permainan ini bersama pasangan?</p><div class="brain-lobby-postgame-actions"><button class="button button-secondary" data-action="leave-room">${current.role === 'host' ? 'Bubarkan room' : 'Keluar room'}</button><span>${current.role === 'host' ? 'Room akan ditutup untuk kedua pemain.' : 'Kamu keluar, room tetap tersedia untuk Host.'}</span></div></section>` : ''}
        <div class="brain-lobby-players">${playerCard('host', room.host, 'is-pink')}<div class="brain-lobby-versus">${gameId === 'arcade' ? '＋' : 'VS'}</div>${playerCard('guest', room.guest, 'is-blue')}</div>
        ${gameId === 'snakesladders' ? `<section class="sl-lobby-mode"><div class="sl-lobby-mode-copy"><small>ATUR PETUALANGAN</small><strong>Pilih suasana papan</strong><p>${current.role === 'host' ? 'Pilih mode sebelum memulai. Mode tetap bisa diganti meski kamu atau pasangan sudah menekan Siap.' : 'Mode papan dipilih oleh Host. Pilihan yang aktif akan digunakan oleh kedua pemain.'}</p></div>${current.role === 'host' ? `<fieldset class="sl-mode-picker" aria-label="Pilih mode Ular Tangga"><label class="sl-mode-choice ${(room.lobby?.gameSettings?.snakesLadders?.mode || 'classic') === 'classic' ? 'is-selected' : ''}"><input type="radio" name="snakesladders-mode" data-lobby-setting="snakesladders-mode" value="classic" ${(room.lobby?.gameSettings?.snakesLadders?.mode || 'classic') === 'classic' ? 'checked' : ''}><span class="sl-mode-choice-icon">♡</span><span class="sl-mode-choice-text"><b>Klasik</b><small>Ular dan tangga selalu di posisi yang sama.</small></span></label><label class="sl-mode-choice ${room.lobby?.gameSettings?.snakesLadders?.mode === 'varied' ? 'is-selected' : ''}"><input type="radio" name="snakesladders-mode" data-lobby-setting="snakesladders-mode" value="varied" ${room.lobby?.gameSettings?.snakesLadders?.mode === 'varied' ? 'checked' : ''}><span class="sl-mode-choice-icon">✦</span><span class="sl-mode-choice-text"><b>Variatif</b><small>Susunan baru di setiap room.</small></span></label><small class="sl-mode-picker-note">Mengganti mode akan mengatur ulang status Siap kedua pemain.</small></fieldset>` : `<div class="sl-mode-readonly"><b>${room.lobby?.gameSettings?.snakesLadders?.mode === 'varied' ? '✦ Variatif' : '♡ Klasik'}</b><small>${room.lobby?.gameSettings?.snakesLadders?.mode === 'varied' ? 'Susunan baru di setiap room.' : 'Ular dan tangga selalu di posisi yang sama.'}</small></div>`}</section>` : ''}
        <div class="brain-lobby-controls">
          ${!bothOnline ? `<div class="brain-lobby-wait-note"><span class="brain-lobby-pulse"></span> ${membersJoined ? 'Menunggu koneksi kedua perangkat…' : 'Menunggu pemain kedua…'}</div>` : `<button class="button ${ready[current.role] ? 'button-secondary' : 'button-primary'}" data-action="toggle-room-ready">${ready[current.role] ? 'Batalkan kesiapan' : room.lobby?.lastResult ? 'Saya siap main ulang ✓' : 'Saya siap bermain ✓'}</button>`}
          ${current.role === 'host' ? `<button class="button button-primary brain-lobby-start" data-action="start-room-game" ${bothReady ? '' : 'disabled'}>${room.lobby?.lastResult ? 'Main ulang' : 'Mulai'} ${escapeHtml(activityName)} →</button>` : `<p class="brain-lobby-wait-note">${bothReady ? 'Kalian berdua siap. Menunggu pembuat sesi memulai…' : 'Tunggu sampai kedua pemain online dan siap.'}</p>`}
        </div>
        <p class="date-small-note">Sesi hanya dapat diikuti dua pemain. Jangan bagikan kode undangan kepada orang lain.</p>
      </section>`;
    return;
  }
  appRoot.innerHTML = `
    <section class="date-waiting panel">
      <button class="button button-quiet" data-action="leave-room">← Kembali</button>
      <span class="date-kicker">SESI ${activityName.toUpperCase()}</span>
      <div class="date-waiting-icon">♡</div>
      <h1>${guestJoined ? 'Menghubungkan kalian…' : 'Sesi berhasil dibuat.'}</h1>
      <p>${guestJoined ? `Pasanganmu sudah bergabung. ${activityName} akan terbuka otomatis.` : `Bagikan kode ini kepada pasanganmu. Begitu ia bergabung, ${activityName} akan langsung dimulai.`}</p>
      <div class="date-invite-code"><span>KODE UNDANGAN · ${roleText.toUpperCase()}</span><strong>${escapeHtml(current.code)}</strong><button class="button button-secondary" data-action="copy-code">Salin kode</button></div>
      <div class="date-waiting-people"><span class="date-person"><i>♡</i><b>${escapeHtml(room.host?.name || 'Pembuat sesi')}</b><small>Pembuat sesi</small></span><span class="date-connection-line"></span><span class="date-person ${guestJoined ? 'is-here' : ''}"><i>✿</i><b>${escapeHtml(room.guest?.name || 'Menunggu pasangan')}</b><small>${guestJoined ? 'Sudah bergabung' : 'Belum bergabung'}</small></span></div>
      <p class="date-small-note">Sesi dibatasi untuk dua orang. Jangan bagikan kode kepada orang lain.</p>
    </section>`;
}

function renderActiveSession(room, current) {
  const session = room.lobby.activeSession;
  if (!room.guest) {
    disposeMountedGame();
    renderWaitingRoom(room, current);
    return;
  }
  const key = `${current.code}:${session.sessionId}:${session.gameId}`;
  if (state.mountedGame?.key === key || state.loadingGameKey === key) return;
  disposeMountedGame();
  state.loadingGameKey = key;
  const isDrawTogether = session.gameId === 'drawtogether';
  const isGuessPartner = session.gameId === 'guesspartner';
  const isBombStorm = session.gameId === 'bombstorm';
  const isBalloonPop = session.gameId === 'balloonpop';
  const isElementalDuo = session.gameId === 'elementalduo';
  const isLoveMatch = session.gameId === 'lovematch';
  const isColorMatch = session.gameId === 'colormatch';
  const isIQDuel = session.gameId === 'iqduel';
  const isArcade = session.gameId === 'arcade';
  const isTypingRace = session.gameId === 'typingrace';
  const isSnakesLadders = session.gameId === 'snakesladders';
  const isBomberArena = session.gameId === 'bomberarena';
  const activityName = GAME_LABELS[session.gameId] || 'Photobooth';
  appRoot.innerHTML = `<section class="loading-state"><span class="loading-heart">♡</span><p>Membuka ${activityName}…</p></section>`;
  const modulePromise = ENGINE_GAME_IDS.has(session.gameId)
    ? import('./games/engine.js?v=0.52.6').then(module => ({ mount: module.mountGame }))
    : isSnakesLadders
      ? import('./games/snakes-ladders.js?v=0.52.13').then(module => ({ mount: module.mountSnakesLadders }))
    : isTypingRace
    ? import('./games/typing-race.js?v=0.52.4').then(module => ({ mount: module.mountTypingRace }))
    : isBomberArena
    ? import('./games/bomber-arena.js?v=0.52.4').then(module => ({ mount: module.mountBomberArena }))
    : isArcade
      ? import('./games/arcade.js?v=0.52.4').then(module => ({ mount: module.mountArcade }))
    : isLoveMatch
      ? import('./games/love-match.js?v=0.52.4').then(module => ({ mount: module.mountLoveMatch }))
      : isColorMatch
        ? import('./games/color-match.js?v=0.52.5').then(module => ({ mount: module.mountColorMatch }))
        : isIQDuel
          ? import('./games/iq-duel.js?v=0.52.4').then(module => ({ mount: module.mountIQDuel }))
          : isElementalDuo
          ? import('./games/elemental-duo.js?v=0.52.4').then(module => ({ mount: module.mountElementalDuo }))
          : isBalloonPop
    ? import('./games/balloon-pop.js?v=0.52.4').then(module => ({ mount: module.mountBalloonPop }))
    : isDrawTogether
    ? import('./games/draw-together.js?v=0.52.4').then(module => ({ mount: module.mountDrawTogether }))
    : isGuessPartner
      ? import('./games/guess-partner.js?v=0.52.4').then(module => ({ mount: module.mountGuessPartner }))
      : isBombStorm
        ? import('./games/bomb-storm.js?v=0.52.4').then(module => ({ mount: module.mountBombStorm }))
        : import('./photobooth/photobooth.js?v=0.24.3').then(module => ({ mount: module.mountPhotobooth }));
  void modulePromise.then(({ mount }) => {
    if (state.currentRoom?.code !== current.code || state.currentRoom?.room?.lobby?.activeSession?.sessionId !== session.sessionId) return null;
    const instance = mount(appRoot, {
      code: current.code,
      session,
      room,
      role: current.role,
      player: state.player,
      mode: 'couple',
      toast: showToast,
      onBack: async (options = {}) => {
        const completed = options?.finished === true;
        if (!completed) {
          const accepted = window.confirm(`Kembali ke lobi dan mengakhiri ${activityName} untuk kedua pemain?`);
          if (!accepted) return;
        }
        try {
          if (current.role === 'host') {
            await backend.rooms.returnToLobby({ code: current.code, uid: state.player.uid, status: completed ? 'finished' : 'stopped' });
            showToast('Kalian sudah kembali ke lobi room. Data sesi lama akan dibersihkan saat main ulang atau room dibubarkan.', 'success');
          } else {
            await backend.rooms.requestReturnToLobby({ code: current.code, uid: state.player.uid, status: completed ? 'finished' : 'stopped' });
            showToast('Permintaan kembali ke lobi dikirim. Menunggu Host menyelesaikan transisi…', 'success');
          }
        } catch (error) {
          showToast(friendlyError(error), 'error');
        }
      }
    });
    state.mountedGame = { key, destroy: instance?.destroy };
    state.loadingGameKey = null;
    return instance;
  }).catch((error) => {
    state.loadingGameKey = null;
    appRoot.innerHTML = `<section class="panel date-waiting"><h1>Aktivitas belum bisa dibuka</h1><p>${escapeHtml(friendlyError(error))}</p><button class="button button-secondary" data-action="leave-room">Kembali</button></section>`;
  });
}

function render() {
  const current = state.currentRoom;
  if (!current) {
    renderLanding();
    return;
  }
  if (!current.room) {
    appRoot.innerHTML = '<section class="loading-state"><span class="loading-heart">♡</span><p>Membuka sesi…</p></section>';
    return;
  }
  if (isRoomExpired(current.room)) {
    renderWaitingRoom(current.room, current);
    return;
  }
  if (current.room.lobby?.activeSession) {
    renderActiveSession(current.room, current);
    return;
  }
  if (state.mountedGame || state.loadingGameKey) disposeMountedGame();
  renderWaitingRoom(current.room, current);
}

async function openSoloPhotobooth() {
  closeDialog();
  disposeMountedGame();
  appRoot.innerHTML = '<section class="loading-state"><span class="loading-heart">♡</span><p>Menyiapkan Photobooth pribadi…</p></section>';
  try {
    const { mountPhotobooth } = await import('./photobooth/photobooth.js?v=0.24.3');
    const instance = mountPhotobooth(appRoot, {
      standalone: true,
      toast: showToast,
      onBack: async () => {
        disposeMountedGame();
        renderLanding();
      }
    });
    state.mountedGame = { key: 'standalone-photobooth', destroy: instance?.destroy };
  } catch (error) {
    appRoot.innerHTML = `<section class="panel date-waiting"><h1>Aktivitas belum bisa dibuka</h1><p>${escapeHtml(error.message)}</p><button class="button button-secondary" data-action="go-home">Kembali</button></section>`;
  }
}

async function handleCreateSubmit(event) {
  event.preventDefault();
  if (state.isBusy) return;
  const form = event.currentTarget;
  const name = form.elements.name.value;
  state.isBusy = true;
  setFormBusy(form, true);
  setDialogError('');
  try {
    await ensureBackend();
    state.player = await backend.auth.getCurrentPlayer();
    saveDisplayName(name.trim());
    const room = await backend.rooms.createRoom({ uid: state.player.uid, name, gameId: state.pendingGameId });
    await enterRoom(room);
    showToast(`Sesi dibuat. Bagikan kode ${room.code} kepada pasangan.`, 'success');
  } catch (error) {
    console.error(error);
    setDialogError(friendlyError(error));
  } finally {
    state.isBusy = false;
    setFormBusy(form, false);
  }
}

async function handleJoinSubmit(event) {
  event.preventDefault();
  if (state.isBusy) return;
  const form = event.currentTarget;
  const name = form.elements.name.value;
  const code = normalizeRoomCode(form.elements.code.value);
  state.isBusy = true;
  setFormBusy(form, true);
  setDialogError('');
  try {
    await ensureBackend();
    state.player = await backend.auth.getCurrentPlayer();
    saveDisplayName(name.trim());
    const room = await backend.rooms.joinRoom({ code, uid: state.player.uid, name, expectedGameId: state.pendingGameId });
    await enterRoom(room);
    showToast(room.rejoined ? 'Kembali ke sesi sebelumnya.' : 'Berhasil bergabung ke sesi.', 'success');
  } catch (error) {
    console.error(error);
    setDialogError(friendlyError(error));
  } finally {
    state.isBusy = false;
    setFormBusy(form, false);
  }
}

async function resumeRoom() {
  const code = normalizeRoomCode(loadRoomCode());
  if (code.length !== 6) throw new Error('Tidak ada sesi tersimpan pada perangkat ini.');
  await ensureBackend();
  state.player = await backend.auth.getCurrentPlayer();
  const room = await backend.rooms.readRoom(code);
  if (!room) {
    clearRoomCode();
    throw new Error('Sesi sebelumnya sudah ditutup atau tidak ditemukan.');
  }
  const role = getPlayerRole(room, state.player.uid);
  if (!role) {
    clearRoomCode();
    throw new Error('Identitas perangkat berubah. Minta pasangan mengirim kode undangan baru.');
  }
  if (isRoomExpired(room) && role === 'host') {
    await backend.rooms.removeExpiredRoom({ code, uid: state.player.uid });
    clearRoomCode();
    throw new Error('Sesi sebelumnya sudah kedaluwarsa. Buat sesi baru.');
  }
  await enterRoom({ code, role });
}

async function runAction(action, element) {
  if (action === 'open-create') return openDialog('create', 'photobooth');
  if (action === 'open-join') return openDialog('join', 'photobooth');
  if (action === 'open-draw-create') return openDialog('create', 'drawtogether');
  if (action === 'open-draw-join') return openDialog('join', 'drawtogether');
  if (action === 'open-guess-create') return openDialog('create', 'guesspartner');
  if (action === 'open-guess-join') return openDialog('join', 'guesspartner');
  if (action === 'open-bomb-create') return openDialog('create', 'bombstorm');
  if (action === 'open-bomb-join') return openDialog('join', 'bombstorm');
  if (action === 'open-balloon-create') return openDialog('create', 'balloonpop');
  if (action === 'open-balloon-join') return openDialog('join', 'balloonpop');
  if (action === 'open-elemental-create') return openDialog('create', 'elementalduo');
  if (action === 'open-elemental-join') return openDialog('join', 'elementalduo');
  if (action === 'open-love-create') return openDialog('create', 'lovematch');
  if (action === 'open-love-join') return openDialog('join', 'lovematch');
  if (action === 'open-color-create') return openDialog('create', 'colormatch');
  if (action === 'open-color-join') return openDialog('join', 'colormatch');
  if (action === 'open-iq-create') return openDialog('create', 'iqduel');
  if (action === 'open-iq-join') return openDialog('join', 'iqduel');
  if (action === 'open-arcade-create') return openDialog('create', 'arcade');
  if (action === 'open-arcade-join') return openDialog('join', 'arcade');
  if (action === 'open-type-create') return openDialog('create', 'typingrace');
  if (action === 'open-type-join') return openDialog('join', 'typingrace');
  if (action === 'open-snake-create') return openDialog('create', 'snakesladders');
  if (action === 'open-snake-join') return openDialog('join', 'snakesladders');
  if (action === 'open-solo') return openSoloPhotobooth();
  if (action === 'close-dialog') return closeDialog();
  if (action === 'go-home') {
    disposeMountedGame();
    renderLanding();
    return;
  }
  if (action === 'resume-room') {
    try { await resumeRoom(); }
    catch (error) { showToast(friendlyError(error), 'error'); }
    return;
  }
  const current = state.currentRoom;
  if (!current) return;
  if (action === 'toggle-room-ready') {
    if (!current.room?.guest?.uid || !needsExplicitLobby(current.room?.lobby?.selections?.host) || current.room?.presence?.host?.connected !== true || current.room?.presence?.guest?.connected !== true) return;
    try {
      const ready = current.room.lobby?.ready?.[current.role] === true;
      await backend.rooms.setReady({ code: current.code, role: current.role, ready: !ready });
    } catch (error) { showToast(friendlyError(error), 'error'); }
    return;
  }
  if (action === 'start-room-game') {
    if (current.role !== 'host' || !needsExplicitLobby(current.room?.lobby?.selections?.host) || state.startingSession) return;
    state.startingSession = true;
    try { await backend.rooms.startSelectedGame({ code: current.code, uid: state.player.uid }); }
    catch (error) { showToast(friendlyError(error), 'error'); }
    finally { state.startingSession = false; }
    return;
  }
  if (action === 'copy-code') {
    try { await navigator.clipboard.writeText(current.code); showToast('Kode sesi berhasil disalin.', 'success'); }
    catch { window.prompt('Salin kode sesi ini:', current.code); }
    return;
  }
  if (action === 'leave-room') {
    const accepted = window.confirm(current.role === 'host'
      ? 'Bubarkan room dan keluarkan kedua pemain?'
      : 'Keluar dari room ini? Pembuat room tetap dapat mengundang pemain lain.');
    if (!accepted) return;
    await backend.rooms.leaveRoom({ code: current.code, uid: state.player.uid });
    clearCurrentRoom();
    renderLanding();
    showToast('Kamu kembali ke halaman utama.');
  }
}

document.addEventListener('click', async (event) => {
  const element = event.target.closest('[data-action]');
  if (!element || element.disabled) return;
  event.preventDefault();
  try { await runAction(element.dataset.action, element); }
  catch (error) { console.error(error); showToast(friendlyError(error), 'error'); }
});

document.addEventListener('change', async (event) => {
  const choice = event.target.closest('input[data-lobby-setting="snakesladders-mode"]');
  if (!choice || !choice.checked) return;
  const current = state.currentRoom;
  if (!current || current.role !== 'host') return;
  const picker = choice.closest('.sl-mode-picker');
  const inputs = picker ? [...picker.querySelectorAll('input[data-lobby-setting="snakesladders-mode"]')] : [choice];
  inputs.forEach(input => { input.disabled = true; });
  try {
    await backend.rooms.setSnakesLaddersMode({ code: current.code, uid: state.player.uid, mode: choice.value });
    showToast(`Mode Ular Tangga diubah ke ${choice.value === 'varied' ? 'Variatif' : 'Klasik'}. Status Siap kedua pemain diatur ulang.`, 'success');
  } catch (error) {
    showToast(friendlyError(error), 'error');
  } finally {
    // Only unlock this DOM instance. A room subscription may already have
    // replaced it with the authoritative selected mode from Firebase.
    inputs.forEach(input => { if (input.isConnected) input.disabled = false; });
  }
});

createForm.addEventListener('submit', handleCreateSubmit);
joinForm.addEventListener('submit', handleJoinSubmit);
document.querySelector('#join-code').addEventListener('input', (event) => {
  event.target.value = normalizeRoomCode(event.target.value);
});

// No Firebase initialization on page load. "Foto sendiri" stays fully local;
// Firebase is loaded only when someone creates or joins a shared session.
renderLanding();
