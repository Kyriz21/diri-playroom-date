# Mulai di Diri. Playroom Date v0.52.7

Game Ular Tangga memakai papan 50 kotak (10×5) dengan dua mode. Host memilih mode sebelum kedua pemain Ready:
- **Klasik:** 6 tangga dan 6 ular dengan posisi tetap.
- **Variatif:** 6 tangga dan 6 ular yang berubah berdasarkan seed session.

Pemain bergiliran melempar dadu. Lemparan 6 memberi giliran tambahan setelah tantangan selesai. Jika hasil dadu melewati kotak 50, bidak memantul kembali sesuai kelebihan langkah; pemain harus mencapai tepat 50 untuk menang.

Setiap pendaratan memunculkan tantangan pasangan acak. Pemain yang mendapat tantangan menyelesaikannya, lalu pasangannya mengonfirmasi. Dadu juga menampilkan animasi bersama yang disinkronkan berdasarkan request dan waktu server.

## Deploy
1. Backup repository dan data Realtime Database.
2. Publish seluruh isi `firebase-database.rules.json` v0.52.7 pada Firebase Console → Realtime Database → Rules. Rules berubah untuk papan 50 kotak, fase tantangan, animasi dadu, dan konfirmasi.
3. Upload seluruh isi ZIP ke root GitHub Pages.
4. Hard refresh kedua perangkat.
5. Buat room Ular Tangga baru dan uji seluruh alur sampai hasil serta kembali ke lobby.

**Keamanan:** build ini memakai baseline v0.52.6 dengan Rules khusus Ular Tangga. Hardening role-scoped Fase 2 v0.53.0 belum terintegrasi penuh ke seluruh game.
