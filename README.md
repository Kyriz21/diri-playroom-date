# Diri. Playroom Date — v0.52.8

## Fokus rilis — Ular Tangga Cinta · Date Night Theme
- Mengubah nama tampilan Ular Tangga menjadi **Ular Tangga Cinta** dengan identitas visual Date Night Edition. Game ID internal `snakesladders` tidak berubah.
- Menerapkan palet blush pink, rose, lavender, cream, dan gold pada layar permainan, papan, kartu pemain, dadu, tantangan, riwayat, hasil, lobby, dan preview homepage.
- Kotak awal ditandai sebagai awal kisah dan kotak 50 sebagai tujuan bersama; beberapa kotak mendapat aksen hati. Tangga diposisikan sebagai tangga kenangan dan ular sebagai ular drama.
- Memperbarui label mode Klasik menjadi jalur kenangan dan Variatif menjadi kejutan baru.
- Mekanik papan 50 kotak, pantulan dadu, dua mode papan, bank 40 tantangan, animasi dadu bersama, giliran, hasil, dan post-game lobby tidak berubah.
- Tidak ada perubahan Firebase Rules atau skema database.

## Deployment
1. Backup repository GitHub Pages.
2. Ekstrak ZIP dan upload seluruh isinya ke root repository.
3. Tunggu deployment, lalu hard refresh kedua perangkat.
4. Buat room Ular Tangga Cinta baru untuk memeriksa tampilan homepage, lobby, papan, tantangan, animasi dadu, dan hasil.

**Firebase Rules tidak perlu dipublikasikan ulang** untuk rilis visual ini. Jika Rules produksi berbeda dari baseline v0.52.7, jangan menggantinya hanya untuk tema ini.

**Catatan:** hardening Firebase role-scoped Fase 2 v0.53.0 belum terintegrasi penuh ke baseline ini. Pengujian browser dan Firebase dua perangkat secara langsung tetap diperlukan.
