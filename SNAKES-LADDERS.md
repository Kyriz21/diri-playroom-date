# Ular Tangga LDR — v0.52.14

## Konsep dan identitas visual
Ular Tangga Cinta kini memakai konsep **Ular Tangga LDR — Edisi Truth or Dare · 50 Langkah Menuju Temu**. Arah visual mengikuti referensi scrapbook/ilustrasi yang diberikan: header memperlihatkan pasangan menjalani video call dari kamar masing-masing dan akhirnya bertemu di bandara; papan memakai warna kertas hangat, aksen floral, ikon aktivitas, serta penanda Truth, Dare, dan momen LDR.

- Asset header: `assets/ldr-date-night-header.webp` (832 × 181 px), hasil crop dari referensi pengguna.
- Desktop: papan 10 kolom × 5 baris dengan ruang vertikal lebih besar agar judul momen terbaca.
- HP portrait: papan 5 kolom × 10 baris dengan rasio portrait sekitar 0,4:1; papan memang digulir secara vertikal pada layar pendek.
- Papan tetap zig-zag dari kotak 1 sampai 50.
- Empat belas petak jeda tidak memuat judul, ikon cerita, kategori, atau tantangan.
- Jalur tidak digambar sebagai garis panjang di atas petak. Setiap petak asal menampilkan badge ular/tangga beserta arah tujuan, sementara panel rute di bawah papan mencantumkan keenam pasangan tangga dan keenam pasangan ular. Cara ini menjaga hubungan rute tetap terbaca tanpa menimpa konten petak.
- Kotak 1 bertema **Start / Mulai — Jadian LDR**; kotak 50 bertema **Finish — Akhirnya Ketemu!**.

## Isi 50 kotak
Sebagian besar kotak memiliki ikon, judul momen, dan kategori. Empat belas kotak sengaja menjadi petak jeda tanpa cerita/tantangan: 6, 8, 13, 18, 20, 24, 26, 29, 32, 36, 41, 43, 46, dan 49. Jika mendarat di petak jeda, permainan langsung melanjutkan giliran sesuai aturan dadu (termasuk bonus angka 6), tanpa masuk ke fase tantangan. Bank tantangan pada petak berisi cerita dipilih sesuai tema/pool kotak yang didatangi.

| Kotak | Momen pada papan | Jenis |
|---:|---|---|
| 1 | Start / Mulai — Jadian LDR | Mulai |
| 2 | Makan Online Bareng | Momen |
| 3 | Kapan saat paling kangen? | Truth |
| 4 | Video Call Sampai Ketiduran | Momen |
| 5 | Kirim selfie muka paling konyol! | Dare |
| 6 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 7 | Apa hal pertama yang bikin jatuh cinta? | Truth |
| 8 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 9 | Kirim Paket Surprise! | Momen |
| 10 | Nyanyikan lagu kesukaannya via VC! | Dare |
| 11 | Kirim Voice Note | Momen |
| 12 | Kebiasaan dia yang paling bikin gemas? | Truth |
| 13 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 14 | Salah Paham & Overthinking | Momen |
| 15 | Pesan Tiket Ketemu! | Momen |
| 16 | Kirim VN gombalan 10 detik! | Dare |
| 17 | Beli Barang Couple | Momen |
| 18 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 19 | Tidur Peluk HP | Momen |
| 20 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 21 | Countdown Hari H | Momen |
| 22 | Virtual Date Nonton Bareng | Momen |
| 23 | Pernah cemburu diam-diam? Ceritakan! | Truth |
| 24 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 25 | Beda Timezone | Momen |
| 26 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 27 | Kangen Berat Tengah Malam | Momen |
| 28 | Apa ketakutan terbesarmu saat LDR? | Truth |
| 29 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 30 | Tunjukkan barang yang mengingatkanmu padanya! | Dare |
| 31 | Terakhir kali menangis karena rindu? | Truth |
| 32 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 33 | Tatap layar 15 detik sambil senyum! | Dare |
| 34 | Curhat Hari Ini | Momen |
| 35 | Impian kencan pertama saat bertemu? | Truth |
| 36 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 37 | Tiket Delay / Reschedule | Momen |
| 38 | Bikin pose hati paling imut di kamera! | Dare |
| 39 | Hari H Ketemuan di Airport! | Momen |
| 40 | Hal tergila apa yang rela kamu lakukan? | Truth |
| 41 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 42 | Spill chat paling romantis lewat screenshot! | Dare |
| 43 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 44 | Lagu apa yang menggambarkan hubungan kita? | Truth |
| 45 | Kirim Playlist Lagu | Momen |
| 46 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 47 | Cek ulang rencana perjalanan | Momen |
| 48 | Deg-degan Mau Ketemu | Momen |
| 49 | Petak jeda — tanpa cerita/tantangan | Jeda |
| 50 | Finish — Akhirnya Ketemu! | Finish |

## Bank tantangan
- **113 prompt unik** dengan ID dan teks yang tidak duplikat.
- Jenis prompt: Truth, Dare, dan Momen/aktivitas.
- Kategori mencakup rindu, perasaan, keseharian, komunikasi, kenangan, masa depan, komitmen, kamera, voice note, kejutan, perjalanan, barang couple, countdown, timezone, foto bersama, reuni, dan musik.
- Setiap kotak mengarah ke pool tantangan yang sesuai dengan isi kotak. Contoh: kotak bertema voice note memilih prompt dari pool voice note; kotak bertema perjalanan memilih prompt dari pool travel.
- Prompt dipilih acak dan tidak mengulang ID tantangan terakhir selama masih tersedia alternatif.
- Tantangan dipicu berdasarkan kotak tempat dadu mendarat (`landedOn`), sehingga cerita/tantangan merepresentasikan kotak yang benar-benar disinggahi sebelum efek ular atau tangga diterapkan.
- Tantangan ditampilkan kepada kedua pemain. Pemain yang mendapat giliran menyelesaikan atau menolak; pasangan memberikan konfirmasi.
- Kedua konfirmasi diperlukan untuk membuka giliran selanjutnya. Penolakan/kegagalan mengikuti penalti mundur dua kotak yang sudah menjadi aturan game.

## Mode papan
- **Klasik:** enam tangga dan enam ular dengan konfigurasi tetap.
- **Variatif:** enam tangga dan enam ular dibuat deterministik dari session seed; Host dan Guest mendapat papan yang sama.
- Host memilih mode melalui kartu pilihan di lobby. Host masih dapat mengganti mode sebelum permainan aktif, termasuk setelah salah satu pemain menekan Ready; perubahan mode mereset Ready kedua pemain. Guest melihat mode aktif secara read-only.

## Aturan gerakan
- Posisi awal kedua pemain adalah kotak 1.
- Dadu menghasilkan angka 1–6.
- Lemparan 6 memberi giliran tambahan setelah tantangan pendaratan diselesaikan.
- Jika posisi + angka dadu melebihi 50, bidak bergerak sampai 50 lalu memantul kembali sebanyak jumlah langkah berlebih. Contoh: dari kotak 48 dengan dadu 5, bidak berakhir di kotak 47.
- Pemain harus mendarat tepat di kotak 50 untuk menang.
- Jika berhenti di pangkal tangga, bidak naik; jika berhenti di kepala ular, bidak turun.

## Dadu bersama dan multiplayer
- Host membuat satu catatan `diceAnimation` untuk permintaan dadu yang sah.
- Host dan Guest membaca request ID serta waktu mulai server yang sama dan menampilkan animasi deterministik yang sama.
- Hasil final diproses oleh Host setelah animasi selesai.
- Kedua pemain hanya dapat membuat satu `rollRequest` ketika giliran mereka.
- Metadata `snakeLadders/meta` hanya dapat ditulis Host; request dadu terikat pada UID sesuai role, session aktif, fase `playing`, dan `currentTurn`.
- `challengeAcks/{host|guest}` mencakup `challengeId`, `outcome`, dan `acknowledgedAt`; Rules membatasi `done`/`declined` pada pemain yang mendapat tantangan dan `confirmed` pada pasangannya.
- Timestamp penting memakai Firebase `serverTimestamp()`.

## Struktur data
`roomGames/{roomCode}/{sessionId}/snakeLadders/`
- `meta`: fase, mode, seed papan, posisi, giliran, jumlah giliran, pemenang, lemparan terakhir, tantangan aktif, waktu, dan riwayat.
- `rollRequests/host` dan `rollRequests/guest`: permintaan lemparan per pemain.
- `diceAnimation`: request ID, role, dan waktu mulai untuk animasi dadu bersama.
- `challengeAcks/host` dan `challengeAcks/guest`: konfirmasi tantangan dari masing-masing pemain.

## Kembali ke lobby
Setelah hasil tampil, tombol Kembali ke lobi memakai lifecycle post-game room. Host dapat memulai rematch setelah kedua pemain siap; Guest dapat keluar room; Host dapat membubarkan room.

## Firebase Rules dan deployment
Rilis v0.52.10 memperbarui validasi `challengeAcks` agar menyimpan `outcome` dan memverifikasi bahwa `done`/`declined` berasal dari pemain yang mendapat tantangan, sedangkan `confirmed` berasal dari pasangannya. Karena itu, Firebase Rules perlu diperbarui untuk baseline v0.52.9.

**Penting:** rilis ini dibangun dari baseline v0.52.9 dan belum menggabungkan penuh hardening role-scoped Fase 2 v0.53.0. Jika Rules v0.53.0 sudah aktif di project produksi, jangan menimpanya dengan Rules v0.52.10; gabungkan hanya validasi `snakeLadders/challengeAcks` yang baru ke Rules yang sedang aktif.

## v0.52.11 — Papan lebih lapang dan petak jeda
- Menambahkan 14 petak jeda tanpa teks cerita maupun tantangan. Pendaratan di petak jeda tidak mengunci permainan pada fase tantangan.
- Menghilangkan overlay jalur SVG yang melintang di atas papan; badge tujuan pada petak asal dan legenda tetap memberi petunjuk ular/tangga.
- Mempertahankan papan desktop 10×5 dan papan mobile 5×10 dengan rasio portrait serta safe-area spacing di bawah agar kartu misi/kontrol/footer dapat digulir.
- Firebase Rules tidak berubah dari baseline v0.52.10. Tidak perlu Publish ulang Rules untuk perubahan ini.
- `npm test`: 349/349 lulus; seluruh file JavaScript lolos `node --check`.

## Batasan verifikasi
Automated test dan pemeriksaan sintaks lokal telah lulus. Firebase Emulator, deployment ke project produksi, serta pengujian visual pada beragam perangkat fisik belum dilakukan. JSON Rules yang valid dan test statis tidak menggantikan pengujian authorization runtime.


## v0.52.11 — papan lebih lapang
- 14 petak jeda tampil hanya dengan nomor dan dekorasi lembut; tidak memunculkan tantangan.
- Jika bidak mendarat di petak jeda, giliran langsung berpindah sesuai aturan dadu (termasuk bonus enam) tanpa mengunci fase challenge.
- Garis SVG ular/tangga yang melintang di atas papan disembunyikan; badge tujuan pada petak asal dan legenda tetap tersedia.
- Area bawah mobile diberi safe spacing agar kartu tantangan, kontrol, dan footer tidak tertutup navigasi sistem.

## v0.52.13 — rute jelas tanpa tumpang tindih
- Garis SVG lintas-petak tidak lagi dirender karena menimpa judul dan ilustrasi.
- Petak asal menampilkan badge ikon serta arah tujuan; panel bawah papan menampilkan seluruh pasangan jalur tangga dan ular.
- Judul petak tidak memakai ellipsis atau batas tiga baris; kata dibungkus secara normal.
- Layout 10×5 desktop dan 5×10 HP, isi petak, serta mekanik permainan tetap.


## v0.52.14 — pion karakter/foto dan gerakan yang terasa
- Token angka diganti avatar bulat; tersedia 12 karakter bawaan dan unggah foto/selfie.
- Pemain mengubah avatar sendiri melalui tombol UBAH di kartu pemain. Avatar pasangan hanya ditampilkan dan diperbarui melalui listener Firebase.
- Foto dipotong persegi 128×128 dan dikompres menjadi JPEG; payload maksimal 22.000 karakter.
- Pion bergerak sebagai avatar overlay dari pusat petak ke pusat petak: 480 ms untuk langkah normal dan 980 ms untuk transisi ular/tangga. Jadwal animasi menggunakan timestamp server hasil lemparan agar Host dan Guest memakai acuan waktu yang sama. Posisi pada kartu pemain mengikuti posisi animasi.
- Firebase Rules baru: node sibling `roomGames/$roomCode/$sessionId/snakeLaddersAvatars`; baca hanya untuk anggota room pada sesi aktif Ular Tangga, tulis hanya untuk UID pemilik role, dan validasi allowlist karakter/data URL.
- Saat deployment, merge node Rules ini ke Rules aktif apabila project telah memakai hardening yang lebih baru. Jangan mengganti Rules produksi secara keseluruhan dengan salinan Rules lama.
