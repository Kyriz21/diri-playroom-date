# Diri. Playroom Date v0.52.0

## Fokus rilis — Multiplayer Stability · Shared Server Clock
- Menambahkan satu layanan jam bersama berbasis Firebase Realtime Database `/.info/serverTimeOffset`.
- Jam permainan di-anchor ke estimasi waktu server lalu berjalan menggunakan `performance.now()` agar perubahan jam perangkat tidak menggeser countdown yang sedang berlangsung.
- Type Rush memakai jam server untuk countdown, batas 60 detik, waktu selesai, progres, dan transisi hasil.
- Color Match memakai jam server untuk durasi fase preview, perpindahan ke fase menebak, serta timestamp rekap remote. Mode latihan mandiri tetap memakai jam lokal.
- IQ Duel memakai jam server untuk timer setiap soal, pergantian soal, dan penyelesaian pertandingan remote. Mode latihan mandiri tetap memakai jam lokal.
- Ketiga game menunggu sinkronisasi jam server sebelum memulai sesi baru dan memperbarui tampilan setelah sinkronisasi tersedia saat reconnect.
- Firebase Rules tidak berubah; tidak perlu Publish ulang Rules untuk fase ini.

## Instalasi
1. Backup repository GitHub Pages.
2. Ekstrak ZIP v0.52.0 dan upload seluruh isinya ke root repository, timpa file lama.
3. Tunggu deployment selesai, lalu hard refresh kedua perangkat.
4. Buat room baru untuk Type Rush, Color Match, dan IQ Duel.
5. Uji dengan dua perangkat yang memiliki jam sistem berbeda beberapa menit. Countdown dan pergantian fase harus tetap sama.

## Verifikasi
- `npm test`: **287/287 tes lulus** pada build ini.
- Tes simulasi dua perangkat dengan jam lokal berbeda, perubahan jam lokal saat pertandingan, serta pembaruan offset Firebase lulus.
- Pemeriksaan sintaks JavaScript dan parsing Firebase Rules valid.
- Firebase Rules identik dengan source upload sebelumnya.
- Pengujian browser dan Firebase project aktif pada dua perangkat tetap diperlukan sebelum dinyatakan stabil secara produksi.
