# Mulai di sini — Diri. Playroom Date v0.52.0

## Fokus rilis
Fase 1 stabilisasi multiplayer memperkenalkan satu layanan waktu bersama untuk Type Rush, Color Match, dan IQ Duel. Layanan menunggu koneksi Firebase `/.info/connected`, lalu membaca estimasi `serverTimeOffset` dari Firebase, kemudian memakai jam monotonik untuk menjalankan waktu pertandingan tanpa mengikuti perubahan `Date.now()` lokal.

## Instalasi
1. Backup repository GitHub Pages saat ini.
2. Firebase Rules tidak berubah pada v0.52.0; tidak perlu Publish ulang.
3. Ekstrak ZIP v0.52.0 dan upload seluruh isi ke root repository GitHub Pages.
4. Tunggu deployment, lalu hard refresh kedua perangkat.
5. Buat room baru untuk Type Rush, Color Match, dan IQ Duel. Room yang sudah berjalan sebelum pembaruan sebaiknya diselesaikan atau ditinggalkan sebelum deployment.

## Pengujian yang disarankan
- Pastikan kedua perangkat memiliki countdown dan transisi fase yang sama.
- Uji dengan jam HP yang berbeda beberapa menit.
- Uji ubah jam perangkat saat sesi berjalan; countdown tidak boleh meloncat.
- Uji reconnect: buka ulang sesi yang sedang berjalan dan pastikan timer mengikuti waktu server.
- Periksa mode latihan mandiri tetap berjalan menggunakan waktu lokal.

## Hasil otomatis
`npm test`: **287/287 lulus**. Ini mencakup simulasi jam perangkat berbeda, jam lokal yang berubah saat pertandingan, pembaruan offset, Type Rush, Color Match, dan IQ Duel. Live browser/two-device Firebase playtest tetap wajib dilakukan.
