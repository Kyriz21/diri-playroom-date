# Diri. Playroom Date v0.51.7

## Fokus rilis — Type Rush
- Menambahkan **Type Rush**, mini-game balapan mengetik untuk dua pemain.
- Kedua pemain menerima teks bahasa Indonesia yang sama dari bank teks orisinal dan memulai dengan countdown bersama 3,5 detik.
- Durasi balapan 60 detik. UI menampilkan progres, WPM, akurasi, dan jumlah huruf benar secara real-time.
- Huruf benar, salah, dan karakter berikutnya diberi warna berbeda; pemain dapat memperbaiki kesalahan dengan Backspace.
- Hasil akhir membandingkan pemain yang menyelesaikan teks paling dulu. Jika tidak selesai, pemenang ditentukan dari huruf benar, akurasi, lalu WPM.
- v0.51.7 memperbaiki pencatatan durasi/WPM pemain selesai dan menambahkan glosarium hasil yang menjelaskan WPM, akurasi, huruf benar, kesalahan, progress, durasi, serta aturan pemenang.
- Kartu Type Rush ditambahkan ke homepage dengan preview, serta dua pilihan: **Buat sesi** dan **Gabung sesi**.
- Type Rush memakai lobi eksplisit: kedua pemain harus online dan Ready sebelum host memulai.
- Firebase Rules diperbarui untuk allowlist `typingrace` dan persyaratan presence saat Ready/Start. Rules wajib dipublikasikan ulang.

## Instalasi
1. Backup repository GitHub Pages dan Firebase Rules yang sedang aktif.
2. Publish file `firebase-database.rules.json` dari rilis ini melalui Firebase Console → Realtime Database → Rules.
3. Ekstrak ZIP v0.51.7 dan upload seluruh isinya ke root repository GitHub Pages, timpa file lama.
4. Tunggu deployment selesai, lalu hard refresh browser pada kedua perangkat.
5. Buat room Type Rush baru. Kedua pemain join, online, tekan Ready, lalu host mulai.

## Catatan pengujian
`npm test`: **271/271 tes lulus**. Pemeriksaan sintaks JavaScript dan parsing Firebase Rules perlu dijalankan pada build. Uji browser dan dua perangkat dengan Firebase project aktif tetap menjadi pemeriksaan rilis manual.
