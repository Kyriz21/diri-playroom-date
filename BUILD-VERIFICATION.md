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

## v0.51.8 — Mobile Game Descriptions
- Updated all nine active mini-game cards with concise Indonesian descriptions.
- Replaced `.game-catalog-copy` with a dedicated `.game-catalog-info` block to avoid stale/conflicting mobile styles.
- Explicitly forces the title and description block to render on mobile, with readable text color, 3-line description clamp, and content-sized grid rows.
- Updated app and catalog CSS cache-busting tokens to `0.51.8`.
- Automated tests: 272 passed, 0 failed.
- Firebase Rules unchanged; no Rules publish required.
- Browser/device rendering and Firebase multiplayer behavior remain to be verified after deployment.


# Build Verification — Diri. Playroom Date v0.51.9

## Fokus rilis — One Tap
- One Tap sekarang langsung berakhir saat host atau guest mencapai 0 nyawa. Jika kedua pemain mencapai 0 pada pembaruan yang sama, hasilnya seri.
- Host menyimpan state eliminasi pemainnya lebih dahulu sebelum mentransaksikan metadata hasil, sehingga Firebase Rules dapat memvalidasi player-out.
- Hasil pertandingan menentukan pemenang dari pemain yang masih memiliki nyawa; hasil berbasis skor tetap digunakan untuk akhir waktu 60 detik.
- Physics menggunakan fixed timestep 120 Hz dengan accumulator, agar lintasan lebih konsisten pada refresh 10, 30, 60, 120, dan 144 Hz. Input tap disimpan ketika frame high-refresh belum mencapai satu langkah physics.
- Posisi pemain remote diinterpolasi agar perpindahan antarsnapshot Firebase lebih halus.
- Input mendukung Pointer Events, fallback Touch/Mouse untuk browser lama, keyboard, pelepasan input saat tab kehilangan fokus, ResizeObserver, rotasi layar, dan VisualViewport resize.
- Canvas menyesuaikan ukuran berdasarkan bounding box dan device pixel ratio (maksimal 2) untuk menjaga keterbacaan sekaligus membatasi beban perangkat.

## Perubahan Firebase Rules
- Rule `roomGames/{roomCode}/{sessionId}/arcade/meta` kini mengizinkan host mengakhiri pertandingan jika nyawa host ATAU guest mencapai 0, atau jika timer 60 detik habis.
- Rules tetap membatasi metadata result pada host, game aktif `arcade`, session ID yang cocok, dan room aktif. Tidak ada akses database global yang dibuka.
- Karena ekspresi `.write` berubah, Firebase Rules perlu dipublikasikan ulang.

## Verifikasi
- `npm test`: 278 passed, 0 failed.
- Unit test memeriksa eliminasi satu pemain, seri ketika keduanya habis nyawa, kompatibilitas data lama, fixed-step physics di 30/60/144 FPS, dan jump yang tertahan pada refresh rate tinggi.
- Integration test memeriksa end condition, Firebase Rules OR condition, remote interpolation, resize/orientation, pointer/touch fallback, serta input cleanup saat halaman tidak aktif.
- Sintaks JS, JSON Rules, dan ZIP perlu divalidasi saat membangun paket. Pengujian pada browser fisik dan dua perangkat dengan Firebase aktif tetap perlu dilakukan setelah deployment.
