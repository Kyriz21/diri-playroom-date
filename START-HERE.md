# Mulai di Diri. Playroom Date v0.52.13

## Ular Tangga LDR — Edisi Truth or Dare
Ular Tangga Cinta menggunakan konsep **50 Langkah Menuju Temu** untuk pasangan LDR. Header memakai ilustrasi pasangan yang melakukan video call dari rumah lalu bertemu di bandara. Papan bergaya scrapbook memiliki 50 petak cerita, ikon aktivitas, Truth, Dare, dan momen perjalanan.

- Desktop/tablet: papan 10×5; HP portrait: 5×10 dengan 14 petak jeda tanpa cerita/tantangan.
- Enam tangga kenangan dan enam ular drama. Badge arah pada petak asal dan panel pasangan rute di bawah papan menggantikan garis SVG yang sebelumnya melintasi konten.
- Klasik: susunan tetap; Variatif: papan deterministik dari seed sesi.
- Bank berisi 113 prompt unik. Tantangan dipilih sesuai tema kotak tempat dadu mendarat.
- Pemain yang mendapat tantangan mengirim status selesai/menolak; pasangannya mengonfirmasi.
- Dadu menampilkan animasi bersama pada Host dan Guest.
- Jika bidak melewati kotak 50, bidak memantul kembali sesuai sisa langkah. Menang harus mendarat tepat di 50.

## Deploy
1. Backup repository dan Firebase Rules aktif.
2. Untuk baseline Rules v0.52.9, publish Rules dalam ZIP ini. Jika sudah memakai Fase 2 v0.53.0, merge hanya validasi `snakeLadders/challengeAcks`; jangan menimpa hardening yang telah aktif.
3. Upload seluruh isi ZIP ke root GitHub Pages.
4. Hard refresh dua perangkat dan buat room Ular Tangga baru.

Lihat `SNAKES-LADDERS.md` untuk daftar seluruh 50 petak, 14 petak jeda, bank tantangan, aturan mode, struktur data, dan batasan pengujian. Di HP, gulir ke bawah untuk melihat kartu misi, kontrol, dan footer; ruang bawah aman ditambahkan agar tidak tertutup navigasi sistem.


### Ular Tangga v0.52.13
Papan memiliki 14 petak jeda tanpa tantangan dan visual rute yang lebih sederhana. Tidak ada perubahan Firebase Rules.
