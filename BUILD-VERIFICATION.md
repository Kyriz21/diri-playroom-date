# Build Verification — Diri. Playroom Date v0.52.0

## Fase 1 — Multiplayer Shared Server Clock
- Menambahkan `js/services/server-clock.js` sebagai satu layanan jam waktu server bersama di level aplikasi.
- Firebase `/.info/serverTimeOffset` menjadi sumber offset. Waktu berjalan dari anchor server dan `performance.now()` agar jam dinding perangkat tidak mengubah durasi pertandingan.
- Adapter Firebase menunggu `/.info/connected === true` sebelum menerima offset `/.info/serverTimeOffset`; `waitForSync()` memastikan sesi baru tidak dimulai sebelum offset awal tersedia.
- Type Rush menggunakan waktu server untuk start, deadline, input gate, `completedAt`, flush progress, dan finalisasi sesi.
- Color Match menggunakan waktu server untuk preview remote, transisi `preview` ke `guessing`, dan `finishedAt`; mode standalone tetap lokal.
- IQ Duel menggunakan waktu server untuk start setiap soal, timeout, transaksi pergantian soal, dan penyelesaian remote; mode standalone tetap lokal.
- Ketiga game berlangganan clock yang sama dan memperbarui timer ketika offset pertama tersedia atau diperbarui.
- Firebase Rules tidak berubah.

## Verifikasi otomatis
- `npm test`: **287 passed, 0 failed, 0 skipped**.
- Server clock: dua klien dengan jam lokal berbeda mendapat waktu server yang sama.
- Server clock: perubahan jam perangkat tidak menggeser waktu yang sedang berjalan.
- Server clock: offset Firebase yang diperbarui mengoreksi anchor.
- Sinkronisasi awal: `waitForSync()` hanya selesai setelah offset tersedia.
- Type Rush, Color Match, dan IQ Duel: sumber waktu remote menggunakan layanan bersama; mode latihan lokal tetap menggunakan `Date.now()`.
- Semua file JavaScript lolos pemeriksaan sintaks.
- Firebase Rules lolos parsing JSON dan tidak diubah dari source v0.51.9.

## Batas verifikasi
Test otomatis tidak terhubung ke Firebase project produksi dan tidak menjalankan browser pada dua HP fisik. Akurasi offset aktual, kondisi jaringan, reconnect setelah tidur/background, dan pengalaman UI perlu diuji setelah deployment.
