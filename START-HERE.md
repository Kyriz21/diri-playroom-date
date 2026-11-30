# Mulai di sini — Diri. Playroom Date v0.51.7

## Fokus rilis
- Perbaikan Type Rush: WPM pemain yang menyelesaikan teks tidak lagi menjadi 0 akibat field `startedAt` terhapus saat progress ditulis ulang.
- Perhitungan memakai `elapsedMs` individual dan fallback ke waktu mulai bersama pada metadata sesi.
- Kartu hasil menampilkan durasi mengetik dan penjelasan istilah WPM, akurasi, huruf benar, kesalahan, progress, dan aturan pemenang.
- Firebase Rules tidak berubah dari v0.51.6.

## Instalasi
1. Backup repository GitHub Pages saat ini.
2. Jika Firebase Rules v0.51.6 sudah aktif, tidak perlu mengubah Rules. Jika belum, publish Rules dari v0.51.6 terlebih dahulu.
3. Ekstrak ZIP v0.51.7 dan upload seluruh isinya ke root repository GitHub Pages.
4. Hard refresh kedua perangkat.
5. Buat room Type Rush baru untuk menguji WPM dan hasil.

## Pengujian
`npm test`: **271/271 tes lulus**. Pengujian dua perangkat dengan Firebase aktif tetap diperlukan.


## v0.51.8 deployment
Upload all files from this ZIP to the repository root. This release only changes catalog copy/layout and cache versions; do not republish Firebase Rules. Hard-refresh both desktop and mobile browsers after GitHub Pages finishes deploying.

## v0.51.8 — Mobile Game Descriptions
Upload the full archive contents to the repository root. This update makes game titles and descriptions explicit in the mobile catalog for all nine active games. Hard-refresh the mobile browser after GitHub Pages deployment. Firebase Rules are unchanged; no republish is required.


## v0.51.9 — One Tap update
1. Back up the current repository and Firebase Realtime Database Rules.
2. Publish `firebase-database.rules.json` from this build in Firebase Console → Realtime Database → Rules.
3. Upload the complete ZIP contents to the GitHub Pages repository root.
4. Hard-refresh both phones. Create a new One Tap session, join from the second device, and test until one player reaches zero lives.
5. Also test portrait/landscape orientation and keyboard fallback on desktop.
