# Rami Lab • 01

Paket mandiri untuk satu uji komposisi video Rami di Windows. Ekstrak ke subfolder baru di lab. Tempel isi PROMPT-OMP.txt ke OMP jika ingin uji lengkap beserta laporan.

## Jalankan dari folder yang berisi README ini

Gunakan Node 24, Chrome, FFmpeg dan FFprobe dari lab. Jalur Windows standar memakai Chrome headless dengan profil sementara dan FFmpeg h264_amf. Tidak memerlukan npm install. Frame JPEG dikirim lewat pipe. Hanya empat frame pemeriksaan, video dan laporan yang disimpan per render sukses.

```powershell
node video-engine/render.cjs
```

Bila Chrome tidak terdeteksi, atur CHROME_PATH di sesi terminal. Bila encoding AMD gagal, jalankan uji CPU terpisah.

```powershell
$env:RAMI_ENCODER = "libx264"
node video-engine/render.cjs
```

## Audio dari Melody atau file lokal lainnya

Teruskan lokasi MP3 yang sudah tersedia dan angka detik mulai. Misalnya untuk potongan 12 detik mulai detik 42, ganti path di bawah ini. Audio perlu sepanjang setidaknya 54 detik. Gunakan audio yang lo punya izin pakai. Kalau sumbernya sudah WAV, langsung gunakan WAV.

```powershell
node video-engine/render.cjs "D:\Musik\lagu.mp3" 42
```

Ini integrasi lewat berkas lokal. Tidak ada pemanggilan CLI Melody, transkripsi otomatis, sinkronisasi bibir, penambahan harakat otomatis atau pengambilan lirik. Waktu adegan relatif terhadap awal klip, bukan awal lagu.

## Ganti isi

Edit data/scene.json sebagai UTF-8. Setiap lines.at memulai baris Latin dan arabicAt memunculkan baris Arab. Baris tetap terlihat sampai pasangan berikutnya. Gunakan satu kalimat pendek per bahasa. Bahasa Latin contoh Indonesia dapat diganti Jawa atau Inggris. Isi arabic sebagai Unicode dalam urutan baca biasa, jangan dibalik. Canvas mengatur arah teks kanan ke kiri untuk seluruh baris. Font lokal DM Sans dan Noto Naskh Arabic disertakan bersama lisensinya. Kalimat contoh dibuat untuk pengujian dan menyapa seorang perempuan dengan إِلَيْكِ. Musik hanya instrumental.

Daftar poses mengganti mata, alis, mulut dan kemiringan kepala. Gunakan nama file yang tersedia tanpa ekstensi. Waktu at dimulai dari nol dan berurutan naik. Untuk menambah variasi, salin layer yang sesuai dari Creator Kit V2 ke assets/sprites dengan struktur subfolder yang sama.

Setiap render menulis ke output/run-... dengan nama baru. Periksa report.json, Rami-Lab.mp4 dan empat gambar. Waktu mencakup pembuatan frame serta encoding. Video contoh yang dibagikan bersama paket dibuat memakai jalur alternatif Node Canvas dan libx264. Jalur alternatif RAMI_RENDERER=native hanya untuk lingkungan yang sudah memiliki @napi-rs/canvas. Hasil font dapat sedikit berbeda di Chrome. Tidak ada Remotion di dalam paket.
