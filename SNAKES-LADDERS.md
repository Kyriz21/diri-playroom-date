# Ular Tangga Cinta — v0.52.8

## Ringkasan
Ular Tangga adalah game dua pemain pada papan zig-zag 10×5 berisi 50 kotak. Player 1 (Host) dan Player 2 (Guest) bergiliran melempar dadu, bergerak mengikuti angka dadu, naik melalui tangga, dan turun melalui ular. Pemain pertama yang mendarat tepat di kotak 50 menang.

## Mode papan
- **Klasik:** enam tangga dan enam ular dengan konfigurasi tetap yang sama untuk semua room.
- **Variatif:** enam tangga dan enam ular yang dibuat dari seed session. Host dan Guest menghitung papan yang sama dari session ID, sehingga konfigurasi tidak perlu dikirim sebagai data terpisah.

## Aturan gerakan
- Posisi awal kedua pemain adalah kotak 1.
- Dadu menghasilkan angka 1–6.
- Lemparan 6 memberi giliran tambahan setelah tantangan pendaratan diselesaikan.
- Jika posisi + angka dadu melebihi 50, bidak bergerak sampai 50 lalu memantul kembali sebanyak jumlah langkah yang berlebih. Contoh: dari kotak 48 dengan dadu 5, bidak melewati 50 dan berakhir di 47.
- Pemain harus mendarat tepat di kotak 50 untuk menang.
- Jika berhenti di pangkal tangga, bidak naik ke ujung tangga. Jika berhenti di kepala ular, bidak turun ke ujung ular.

## Tantangan pasangan
- Setiap lemparan yang tidak langsung mengakhiri permainan memunculkan satu tantangan acak pada kotak akhir setelah efek ular/tangga diterapkan.
- Bank tantangan berisi 40 prompt dalam kategori Romantis, Kenangan, Saling Mengenal, Aksi Manis, Seru & Lucu, Masa Depan, Apresiasi, Komunikasi, dan Spontan.
- Tantangan diberikan kepada pemain yang sedang mendapat giliran. Pasangannya dapat melihat prompt yang sama.
- Pemain yang mendapat tantangan menekan **Tantangan selesai**. Pasangannya kemudian menekan **Konfirmasi pasangan**.
- Kedua konfirmasi diperlukan sebelum giliran berikutnya dibuka. Tantangan terakhir tidak muncul jika pemain sudah memenangkan pertandingan.
- Tantangan yang baru saja muncul tidak dipilih kembali pada pendaratan berikutnya bila masih ada alternatif.

## Animasi dadu bersama
- Host membuat satu catatan `diceAnimation` untuk setiap permintaan dadu yang sah.
- Host dan Guest membaca request ID serta waktu mulai server yang sama.
- Kedua perangkat menampilkan urutan muka dadu deterministik berdasarkan request ID dan jam server; hasil final baru ditulis Host setelah animasi selesai.
- Host memproses permintaan dadu dan menghapus animasi serta request setelah metadata gerakan tersimpan.

## Multiplayer dan otoritas
- Host menginisialisasi metadata papan setelah jam Firebase tersinkronisasi.
- Kedua pemain hanya dapat membuat satu `rollRequest` ketika giliran mereka.
- Host memproses request, menghasilkan dadu menggunakan `crypto.getRandomValues()` bila tersedia, menghitung gerakan, memilih tantangan, dan menulis metadata hasil.
- Metadata `snakeLadders/meta` hanya dapat ditulis Host.
- Request dadu terikat pada UID sesuai role, session aktif, fase `playing`, dan `currentTurn`.
- `diceAnimation` hanya dapat dibuat Host dengan request aktif yang cocok; Host juga dapat menghapusnya.
- `challengeAcks/{host|guest}` hanya dapat dibuat UID pemilik role untuk tantangan aktif. Host dapat menghapus ack setelah transisi fase.
- Timestamp penting memakai Firebase `serverTimestamp()`.

## Struktur data
`roomGames/{roomCode}/{sessionId}/snakeLadders/`
- `meta`: fase, mode, seed papan, posisi, giliran, jumlah giliran, pemenang, lemparan terakhir, tantangan aktif, waktu, dan riwayat.
- `rollRequests/host` dan `rollRequests/guest`: permintaan lemparan per pemain.
- `diceAnimation`: request ID, role, dan waktu mulai untuk animasi dadu bersama.
- `challengeAcks/host` dan `challengeAcks/guest`: konfirmasi tantangan dari masing-masing pemain.

## Kembali ke lobby
Setelah hasil tampil, tombol Kembali ke lobi memakai lifecycle post-game room yang sama dengan game lain. Host dapat memulai rematch setelah kedua pemain siap; Guest dapat keluar room; Host dapat membubarkan room.

## Firebase Rules
Rilis v0.52.7 memperbarui validasi `snakeLadders/meta` untuk papan 50 kotak dan fase `challenge`, serta menambahkan Rules untuk `diceAnimation` dan `challengeAcks`. Publikasikan seluruh `firebase-database.rules.json` v0.52.7 sebelum menguji game. Jangan hanya menambahkan potongan Rules.

## Batasan verifikasi
Automated test, stress test generator papan pada 10.000 seed, serta pemeriksaan sintaks lokal telah lulus. Firebase Emulator dan dua perangkat fisik belum diuji; Rules perlu diverifikasi di Firebase Emulator sebelum dianggap tervalidasi runtime.


## Tema Date Night — v0.52.8
- Nama tampilan game menjadi **Ular Tangga Cinta** dengan identitas visual Date Night Edition. Game ID internal `snakesladders` tidak berubah.
- Palet utama memakai blush pink, rose, lavender, cream, dan aksen gold.
- Papan memakai ubin bernuansa pastel; kotak 1 ditandai amplop awal kisah dan kotak 50 ditandai simbol dua hati. Beberapa kotak menampilkan ornamen hati tipis.
- Tangga divisualkan dengan aksen emas sebagai **tangga kenangan**, sedangkan ular memakai warna rose sebagai **ular drama**. Posisi dan fungsi logika ular/tangga tidak berubah.
- Kartu pemain, dadu, tombol, kartu tantangan, riwayat, hasil, kartu homepage, dan pilihan mode lobby mengikuti tema Date Night.
- Mode Klasik tetap dipaparkan sebagai jalur kenangan; mode Variatif sebagai kejutan baru.
- Tidak ada perubahan pada mekanik 50 kotak, bounce, bank tantangan, roll request, animasi dadu bersama, struktur Firebase, atau Firebase Rules.
