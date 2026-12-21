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

export const SNAKES_LADDERS_EMPTY_SQUARES = Object.freeze([6, 8, 13, 18, 20, 24, 26, 29, 32, 36, 41, 43, 46, 49]);
const EMPTY_STORY_SQUARES = new Set(SNAKES_LADDERS_EMPTY_SQUARES);

export const SQUARE_STORIES = Object.freeze([
  { square: 1, icon: '💌', title: 'START · Jadian LDR', kind: 'start', pool: '' },
  { square: 2, icon: '🍱', title: 'Makan Online Bareng', kind: 'activity', pool: 'date' },
  { square: 3, icon: '💭', title: 'Kapan saat paling kangen?', kind: 'truth', pool: 'truth-rindu' },
  { square: 4, icon: '📱', title: 'Video Call Sampai Ketiduran', kind: 'activity', pool: 'video-call' },
  { square: 5, icon: '🤳', title: 'Kirim selfie muka paling konyol!', kind: 'dare', pool: 'dare-camera' },
  { square: 6, icon: '😊', title: 'Saling Kirim Meme', kind: 'activity', pool: 'meme' },
  { square: 7, icon: '💗', title: 'Apa hal pertama yang bikin jatuh cinta?', kind: 'truth', pool: 'truth-feelings' },
  { square: 8, icon: '📶', title: 'Sinyal Putus Pas Kangen', kind: 'activity', pool: 'ldr' },
  { square: 9, icon: '🎁', title: 'Kirim Paket Surprise!', kind: 'activity', pool: 'surprise' },
  { square: 10, icon: '🎵', title: 'Nyanyikan lagu kesukaannya via VC!', kind: 'dare', pool: 'dare-voice' },
  { square: 11, icon: '🎙️', title: 'Kirim Voice Note', kind: 'activity', pool: 'voice-note' },
  { square: 12, icon: '🥰', title: 'Kebiasaan dia yang paling bikin gemas?', kind: 'truth', pool: 'truth-daily' },
  { square: 13, icon: '💬', title: 'Deep Talk Tengah Malam', kind: 'activity', pool: 'deep-talk' },
  { square: 14, icon: '🤔', title: 'Salah Paham & Overthinking', kind: 'activity', pool: 'communication' },
  { square: 15, icon: '🎟️', title: 'Pesan Tiket Ketemu!', kind: 'activity', pool: 'travel' },
  { square: 16, icon: '🎙️', title: 'Kirim VN gombalan 10 detik!', kind: 'dare', pool: 'dare-voice' },
  { square: 17, icon: '🛍️', title: 'Beli Barang Couple', kind: 'activity', pool: 'couple-item' },
  { square: 18, icon: '💌', title: 'Seberapa sering kamu memikirkannya?', kind: 'truth', pool: 'truth-rindu' },
  { square: 19, icon: '🛏️', title: 'Tidur Peluk HP', kind: 'activity', pool: 'comfort' },
  { square: 20, icon: '📸', title: 'Ganti foto profil berdua sekarang!', kind: 'dare', pool: 'dare-profile' },
  { square: 21, icon: '📅', title: 'Countdown Hari H', kind: 'activity', pool: 'countdown' },
  { square: 22, icon: '🎬', title: 'Virtual Date Nonton Bareng', kind: 'activity', pool: 'date' },
  { square: 23, icon: '💗', title: 'Pernah cemburu diam-diam? Ceritakan!', kind: 'truth', pool: 'truth-feelings' },
  { square: 24, icon: '😶‍🌫️', title: 'Cemburu / Lupa Kabar', kind: 'activity', pool: 'communication' },
  { square: 25, icon: '🕒', title: 'Beda Timezone', kind: 'activity', pool: 'timezone' },
  { square: 26, icon: '👍', title: 'Puji dia 3 hal dalam 10 detik!', kind: 'dare', pool: 'dare-sweet' },
  { square: 27, icon: '🌙', title: 'Kangen Berat Tengah Malam', kind: 'activity', pool: 'rindu' },
  { square: 28, icon: '💭', title: 'Apa ketakutan terbesarmu saat LDR?', kind: 'truth', pool: 'truth-communication' },
  { square: 29, icon: '🥡', title: 'Kirim Makanan Kejutan', kind: 'activity', pool: 'surprise' },
  { square: 30, icon: '🧸', title: 'Tunjukkan barang yang mengingatkanmu padanya!', kind: 'dare', pool: 'dare-room' },
  { square: 31, icon: '🥺', title: 'Terakhir kali menangis karena rindu?', kind: 'truth', pool: 'truth-rindu' },
  { square: 32, icon: '🐷', title: 'Nabung Bareng', kind: 'activity', pool: 'future' },
  { square: 33, icon: '😊', title: 'Tatap layar 15 detik sambil senyum!', kind: 'dare', pool: 'dare-camera' },
  { square: 34, icon: '💬', title: 'Curhat Hari Ini', kind: 'activity', pool: 'deep-talk' },
  { square: 35, icon: '💗', title: 'Impian kencan pertama saat bertemu?', kind: 'truth', pool: 'truth-future' },
  { square: 36, icon: '📷', title: 'Foto Bareng Pas VC', kind: 'activity', pool: 'photo' },
  { square: 37, icon: '✈️', title: 'Tiket Delay / Reschedule', kind: 'activity', pool: 'travel' },
  { square: 38, icon: '🫶', title: 'Bikin pose hati paling imut di kamera!', kind: 'dare', pool: 'dare-camera' },
  { square: 39, icon: '🛬', title: 'Hari H Ketemuan di Airport!', kind: 'activity', pool: 'reunion' },
  { square: 40, icon: '💗', title: 'Hal tergila apa yang rela kamu lakukan?', kind: 'truth', pool: 'truth-commitment' },
  { square: 41, icon: '🧳', title: 'Packing Koper!', kind: 'activity', pool: 'travel' },
  { square: 42, icon: '💬', title: 'Spill chat paling romantis lewat screenshot!', kind: 'dare', pool: 'dare-chat' },
  { square: 43, icon: '🗓️', title: 'Menghitung Hari', kind: 'activity', pool: 'countdown' },
  { square: 44, icon: '🎶', title: 'Lagu apa yang menggambarkan hubungan kita?', kind: 'truth', pool: 'truth-memory' },
  { square: 45, icon: '🎼', title: 'Kirim Playlist Lagu', kind: 'activity', pool: 'music' },
  { square: 46, icon: '🎙️', title: 'Ucapkan Aku Sayang Kamu dengan nada manja!', kind: 'dare', pool: 'dare-voice' },
  { square: 47, icon: '🛫', title: 'Cek ulang rencana perjalanan', kind: 'activity', pool: 'travel' },
  { square: 48, icon: '💓', title: 'Deg-degan Mau Ketemu', kind: 'activity', pool: 'reunion' },
  { square: 49, icon: '💬', title: 'Kata pertama saat akhirnya bertemu?', kind: 'truth', pool: 'truth-future' },
  { square: 50, icon: '💑', title: 'FINISH · AKHIRNYA KETEMU!', kind: 'finish', pool: '' }
].map(story => EMPTY_STORY_SQUARES.has(story.square)
  ? Object.freeze({ square: story.square, icon: '', title: '', kind: 'empty', pool: '' })
  : Object.freeze(story)));

export const COUPLE_CHALLENGES = Object.freeze([
  // Truth — rindu, perasaan, dan keseharian
  { id: 'truth-rindu-1', kind: 'truth', pool: 'truth-rindu', category: 'TRUTH · Rindu', prompt: 'Kapan terakhir kali kamu benar-benar ingin memeluk pasanganmu?' },
  { id: 'truth-rindu-2', kind: 'truth', pool: 'truth-rindu', category: 'TRUTH · Rindu', prompt: 'Hal kecil apa dari pasangan yang paling kamu rindukan saat berjauhan?' },
  { id: 'truth-rindu-3', kind: 'truth', pool: 'truth-rindu', category: 'TRUTH · Rindu', prompt: 'Apa yang biasanya kamu lakukan ketika tiba-tiba kangen berat?' },
  { id: 'truth-rindu-4', kind: 'truth', pool: 'truth-rindu', category: 'TRUTH · Rindu', prompt: 'Pernah pura-pura baik-baik saja padahal sedang sangat merindukan pasangan?' },
  { id: 'truth-rindu-5', kind: 'truth', pool: 'truth-rindu', category: 'TRUTH · Rindu', prompt: 'Jam berapa biasanya kamu paling ingin menghubungi pasangan?' },
  { id: 'truth-feelings-1', kind: 'truth', pool: 'truth-feelings', category: 'TRUTH · Perasaan', prompt: 'Apa hal pertama yang membuatmu tertarik pada pasangan?' },
  { id: 'truth-feelings-2', kind: 'truth', pool: 'truth-feelings', category: 'TRUTH · Perasaan', prompt: 'Pernah cemburu tetapi memilih diam? Ceritakan dengan jujur.' },
  { id: 'truth-feelings-3', kind: 'truth', pool: 'truth-feelings', category: 'TRUTH · Perasaan', prompt: 'Kapan kamu merasa paling disayangi oleh pasangan?' },
  { id: 'truth-feelings-4', kind: 'truth', pool: 'truth-feelings', category: 'TRUTH · Perasaan', prompt: 'Hal apa yang kadang sulit kamu ungkapkan tetapi ingin pasangan pahami?' },
  { id: 'truth-feelings-5', kind: 'truth', pool: 'truth-feelings', category: 'TRUTH · Perasaan', prompt: 'Apa kebiasaan pasangan yang diam-diam selalu membuatmu tersenyum?' },
  { id: 'truth-daily-1', kind: 'truth', pool: 'truth-daily', category: 'TRUTH · Keseharian', prompt: 'Kebiasaan pasangan apa yang paling membuatmu gemas?' },
  { id: 'truth-daily-2', kind: 'truth', pool: 'truth-daily', category: 'TRUTH · Keseharian', prompt: 'Apa hal sederhana yang ingin lebih sering kalian lakukan bersama?' },
  { id: 'truth-daily-3', kind: 'truth', pool: 'truth-daily', category: 'TRUTH · Keseharian', prompt: 'Seberapa sering kamu memikirkan pasangan dalam satu hari? Ceritakan.' },
  { id: 'truth-daily-4', kind: 'truth', pool: 'truth-daily', category: 'TRUTH · Keseharian', prompt: 'Hal random apa yang paling sering mengingatkanmu kepada pasangan?' },
  { id: 'truth-communication-1', kind: 'truth', pool: 'truth-communication', category: 'TRUTH · Komunikasi', prompt: 'Apa ketakutan terbesarmu selama menjalani hubungan jarak jauh?' },
  { id: 'truth-communication-2', kind: 'truth', pool: 'truth-communication', category: 'TRUTH · Komunikasi', prompt: 'Saat sedang lelah, kamu lebih ingin didengar, ditemani, atau diberi solusi?' },
  { id: 'truth-communication-3', kind: 'truth', pool: 'truth-communication', category: 'TRUTH · Komunikasi', prompt: 'Apa yang paling sering membuat kalian salah paham saat chat?' },
  { id: 'truth-communication-4', kind: 'truth', pool: 'truth-communication', category: 'TRUTH · Komunikasi', prompt: 'Apa satu hal yang ingin kamu perbaiki dalam cara kalian berkomunikasi?' },
  { id: 'truth-memory-1', kind: 'truth', pool: 'truth-memory', category: 'TRUTH · Kenangan', prompt: 'Kenangan virtual date mana yang paling ingin kamu ulangi?' },
  { id: 'truth-memory-2', kind: 'truth', pool: 'truth-memory', category: 'TRUTH · Kenangan', prompt: 'Lagu apa yang paling menggambarkan perjalanan hubungan kalian?' },
  { id: 'truth-memory-3', kind: 'truth', pool: 'truth-memory', category: 'TRUTH · Kenangan', prompt: 'Apa percakapan pertama kalian yang masih kamu ingat sampai sekarang?' },
  { id: 'truth-future-1', kind: 'truth', pool: 'truth-future', category: 'TRUTH · Masa Depan', prompt: 'Apa hal pertama yang ingin kamu lakukan saat akhirnya bertemu?' },
  { id: 'truth-future-2', kind: 'truth', pool: 'truth-future', category: 'TRUTH · Masa Depan', prompt: 'Seperti apa kencan pertama ideal kalian setelah sekian lama berjauhan?' },
  { id: 'truth-future-3', kind: 'truth', pool: 'truth-future', category: 'TRUTH · Masa Depan', prompt: 'Tempat mana yang paling ingin kalian kunjungi bersama?' },
  { id: 'truth-commitment-1', kind: 'truth', pool: 'truth-commitment', category: 'TRUTH · Komitmen', prompt: 'Hal besar apa yang rela kamu usahakan demi masa depan bersama?' },
  { id: 'truth-commitment-2', kind: 'truth', pool: 'truth-commitment', category: 'TRUTH · Komitmen', prompt: 'Apa bentuk komitmen kecil yang ingin kalian jaga setiap hari?' },
  // Dare — aksi ringan, aman, dan bisa dilakukan jarak jauh
  { id: 'dare-camera-1', kind: 'dare', pool: 'dare-camera', category: 'DARE · Kamera', prompt: 'Buat pose hati paling lucu di depan kamera selama lima detik.' },
  { id: 'dare-camera-2', kind: 'dare', pool: 'dare-camera', category: 'DARE · Kamera', prompt: 'Tatap layar selama 15 detik sambil tersenyum tanpa mengalihkan pandangan.' },
  { id: 'dare-camera-3', kind: 'dare', pool: 'dare-camera', category: 'DARE · Kamera', prompt: 'Kirim selfie dengan ekspresi paling konyol yang bisa kamu buat.' },
  { id: 'dare-camera-4', kind: 'dare', pool: 'dare-camera', category: 'DARE · Kamera', prompt: 'Buat ekspresi seolah baru bertemu pasangan di bandara.' },
  { id: 'dare-voice-1', kind: 'dare', pool: 'dare-voice', category: 'DARE · Voice Note', prompt: 'Kirim voice note berisi “Aku sayang kamu” dengan nada paling manja.' },
  { id: 'dare-voice-2', kind: 'dare', pool: 'dare-voice', category: 'DARE · Voice Note', prompt: 'Nyanyikan satu baris lagu yang mengingatkanmu pada pasangan.' },
  { id: 'dare-voice-3', kind: 'dare', pool: 'dare-voice', category: 'DARE · Voice Note', prompt: 'Kirim voice note gombalan spontan selama 10 detik.' },
  { id: 'dare-sweet-1', kind: 'dare', pool: 'dare-sweet', category: 'DARE · Aksi Manis', prompt: 'Sebutkan tiga hal yang kamu sukai dari pasangan dalam 10 detik.' },
  { id: 'dare-sweet-2', kind: 'dare', pool: 'dare-sweet', category: 'DARE · Aksi Manis', prompt: 'Panggil pasangan dengan nama kesayangan dan berikan satu pujian.' },
  { id: 'dare-sweet-3', kind: 'dare', pool: 'dare-sweet', category: 'DARE · Aksi Manis', prompt: 'Kirim satu pesan singkat yang membuat pasangan merasa dihargai.' },
  { id: 'dare-profile-1', kind: 'dare', pool: 'dare-profile', category: 'DARE · Profil', prompt: 'Pilih foto atau ilustrasi yang mewakili kalian, lalu jadikan status bersama jika sama-sama nyaman.' },
  { id: 'dare-profile-2', kind: 'dare', pool: 'dare-profile', category: 'DARE · Profil', prompt: 'Buat nama panggilan couple untuk satu hari dan tunjukkan ke pasangan.' },
  { id: 'dare-room-1', kind: 'dare', pool: 'dare-room', category: 'DARE · Benda Kenangan', prompt: 'Tunjukkan satu benda di kamarmu yang paling mengingatkanmu pada pasangan.' },
  { id: 'dare-room-2', kind: 'dare', pool: 'dare-room', category: 'DARE · Benda Kenangan', prompt: 'Ambil benda terdekat yang ingin kamu bawa saat bertemu pasangan dan ceritakan alasannya.' },
  { id: 'dare-chat-1', kind: 'dare', pool: 'dare-chat', category: 'DARE · Chat', prompt: 'Bagikan screenshot chat paling romantis yang boleh dibagikan dan tidak berisi informasi pribadi.' },
  { id: 'dare-chat-2', kind: 'dare', pool: 'dare-chat', category: 'DARE · Chat', prompt: 'Kirim tiga emoji yang menggambarkan pasangan, lalu jelaskan pilihanmu.' },
  // Aktivitas LDR dan momen bersama
  { id: 'date-1', kind: 'activity', pool: 'date', category: 'MOMEN · Virtual Date', prompt: 'Pilih camilan masing-masing, lalu makan bersama lewat video call.' },
  { id: 'date-2', kind: 'activity', pool: 'date', category: 'MOMEN · Virtual Date', prompt: 'Tentukan satu film atau episode untuk ditonton bersama malam ini.' },
  { id: 'date-3', kind: 'activity', pool: 'date', category: 'MOMEN · Virtual Date', prompt: 'Rencanakan virtual dinner sederhana: menu, waktu, dan suasananya.' },
  { id: 'video-1', kind: 'activity', pool: 'video-call', category: 'MOMEN · Video Call', prompt: 'Lakukan video call singkat dan ceritakan tiga hal yang terjadi hari ini.' },
  { id: 'video-2', kind: 'activity', pool: 'video-call', category: 'MOMEN · Video Call', prompt: 'Perlihatkan sudut favorit di kamarmu dan ceritakan kenapa kamu menyukainya.' },
  { id: 'meme-1', kind: 'activity', pool: 'meme', category: 'MOMEN · Meme', prompt: 'Kirim meme yang paling menggambarkan hubungan kalian hari ini.' },
  { id: 'meme-2', kind: 'activity', pool: 'meme', category: 'MOMEN · Meme', prompt: 'Buat meme sederhana tentang kebiasaan unik pasangan.' },
  { id: 'ldr-1', kind: 'activity', pool: 'ldr', category: 'MOMEN · LDR', prompt: 'Buat satu rencana cadangan jika koneksi internet terputus saat kalian sedang rindu.' },
  { id: 'ldr-2', kind: 'activity', pool: 'ldr', category: 'MOMEN · LDR', prompt: 'Tentukan satu kode atau emoji untuk memberi tahu pasangan bahwa kamu sedang butuh ditemani.' },
  { id: 'surprise-1', kind: 'activity', pool: 'surprise', category: 'MOMEN · Kejutan', prompt: 'Rencanakan kejutan kecil yang bisa dikirimkan tanpa membocorkan detailnya.' },
  { id: 'surprise-2', kind: 'activity', pool: 'surprise', category: 'MOMEN · Kejutan', prompt: 'Pilih satu makanan atau minuman yang ingin kamu kirimkan kepada pasangan suatu hari nanti.' },
  { id: 'voice-note-1', kind: 'activity', pool: 'voice-note', category: 'MOMEN · Voice Note', prompt: 'Rekam voice note tentang satu momen menyenangkan hari ini.' },
  { id: 'voice-note-2', kind: 'activity', pool: 'voice-note', category: 'MOMEN · Voice Note', prompt: 'Kirim pesan suara singkat untuk menyemangati pasangan menjalani esok hari.' },
  { id: 'deep-talk-1', kind: 'activity', pool: 'deep-talk', category: 'MOMEN · Deep Talk', prompt: 'Bergantian ceritakan satu hal yang membuat kalian bersyukur minggu ini.' },
  { id: 'deep-talk-2', kind: 'activity', pool: 'deep-talk', category: 'MOMEN · Deep Talk', prompt: 'Tanyakan apa yang bisa kalian lakukan agar komunikasi terasa lebih nyaman.' },
  { id: 'travel-1', kind: 'activity', pool: 'travel', category: 'MOMEN · Perjalanan', prompt: 'Cek satu hal yang perlu disiapkan sebelum perjalanan bertemu.' },
  { id: 'travel-2', kind: 'activity', pool: 'travel', category: 'MOMEN · Perjalanan', prompt: 'Tentukan tempat pertama yang ingin kalian datangi saat bertemu.' },
  { id: 'travel-3', kind: 'activity', pool: 'travel', category: 'MOMEN · Perjalanan', prompt: 'Buat daftar tiga barang penting yang harus dibawa saat perjalanan.' },
  { id: 'couple-item-1', kind: 'activity', pool: 'couple-item', category: 'MOMEN · Couple Item', prompt: 'Pilih benda sederhana yang bisa menjadi simbol kebersamaan kalian.' },
  { id: 'couple-item-2', kind: 'activity', pool: 'couple-item', category: 'MOMEN · Couple Item', prompt: 'Cari ide barang couple yang ingin kalian gunakan saat akhirnya bertemu.' },
  { id: 'comfort-1', kind: 'activity', pool: 'comfort', category: 'MOMEN · Nyaman', prompt: 'Ceritakan rutinitas kecil yang membuatmu merasa dekat meski berjauhan.' },
  { id: 'countdown-1', kind: 'activity', pool: 'countdown', category: 'MOMEN · Hitung Mundur', prompt: 'Hitung bersama berapa hari lagi sampai rencana pertemuan berikutnya.' },
  { id: 'timezone-1', kind: 'activity', pool: 'timezone', category: 'MOMEN · Zona Waktu', prompt: 'Tentukan jam terbaik untuk quality time yang nyaman bagi kalian berdua.' },
  { id: 'rindu-activity-1', kind: 'activity', pool: 'rindu', category: 'MOMEN · Rindu', prompt: 'Tukar satu foto kegiatan hari ini agar pasangan ikut merasakan harimu.' },
  { id: 'future-activity-1', kind: 'activity', pool: 'future', category: 'MOMEN · Masa Depan', prompt: 'Pilih satu target kecil yang ingin kalian capai bersama bulan ini.' },
  { id: 'photo-1', kind: 'activity', pool: 'photo', category: 'MOMEN · Foto Bersama', prompt: 'Ambil screenshot video call dengan pose yang sama.' },
  { id: 'reunion-1', kind: 'activity', pool: 'reunion', category: 'MOMEN · Hari Pertemuan', prompt: 'Bayangkan momen di bandara atau stasiun: siapa yang akan lebih dulu melambaikan tangan?' },
  { id: 'music-1', kind: 'activity', pool: 'music', category: 'MOMEN · Musik', prompt: 'Kirim satu lagu yang ingin kalian dengarkan bersama saat bertemu.' },
  // Variasi tambahan agar tiap kunjungan ke petak cerita tidak terasa mengulang.
  { id: 'truth-commitment-3', kind: 'truth', pool: 'truth-commitment', category: 'TRUTH · Komitmen', prompt: 'Hal kecil apa yang ingin terus kalian jaga meski jarak sedang terasa berat?' },
  { id: 'truth-commitment-4', kind: 'truth', pool: 'truth-commitment', category: 'TRUTH · Komitmen', prompt: 'Apa arti saling hadir bagimu ketika kalian tidak bisa bertemu langsung?' },
  { id: 'dare-profile-3', kind: 'dare', pool: 'dare-profile', category: 'DARE · Profil', prompt: 'Buat satu caption couple yang menggambarkan hubungan kalian, lalu bacakan.' },
  { id: 'dare-profile-4', kind: 'dare', pool: 'dare-profile', category: 'DARE · Profil', prompt: 'Pilih emoji yang paling mewakili pasangan dan kirimkan dengan satu kalimat manis.' },
  { id: 'dare-room-3', kind: 'dare', pool: 'dare-room', category: 'DARE · Benda Kenangan', prompt: 'Tunjukkan benda yang ingin kamu bawa saat akhirnya bertemu, lalu ceritakan alasannya.' },
  { id: 'dare-room-4', kind: 'dare', pool: 'dare-room', category: 'DARE · Benda Kenangan', prompt: 'Ambil sesuatu berwarna favorit pasangan dan tunjukkan ke kamera.' },
  { id: 'dare-chat-3', kind: 'dare', pool: 'dare-chat', category: 'DARE · Chat', prompt: 'Kirim satu pesan singkat yang biasanya malu kamu ucapkan secara langsung.' },
  { id: 'dare-chat-4', kind: 'dare', pool: 'dare-chat', category: 'DARE · Chat', prompt: 'Buat pesan romantis maksimal tujuh kata dan kirim sekarang.' },
  { id: 'video-3', kind: 'activity', pool: 'video-call', category: 'MOMEN · Video Call', prompt: 'Bergantian tunjukkan pemandangan dari tempat kalian berada sekarang.' },
  { id: 'video-4', kind: 'activity', pool: 'video-call', category: 'MOMEN · Video Call', prompt: 'Lakukan hitung mundur bersama lalu buat pose yang sama di depan kamera.' },
  { id: 'meme-3', kind: 'activity', pool: 'meme', category: 'MOMEN · Meme', prompt: 'Pilih GIF yang paling menggambarkan reaksimu saat pasangan lama membalas chat.' },
  { id: 'meme-4', kind: 'activity', pool: 'meme', category: 'MOMEN · Meme', prompt: 'Kirim stiker yang paling cocok untuk suasana hubungan kalian hari ini.' },
  { id: 'ldr-3', kind: 'activity', pool: 'ldr', category: 'MOMEN · LDR', prompt: 'Buat satu kebiasaan kecil yang bisa kalian lakukan bersama setiap malam.' },
  { id: 'ldr-4', kind: 'activity', pool: 'ldr', category: 'MOMEN · LDR', prompt: 'Tentukan satu jadwal quality time minggu ini yang disepakati berdua.' },
  { id: 'surprise-3', kind: 'activity', pool: 'surprise', category: 'MOMEN · Kejutan', prompt: 'Rencanakan kejutan sederhana untuk pertemuan berikutnya tanpa perlu membeli apa pun.' },
  { id: 'surprise-4', kind: 'activity', pool: 'surprise', category: 'MOMEN · Kejutan', prompt: 'Buat daftar kecil berisi tiga hal yang ingin kalian lakukan ketika bertemu.' },
  { id: 'voice-note-3', kind: 'activity', pool: 'voice-note', category: 'MOMEN · Voice Note', prompt: 'Kirim voice note berisi ucapan semangat untuk aktivitas pasangan besok.' },
  { id: 'voice-note-4', kind: 'activity', pool: 'voice-note', category: 'MOMEN · Voice Note', prompt: 'Rekam suara mengucapkan tiga hal yang kamu syukuri dari hubungan kalian.' },
  { id: 'deep-talk-3', kind: 'activity', pool: 'deep-talk', category: 'MOMEN · Deep Talk', prompt: 'Bergantian ceritakan satu hal yang ingin pasangan pahami lebih baik tentang dirimu.' },
  { id: 'deep-talk-4', kind: 'activity', pool: 'deep-talk', category: 'MOMEN · Deep Talk', prompt: 'Tanyakan bentuk dukungan apa yang paling dibutuhkan pasangan minggu ini.' },
  { id: 'travel-4', kind: 'activity', pool: 'travel', category: 'MOMEN · Perjalanan', prompt: 'Tentukan siapa yang akan mengabari lebih dulu saat sudah tiba di lokasi pertemuan.' },
  { id: 'travel-5', kind: 'activity', pool: 'travel', category: 'MOMEN · Perjalanan', prompt: 'Sebutkan satu tempat sederhana yang ingin kalian kunjungi setelah bertemu.' },
  { id: 'couple-item-3', kind: 'activity', pool: 'couple-item', category: 'MOMEN · Couple Item', prompt: 'Tentukan warna atau simbol yang bisa menjadi ciri khas kalian berdua.' },
  { id: 'couple-item-4', kind: 'activity', pool: 'couple-item', category: 'MOMEN · Couple Item', prompt: 'Pilih benda kecil yang ingin kalian tukar sebagai kenang-kenangan saat bertemu.' },
  { id: 'comfort-2', kind: 'activity', pool: 'comfort', category: 'MOMEN · Nyaman', prompt: 'Minta pasangan menyebutkan satu hal yang bisa membuatnya merasa lebih tenang hari ini.' },
  { id: 'comfort-3', kind: 'activity', pool: 'comfort', category: 'MOMEN · Nyaman', prompt: 'Buat satu kalimat pengingat bahwa kalian sedang menjalani ini bersama.' },
  { id: 'countdown-2', kind: 'activity', pool: 'countdown', category: 'MOMEN · Hitung Mundur', prompt: 'Sebutkan tiga hal yang ingin kalian lakukan pada hari pertama bertemu.' },
  { id: 'countdown-3', kind: 'activity', pool: 'countdown', category: 'MOMEN · Hitung Mundur', prompt: 'Buat hitung mundur kecil menuju panggilan video atau pertemuan berikutnya.' },
  { id: 'timezone-2', kind: 'activity', pool: 'timezone', category: 'MOMEN · Zona Waktu', prompt: 'Cari satu waktu yang sama-sama nyaman untuk sarapan atau minum malam bersama.' },
  { id: 'timezone-3', kind: 'activity', pool: 'timezone', category: 'MOMEN · Zona Waktu', prompt: 'Ceritakan perbedaan suasana di tempat kalian saat ini.' },
  { id: 'rindu-2', kind: 'activity', pool: 'rindu', category: 'MOMEN · Rindu', prompt: 'Kirim foto kecil dari kegiatanmu hari ini dan ceritakan satu detailnya.' },
  { id: 'rindu-3', kind: 'activity', pool: 'rindu', category: 'MOMEN · Rindu', prompt: 'Sebutkan satu hal sederhana yang ingin kamu lakukan bersama sekarang.' },
  { id: 'future-2', kind: 'activity', pool: 'future', category: 'MOMEN · Masa Depan', prompt: 'Pilih satu rencana kecil yang ingin diwujudkan bersama dalam tiga bulan ke depan.' },
  { id: 'future-3', kind: 'activity', pool: 'future', category: 'MOMEN · Masa Depan', prompt: 'Ceritakan gambaran akhir pekan ideal kalian setelah tidak LDR lagi.' },
  { id: 'photo-2', kind: 'activity', pool: 'photo', category: 'MOMEN · Foto Bersama', prompt: 'Ambil tangkapan layar video call dengan pose hati yang sama.' },
  { id: 'photo-3', kind: 'activity', pool: 'photo', category: 'MOMEN · Foto Bersama', prompt: 'Pilih satu foto lama yang membuat kalian tersenyum, lalu ceritakan kisahnya.' },
  { id: 'reunion-2', kind: 'activity', pool: 'reunion', category: 'MOMEN · Hari Pertemuan', prompt: 'Latih sapaan pertama yang ingin kamu ucapkan ketika bertemu nanti.' },
  { id: 'reunion-3', kind: 'activity', pool: 'reunion', category: 'MOMEN · Hari Pertemuan', prompt: 'Bayangkan tempat pertemuan kalian. Siapa yang akan lebih dulu berlari atau melambaikan tangan?' },
  { id: 'music-2', kind: 'activity', pool: 'music', category: 'MOMEN · Musik', prompt: 'Pilih lagu yang cocok menjadi soundtrack perjalanan LDR kalian.' },
  { id: 'music-3', kind: 'activity', pool: 'music', category: 'MOMEN · Musik', prompt: 'Pilih satu lagu yang cocok diputar saat kalian akhirnya bertemu.' },
  { id: 'communication-1', kind: 'activity', pool: 'communication', category: 'MOMEN · Komunikasi', prompt: 'Sepakati cara sederhana untuk memberi kabar saat salah satu sedang sangat sibuk.' },
  { id: 'communication-2', kind: 'activity', pool: 'communication', category: 'MOMEN · Komunikasi', prompt: 'Buat satu kalimat aman untuk meminta jeda ketika obrolan mulai memanas.' },
  { id: 'communication-3', kind: 'activity', pool: 'communication', category: 'MOMEN · Komunikasi', prompt: 'Bergantian sampaikan satu hal yang membuat kalian merasa didengarkan.' }
]);

export function getSquareStory(square) {
  const safeSquare = Math.min(SNAKES_LADDERS_BOARD_SIZE, Math.max(1, Math.floor(Number(square) || 1)));
  return SQUARE_STORIES[safeSquare - 1];
}

function randomIndex(random, length) {
  const value = Math.max(0, Math.min(0.999999999, Number(random()) || 0));
  return Math.floor(value * length);
}

export function selectCoupleChallenge(previousId = '', random = Math.random) {
  const previous = String(previousId || '');
  const available = COUPLE_CHALLENGES.filter(challenge => challenge.id !== previous);
  const pool = available.length ? available : COUPLE_CHALLENGES;
  return pool[randomIndex(random, pool.length)];
}

export function selectSquareChallenge(square, previousId = '', random = Math.random) {
  const story = getSquareStory(square);
  if (!story || !story.pool) return null;
  const themed = COUPLE_CHALLENGES.filter(challenge => challenge.pool === story.pool);
  const compatible = themed.length ? themed : COUPLE_CHALLENGES.filter(challenge => challenge.kind === story.kind);
  const available = compatible.filter(challenge => challenge.id !== String(previousId || ''));
  const pool = available.length ? available : compatible;
  if (!pool.length) return null;
  const selected = pool[randomIndex(random, pool.length)];
  return { ...selected, square: story.square, tileTitle: story.title, tileIcon: story.icon, tileKind: story.kind };
}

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

export function buildSnakesLaddersBoardCells(columns = SNAKES_LADDERS_COLUMNS, rows = SNAKES_LADDERS_ROWS) {
  const safeColumns = Math.max(1, Math.floor(Number(columns) || SNAKES_LADDERS_COLUMNS));
  const safeRows = Math.max(1, Math.floor(Number(rows) || SNAKES_LADDERS_ROWS));
  if (safeColumns * safeRows !== SNAKES_LADDERS_BOARD_SIZE) {
    throw new RangeError('Ukuran papan harus berjumlah tepat 50 kotak.');
  }
  const cells = [];
  for (let row = 0; row < safeRows; row += 1) {
    const rowFromBottom = safeRows - 1 - row;
    const first = rowFromBottom * safeColumns + 1;
    for (let col = 0; col < safeColumns; col += 1) {
      const square = first + (rowFromBottom % 2 === 0 ? col : safeColumns - 1 - col);
      cells.push({ square, row, col });
    }
  }
  return cells;
}

export function buildSnakesLaddersRouteSvg(board = CLASSIC_BOARD, columns = SNAKES_LADDERS_COLUMNS, rows = SNAKES_LADDERS_ROWS) {
  const safeColumns = Math.max(1, Math.floor(Number(columns) || SNAKES_LADDERS_COLUMNS));
  const safeRows = Math.max(1, Math.floor(Number(rows) || SNAKES_LADDERS_ROWS));
  if (safeColumns * safeRows !== SNAKES_LADDERS_BOARD_SIZE) {
    throw new RangeError('Ukuran rute harus berjumlah tepat 50 kotak.');
  }
  const positions = new Map(buildSnakesLaddersBoardCells(safeColumns, safeRows).map(cell => [
    cell.square,
    { x: (cell.col + 0.5) * 100, y: (cell.row + 0.5) * 100 }
  ]));
  const n = value => Number(value.toFixed(2));
  const ladderMarkup = (board?.ladders || []).map(item => {
    const start = positions.get(Number(item.from));
    const end = positions.get(Number(item.to));
    if (!start || !end) return '';
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = (-dy / length) * 8.5;
    const ny = (dx / length) * 8.5;
    const a = { x: start.x + nx, y: start.y + ny };
    const b = { x: end.x + nx, y: end.y + ny };
    const c = { x: start.x - nx, y: start.y - ny };
    const d = { x: end.x - nx, y: end.y - ny };
    const railA = `M ${n(a.x)} ${n(a.y)} L ${n(b.x)} ${n(b.y)}`;
    const railB = `M ${n(c.x)} ${n(c.y)} L ${n(d.x)} ${n(d.y)}`;
    const rungs = [0.2, 0.4, 0.6, 0.8].map(t => {
      const x1 = a.x + (b.x - a.x) * t;
      const y1 = a.y + (b.y - a.y) * t;
      const x2 = c.x + (d.x - c.x) * t;
      const y2 = c.y + (d.y - c.y) * t;
      return `<path class="sl-ladder-rung" d="M ${n(x1)} ${n(y1)} L ${n(x2)} ${n(y2)}"/>`;
    }).join('');
    return `<g class="sl-route-drawing is-ladder" data-route="ladder-${Number(item.from)}-${Number(item.to)}" aria-hidden="true"><path class="sl-ladder-shadow" d="${railA} ${railB}"/><path class="sl-ladder-rail" d="${railA}"/><path class="sl-ladder-rail" d="${railB}"/>${rungs}</g>`;
  }).join('');
  const snakeMarkup = (board?.snakes || []).map(item => {
    const start = positions.get(Number(item.from));
    const end = positions.get(Number(item.to));
    if (!start || !end) return '';
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const side = hashBoardSeed(`ldr-snake:${item.from}:${item.to}`) % 2 ? 1 : -1;
    const bend = Math.min(33, Math.max(14, length * 0.2)) * side;
    const cp1 = { x: start.x + dx * 0.28 + nx * bend, y: start.y + dy * 0.28 + ny * bend };
    const cp2 = { x: start.x + dx * 0.72 - nx * bend, y: start.y + dy * 0.72 - ny * bend };
    const path = `M ${n(start.x)} ${n(start.y)} C ${n(cp1.x)} ${n(cp1.y)}, ${n(cp2.x)} ${n(cp2.y)}, ${n(end.x)} ${n(end.y)}`;
    return `<g class="sl-route-drawing is-snake" data-route="snake-${Number(item.from)}-${Number(item.to)}" aria-hidden="true"><path class="sl-snake-shadow" d="${path}"/><path class="sl-snake-body" d="${path}"/><path class="sl-snake-highlight" d="${path}"/><circle class="sl-snake-head" cx="${n(start.x)}" cy="${n(start.y)}" r="7"/><circle class="sl-snake-eye" cx="${n(start.x - 2.2)}" cy="${n(start.y - 1.7)}" r="1.05"/><circle class="sl-snake-eye" cx="${n(start.x + 2.2)}" cy="${n(start.y - 1.7)}" r="1.05"/><path class="sl-snake-tail" d="M ${n(end.x - 3)} ${n(end.y)} q 3 -3 6 0"/></g>`;
  }).join('');
  return `<svg class="sl-board-routes" viewBox="0 0 ${safeColumns * 100} ${safeRows * 100}" preserveAspectRatio="none" aria-hidden="true"><g class="sl-route-ladders">${ladderMarkup}</g><g class="sl-route-snakes">${snakeMarkup}</g></svg>`;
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

export function hashBoardSeed(value) {
  const text = String(value ?? 'snakes-ladders');
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}
