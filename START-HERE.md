# Mulai di Diri. Playroom Date v0.52.14

## Ular Tangga LDR — Edisi Truth or Dare
Ular Tangga Cinta menggunakan konsep **50 Langkah Menuju Temu** untuk pasangan LDR. Header memakai ilustrasi pasangan yang melakukan video call dari rumah lalu bertemu di bandara. Papan bergaya scrapbook memiliki 50 petak cerita, ikon aktivitas, Truth, Dare, dan momen perjalanan.

- Desktop/tablet: papan 10×5; HP portrait: 5×10 dengan 14 petak jeda tanpa cerita/tantangan.
- Enam tangga kenangan dan enam ular drama. Badge arah pada petak asal dan panel pasangan rute di bawah papan menggantikan garis SVG yang sebelumnya melintasi konten.
- Klasik: susunan tetap; Variatif: papan deterministik dari seed sesi.
- Bank berisi 113 prompt unik. Tantangan dipilih sesuai tema kotak tempat dadu mendarat.
- Pemain yang mendapat tantangan mengirim status selesai/menolak; pasangannya mengonfirmasi.
- Pion menggunakan 12 karakter bawaan atau foto pilihan pemain. Setiap pemain mengubah avatarnya dari tombol UBAH di kartu pemain.
- Avatar pion benar-benar bergerak dari pusat satu petak ke petak berikutnya (480 ms per langkah); gerakan naik tangga/turun ular memakai animasi 980 ms tersendiri. Jadwal dimulai dari timestamp server hasil lemparan agar kedua pemain memakai acuan waktu yang sama.
- Dadu menampilkan animasi bersama pada Host dan Guest.
- Jika bidak melewati kotak 50, bidak memantul kembali sesuai sisa langkah. Menang harus mendarat tepat di 50.

## Deploy
1. Backup repository dan Firebase Rules aktif.
2. Untuk baseline Rules sebelumnya, publish Rules dalam ZIP ini. Jika sudah memakai hardening Fase 2 v0.53.0 atau Rules yang lebih baru, merge hanya node `roomGames/$roomCode/$sessionId/snakeLaddersAvatars`; pertahankan semua Rules terbaru lainnya.
3. Upload seluruh isi ZIP ke root GitHub Pages.
4. Hard refresh dua perangkat dan buat room Ular Tangga baru.

Lihat `SNAKES-LADDERS.md` untuk daftar seluruh 50 petak, 14 petak jeda, bank tantangan, aturan mode, struktur data, dan batasan pengujian. Di HP, gulir ke bawah untuk melihat kartu misi, kontrol, dan footer; ruang bawah aman ditambahkan agar tidak tertutup navigasi sistem.


### Ular Tangga v0.52.14
Pion dapat memakai 12 karakter atau foto. Pilihan avatar tersinkronisasi ke pasangan; avatar bergerak dari pusat petak ke petak berikutnya dan transisi ular/tangga memiliki animasi tersendiri. Firebase Rules baru diperlukan untuk menyimpan avatar.
