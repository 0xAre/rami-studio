# Rami Studio

Buat video vertikal yang membandingkan cuplikan lagu dengan versi berbahasa Arab. Mulai dari [episode demo](Rami-Studio/data/01.json) untuk menguji urutan adegan, pose dan teks tanpa perlu rekaman sendiri.

<img src="Rami-Studio/assets/referensi/sheet-small.jpg" width="480" alt="Lembar referensi visual Rami">

## Coba demo di Windows

Siapkan Git, Node.js 24, Chrome, serta `ffmpeg` dan `ffprobe` di PATH. Studio tidak perlu `npm install`. Setelah menerima undangan GitHub, jalankan di PowerShell:

```powershell
git clone https://github.com/0xAre/rami-studio.git
cd rami-studio/Rami-Studio
node video-engine/studio.cjs validate data/01.json
node video-engine/studio.cjs preview data/01.json
```

Buka folder terbaru di `output/`. Bandingkan pembuka A dan B, lalu cek keterbacaan teks Arab dan perpindahan pose di animatic. Slot narasi tanpa rekaman memang hening.

Untuk video 1080 × 1920 pada 30 fps, jalankan `node video-engine/studio.cjs render data/01.json`. Jika encoder AMD gagal, set `$env:RAMI_ENCODER = 'libx264'` lalu ulangi perintah render.

## Kerja berdua

Sepakati nomor episode sebelum mulai. Dari folder `Rami-Studio`:

```powershell
git switch main
git pull --ff-only
git switch -c episode/02
Copy-Item data/01.json data/02.json
```

- **Editor:** ganti ID, naskah, waktu frasa dan pose di `data/02.json`. Catat sumber dan izin di [data/sumber.md](Rami-Studio/data/sumber.md). Ikuti [panduan rekaman dan pengecekan](Rami-Studio/RAMI-WORKFLOW.md).
- **Reviewer:** jalankan `validate` dan `preview` dengan `data/02.json`. Cocokkan pengucapan, teks Arab dan batas cuplikan sebelum menyetujui episode. Kalau perlu mengubah mesin render, buat branch terpisah.

Simpan audio mentah di `input/02/`. Bagikan secara privat sesuai izin dengan struktur folder yang sama. Git mengabaikan `input/` dan `output/`, jadi rekan perlu menyalin audio sendiri untuk episode non-demo.

```powershell
git add data/02.json data/sumber.md
git commit -m "Siapkan episode 02"
git push -u origin episode/02
```

Buka pull request ke `main`, sertakan tautan preview privat dan minta rekan meninjau. Jangan terbitkan video sebelum izin lagu dan bacaan dikonfirmasi.

## Eksperimen lain

- [Rami Lab](Rami-Lab/README.md): uji satu komposisi dengan `data/scene.json` milik Lab. Jalankan dari `Rami-Lab/`.
- [Prototipe Remotion](video-engine/package.json): dari `video-engine/` di akar repo, jalankan `npm ci`, `npm run check`, lalu `npm run studio`. Prototipe memakai [data/sample.json](data/sample.json), bukan JSON episode Studio.
