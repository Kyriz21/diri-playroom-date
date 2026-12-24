# Diri. Playroom Date — v0.52.14

## Fokus rilis — Ular Tangga LDR · pion avatar dan animasi langkah
- Tidak lagi menggambar garis ular/tangga dari pusat ke pusat petak karena garis tersebut menimpa judul dan ikon di petak lain.
- Setiap petak asal menampilkan badge jenis rute dan arah tujuan; panel di bawah papan menampilkan keenam pasangan tangga dan keenam pasangan ular.
- Judul petak tetap tampil tanpa line clamp/ellipsis, dengan pembungkusan kata yang lebih wajar.
- Mekanik 50 petak, 14 petak jeda, 113 prompt, mode Klasik/Variatif, dadu bersama, tantangan dua pemain, dan post-game lobby tetap dipertahankan.
- Menambahkan pilihan 12 karakter atau foto untuk pion, disimpan dan disinkronkan per pemain.
- Avatar pion bergerak dari pusat petak ke pusat petak; gerak normal 480 ms dan transisi ular/tangga 980 ms memakai acuan timestamp server bersama.
- Firebase Rules ditambah satu node `snakeLaddersAvatars`, terbatas pada role pemilik di sesi Ular Tangga aktif.

## Riwayat rilis v0.52.10 — Ular Tangga LDR · Truth or Dare · 50 Langkah Menuju Temu
- Menggunakan header ilustrasi LDR dari referensi pengguna (pasangan video call hingga bertemu di bandara).
- Memperbarui papan sebagai scrapbook LDR: 50 kotak berisi aktivitas, Truth, Dare, dan momen perjalanan menuju pertemuan.
- Menambahkan ilustrasi SVG ular/tangga yang mengikuti grid desktop 10×5 dan mobile 5×10.
- Bank tantangan bertambah menjadi 113 prompt unik yang dipilih dari pool sesuai tema kotak; prompt terakhir tidak langsung diulang jika masih ada alternatif.
- Tantangan dipilih berdasarkan kotak dadu mendarat sebelum efek ular/tangga, agar isi kotak dan prompt konsisten.
- Memperketat validasi Firebase `challengeAcks` dengan field `outcome`: pemain yang mendapat tantangan mengirim `done` atau `declined`, sedangkan pasangan mengirim `confirmed`.
- Mekanik 50 kotak, mode Klasik/Variatif, pantulan setelah melewati kotak 50, dadu bersama, giliran, hasil, dan post-game lobby dipertahankan.

## Deployment
1. Backup repository GitHub Pages dan Firebase Rules aktif.
2. Ekstrak ZIP dan upload seluruh isi aplikasi ke root repository.
3. Jika menggunakan baseline Rules pada ZIP sebelumnya, publish Rules yang disertakan. Jika sudah memakai hardening Fase 2 v0.53.0 atau perubahan Rules yang lebih baru, merge hanya node `roomGames/$roomCode/$sessionId/snakeLaddersAvatars`; jangan menimpa Rules terbaru.
4. Hard refresh kedua perangkat dan buat room Ular Tangga baru. Uji pemilihan karakter/foto, sinkronisasi avatar, animasi langkah, rute tangga/ular, tantangan, dan mode.

## Catatan kompatibilitas
Rilis v0.52.14 dibuat dari source v0.52.13. File Rules menambahkan akses baca untuk kedua anggota room dan akses tulis hanya untuk UID pemilik masing-masing role pada node avatar Ular Tangga aktif; validasi hanya menerima 12 ID karakter atau data URL JPEG/PNG/WebP terkompresi maksimal 22.000 karakter. Pengujian Firebase Emulator, deployment produksi, dan perangkat fisik belum dilakukan. Pengujian otomatis lokal: 351 tes; seluruh file JavaScript lolos `node --check`.
