# Diri. Playroom Date — v0.52.7

## Fokus rilis — Ular Tangga 50 Kotak + Tantangan Pasangan
- Papan zig-zag 10×5 berisi 50 kotak, dengan mode Klasik (6 tangga/6 ular tetap) dan Variatif (6 tangga/6 ular deterministik berdasarkan session seed).
- Jika lemparan dadu melewati kotak 50, bidak memantul kembali sebanyak jumlah langkah yang berlebih. Pemain harus mendarat tepat di kotak 50 untuk menang.
- Setiap pendaratan memunculkan tantangan pasangan acak dari bank 40 prompt. Pemain yang mendapat tantangan menyelesaikannya, lalu pasangan mengonfirmasi; kedua konfirmasi diperlukan untuk membuka giliran berikutnya.
- Animasi lempar dadu dibagikan melalui Firebase sehingga Host dan Guest melihat urutan muka dadu berdasarkan request ID dan waktu server yang sama.
- Firebase Rules ditambahkan untuk animasi dadu dan konfirmasi tantangan per UID serta memperbarui validasi posisi/hasil dari 100 menjadi 50 kotak.

## Deployment
1. Backup repository GitHub Pages dan ekspor data Realtime Database.
2. Publikasikan seluruh isi `firebase-database.rules.json` v0.52.7 melalui Firebase Console → Realtime Database → Rules. Rules berubah untuk batas papan, fase `challenge`, `diceAnimation`, dan `challengeAcks`.
3. Upload seluruh isi ZIP ke root repository GitHub Pages.
4. Hard refresh kedua perangkat.
5. Buat room Ular Tangga baru, pilih Klasik atau Variatif, lalu uji dadu bersama, tantangan, konfirmasi dua pemain, ular/tangga, pantulan kotak 50, hasil, kembali ke lobby, dan rematch.

**Catatan keamanan:** rilis ini merupakan perubahan khusus Ular Tangga dari baseline v0.52.6. Hardening Firebase role-scoped Fase 2 v0.53.0 belum terintegrasi penuh ke baseline ini. Jangan menganggap update ini sebagai pengganti implementasi Fase 2 untuk game lain.
