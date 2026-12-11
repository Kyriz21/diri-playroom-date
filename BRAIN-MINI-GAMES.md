# LDR Mini Games — v0.52.7

Katalog memuat sepuluh game aktif. Game multiplayer menggunakan room dua perangkat dan lobby bersama: Host membuat room, Guest bergabung, keduanya melihat nama/presence dan menekan Ready, lalu Host memulai setelah keduanya online. Beberapa game juga menyediakan latihan lokal terpisah.

## Lobby dan rekap
- Love Match, Color Match, dan IQ Duel menunggu dua perangkat hadir dan siap sebelum game dimulai.
- Tidak ada reveal per soal atau slide hasil. Setiap permainan menampilkan satu kartu/halaman rekap akhir.
- Jawaban tetap privat sampai fase hasil yang sesuai; Firebase Rules membatasi akses silang berdasarkan gameId, sessionId, membership, dan phase.

## Love Match
- Bank berisi **240 pertanyaan unik**, 60 untuk masing-masing dimensi I/E, S/N, T/F, dan J/P.
- Tiga mode memilih 16, 32, atau 80 pertanyaan secara seimbang (masing-masing 4, 8, atau 20 per dimensi).
- Kedua pemain menjawab secara privat. Hasil hanya dibuka setelah keduanya selesai.
- Rekap menampilkan skor kesamaan, kode dan nama tipe, penjelasan kecenderungan, kekuatan, gaya komunikasi, pola hubungan, area pertumbuhan, serta pilihan jawaban masing-masing pasangan untuk setiap pertanyaan.
- Laporan hasil menggunakan tampilan visual siap-cetak A4 dan dapat disimpan sebagai PDF melalui dialog cetak browser.
- Mode satu perangkat menggunakan alur bergantian dengan layar serah-terima yang menyembunyikan jawaban pemain pertama.
- Interpretasi 16 tipe adalah refleksi ringan untuk percakapan, bukan diagnosis psikologis atau penilaian ilmiah kepribadian.

## Color Match
- Color Match multiplayer hanya menyediakan mode **Versus**. Kedua pemain melihat target RGB yang sama lalu menyusun kembali warna secara mandiri menggunakan slider RGB.
- Lima ronde. Target RGB baru dibuat secara acak untuk setiap ronde; generator menghindari target yang terlalu mirip dalam satu sesi.
- Kesulitan mengatur durasi preview: Santai 5,2 detik, Sedang 3,6 detik, Sulit 2,3 detik.
- Alur mulai remote memeriksa fase setup, konfigurasi terbaru, dan keberadaan dua pemain sebelum host memulai ronde pertama.
- Hasil lima ronde digabung dalam satu rekap dengan akurasi rata-rata dan kartu perbandingan target/tebakan.
- Latihan mandiri tetap tersedia sebagai fitur terpisah dan bukan mode multiplayer.
- Room lama yang sudah menjalankan Duet dapat menyelesaikan sesi yang sedang berlangsung; sesi baru dan room setup lama otomatis menggunakan Versus.

## IQ Duel
- Bank berisi **100 soal orisinal**, seimbang pada lima kategori: pola/matriks, deret, logika, hitung cepat, dan analogi.
- Sesi memilih 12 atau 20 soal secara acak namun seimbang antarkategori; kedua perangkat menerima susunan soal yang sama.
- Setiap soal memiliki empat opsi, batas waktu 30 detik, jawaban benar, dan penjelasan.
- Jawaban pemain disimpan privat. Kunci jawaban dan pembahasan baru dipublikasikan setelah seluruh ronde selesai.
- Rekap menampilkan skor pemain, persentase benar, ringkasan tiap kategori, jawaban kedua pemain, kunci, serta ulasan seluruh soal.
- Mode satu perangkat tersedia untuk latihan solo 12 atau 20 soal.
- Skor IQ bersifat hiburan dan tidak setara dengan tes IQ terstandar/klinis.

## One Tap v0.51.9
- One Tap adalah satu tantangan terbang selama 60 detik.
- Player 1 dan Player 2 memiliki koordinat X yang sama di tengah arena dan memakai satu urutan pipa deterministik yang sama; karakter digambar sedikit berdampingan agar tidak saling menutupi.
- Setiap pemain memiliki gravitasi, posisi vertikal, tiga nyawa, dan skor sendiri. Setiap pipa yang berhasil dilewati memberi 10 poin.
- Tap/klik arena atau tombol TAP untuk mengepak; desktop mendukung Spasi, panah atas, atau W.
- Hasil membandingkan skor/gerbang kedua pemain. Rekap satu kartu muncul saat timer selesai atau kedua pemain kehabisan nyawa.
- One Tap memakai lifecycle room bersama dan menampilkan hasil sebelum kembali ke lobby.
- Foto avatar dikompres menjadi JPEG 128×128 dengan batas 22 KB; avatar emoji juga tersedia.

## Ular Tangga v0.52.7
- Game dua pemain pada papan zig-zag 10×5 (50 kotak), dengan posisi awal Player 1 dan Player 2 di kotak 1.
- Mode Klasik memakai 6 tangga dan 6 ular dengan susunan tetap. Mode Variatif membuat 6 tangga dan 6 ular deterministik dari session ID agar kedua perangkat menampilkan papan identik.
- Dadu 1–6. Lemparan 6 memberi giliran tambahan setelah tantangan pendaratan selesai.
- Jika hasil dadu melewati kotak 50, bidak memantul kembali sesuai kelebihan langkah; kemenangan hanya jika mendarat tepat di 50.
- Setiap pendaratan non-final memunculkan tantangan pasangan acak dari 40 prompt dalam beberapa kategori. Pemain yang mendapat tantangan menyelesaikannya dan pasangan mengonfirmasi.
- Kedua perangkat melihat animasi kocokan dadu yang sama berdasarkan request ID dan waktu server.
- Host memproses permintaan dadu secara otoritatif; Firebase Rules membatasi pembuatan animasi oleh Host dan konfirmasi tantangan berdasarkan UID pemain.
- Firebase Rules berubah untuk papan 50 kotak, fase tantangan, animasi dadu, dan konfirmasi per pemain. Publish Rules v0.52.7 sebelum deployment.

## Privasi dan Firebase

Jawaban Love Match dan IQ Duel disimpan per UID pada `privateRooms`. Tebakan Color Match juga disimpan privat; target disimpan pada jalur privat host, dengan aturan tampilan sesuai mode dan fase. Firebase Rules memerlukan keanggotaan room, sessionId aktif, status online saat mulai, dan fase hasil untuk membuka data privat.

**Deployment:** publikasikan ulang seluruh `firebase-database.rules.json` dari build v0.52.6. Jangan mengganti aturan dengan public read/write. Uji dengan dua UID/perangkat nyata setelah Publish.

## Elemental Duo

Elemental Duo tidak tampil di menu utama. Source dan dokumentasi terdahulu tetap disimpan sebagai arsip.
