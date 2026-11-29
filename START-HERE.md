# Mulai di sini — Diri. Playroom Date v0.51.6

## Fokus rilis
- Mini-game baru: **Type Rush**, balapan mengetik dua pemain dengan teks Indonesia yang sama.
- Countdown bersama 3,5 detik, durasi 60 detik, progres real-time, WPM, akurasi, dan hasil akhir.
- Masuk melalui **Buat sesi** atau **Gabung sesi**. Kedua pemain harus online dan Ready sebelum host memulai.
- Kartu Type Rush dan preview ditambahkan ke home.

## Instalasi
1. Backup repository GitHub Pages dan Firebase Rules saat ini.
2. Publish `firebase-database.rules.json` dari ZIP ini ke Firebase Realtime Database → Rules.
3. Ekstrak ZIP dan upload seluruh isi ke root repository GitHub Pages.
4. Hard refresh pada kedua perangkat.
5. Buat room Type Rush baru; join dari perangkat kedua, Ready kedua pemain, lalu host mulai.

## Pengujian
`npm test`: **268/268 tes lulus**. Uji dua perangkat dengan Firebase aktif tetap diperlukan.
