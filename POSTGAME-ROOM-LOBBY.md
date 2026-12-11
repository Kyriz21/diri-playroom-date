# Post-game room lobby — v0.52.4

## Tujuan
Semua aktivitas bersama menggunakan pola akhir sesi yang sama. Pemain melihat hasil permainan terlebih dahulu, kemudian memilih **Kembali ke lobi**. Setelah kedua perangkat berada di lobi room yang sama, mereka dapat menyatakan siap dan Host memulai sesi baru, atau menutup sesi.

## Alur pemain
1. Game mencapai fase hasil atau pemain memilih kembali sebelum selesai.
2. Pada layar hasil, tombol **Kembali ke lobi** menjalankan transisi bersama.
3. Host menyimpan ringkasan sesi, mengosongkan `lobby/activeSession`, dan mereset Ready kedua pemain. Payload sesi lama tetap disimpan sementara agar hasil tidak hilang dan tidak terjadi race dengan sesi berikutnya.
4. Guest yang meminta kembali menulis `lobby/returnRequest`; Host memproses permintaan itu. Guest tidak menghapus `activeSession` atau data room bersama.
5. Di lobi pascapertandingan, kedua pemain menekan **Saya siap main ulang**. Setelah keduanya online dan Ready, Host melihat tombol **Main ulang**.
6. Host dapat memilih **Bubarkan room**. Guest hanya dapat memilih **Keluar room**; room tetap milik Host dan dapat menerima Guest baru.

## Struktur data room
- `lobby/activeSession`: sesi aktif; diset null ketika kembali ke lobi.
- `lobby/lastResult`: ringkasan gameId, sessionId, status (`finished`/`stopped`), dan waktu kembali.
- `lobby/returnRequest`: permintaan Guest yang mengacu pada sessionId aktif.
- `lobby/ready/host` dan `lobby/ready/guest`: keduanya direset ketika sesi berakhir.

## Hak akses
- Hanya Host yang dapat menghapus payload `roomGames/{roomCode}` dan `privateRooms/{roomCode}` serta menyelesaikan transisi `activeSession`.
- Guest hanya dapat membuat permintaan kembali untuk sessionId yang sedang aktif.
- Kedua pemain dapat mengubah Ready miliknya sendiri. Pihak lain hanya dapat mereset Ready pemain lawan ke `false`, tidak dapat menyatakannya `true`.
- Guest dapat menghapus ringkasan `lastResult` saat meninggalkan room, tetapi tidak dapat menulis/mengubah ringkasan tersebut.

## Catatan kompatibilitas dan batasan
- Semua game yang dapat dipilih menggunakan lobby eksplisit sebelum mulai.
- Game lama yang masih berjalan tetap diarahkan ke lobi saat hasil selesai.
- Host tetap menjadi pemilik transisi akhir. Jika Guest meminta kembali saat Host offline, permintaan menunggu sampai Host kembali terhubung. Penanganan host takeover/reconnect lanjutan termasuk pekerjaan Fase 3.
- Payload game lama dibersihkan oleh Host tepat sebelum rematch, ketika Guest meninggalkan lobby pascapertandingan, atau ketika room dibubarkan. Penundaan ini mencegah penghapusan tertunda menyapu data sesi baru jika pemain menekan Ready/Start dengan cepat.
- Firebase Rules belum diuji melalui Firebase Emulator atau project produksi dari lingkungan build. Lakukan pengujian dua UID setelah Publish.

## Catatan baseline
Rilis ini dibuat dari source v0.52.3. Hardening role-scoped dari eksperimen v0.53.0 sebelumnya belum digabungkan; Rules v0.52.4 hanya menambahkan izin yang diperlukan untuk lifecycle lobby.
