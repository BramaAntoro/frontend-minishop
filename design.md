# MiniShop — Design Guide

Panduan gaya untuk frontend Next.js MiniShop (toko publik dan admin). Dipakai bersama `functional_requirements_frontend_nextjs.md`. Semua nilai di sini adalah token; jangan menulis warna atau ukuran mentah di komponen.

---

## 1. Konsep

**Subjek:** toko perlengkapan outdoor (Adventure, Camping, Climbing, Cycling, Travel).
**Pengguna:** pengunjung yang mencari barang tertentu dengan cepat, dan admin yang mengelola data dengan cepat.
**Tugas utama desain:** membuat produk mudah ditemukan dan dibandingkan, lalu membuat cart dan checkout tanpa hambatan.

**Gagasan visual: penanda jalur (*trail blaze*).** Di jalur pendakian, arah ditunjukkan dengan sebuah persegi panjang vertikal yang dicat di batang pohon. MiniShop memakai bentuk itu sebagai satu-satunya aksen yang menonjol: penanda untuk kategori aktif, menu aktif, dan item yang butuh perhatian. Selebihnya antarmuka dibuat tenang: hijau pinus gelap, abu kebiruan terang, tanpa dekorasi tambahan.

**Pendukung (sangat halus):** pola garis kontur peta topografi, hanya di pita atas halaman katalog.

**Yang sengaja dihindari:**
- Latar krem dengan aksen terakota.
- Latar hitam dengan aksen hijau neon.
- Semua konten dipecah menjadi kartu identik dengan bayangan abu yang sama.
- Label huruf kapital berjarak lebar di atas setiap judul.
- Gradien sebagai hiasan.

---

## 2. Warna

| Token | Hex | Peran |
| --- | --- | --- |
| `fog` | `#EDF1F1` | Latar halaman |
| `snow` | `#FFFFFF` | Permukaan: kartu, input, dialog, tabel |
| `mist` | `#DCE5E3` | Latar sekunder: baris hover, area tidak aktif, garis kontur |
| `spruce` | `#17352D` | Teks utama, tombol utama, sidebar admin |
| `slate` | `#4A5B57` | Teks sekunder, label, placeholder penting |
| `line` | `#CBD5D3` | Pemisah dan border dekoratif |
| `stone` | `#7A8B87` | Border input dan kontrol (wajib 3:1) |
| `blaze` | `#F26A1B` | Penanda jalur: **hanya sebagai bentuk, bukan teks** |
| `glacier` | `#2B6F8F` | Tautan, status informasi/pending |
| `danger` | `#B3261E` | Error, hapus |
| `success` | `#2F7D4E` | Berhasil, status completed |

Variasi: hover tombol utama `#24493F`; area `danger` tipis `#FBEAE8`; `success` tipis `#E6F2EA`; `glacier` tipis `#E3EEF3`.

### Kontras terukur (WCAG)

| Pasangan | Rasio | Penggunaan |
| --- | --- | --- |
| `spruce` di `fog` | 11,65 | Teks isi |
| `spruce` di `snow` | 13,26 | Teks isi |
| `snow` di `spruce` | 13,26 | Teks tombol utama |
| `slate` di `snow` | 7,18 | Teks sekunder |
| `slate` di `fog` | 6,31 | Teks sekunder |
| `glacier` di `snow` | 5,57 | Tautan |
| `danger` di `snow` | 6,54 | Pesan error |
| `success` di `snow` | 5,04 | Pesan sukses |
| `stone` di `snow` | 3,58 | Border input |
| `blaze` di `snow` | 3,06 | Hanya bentuk non-teks |
| `blaze` di `fog` | 2,69 | **Tidak** untuk elemen penting sendirian |

### Aturan pemakaian
- `blaze` tidak pernah dipakai sebagai warna teks atau tombol. Ia selalu berupa penanda kecil (lihat bagian 6.1) yang menyertai teks bertinta `spruce`.
- Jangan membawa makna hanya lewat warna. Status selalu disertai teks atau ikon.
- Tidak ada mode gelap pada versi pertama.

---

## 3. Tipografi

| Peran | Font | Bobot | Dipakai untuk |
| --- | --- | --- | --- |
| Display | **Barlow Condensed** | 600, 700 | Judul halaman, nama produk, harga, angka total |
| Teks | **Public Sans** | 400, 500, 600 | Isi, form, tabel, tombol, navigasi |

Barlow Condensed berasal dari tradisi tanda jalan dan label peralatan, sehingga cocok untuk subjek outdoor. Public Sans netral dan terbaca di ukuran kecil untuk area admin.

```tsx
// app/layout.tsx
import { Barlow_Condensed, Public_Sans } from "next/font/google";

const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});
const sans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});
// <html className={`${display.variable} ${sans.variable}`}>
```

### Skala

| Token | Ukuran / line-height | Font | Contoh |
| --- | --- | --- | --- |
| `text-xs` | 12 / 16 | Teks | Keterangan, badge |
| `text-sm` | 14 / 20 | Teks | Tabel admin, label form |
| `text-base` | 16 / 26 | Teks | Isi, input |
| `text-lg` | 18 / 28 | Teks | Deskripsi produk |
| `display-sm` | 22 / 26 | Display | Nama produk di kartu |
| `display-md` | 28 / 32 | Display | Judul bagian |
| `display-lg` | 36 / 40 | Display | Judul halaman |
| `display-xl` | 48 / 50 | Display | Harga di detail produk, total order |

### Aturan
- Judul memakai *sentence case*, tanpa huruf kapital penuh dan tanpa penekanan satu kata dengan warna.
- Angka uang dan jumlah memakai `font-variant-numeric: tabular-nums` agar kolom rata.
- Lebar baris teks maksimal 65 karakter (`max-w-prose`).
- Input memakai minimal 16 px agar iOS tidak memperbesar halaman saat fokus.
- Format harga: `Rp 115.000` lewat `Intl.NumberFormat('id-ID')`, tanpa desimal.

---

## 4. Jarak, Radius, Bayangan

**Jarak:** kelipatan 4 px (4, 8, 12, 16, 24, 32, 48, 64). Padding halaman: 16 px (mobile), 24 px (md), 32 px (lg). Lebar konten maksimal 1200 px.

**Radius** (berbeda menurut tingkat hierarki, tidak satu nilai untuk semua):

| Token | Nilai | Dipakai untuk |
| --- | --- | --- |
| `r-mark` | 2 px | Penanda blaze, badge, chip |
| `r-ctrl` | 6 px | Tombol, input, kartu produk, tabel |
| `r-overlay` | 12 px | Dialog, drawer, toast |

**Bayangan:** tidak ada pada kartu dan tabel (pakai border `line`). Bayangan hanya untuk elemen yang melayang: dialog, dropdown, toast (`0 8px 24px rgba(23,53,45,0.16)`).

**Breakpoint:** `sm` 640, `md` 768, `lg` 1024, `xl` 1280.

---

## 5. Token (Tailwind v4)

```css
/* app/globals.css */
@import "tailwindcss";

@theme {
  --color-fog: #edf1f1;
  --color-snow: #ffffff;
  --color-mist: #dce5e3;
  --color-spruce: #17352d;
  --color-spruce-hover: #24493f;
  --color-slate: #4a5b57;
  --color-line: #cbd5d3;
  --color-stone: #7a8b87;
  --color-blaze: #f26a1b;
  --color-glacier: #2b6f8f;
  --color-danger: #b3261e;
  --color-success: #2f7d4e;

  --font-display: var(--font-display), "Arial Narrow", sans-serif;
  --font-sans: var(--font-sans), system-ui, sans-serif;

  --radius-mark: 2px;
  --radius-ctrl: 6px;
  --radius-overlay: 12px;
}

body {
  background: var(--color-fog);
  color: var(--color-spruce);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.6;
}

:focus-visible {
  outline: 2px solid var(--color-spruce);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px var(--color-snow);
}

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

> Jika proyek tidak memakai Tailwind, nama token yang sama dapat dipakai sebagai CSS variables.

---

## 6. Komponen

### 6.1 Penanda jalur (*blaze*)
Persegi panjang vertikal 4 × 16 px, `r-mark`, warna `blaze`.
- **Kategori aktif** di filter: penanda di sisi kiri item, teks `spruce` bobot 600.
- **Menu aktif** di sidebar admin: penanda di sisi kiri item.
- **Stok menipis** (≤ 5): penanda di samping teks "Sisa N".
- **Item cart bermasalah** (stok berubah, produk tidak tersedia): penanda di sisi kiri baris.
- Penanda hanya muncul saat ada makna. Jangan dipakai sebagai hiasan.

### 6.2 Tombol

| Varian | Tampilan | Dipakai untuk |
| --- | --- | --- |
| Utama | Latar `spruce`, teks `snow`, hover `spruce-hover` | Tambah ke keranjang, Checkout, Simpan |
| Sekunder | Latar `snow`, border `stone`, teks `spruce` | Batal, Kembali, filter |
| Bahaya | Latar `danger`, teks `snow` | Hapus (di dialog konfirmasi) |
| Teks | Tanpa latar, teks `glacier`, garis bawah saat hover | Tautan aksi kecil |

- Tinggi 44 px (target sentuh), padding horizontal 20 px, `r-ctrl`, bobot 600.
- Disabled: latar `mist`, teks `slate`, kursor `not-allowed`.
- Loading: spinner kecil di kiri label, label tetap terbaca, tombol dikunci.
- Teks tombol berupa kata kerja yang spesifik, tanpa tanda panah tambahan.

### 6.3 Input dan form
- Tinggi 44 px, latar `snow`, border 1 px `stone`, `r-ctrl`.
- Label di atas input, `text-sm` bobot 500. Teks bantuan di bawah, `text-xs` `slate`.
- Error: border `danger` 2 px, pesan `danger` di bawah input dengan ikon, `aria-describedby` terhubung.
- Pencarian: ikon kaca pembesar di kiri, tombol hapus di kanan saat ada isi.

### 6.4 Stepper jumlah
Tiga bagian dalam satu kontrol: tombol −, angka (input numerik), tombol +. Tinggi 40 px, border `stone`. Tombol + nonaktif saat jumlah sama dengan stok, dengan teks bantuan "Maksimal N".

### 6.5 Kartu produk
- Border 1 px `line`, latar `snow`, `r-ctrl`, tanpa bayangan.
- Gambar rasio 4:3, tanpa border radius ganda. *Fallback* saat gambar gagal: latar `mist` dengan ikon gunung sederhana.
- Isi: nama (`display-sm`, maksimal 2 baris), harga (`display-md`, tabular), indikator stok, tombol Tambah ke keranjang.
- Hover: border berubah ke `stone` (tanpa terangkat atau membesar).
- Stok 0: gambar diberi lapisan `fog` 60%, label "Stok habis", tombol nonaktif.

### 6.6 Filter kategori
- Desktop: daftar vertikal di sidebar 220 px, tiap item "Nama kategori" dan jumlah produk rata kanan; item aktif memakai penanda blaze.
- Mobile: baris chip yang bisa digulir horizontal; chip aktif berlatar `spruce` teks `snow`.

### 6.7 Cart
- Baris item: gambar 72 px, nama, harga satuan, stepper, subtotal (tabular, rata kanan), tombol hapus (ikon dengan `aria-label`).
- Ringkasan: total dalam `display-xl`, tombol Checkout. Desktop: sticky di kolom kanan. Mobile: bilah tetap di bawah layar berisi total dan Checkout.
- Badge jumlah di header: lingkaran `spruce` dengan angka `snow`. Satu momen gerak: saat item ditambahkan, badge membesar sebentar (150 ms).

### 6.8 Dialog dan drawer
Latar belakang `spruce` 50%, panel `snow`, `r-overlay`, bayangan overlay. Fokus terkunci di dalam, `Esc` menutup, fokus kembali ke pemicu. Dialog hapus berisi judul, konsekuensi dalam satu kalimat, tombol Batal (sekunder) dan tombol Hapus (bahaya).

### 6.9 Toast
Muncul di kanan bawah (mobile: bawah penuh), `r-overlay`, ikon dan teks pendek, hilang otomatis 4 detik, error tidak hilang otomatis. Teks toast memakai kata kerja yang sama dengan tombol pemicunya.

### 6.10 Badge status

| Status | Latar | Teks | Ikon |
| --- | --- | --- | --- |
| `completed` | `success` tipis | `success` | Centang |
| `pending` | `glacier` tipis | `glacier` | Jam |
| `cancelled` | `mist` | `slate` | Silang |
| Produk terhapus | `danger` tipis | `danger` | Tempat sampah |

Badge: `text-xs`, bobot 600, padding 2 × 8 px, `r-mark`. Selalu ada ikon dan teks.

### 6.11 Tabel admin
Latar `snow`, border `line`, header berlatar `mist` bobot 600, tinggi baris 52 px, hover baris `mist` 50%. Angka rata kanan (tabular). Di bawah `md`, tabel berubah menjadi daftar kartu bertumpuk atau dapat digulir horizontal di dalam kontainernya sendiri.

### 6.12 Pagination
Tombol Sebelumnya dan Berikutnya, dengan teks "Halaman X dari Y" di tengah. Tombol nonaktif di batas awal dan akhir. Total data ditampilkan di samping ("42 produk").

### 6.13 Skeleton
Blok `mist` dengan bentuk sesuai konten (gambar 4:3, dua baris teks). Tidak ada animasi berkedip; cukup statis agar tenang.

---

## 7. Tata Letak

### 7.1 Katalog (`/`)

```
┌──────────────────────────────────────────────────────────┐
│ MiniShop        [ cari produk...        ]       Cart (2) │ header, sticky
├──────────────────────────────────────────────────────────┤
│ ░ pita kontur halus ░  Perlengkapan outdoor              │ pita atas, tinggi 120 px
├───────────┬──────────────────────────────────────────────┤
│ Kategori  │  42 produk                   Urutkan: [ ▾ ] │
│ ▌Semua    │  ┌──────┐ ┌──────┐ ┌──────┐                  │
│  Camping  │  │ foto │ │ foto │ │ foto │                  │
│  Climbing │  │ nama │ │ nama │ │ nama │                  │
│  Cycling  │  │ Rp.. │ │ Rp.. │ │ Rp.. │                  │
│  Travel   │  │ [+]  │ │ [+]  │ │ [+]  │                  │
│           │  └──────┘ └──────┘ └──────┘                  │
│           │          ‹ Halaman 1 dari 4 ›                │
└───────────┴──────────────────────────────────────────────┘
```

- Teks rata kiri di seluruh halaman. Tidak ada teks rata tengah kecuali halaman konfirmasi.
- Grid produk: 2 kolom (< 768), 3 kolom (≥ 768 dengan sidebar), 4 kolom (≥ 1280).
- Field pencarian adalah titik fokus utama pita atas. Judul pita pendek dan fungsional, bukan slogan.
- Gambar dan penanda blaze adalah satu-satunya warna kuat di halaman.

### 7.2 Detail produk (`/products/[slug]`)

```
┌──────────────────────────────────────────────────────────┐
│ ‹ Kembali ke katalog                                     │
│ ┌────────────────────────┐  Camping                      │
│ │                        │  Outdoor Gear 6               │ display-lg
│ │         foto           │  Rp 115.000                   │ display-xl
│ │                        │  ▌Sisa 3                      │
│ └────────────────────────┘  deskripsi (maks 65 karakter) │
│                             [ − 1 + ]  [ Tambah ke keranjang ] │
└──────────────────────────────────────────────────────────┘
```
Mobile: gambar di atas, info di bawah, tombol Tambah ke keranjang menempel di bawah layar.

### 7.3 Cart dan checkout (`/cart`)

```
┌───────────────────────────────────┬──────────────────────┐
│ Keranjang (2 item)                │ Ringkasan            │
│ ┌ foto  Nama         [−1+]  Rp.. ┐│ Total      Rp 230.000│
│ ├───────────────────────────────┤ │ Nama   [____________]│
│ ▌ foto  Nama   Stok berubah       │ Email  [____________]│
│ └───────────────────────────────┘ │ [      Checkout     ]│
└───────────────────────────────────┴──────────────────────┘
```

### 7.4 Konfirmasi (`/order/success`)
Satu-satunya halaman yang rata tengah. Ikon centang `success`, judul "Pesanan berhasil dibuat", nomor order di `display-lg`, tabel ringkas item, total, tombol "Lanjut belanja".

### 7.5 Admin

```
┌────────────┬─────────────────────────────────────────────┐
│ MiniShop   │ Produk                       [ + Tambah ]   │
│ Admin      │ [cari...] [Kategori ▾] [Status ▾]           │
│ ▌Order     │ ┌─────────────────────────────────────────┐ │
│  Produk    │ │ foto  nama      kategori  harga  stok  ⋯ │ │
│  Kategori  │ └─────────────────────────────────────────┘ │
│            │            ‹ Halaman 1 dari 5 ›             │
│ Keluar     │                                             │
└────────────┴─────────────────────────────────────────────┘
```
- Sidebar 240 px, latar `spruce`, teks `snow`, item aktif dengan penanda blaze. Di bawah `lg`, sidebar menjadi drawer.
- Area admin lebih padat: teks dasar 14 px, tinggi kontrol 40 px.
- Form produk: satu kolom, lebar maksimal 640 px, pratinjau gambar di sisi kanan pada `lg`.

---

## 8. Gerak

- Tidak ada animasi masuk otomatis per bagian dan tidak ada efek hover di setiap kartu.
- Gerak yang diizinkan, semuanya merespons aksi pengguna:
  - Badge cart membesar 150 ms saat item ditambahkan.
  - Dialog dan drawer muncul dengan *fade* dan geser kecil 150–200 ms.
  - Toast muncul dan hilang dengan *fade* 150 ms.
- `prefers-reduced-motion` mematikan semuanya.

---

## 9. Bahasa dan Salinan

Bahasa Indonesia, nada lugas, kalimat sentence case, kata kerja aktif. Nama aksi sama di seluruh alur.

| Konteks | Teks |
| --- | --- |
| Tombol tambah | Tambah ke keranjang |
| Toast tambah | Ditambahkan ke keranjang |
| Tombol checkout | Checkout |
| Tombol simpan | Simpan perubahan |
| Toast simpan | Perubahan disimpan |
| Tombol hapus | Hapus |
| Toast hapus | Dihapus |
| Katalog kosong | Produk tidak ditemukan. Ubah kata kunci atau pilih kategori lain. |
| Cart kosong | Keranjang masih kosong. Lihat produk. |
| Stok habis | Stok habis |
| Stok menipis | Sisa 3 |
| Batas stok | Maksimal 5 |
| Stok berubah di cart | Stok tinggal 2. Jumlah disesuaikan. |
| Produk tak tersedia | Produk ini tidak tersedia lagi. Hapus dari keranjang untuk lanjut. |
| Gagal memuat | Produk gagal dimuat. Periksa koneksi, lalu coba lagi. |
| Terlalu banyak request (429) | Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi. |
| Sesi admin habis (401) | Sesi berakhir. Masuk lagi untuk melanjutkan. |
| Hapus kategori (butuh konfirmasi) | Kategori ini dipakai oleh 2 produk yang sudah dihapus. Jika dilanjutkan, produk tersebut dihapus permanen. |

Aturan: pesan error menyebut apa yang terjadi dan cara memperbaikinya, tidak meminta maaf, dan tidak menyalahkan pengguna. Pesan dari backend (`message`) dipakai apa adanya bila sudah jelas.

---

## 10. Aksesibilitas (Standar Minimum)

- [ ] Kontras teks ≥ 4,5:1 dan kontrol UI ≥ 3:1 (token pada bagian 2 sudah memenuhi).
- [ ] Fokus terlihat pada semua elemen interaktif (cincin `spruce` 2 px dengan jarak).
- [ ] Target sentuh minimal 44 × 44 px (kontrol admin padat minimal 40 px).
- [ ] Semua input punya label; error terhubung lewat `aria-describedby`.
- [ ] Tombol ikon punya `aria-label` (hapus, tambah, kurangi).
- [ ] Gambar produk punya `alt` berisi nama produk.
- [ ] Dialog mengunci fokus dan bisa ditutup dengan `Esc`.
- [ ] Perubahan jumlah cart dan toast diumumkan lewat `aria-live="polite"`.
- [ ] Status tidak hanya dibedakan oleh warna.
- [ ] Layout diuji pada lebar 360 px tanpa gulir horizontal pada halaman.

---

## 11. Ringkasan Prinsip

1. **Satu hal yang diingat:** penanda jalur `blaze`. Semua yang lain tenang.
2. **Struktur memberi makna:** border, penanda, dan status muncul karena ada informasi yang dibawa.
3. **Cepat dipindai:** judul condensed besar, angka tabular, tidak ada dekorasi yang bersaing dengan harga dan stok.
4. **Hierarki lewat radius dan ukuran, bukan bayangan.**
5. **Gerak hanya menjawab aksi pengguna.**
