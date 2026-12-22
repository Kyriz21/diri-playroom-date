# Diri. Playroom Date — v0.52.13

## Fokus rilis — Ular Tangga LDR · rute tanpa tumpang tindih
- Tidak lagi menggambar garis ular/tangga dari pusat ke pusat petak karena garis tersebut menimpa judul dan ikon di petak lain.
- Setiap petak asal menampilkan badge jenis rute dan arah tujuan; panel di bawah papan menampilkan keenam pasangan tangga dan keenam pasangan ular.
- Judul petak tetap tampil tanpa line clamp/ellipsis, dengan pembungkusan kata yang lebih wajar.
- Mekanik 50 petak, 14 petak jeda, 113 prompt, mode Klasik/Variatif, dadu bersama, tantangan dua pemain, dan post-game lobby tetap dipertahankan.
- Tidak ada perubahan Firebase Rules atau struktur data.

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
3. Pertahankan Firebase Rules yang saat ini aktif; rilis v0.52.13 hanya memperbarui renderer dan CSS, bukan Rules.
4. Hard refresh kedua perangkat dan buat room Ular Tangga baru untuk menguji badge serta daftar rute ular/tangga, keterbacaan teks, mode, tantangan, dan animasi dadu.

## Catatan kompatibilitas
Rilis v0.52.13 dibuat dari source v0.52.12. Status hardening Firebase role-scoped Fase 2 v0.53.0 tetap mengikuti Rules yang telah aktif pada project pengguna; file Rules di ZIP tidak diperbarui pada rilis ini. Pengujian Firebase Emulator, deployment produksi, dan perangkat fisik belum dilakukan. Pengujian otomatis lokal: 349/349 lulus setelah pembaruan test renderer; seluruh file JavaScript lolos `node --check`.
