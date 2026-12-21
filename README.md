# Diri. Playroom Date — v0.52.11

## Fokus rilis — Ular Tangga LDR · papan lebih lapang dan petak jeda
- Menambahkan 14 petak jeda tanpa teks maupun tantangan; pemain langsung meneruskan giliran normal saat mendarat di sana. Pada mode Variatif, petak jeda tetap dapat menjadi titik rute ular/tangga bila dipilih oleh seed papan; bila demikian, penanda rute tetap ditampilkan.
- Menghilangkan garis SVG ular/tangga yang saling melintang di atas petak; tujuan tetap ditunjukkan oleh badge pada petak asal dan legenda.
- Menambahkan ruang bawah aman pada tampilan mobile agar bagian kontrol, kartu misi, dan footer dapat digulir melewati navigasi perangkat. Papan mobile tetap membutuhkan scroll vertikal karena format 5×10.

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
2. Jika memakai baseline Rules v0.52.9, publikasikan `firebase-database.rules.json` dari ZIP ini.
3. Jika Rules Fase 2 v0.53.0 sudah aktif, jangan menimpanya; merge hanya validasi `snakeLadders/challengeAcks` dari rilis ini.
4. Ekstrak ZIP dan upload seluruh isinya ke root repository.
5. Hard refresh kedua perangkat dan buat room Ular Tangga baru untuk menguji papan, mode, tantangan, dan animasi dadu.

## Catatan kompatibilitas
Build ini menggunakan source baseline v0.52.9. Hardening Firebase role-scoped Fase 2 v0.53.0 belum digabungkan penuh. Pengujian Firebase Emulator, deployment produksi, dan visual regression pada perangkat fisik belum dilakukan.
