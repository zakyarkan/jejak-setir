# Jejak Setir 🚗

Website untuk mencatat km mengemudi lewat HP: pilih titik di peta, km dihitung otomatis, kumpulkan badge.

## Struktur file

```
index.html          ← kerangka halaman (urutan isi & tombol)
css/
  tema.css          ← ⭐ WARNA, FONT, SUDUT, TINGGI PETA (mulai dari sini)
  layout.css        ← header, navigasi bawah, lebar halaman
  komponen.css      ← tombol, chip, input, saklar, bintang, toast, panel bawah
  beranda.css       ← kartu total km, kotak statistik, grafik mingguan
  catat.css         ← peta, input titik, kotak km, pin peta
  riwayat.css       ← kartu perjalanan, panel detail, panel backup
  badge.css         ← medali, warna tiap badge, popup badge baru
js/
  config.js         ← ⭐ DAFTAR BADGE, kendaraan default, lokasi awal peta
  utils.js          ← fungsi bantu (format angka/tanggal)
  storage.js        ← simpan data ke browser
  hitung.js         ← hitung total km, hari beruntun, badge
  tampilan.js       ← isi halaman Beranda, Riwayat, Badge
  editor.js         ← halaman Catat (peta, cari tempat, rute, simpan)
  detail.js         ← panel detail perjalanan
  pengaturan.js     ← backup, impor, daftar kendaraan
  selebrasi.js      ← popup badge baru
  app.js            ← navigasi, instal aplikasi, menjalankan aplikasi (dimuat terakhir)
icons/              ← ikon aplikasi (PNG)
manifest.webmanifest← nama & ikon aplikasi saat diinstal
sw.js               ← service worker (syarat instal + bisa dibuka saat sinyal lemah)
```

**Penting:** setiap kali mengubah file CSS/JS, buka `sw.js` lalu naikkan `VERSION` (misalnya `'v1'` → `'v2'`) supaya aplikasi di HP mengambil versi terbaru.

## Contoh ubah tampilan
- **Ganti warna aksen kuning** → `css/tema.css`, ubah `--accent`.
- **Ganti warna header & kartu gelap** → `css/tema.css`, ubah `--road` dan `--road-2`.
- **Ganti warna garis rute** → `css/tema.css`, ubah `--route`.
- **Matikan mode gelap otomatis** → hapus blok `@media (prefers-color-scheme: dark)` di `css/tema.css`.
- **Ganti font** → ganti link Google Fonts di `index.html`, lalu ubah `--font` di `css/tema.css`.
- **Peta lebih tinggi** → `css/tema.css`, ubah `--map-height` (misalnya `55vh`).
- **Ganti warna medali** → `css/badge.css`, bagian `.t-gold`, `.t-silver`, dan seterusnya.
- **Tambah atau ubah badge** → `js/config.js`, bagian `BADGES`.

Catatan: jangan ubah urutan `<script>` dan `<link>` di `index.html`, dan jangan ubah `LS_KEY` di `config.js` (data lama tidak akan terbaca).

## Deploy ke GitHub Pages
**Dari laptop/PC (paling mudah):**
1. Buat repo baru, misalnya `jejak-setir` (Public).
2. **Add file → Upload files**. Seret **isi** folder ini (index.html, folder `css`, folder `js`) sekaligus, lalu klik **Commit changes**.
3. **Settings → Pages** → *Deploy from a branch* → `main` / `(root)` → **Save**.
4. Tunggu 1–2 menit. Website aktif di `https://USERNAME.github.io/jejak-setir/`.

**Dari HP:** web GitHub di HP tidak bisa upload folder. Pakai **Add file → Create new file**, ketik nama file lengkap dengan foldernya (misalnya `css/tema.css`), tempel isinya, lalu commit. Ulangi untuk setiap file.

Setelah aktif, buka link-nya di Chrome HP, lalu pilih ⋮ → **Tambahkan ke layar utama**.

## Soal data
Data tersimpan di browser HP, tidak di GitHub. Rutin tekan **Backup** dan simpan file `.json`-nya. Memperbarui file di GitHub tidak menghapus data, asalkan alamat link-nya tetap sama.

Kalau sebelumnya sudah memakai versi satu file, cukup ganti isi repo dengan file-file ini. Data perjalanan tetap terbaca.
