export const SNAKES_LADDERS_BOARD_SIZE = 50;
export const SNAKES_LADDERS_COLUMNS = 10;
export const SNAKES_LADDERS_ROWS = 5;
export const SNAKES_LADDERS_MODE = Object.freeze({ CLASSIC: 'classic', VARIED: 'varied' });

export const CLASSIC_BOARD = Object.freeze({
  ladders: Object.freeze([
    { from: 2, to: 10 }, { from: 5, to: 14 }, { from: 9, to: 21 },
    { from: 16, to: 28 }, { from: 23, to: 35 }, { from: 31, to: 45 }
  ]),
  snakes: Object.freeze([
    { from: 12, to: 4 }, { from: 19, to: 7 }, { from: 27, to: 15 },
    { from: 34, to: 22 }, { from: 42, to: 30 }, { from: 48, to: 38 }
  ])
});

export const COUPLE_CHALLENGES = Object.freeze([
  { id: 'compliment-1', category: 'Romantis', prompt: 'Berikan satu pujian yang spesifik tentang pasanganmu.' },
  { id: 'compliment-2', category: 'Romantis', prompt: 'Sebutkan satu hal sederhana dari pasanganmu yang selalu membuatmu tersenyum.' },
  { id: 'compliment-3', category: 'Romantis', prompt: 'Katakan satu hal yang paling kamu kagumi dari pasanganmu.' },
  { id: 'sweet-message-1', category: 'Romantis', prompt: 'Kirim pesan singkat yang membuat pasanganmu merasa disayang.' },
  { id: 'sweet-message-2', category: 'Romantis', prompt: 'Lengkapi kalimat: Aku beruntung memilikimu karena…' },
  { id: 'sweet-message-3', category: 'Romantis', prompt: 'Panggil pasanganmu dengan panggilan kesayangan dan jelaskan alasannya.' },
  { id: 'memory-1', category: 'Kenangan', prompt: 'Ceritakan momen pertama kali kamu merasa nyaman dengannya.' },
  { id: 'memory-2', category: 'Kenangan', prompt: 'Sebutkan kenangan berdua yang ingin kamu ulangi.' },
  { id: 'memory-3', category: 'Kenangan', prompt: 'Ceritakan hal paling lucu yang pernah kalian alami bersama.' },
  { id: 'memory-4', category: 'Kenangan', prompt: 'Ingat kembali obrolan pertama kalian. Apa yang paling kamu ingat?' },
  { id: 'memory-5', category: 'Kenangan', prompt: 'Sebutkan satu foto bersama yang paling kamu sukai dan ceritakan alasannya.' },
  { id: 'know-1', category: 'Saling Mengenal', prompt: 'Tebak makanan yang paling ingin dimakan pasanganmu sekarang.' },
  { id: 'know-2', category: 'Saling Mengenal', prompt: 'Sebutkan kebiasaan kecil pasanganmu yang paling mudah kamu kenali.' },
  { id: 'know-3', category: 'Saling Mengenal', prompt: 'Tanyakan hal apa yang paling dibutuhkan pasanganmu saat sedang lelah.' },
  { id: 'know-4', category: 'Saling Mengenal', prompt: 'Sebutkan satu hal baru tentang pasanganmu yang ingin kamu ketahui.' },
  { id: 'know-5', category: 'Saling Mengenal', prompt: 'Coba tebak minuman favorit pasanganmu, lalu minta ia mengonfirmasi.' },
  { id: 'action-1', category: 'Aksi Manis', prompt: 'Lakukan virtual hug atau peluk pasanganmu selama lima detik.' },
  { id: 'action-2', category: 'Aksi Manis', prompt: 'Kirim satu emoji yang paling menggambarkan perasaanmu saat ini.' },
  { id: 'action-3', category: 'Aksi Manis', prompt: 'Pilih satu lagu yang mengingatkanmu pada pasangan, lalu kirim judulnya.' },
  { id: 'action-4', category: 'Aksi Manis', prompt: 'Buat janji kecil yang realistis untuk dilakukan bersama minggu ini.' },
  { id: 'action-5', category: 'Aksi Manis', prompt: 'Kirim voice note singkat berisi ucapan terima kasih.' },
  { id: 'action-6', category: 'Aksi Manis', prompt: 'Buat pose hati dengan tangan dan tunjukkan kepada pasangan.' },
  { id: 'fun-1', category: 'Seru & Lucu', prompt: 'Tirukan gaya bicara pasanganmu selama sepuluh detik.' },
  { id: 'fun-2', category: 'Seru & Lucu', prompt: 'Beri pasanganmu nama panggilan lucu untuk satu ronde berikutnya.' },
  { id: 'fun-3', category: 'Seru & Lucu', prompt: 'Coba nyanyikan satu baris lagu yang cocok untuk pasanganmu.' },
  { id: 'fun-4', category: 'Seru & Lucu', prompt: 'Pilih: kencan makan malam atau jalan spontan? Jelaskan pilihanmu.' },
  { id: 'fun-5', category: 'Seru & Lucu', prompt: 'Ceritakan kebiasaan unik kalian yang mungkin dianggap aneh oleh orang lain.' },
  { id: 'future-1', category: 'Masa Depan', prompt: 'Sebutkan satu tempat yang ingin kalian kunjungi bersama.' },
  { id: 'future-2', category: 'Masa Depan', prompt: 'Bayangkan akhir pekan ideal bersama pasangan. Kalian akan melakukan apa?' },
  { id: 'future-3', category: 'Masa Depan', prompt: 'Sebutkan satu pengalaman baru yang ingin kalian coba bersama.' },
  { id: 'future-4', category: 'Masa Depan', prompt: 'Apa satu kebiasaan baik yang ingin kalian bangun bersama?' },
  { id: 'future-5', category: 'Masa Depan', prompt: 'Pilih satu hal kecil yang ingin kalian rayakan dalam waktu dekat.' },
  { id: 'gratitude-1', category: 'Apresiasi', prompt: 'Ucapkan terima kasih untuk satu hal yang dilakukan pasanganmu belakangan ini.' },
  { id: 'gratitude-2', category: 'Apresiasi', prompt: 'Sebutkan satu dukungan pasangan yang paling kamu hargai.' },
  { id: 'gratitude-3', category: 'Apresiasi', prompt: 'Ceritakan kapan pasangan membuatmu merasa didukung.' },
  { id: 'communication-1', category: 'Komunikasi', prompt: 'Sebutkan satu cara sederhana agar pasangan tahu saat kamu sedang butuh ditemani.' },
  { id: 'communication-2', category: 'Komunikasi', prompt: 'Tanyakan apa yang bisa kamu lakukan agar pasangan merasa lebih didengar.' },
  { id: 'communication-3', category: 'Komunikasi', prompt: 'Sampaikan satu hal yang ingin lebih sering kalian bicarakan.' },
  { id: 'random-1', category: 'Spontan', prompt: 'Pilih satu kata untuk menggambarkan hubungan kalian hari ini, lalu jelaskan.' },
  { id: 'random-2', category: 'Spontan', prompt: 'Jika pasanganmu menjadi karakter film, karakter seperti apa yang cocok?' }
]);

function mulberry32(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

export function createVariedBoard(seed = 1) {
  const random = mulberry32(Number(seed) || 1);
  const used = new Set();
  const ladders = [];
  const snakes = [];
  let attempts = 0;

  while (ladders.length < 6 && attempts < 3000) {
    attempts += 1;
    const from = randomInt(random, 2, 38);
    const to = randomInt(random, Math.min(49, from + 5), Math.min(49, from + 13));
    if (used.has(from) || used.has(to)) continue;
    used.add(from); used.add(to);
    ladders.push({ from, to });
  }

  attempts = 0;
  while (snakes.length < 6 && attempts < 5000) {
    attempts += 1;
    const from = randomInt(random, 12, 49);
    const to = randomInt(random, Math.max(2, from - 13), Math.max(2, from - 5));
    if (used.has(from) || used.has(to)) continue;
    used.add(from); used.add(to);
    snakes.push({ from, to });
  }

  for (const item of CLASSIC_BOARD.ladders) {
    if (ladders.length >= 6) break;
    if (!used.has(item.from) && !used.has(item.to)) {
      used.add(item.from); used.add(item.to); ladders.push({ ...item });
    }
  }
  for (const item of CLASSIC_BOARD.snakes) {
    if (snakes.length >= 6) break;
    if (!used.has(item.from) && !used.has(item.to)) {
      used.add(item.from); used.add(item.to); snakes.push({ ...item });
    }
  }

  return {
    ladders: ladders.slice(0, 6).sort((a, b) => a.from - b.from),
    snakes: snakes.slice(0, 6).sort((a, b) => a.from - b.from)
  };
}

export function getSnakesLaddersBoard(mode = SNAKES_LADDERS_MODE.CLASSIC, seed = 1) {
  return mode === SNAKES_LADDERS_MODE.VARIED ? createVariedBoard(seed) : CLASSIC_BOARD;
}

export function getSquareCoordinates(square) {
  const safeSquare = Math.min(SNAKES_LADDERS_BOARD_SIZE, Math.max(1, Math.floor(Number(square) || 1)));
  const rowFromBottom = Math.floor((safeSquare - 1) / SNAKES_LADDERS_COLUMNS);
  const offset = (safeSquare - 1) % SNAKES_LADDERS_COLUMNS;
  const col = rowFromBottom % 2 === 0 ? offset : SNAKES_LADDERS_COLUMNS - 1 - offset;
  const row = SNAKES_LADDERS_ROWS - 1 - rowFromBottom;
  return { row, col, x: (col + 0.5) * 10, y: (row + 0.5) * 10 };
}

export function buildSnakesLaddersBoardCells() {
  const cells = [];
  for (let row = 0; row < SNAKES_LADDERS_ROWS; row += 1) {
    const rowFromBottom = SNAKES_LADDERS_ROWS - 1 - row;
    const first = rowFromBottom * SNAKES_LADDERS_COLUMNS + 1;
    for (let col = 0; col < SNAKES_LADDERS_COLUMNS; col += 1) {
      const square = first + (rowFromBottom % 2 === 0 ? col : SNAKES_LADDERS_COLUMNS - 1 - col);
      cells.push({ square, row, col });
    }
  }
  return cells;
}

export function buildDicePath(from, dice) {
  const start = Math.min(SNAKES_LADDERS_BOARD_SIZE, Math.max(1, Math.floor(Number(from) || 1)));
  const amount = Math.min(6, Math.max(1, Math.floor(Number(dice) || 1)));
  const path = [];
  const rawDestination = start + amount;
  if (rawDestination <= SNAKES_LADDERS_BOARD_SIZE) {
    for (let square = start + 1; square <= rawDestination; square += 1) path.push(square);
  } else {
    for (let square = start + 1; square <= SNAKES_LADDERS_BOARD_SIZE; square += 1) path.push(square);
    for (let square = SNAKES_LADDERS_BOARD_SIZE + 1; square <= rawDestination; square += 1) path.push((SNAKES_LADDERS_BOARD_SIZE * 2) - square);
  }
  return path;
}

export function resolveSnakesLaddersMove(position, dice, board = CLASSIC_BOARD) {
  const from = Math.min(SNAKES_LADDERS_BOARD_SIZE, Math.max(1, Math.floor(Number(position) || 1)));
  const roll = Math.min(6, Math.max(1, Math.floor(Number(dice) || 1)));
  const rawDestination = from + roll;
  const bounced = rawDestination > SNAKES_LADDERS_BOARD_SIZE;
  const landedOn = bounced ? SNAKES_LADDERS_BOARD_SIZE - (rawDestination - SNAKES_LADDERS_BOARD_SIZE) : rawDestination;
  const ladder = (board?.ladders || []).find(item => Number(item.from) === landedOn);
  const snake = (board?.snakes || []).find(item => Number(item.from) === landedOn);
  const special = ladder ? { type: 'ladder', to: Number(ladder.to) } : snake ? { type: 'snake', to: Number(snake.to) } : null;
  const destination = special ? special.to : landedOn;
  const winner = destination === SNAKES_LADDERS_BOARD_SIZE;
  const effect = special ? (bounced ? `bounce-${special.type}` : special.type) : bounced ? 'bounce' : 'none';
  return {
    from, dice: roll, rawDestination, bounced,
    path: buildDicePath(from, roll), landedOn, destination, effect,
    winner, bonusTurn: roll === 6 && !winner
  };
}

export function getSnakesLaddersWinner(positions) {
  const host = Number(positions?.host) === SNAKES_LADDERS_BOARD_SIZE;
  const guest = Number(positions?.guest) === SNAKES_LADDERS_BOARD_SIZE;
  if (host && guest) return 'draw';
  if (host) return 'host';
  if (guest) return 'guest';
  return '';
}

export function getSharedDiceFaceIndex(requestId, elapsedMs, frameMs = 85) {
  const safeElapsed = Math.max(0, Number(elapsedMs) || 0);
  const interval = Math.max(40, Number(frameMs) || 85);
  const frame = Math.floor(safeElapsed / interval);
  return hashBoardSeed(`${String(requestId || 'dice')}:${frame}`) % 6;
}

export function selectCoupleChallenge(previousId = '', random = Math.random) {
  const previous = String(previousId || '');
  const available = COUPLE_CHALLENGES.filter(challenge => challenge.id !== previous);
  const pool = available.length ? available : COUPLE_CHALLENGES;
  const value = Math.max(0, Math.min(0.999999999, Number(random()) || 0));
  return pool[Math.floor(value * pool.length)];
}

export function hashBoardSeed(value) {
  const text = String(value ?? 'snakes-ladders');
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}
