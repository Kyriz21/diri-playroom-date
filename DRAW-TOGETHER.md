# Tebak Gambar — Game 01

## Konsep
Permainan gambar dan tebak untuk dua pemain dengan peran bergantian dalam dua giliran.

- Giliran 1: Host menggambar kata rahasia; Guest menebak.
- Giliran 2: Guest menggambar kata rahasia yang berbeda; Host menebak.
- Waktu maksimal per giliran: 90 detik.
- Jawaban benar mengakhiri giliran lebih awal. Jika timer habis, kata rahasia dibuka dan giliran tidak memberi poin.
- Setiap tebakan benar memberi 1 poin kepada pemain yang menebak. Skor akhir menentukan pemenang; skor sama berarti seri.

## Privasi dan struktur data

Public state:

```text
roomGames/{roomCode}/{sessionId}/drawTogether/
  meta/
  ready/{host|guest}
  strokes/{turnKey}/{drawerUid}/{strokeId}
  finished/{turnKey}/{drawerRole}
  guesses/{turnKey}/{guesserRole}
  reveals/{turnKey}
  continueReady/{host|guest}
  rematchRequests/{host|guest}
  rematchCleared/{host|guest}
```

Kata rahasia:

```text
privateRooms/{roomCode}/drawtogether/{sessionId}/{drawerUid}/rounds/{turnKey}
```

Kata hanya dapat dibaca oleh UID drawer sebelum dipublikasikan. Firebase Rules membandingkan `guesses/{turnKey}/{role}.answer` dengan nilai `normalized` rahasia. Setelah fase `turn-result` atau `result`, hanya drawer pada giliran tersebut yang boleh menulis `reveals/{turnKey}`.

## Transisi fase

```text
ready → drawing → turn-result → drawing → result
```

- `ready`: kedua pemain menandai siap; Host menyiapkan kata privat pertama.
- `drawing`: drawer menggambar, guesser mengirim tebakan, timer 90 detik berjalan menggunakan Shared Server Clock.
- `turn-result`: giliran pertama selesai; kata dibuka; kedua pemain harus menyatakan siap sebelum bertukar peran.
- `result`: giliran kedua selesai; kedua gambar, kata, skor, dan pemenang ditampilkan.
- `rematching`: kedua pemain menyetujui rematch; data rahasia milik tiap pemain disiapkan kembali dengan key pertandingan baru.

## Operasional

- Game ID internal tetap `drawtogether` agar routing room yang ada tetap kompatibel.
- Nama tampilan dan kartu homepage menggunakan `Tebak Gambar`.
- Gunakan room baru setelah mengubah Rules dan deploy v0.52.1. Room Gambar Bareng lama memiliki schema berbeda.
- Firebase Emulator / production authorization test serta uji dua HP masih harus dilakukan sebelum dinyatakan siap produksi.
