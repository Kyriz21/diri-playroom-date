# Build Verification — Diri. Playroom Date v0.51.7

## Fokus rilis
- Memperbaiki perhitungan WPM pemain yang sudah selesai. Penyebab bug: `set()` pada `progress/{role}` mengganti seluruh branch dan menghapus `startedAt`, sedangkan kalkulasi lama mengurangi `completedAt` dengan `0`.
- `getTypingElapsedMs()` memprioritaskan `elapsedMs` yang tersimpan, menggunakan `progress.startedAt` atau fallback `public.meta.startedAt`, dan memakai durasi pertandingan sebagai fallback terakhir. Epoch timestamp tidak pernah dipakai sebagai durasi.
- Progress update mempertahankan `startedAt`. Saat pemain selesai, `completedAt` dan `elapsedMs` disimpan agar WPM akhir stabil.
- WPM pemain selesai dibekukan selama menunggu pemain lain.
- Layar hasil menampilkan durasi dan glosarium Bahasa Indonesia: WPM, akurasi, huruf benar, kesalahan, progress, waktu penyelesaian, dan aturan pemenang.

## Verifikasi
- `npm test`: **271/271 passed**.
- Regression test mereproduksi kasus 271 karakter selesai tetapi `progress.startedAt` hilang; WPM dipulihkan dari `public.meta.startedAt` dan tidak lagi menjadi 0.
- Regression test memastikan `elapsedMs` tersimpan diprioritaskan, fallback aman bekerja, serta glosarium hasil tersedia.
- Firebase Rules sama dengan v0.51.6; tidak ada perubahan Rules pada rilis ini.
- Pemeriksaan JavaScript syntax, JSON Rules, ZIP integrity, dan pengujian browser / dua perangkat harus tetap dilakukan sebelum/selama deployment. Pengujian langsung Firebase dua perangkat belum dilakukan dari lingkungan ini.
