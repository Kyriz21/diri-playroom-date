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
