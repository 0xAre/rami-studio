# Rami Studio: suara dulu

Jalankan dari folder `Rami-Studio/` di dalam repo dengan Node 24, Chrome, FFmpeg dan ffprobe di PATH (Chrome juga dicari di lokasi Windows standar). Tidak perlu npm install. Jalankan satu per satu:

```powershell
node video-engine/studio.cjs validate data/01.json
node video-engine/studio.cjs preview data/01.json
node video-engine/studio.cjs render data/01.json
```

`validate` membuat audio dan memeriksa data serta layer pose. `preview` membuat A/B sampai akhir pengantar, tiga still, dan animatic 432×768 pada 15 fps. `render` adalah satu perintah produksi 1080×1920 30 fps. Tiap pemanggilan mendapat direktori baru di `output`. Chrome Canvas mengirim JPEG lewat pipe. Default `h264_amf`; bila gagal simpan stderr, lalu coba proses baru `cmd /c "set RAMI_ENCODER=libx264&& node video-engine/studio.cjs render data/01.json"`. Jangan matikan sandbox.

## OMP dan editor

1. Salin `data/01.json` ke `data/02.json`, ganti id dan tema. Riset lagi dengan web_search dan read. Perbarui catatan seperti `data/sumber.md` dengan tanggal WIB, bukti 7/30 hari, makna dan dialek, identitas versi, izin serta status berkas. Jangan isi skor unsur yang tidak didengar. Dengarkan sumber berizin sebelum memilih batas frasa. Node hanya mengeksekusi keputusan JSON, tanpa AI atau pengunduh.
2. Pilih lima calon dari `data/hooks.json`, evaluasi seperti `data/editorial.json`, cek lima entri history terbaru, hindari ID berulang bila setara. Catat pilihan baru secara manual. Isi `hook`, `alt`, `vo.intro`, `bridge`, `end`. Jika penutup tanpa ucapan, kosongkan `vo.end.text` dan file, pertahankan durasi reaksi. Jangan bacakan arahan.
3. Atur `data/presets.json` untuk identitas suara dan suasana. Rekam satu orang dalam ruangan tenang. Simpan WAV terpisah sesuai `naskah-vo.txt` termasuk hook B di subfolder B preview. Isi `vo.*.file` dengan jalur relatif dari root Studio, misalnya `input/02/hook.wav`. Jangan potong fonem. Pilih semua take atau null semua. Tanpa VO, `seconds` memesan ruang hening; dengan VO, durasi hasil decode menggantikan slot dan menggeser shot berikutnya. Dengarkan diksi dan napas sendiri. Bukaan mulut mengikuti energi 33,3 ms, bukan fonem.
4. Untuk demo biarkan `demo:true` dan `music.x/y.file:null`, offset 0. Untuk lagu asli masukkan dua file lokal, `permission` berisi rujukan izin, `artist`, `title`, `verified:true` setelah validasi, `demo:false`. Jangan gunakan pengantar demo untuk mengklaim lirik asli. X: `language` en/id/jv dan `label` sesuai bahasa. Y: ar. `offset` detik dari sumber, `seconds` panjang cuplikan, `phrases[].at` detik relatif terhadap awal cuplikan mulai 0. Gunakan satu frasa pendek tiap waktu, Arab dalam urutan baca biasa. Jaga durasi keseluruhan 24, 32 detik tanpa memaksa tempo.
5. `shots` harus berurutan, minimal satu per cue mulai `at:0`. Di sini `at` adalah pecahan durasi cue, bukan offset file. `camera` = skala, x dan y pivot; `pose` mengacu nama PNG di `assets/02-Layer`; `gesture`, `prop`, `light`, `tilt` mengarahkan rig. Arahan tatapan dan pose akhir menjelaskan maksud. Koreksi pose visual berdasarkan preview. Tidak ada deteksi beat otomatis.
6. Ganti `01.json` dengan `02.json` pada tiga perintah. Periksa `timeline.json`, `cue-sheet.tsv`, `music.wav`, `vo.wav`, `audio-preview.wav` lalu preview tanpa suara. Periksa `report.json`, `qc.json`, `sheet-*.jpg`, `arab.png` dan dengarkan MP4 sebelum persetujuan. Batasan izin, VO atau bacaan belum jelas berarti jangan terbitkan.
