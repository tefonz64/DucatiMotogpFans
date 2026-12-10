# Ducati MotoGP Website

Vanilla HTML/CSS/JS + Vite + Three.js. Tanpa framework. Font di-host lokal (`@fontsource`), jadi tidak butuh Google Fonts.

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
```

Produksi:

```bash
npm run build      # hasil di dist/  (jangan edit isi dist)
npm run preview
```

## Struktur

```
index.html                  App shell: sidebar, 5 view, dialog profil & lightbox
src/
  main.js                   Titik masuk: font, CSS, modul
  data.js                   Data rider & livery + helper (meta tim, pencarian, jenis foto)
  router.js                 Router hash, sidebar, drawer mobile, siklus hidup showroom
  roster.js                 Riders & Liveries: kartu, filter, modal profil, lightbox
  home.js                   Overview: starting grid, panel tim, ticker, hitung angka, podium wall
  showroom/
    showroom.js             Viewer 3D (Three.js): start / pause / dispose
    specs.js                Data spesifikasi GP26 + sumber resmi
  styles/
    tokens.css              Warna, tipografi, bentuk
    base.css                Reset, tombol, ticker, komponen bersama
    shell.css               Sidebar, drawer, transisi antar halaman
    home.css  roster.css  profile.css  achievements.css  showroom.css
assets/
  Riders/ Liveries/         Foto asli (tidak diubah)
  Riders/web  Liveries/web  Versi ringan untuk kartu (±2 MB total, asli ±20 MB)
  Riders/gallery/           Foto galeri (W = podium, R = aksi balap)
  showroom-preview.jpg      Render 3D dari model GLB (untuk tile Overview)
  ducati-100victories-poster.jpg   Frame dari video (poster)
showroom.html               Redirect ke index.html#/showroom (tautan lama tetap hidup)
```

## Menambah / mengubah data

Semua data ada di `src/data.js`.

- **Foto galeri**: isi `gallery: { 2025: [...], 2026: [...] }` per rider. Akhiran nama file
  menentukan label otomatis: `_2025W.jpg` → "Podium", `_2025R.jpg` → "Aksi balap". Foto podium
  (W) otomatis muncul juga di *Podium Wall* pada menu Achievements.
- **Foto kartu baru**: simpan ukuran besar di `assets/Riders/`, lalu buat versi ringan (lebar ≤ 1000 px)
  di `assets/Riders/web/` dan arahkan `images` ke sana.

## Catatan desain (untuk presentasi)

Konsep: **"siaran balap"** — bahasa visual layar timing & grafis TV MotoGP, bukan template web gelap.

| Prinsip | Wujudnya di situs |
| --- | --- |
| Padat informasi, bukan kosong | Starting grid, ticker, panel tim, pita angka, mosaik highlight, podium wall, timeline |
| Satu aksen + warna tim sebagai kode | Merah Ducati; kuning VR46 & biru Gresini hanya sebagai penanda tim |
| Tipografi punya karakter | Barlow Condensed italic (judul), Barlow (isi), IBM Plex Mono (data/label timing) |
| Bentuk khas | Potongan sudut (chamfer) pada kartu & tombol, garis miring ala nomor balap |
| Ritme visual | Pita "kertas" terang di antara bagian gelap; teks outline vs solid |
| Foto sebagai konten utama | Potret rider, livery, foto podium/aksi, render 3D, frame video |
| Bukan "AI slop" | Tanpa glassmorphism, tanpa gradien ungu/pelangi, tanpa kartu seragam berbayang, tanpa emoji, tanpa glow dekoratif; setiap elemen membawa data nyata |
| Aksesibilitas | Kontras AA, fokus terlihat, navigasi keyboard (tab, panah), `<dialog>` native, `prefers-reduced-motion` dihormati |

## Sumber spesifikasi 3D Showroom

Halaman resmi Ducati: <https://www.ducati.com/jp/ja/racing/motogp/ducati-lenovo-team-bike-desmosedici-gp>
(diverifikasi 14 November 2026). Data yang tidak ada di sumber tidak ditampilkan; isi `value: null` di
`src/showroom/specs.js` untuk memunculkan "Not officially disclosed".

## Diagnostik development

Di `npm run dev`, konsol menyediakan `window.__showroom.debug()` (status rotasi, jarak kamera, posisi model).
Tidak ikut di build produksi.
