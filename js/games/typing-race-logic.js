export const TYPE_RACE_DURATION_MS = 60_000;
export const TYPE_RACE_START_DELAY_MS = 3_500;

// Original Indonesian passages prepared for short head-to-head typing races.
export const TYPE_RACE_PROMPTS = [
  { id: 'morning', category: 'KEBIASAAN KECIL', text: 'Pagi yang tenang dimulai dari secangkir minuman hangat, jendela yang terbuka, dan waktu sebentar untuk menyusun rencana. Tidak semua hal harus selesai sekaligus. Satu langkah kecil yang dilakukan dengan konsisten sering membawa kita lebih jauh daripada semangat besar yang hanya bertahan sehari.' },
  { id: 'journey', category: 'PERJALANAN', text: 'Perjalanan yang menyenangkan bukan hanya tentang tujuan akhir. Ada cerita di sepanjang jalan, tempat baru yang belum pernah dikunjungi, dan percakapan sederhana yang membuat waktu terasa singkat. Kadang momen paling berkesan justru muncul ketika rencana berubah dan kita belajar menikmati keadaan.' },
  { id: 'teamwork', category: 'KERJA SAMA', text: 'Kerja sama yang baik bukan berarti selalu memiliki pendapat yang sama. Dua orang dapat melihat masalah dari arah berbeda, lalu saling mendengarkan sebelum mengambil keputusan. Ketika setiap orang mau berkontribusi dan memberi ruang bagi yang lain, pekerjaan terasa lebih ringan dan hasilnya lebih kuat.' },
  { id: 'library', category: 'CERITA HARIAN', text: 'Di sudut kota terdapat sebuah perpustakaan kecil yang selalu ramai menjelang sore. Sebagian pengunjung datang untuk membaca, sebagian lagi mencari tempat yang nyaman untuk belajar. Rak-raknya menyimpan banyak cerita, sementara meja dekat jendela menjadi tempat favorit untuk menulis dan berpikir.' },
  { id: 'technology', category: 'TEKNOLOGI', text: 'Teknologi seharusnya membantu manusia menyelesaikan pekerjaan dengan lebih baik, bukan sekadar membuat semuanya terlihat canggih. Alat yang sederhana dapat memberi manfaat besar ketika dirancang untuk kebutuhan nyata. Karena itu, memahami masalah tetap lebih penting daripada terburu-buru memilih teknologi terbaru.' },
  { id: 'garden', category: 'ALAM', text: 'Tanaman di halaman rumah tidak tumbuh tinggi dalam satu malam. Ia membutuhkan air, cahaya, tanah yang baik, dan perhatian secara teratur. Proses itu mengingatkan kita bahwa perkembangan membutuhkan waktu. Hasil yang kuat biasanya berasal dari kebiasaan sederhana yang terus dijaga.' },
  { id: 'coffee', category: 'SUASANA', text: 'Hujan turun perlahan ketika kedai mulai menyalakan lampu. Suara air di atap bercampur dengan aroma kopi dan percakapan para pengunjung. Tidak ada yang terburu-buru pulang. Mereka menikmati sore, membaca beberapa halaman buku, dan membiarkan waktu berjalan tanpa perlu dihitung.' },
  { id: 'focus', category: 'FOKUS', text: 'Saat mengerjakan sesuatu, gangguan kecil dapat mengambil perhatian lebih lama daripada yang kita sadari. Menentukan satu prioritas, menyiapkan kebutuhan lebih awal, dan memberi jeda singkat bisa membantu menjaga fokus. Kemajuan tidak selalu terlihat besar, tetapi setiap bagian yang selesai tetap berarti.' },
  { id: 'friendship', category: 'PERSAHABATAN', text: 'Persahabatan tumbuh dari hal-hal sederhana seperti menepati janji, mengingat cerita, dan hadir ketika dibutuhkan. Kita tidak harus selalu memiliki jawaban untuk setiap masalah. Terkadang mendengarkan dengan sungguh-sungguh sudah cukup untuk membuat seseorang merasa ditemani dan dihargai.' },
  { id: 'market', category: 'KEHIDUPAN KOTA', text: 'Pasar mulai hidup sebelum matahari meninggi. Pedagang menata barang, pembeli memilih kebutuhan, dan suara tawar-menawar terdengar dari berbagai arah. Setiap sudut memiliki kesibukan sendiri. Di tengah keramaian itu, banyak orang menjalani rutinitas yang membuat roda kehidupan terus bergerak.' },
  { id: 'learning', category: 'BELAJAR', text: 'Belajar keterampilan baru membutuhkan keberanian untuk membuat kesalahan. Pada awalnya gerakan terasa lambat dan hasil belum sesuai harapan. Dengan latihan yang terarah, kita mulai mengenali pola, memperbaiki kekurangan, dan menemukan cara yang lebih efektif untuk menyelesaikan tantangan.' },
  { id: 'weekend', category: 'AKHIR PEKAN', text: 'Akhir pekan memberi kesempatan untuk mengatur ulang energi setelah hari-hari yang padat. Ada yang memilih beristirahat di rumah, memasak makanan kesukaan, atau berjalan santai di taman. Apa pun kegiatannya, waktu luang terasa lebih bermakna ketika digunakan dengan sadar.' }
];

export function chooseTypingPrompt(random = Math.random) {
  const value = Number(random());
  const safe = Number.isFinite(value) ? Math.min(0.999999, Math.max(0, value)) : 0;
  return TYPE_RACE_PROMPTS[Math.floor(safe * TYPE_RACE_PROMPTS.length)];
}

export function getTypingMetrics(target, typed, elapsedMs = TYPE_RACE_DURATION_MS) {
  const expected = String(target ?? '');
  const entered = String(typed ?? '').slice(0, expected.length);
  let correctChars = 0;
  for (let index = 0; index < entered.length; index += 1) {
    if (entered[index] === expected[index]) correctChars += 1;
  }
  const errors = entered.length - correctChars;
  const safeElapsedMs = Math.max(1_000, Number(elapsedMs) || 0);
  const elapsedMinutes = safeElapsedMs / 60_000;
  const accuracy = entered.length ? Math.round((correctChars / entered.length) * 100) : 0;
  const wpm = Math.round((correctChars / 5) / elapsedMinutes);
  const progress = expected.length ? Math.round((entered.length / expected.length) * 100) : 0;
  return {
    typedChars: entered.length,
    correctChars,
    errors,
    accuracy,
    wpm,
    elapsedMs: safeElapsedMs,
    progress: Math.min(100, progress),
    completed: expected.length > 0 && entered === expected
  };
}

// Resolve a player's typing duration without ever subtracting an epoch timestamp
// from zero. Older v0.51.6 records may lack progress.startedAt because the client
// replaced that branch on every keystroke; the shared race start remains available
// in public.meta.startedAt and is supplied as the fallback here.
export function getTypingElapsedMs(progress, fallbackElapsedMs = TYPE_RACE_DURATION_MS, sharedStartedAt = 0) {
  const storedElapsed = Number(progress?.elapsedMs);
  if (Number.isFinite(storedElapsed) && storedElapsed >= 1_000 && storedElapsed <= TYPE_RACE_DURATION_MS + 5_000) {
    return storedElapsed;
  }

  const completedAt = Number(progress?.completedAt);
  const ownStartedAt = Number(progress?.startedAt) || Number(sharedStartedAt);
  if (Number.isFinite(completedAt) && completedAt > 0 && ownStartedAt > 0 && completedAt >= ownStartedAt) {
    const measured = completedAt - ownStartedAt;
    if (measured <= TYPE_RACE_DURATION_MS + 5_000) return Math.max(1_000, measured);
  }

  const fallback = Number(fallbackElapsedMs);
  return Math.max(1_000, Number.isFinite(fallback) && fallback > 0 ? fallback : TYPE_RACE_DURATION_MS);
}

export function compareTypingResults(target, host, guest, elapsedMs = TYPE_RACE_DURATION_MS, sharedStartedAt = 0) {
  const metrics = {
    host: getTypingMetrics(target, host?.typed, getTypingElapsedMs(host, elapsedMs, sharedStartedAt)),
    guest: getTypingMetrics(target, guest?.typed, getTypingElapsedMs(guest, elapsedMs, sharedStartedAt))
  };
  let winner = 'draw';
  if (metrics.host.completed && !metrics.guest.completed) winner = 'host';
  else if (metrics.guest.completed && !metrics.host.completed) winner = 'guest';
  else if (metrics.host.completed && metrics.guest.completed) {
    const hostTime = Number(host.completedAt) || Infinity;
    const guestTime = Number(guest.completedAt) || Infinity;
    if (hostTime < guestTime) winner = 'host';
    else if (guestTime < hostTime) winner = 'guest';
  } else if (metrics.host.correctChars !== metrics.guest.correctChars) {
    winner = metrics.host.correctChars > metrics.guest.correctChars ? 'host' : 'guest';
  } else if (metrics.host.accuracy !== metrics.guest.accuracy) {
    winner = metrics.host.accuracy > metrics.guest.accuracy ? 'host' : 'guest';
  } else if (metrics.host.wpm !== metrics.guest.wpm) {
    winner = metrics.host.wpm > metrics.guest.wpm ? 'host' : 'guest';
  }
  return { metrics, winner };
}

export function formatTypingTime(milliseconds) {
  const seconds = Math.max(0, Math.ceil(Number(milliseconds || 0) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
