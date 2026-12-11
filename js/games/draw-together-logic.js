export const DRAW_PROMPTS = [
  'Seekor kucing yang sedang mengantuk',
  'Rumah impian di tepi pantai',
  'Dua gelas minuman untuk kencan virtual',
  'Bunga favorit untuk pasangan',
  'Roket menuju bulan',
  'Kelinci memakai mahkota',
  'Makanan yang ingin kita makan bersama',
  'Pemandangan saat matahari terbenam',
  'Monster kecil yang baik hati',
  'Taman penuh bunga dan kupu-kupu',
  'Kucing dan anjing menjadi sahabat',
  'Kamera untuk menyimpan kenangan',
  'Kastil di atas awan',
  'Es krim dengan tiga rasa',
  'Ikan lucu di dalam akuarium',
  'Planet tempat tinggal alien ramah',
  'Payung saat hujan bersama',
  'Sepasang kaus kaki yang serasi',
  'Kue ulang tahun paling meriah',
  'Burung kecil di atas pohon',
  'Mobil untuk perjalanan jauh',
  'Boneka beruang membawa surat',
  'Pemandangan gunung dan danau',
  'Robot yang sedang menari',
  'Bintang dan bulan tersenyum',
  'Kapal kecil di tengah laut',
  'Pizza dengan topping favorit',
  'Kebun mini di dalam cangkir',
  'Hewan khayalan gabungan dua hewan',
  'Tempat kencan impian kita'
];

export const DRAW_GUESS_WORDS = [
  'KUCING', 'PANTAI', 'ROKET', 'KELINCI', 'BUNGA', 'MONSTER', 'TAMAN', 'KAMERA',
  'KASTIL', 'ES KRIM', 'IKAN', 'PLANET', 'PAYUNG', 'KAUS KAKI', 'KUE ULANG TAHUN',
  'BURUNG', 'MOBIL', 'BONEKA BERUANG', 'GUNUNG', 'ROBOT', 'BULAN', 'KAPAL', 'PIZZA',
  'PELANGI', 'SEPEDA', 'PISANG', 'BOLA', 'JAM', 'KOPI', 'KOPER', 'LILIN', 'PESAWAT',
  'SANDAL', 'TOPI', 'KAMERA', 'JEMBATAN', 'POHON', 'KAKTUS', 'GAJAH', 'JERAPAH'
];

export function chooseDrawPrompt(random = Math.random) {
  const value = Math.floor(random() * DRAW_PROMPTS.length);
  return DRAW_PROMPTS[Math.min(DRAW_PROMPTS.length - 1, Math.max(0, value))];
}

export function chooseDrawWord(random = Math.random) {
  const value = Math.floor(random() * DRAW_GUESS_WORDS.length);
  return DRAW_GUESS_WORDS[Math.min(DRAW_GUESS_WORDS.length - 1, Math.max(0, value))];
}

export function chooseDifferentDrawWord(previousWord, random = Math.random) {
  if (DRAW_GUESS_WORDS.length <= 1) return DRAW_GUESS_WORDS[0] || '';
  let next = chooseDrawWord(random);
  let attempts = 0;
  while (normalizeGuess(next) === normalizeGuess(previousWord) && attempts < 10) {
    next = chooseDrawWord(random);
    attempts += 1;
  }
  if (normalizeGuess(next) === normalizeGuess(previousWord)) {
    const currentIndex = DRAW_GUESS_WORDS.indexOf(String(previousWord || '').toUpperCase());
    next = DRAW_GUESS_WORDS[(Math.max(0, currentIndex) + 1) % DRAW_GUESS_WORDS.length];
  }
  return next;
}

export function normalizeGuess(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 60);
}

export function getTurnKey(matchId, turnNumber) {
  const safeMatch = String(matchId ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48);
  const turn = Number(turnNumber) === 2 ? 2 : 1;
  return `${safeMatch}-t${turn}`;
}

export function drawerRoleForTurn(turnNumber) {
  return Number(turnNumber) === 2 ? 'guest' : 'host';
}

export function oppositeRole(role) {
  return role === 'host' ? 'guest' : 'host';
}

export function createGuessDrawMatch(now = Date.now(), randomId = '') {
  const createdAt = Math.max(1, Math.floor(Number(now) || Date.now()));
  const matchId = `${createdAt.toString(36)}${String(randomId || Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/gi, '').slice(0, 8)}`;
  return {
    matchId,
    createdAt,
    turnNumber: 1,
    turn1Key: getTurnKey(matchId, 1),
    turn2Key: getTurnKey(matchId, 2),
    turnKey: getTurnKey(matchId, 1),
    drawerRole: 'host',
    durationSeconds: 90,
    startedAt: 0,
    endedAt: 0,
    phase: 'ready',
    resultReason: ''
  };
}

export function createSecondDrawTurn(meta, startedAt) {
  if (!meta || meta.phase !== 'turn-result' || Number(meta.turnNumber) !== 1) return null;
  return {
    ...meta,
    turnNumber: 2,
    turnKey: meta.turn2Key,
    drawerRole: 'guest',
    startedAt: Math.max(1, Number(startedAt) || Date.now()),
    endedAt: 0,
    phase: 'drawing',
    resultReason: ''
  };
}

export function getTurnOutcome({ guessExists, now, startedAt, durationSeconds }) {
  if (guessExists) return 'correct';
  const endAt = Number(startedAt) + Number(durationSeconds) * 1000;
  return Number(now) >= endAt ? 'timeout' : 'playing';
}

export function scoreGuessTurns(meta, guesses = {}) {
  const scores = { host: 0, guest: 0 };
  const turn1Key = meta?.turn1Key;
  const turn2Key = meta?.turn2Key;
  if (turn1Key && guesses?.[turn1Key]?.guest) scores.guest += 1;
  if (turn2Key && guesses?.[turn2Key]?.host) scores.host += 1;
  return scores;
}

export function getWinnerFromScores(scores = {}) {
  const host = Number(scores.host) || 0;
  const guest = Number(scores.guest) || 0;
  return host === guest ? 'draw' : host > guest ? 'host' : 'guest';
}

export function normalizePoint(point) {
  if (!point || !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y))) return null;
  return {
    x: Math.max(0, Math.min(1, Number(point.x))),
    y: Math.max(0, Math.min(1, Number(point.y)))
  };
}

export function sanitizeStroke(stroke) {
  if (!stroke || typeof stroke !== 'object') return null;
  const points = (Array.isArray(stroke.points) ? stroke.points : [])
    .slice(0, 400)
    .map(normalizePoint)
    .filter(Boolean);
  if (!points.length) return null;
  const color = typeof stroke.color === 'string' && /^#[0-9a-f]{6}$/i.test(stroke.color) ? stroke.color : '#34303c';
  const width = Math.max(1, Math.min(24, Number(stroke.width) || 4));
  const tool = stroke.tool === 'eraser' ? 'eraser' : 'pen';
  return { color, width, tool, points, createdAt: Math.max(0, Number(stroke.createdAt) || 0) };
}

export function getRemainingSeconds(startedAt, durationSeconds, now = Date.now()) {
  if (!Number.isFinite(Number(startedAt)) || Number(startedAt) <= 0) return Math.max(0, Number(durationSeconds) || 0);
  return Math.max(0, Math.ceil((Number(startedAt) + (Number(durationSeconds) || 90) * 1000 - now) / 1000));
}

export function formatDrawTime(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

export function sortStrokesByTime(strokesByUid = {}) {
  return Object.entries(strokesByUid).flatMap(([uid, strokes]) =>
    Object.entries(strokes || {}).map(([id, value]) => ({ uid, id, ...sanitizeStroke(value) }))
      .filter(stroke => stroke.points?.length)
  ).sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

export function canStartRematch(meta, requests = {}) {
  if (!meta || meta.phase !== 'result' || !Number.isFinite(Number(meta.createdAt))) return false;
  const roundKey = Number(meta.createdAt);
  return Number(requests.host) === roundKey && Number(requests.guest) === roundKey;
}

export function canFinishRematch(meta, cleared = {}) {
  if (!meta || meta.phase !== 'rematching' || !Number.isFinite(Number(meta.createdAt))) return false;
  const roundKey = Number(meta.createdAt);
  return Number(cleared.host) === roundKey && Number(cleared.guest) === roundKey;
}

export function normalizeBrushWidth(value) {
  const width = Number(value);
  return Math.max(1, Math.min(24, Number.isFinite(width) ? Math.round(width) : 6));
}

export function chooseDifferentDrawPrompt(previousPrompt, random = Math.random) {
  if (DRAW_PROMPTS.length <= 1) return DRAW_PROMPTS[0] || '';
  let next = chooseDrawPrompt(random);
  let attempts = 0;
  while (next === previousPrompt && attempts < 8) {
    next = chooseDrawPrompt(random);
    attempts += 1;
  }
  if (next === previousPrompt) {
    const currentIndex = DRAW_PROMPTS.indexOf(previousPrompt);
    next = DRAW_PROMPTS[(Math.max(0, currentIndex) + 1) % DRAW_PROMPTS.length];
  }
  return next;
}

export function createNextDrawRound(current, prompt, now = Date.now()) {
  return {
    prompt: String(prompt || '').slice(0, 100),
    durationSeconds: 120,
    createdAt: Math.max(Number(current?.createdAt) + 1 || 0, Number(now) || Date.now()),
    startedAt: 0,
    phase: 'ready'
  };
}
