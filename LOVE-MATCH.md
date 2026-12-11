# Love Match — v0.52.3

## Bank soal
- 240 pertanyaan unik Bahasa Indonesia.
- 60 pertanyaan pada masing-masing dimensi: I/E, S/N, T/F, dan J/P.
- Pilihan A/B dijaga konsisten: A mengarah ke I/S/T/J dan B mengarah ke E/N/F/P.

## Mode permainan
| Mode | Total | Per dimensi |
|---|---:|---:|
| Singkat | 16 | 4 |
| Standar | 32 | 8 |
| Lengkap | 80 | 20 |

Host memilih mode pada setup room. `modeId`, `questionIds`, dan jumlah soal disimpan bersama di metadata publik agar kedua perangkat menggunakan kumpulan pertanyaan yang sama. Guest menunggu pilihan Host sebelum tes dimulai.

## Hasil
- Dua kartu profil dengan gambaran umum, kekuatan, gaya komunikasi, dinamika hubungan, dan hal yang bisa dikembangkan.
- Ringkasan skor kecocokan pilihan serta perbandingan pada empat dimensi.
- Perbandingan jawaban per pertanyaan disusun dalam accordion per dimensi, bukan tabel horizontal yang sulit dibaca pada layar HP.
- Hasil menjelaskan bahwa kuis merupakan refleksi ringan, bukan diagnosis psikologis atau alat ukur kualitas hubungan.

## Laporan PDF
Tombol **Simpan laporan hasil (PDF)** membuka laporan HTML mandiri dengan gaya visual yang sama dengan rekap aplikasi dan ukuran cetak A4. Pada browser, pilih **Simpan sebagai PDF** di dialog cetak. Jika popup diblokir, aplikasi mengunduh HTML mandiri untuk dibuka dan dicetak.

## Privasi dan backend
- Jawaban pemain tetap disimpan pada node privat berdasarkan UID.
- Mode dan ID pertanyaan disimpan di metadata publik agar kedua pemain melihat pertanyaan yang sama.
- Firebase Rules tidak berubah pada rilis v0.52.3.
