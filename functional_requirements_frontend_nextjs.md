# MiniShop Frontend (Next.js) — Functional Requirements

Dokumen ini mendefinisikan kebutuhan fungsional frontend MiniShop. Sumbernya adalah brief *Study Case — Technical Test Developer* dan kontrak API di README `backend-minishop` (Laravel REST API).

---

## 1. Ruang Lingkup

**Termasuk:**
- Toko publik: katalog, pencarian, filter kategori, detail produk, cart, checkout, konfirmasi order.
- Area admin di aplikasi yang sama: login, logout, CRUD produk, CRUD kategori, daftar dan detail order.
- Persist cart di `localStorage` (bonus brief, dikerjakan).

**Tidak termasuk** (mengikuti keterbatasan backend):
- Registrasi atau login customer.
- Payment gateway.
- Upload gambar (hanya input URL).
- Restore produk yang sudah di-soft delete.
- Ubah status atau hapus order.
- Halaman publik untuk melihat order lama.

---

## 2. Peran Pengguna

| Peran | Akses |
| --- | --- |
| Pengunjung (publik) | Katalog, detail produk, cart, checkout. Tanpa login. |
| Admin | Semua area `/admin/*`. Login dengan email dan password; backend memverifikasi `role === 'admin'`. |

---

## 3. Struktur Route

| Route | Deskripsi | Akses |
| --- | --- | --- |
| `/` | Katalog produk (list, search, filter, sort, pagination) | Publik |
| `/products/[slug]` | Detail produk (halaman penuh; juga dapat dibuka sebagai modal dari katalog) | Publik |
| `/cart` | Halaman cart dan form checkout | Publik |
| `/order/success` | Konfirmasi order berhasil | Publik |
| `/admin/login` | Form login admin | Publik |
| `/admin` | Redirect ke `/admin/orders` | Admin |
| `/admin/products` | Daftar produk | Admin |
| `/admin/products/new`, `/admin/products/[id]/edit` | Form tambah dan edit produk | Admin |
| `/admin/categories` | Daftar dan kelola kategori | Admin |
| `/admin/orders` | Daftar order | Admin |
| `/admin/orders/[id]` | Detail order | Admin |

---

## 4. Kebutuhan Fungsional — Toko Publik

### FR-CAT-01 Daftar produk
- [ ] Mengambil data dari `GET /api/products`.
- [ ] Kartu produk menampilkan: gambar (`image_url`), nama, harga (format Rupiah), indikator stok.
- [ ] Pagination memakai `meta.current_page`, `meta.last_page`, `meta.total`. Default `limit` 12.
- [ ] Produk dengan `stock = 0` tampil sebagai "Stok habis" dan tombol *Add to cart* dinonaktifkan.
- [ ] State wajib: *loading* (skeleton), *empty* ("Produk tidak ditemukan"), dan *error* dengan tombol coba lagi.

> **Catatan kontrak:** response list **tidak** memuat `category` maupun `description`. Brief meminta keduanya tampil di list. Pilihan:
> (a) kartu hanya menampilkan field yang tersedia dan kategori muncul di detail, atau
> (b) meminta backend menambahkan `category` dan `description` ke list.
> Spesifikasi ini mengikuti opsi (a) kecuali backend diubah.

### FR-CAT-02 Pencarian
- [ ] Input search dikirim sebagai query `search`, dengan *debounce* sekitar 400 ms.
- [ ] Mengubah kata kunci mereset `page` ke 1.
- [ ] Nilai search disimpan di URL query (`?search=...`) agar bisa dibagikan dan tetap ada saat refresh.

### FR-CAT-03 Filter kategori
- [ ] Daftar kategori dari `GET /api/categories`, ditampilkan beserta `products_count`.
- [ ] Memilih kategori mengirim `category=<slug>`. Tersedia opsi "Semua".
- [ ] Filter dapat dikombinasikan dengan search. Keduanya tersimpan di URL.

### FR-CAT-04 Pengurutan
- [ ] Opsi `sort`: `name`, `price`, `created_at`. Opsi `direction`: `asc`, `desc`.
- [ ] Default: `created_at` dengan `desc`.

### FR-CAT-05 Detail produk
- [ ] Mengambil data dari `GET /api/products/{slug}`.
- [ ] Menampilkan: gambar, nama, harga, deskripsi, kategori, stok, kontrol jumlah, dan tombol *Add to cart*.
- [ ] Slug tidak ditemukan (`404`) menampilkan halaman "Produk tidak ditemukan".

### FR-CART-01 Tambah ke cart
- [ ] Dapat dilakukan dari kartu list maupun halaman detail.
- [ ] Jika produk sudah ada di cart, quantity ditambah, bukan membuat baris baru.
- [ ] Quantity maksimum adalah `stock`. Jika terlampaui, tampilkan pesan dan jangan tambahkan.
- [ ] Item cart menyimpan: `product_id`, `slug`, `name`, `price`, `image_url`, `stock` (snapshot), `quantity`.

### FR-CART-02 Ubah quantity
- [ ] Tombol +/− dan input angka. Minimum 1, maksimum `stock`.
- [ ] Tombol + dinonaktifkan saat quantity sama dengan stok.

### FR-CART-03 Hapus item
- [ ] Tombol hapus per item dan aksi "Kosongkan cart" (dengan konfirmasi).

### FR-CART-04 Kalkulasi total
- [ ] Subtotal item = `price × quantity`. Total = jumlah seluruh subtotal.
- [ ] Harga dari API berupa string desimal (`"115000.00"`). Parse dengan hati-hati dan format ke Rupiah hanya di lapisan tampilan.
- [ ] Total di frontend hanya untuk tampilan. Nilai final ditentukan backend (`total_amount`).

### FR-CART-05 Persist cart
- [ ] Cart disimpan di `localStorage` dan dipulihkan saat refresh.
- [ ] Hindari *hydration mismatch*: render cart hanya setelah state dipulihkan di client.
- [ ] Data cart yang rusak atau tidak valid di storage diabaikan, lalu cart direset ke kosong.
- [ ] Badge jumlah item tampil di header pada semua halaman publik.
- [ ] Setelah checkout berhasil, cart dikosongkan.

### FR-CART-06 Sinkronisasi stok
- [ ] Snapshot `stock` di cart bisa kedaluwarsa. Saat halaman `/cart` dibuka, frontend menyegarkan data produk di cart melalui `GET /api/products/{slug}` untuk setiap item.
- [ ] Jika stok berubah: sesuaikan quantity ke stok terbaru dan beri tahu pengguna.
- [ ] Jika produk `404` (nonaktif atau terhapus): tandai item tidak tersedia dan blokir checkout sampai item dihapus.

### FR-CHK-01 Form checkout
- [ ] Field: `customer_name` (wajib), `customer_email` (wajib, format email).
- [ ] Validasi di sisi client sebelum mengirim; pesan error per field.
- [ ] Tombol *Checkout* dinonaktifkan jika cart kosong atau ada item tidak valid.

### FR-CHK-02 Submit checkout
- [ ] `POST /api/checkout` dengan body:
  ```json
  { "customer_name": "...", "customer_email": "...", "items": [{ "product_id": 6, "quantity": 2 }] }
  ```
- [ ] Tombol dikunci dan menampilkan *loading* selama request berjalan.
- [ ] Backend tidak mendukung `Idempotency-Key`, sehingga klik ganda bisa membuat dua order. Frontend wajib mencegah submit ganda.
- [ ] Status HTTP dan penanganannya:

| Status | Penanganan |
| --- | --- |
| `201` | Simpan response, kosongkan cart, arahkan ke `/order/success`. |
| `422` | Petakan `errors` ke form. Key seperti `items.0.quantity` dipetakan ke item cart pada indeks yang sama dan pesannya ditampilkan di baris item tersebut (misal "Stok Outdoor Gear 1 habis."). Setelah itu jalankan FR-CART-06. Cart tidak dikosongkan. |
| `429` | Tampilkan pesan "Terlalu banyak percobaan, coba lagi sebentar" (batas 10 request/menit). |
| `5xx` / jaringan | Pesan error umum dan tombol coba lagi. Cart tetap utuh. |

### FR-CHK-03 Konfirmasi order
- [ ] Halaman `/order/success` menampilkan: `order_number`, nama dan email pelanggan, daftar item (`product_name`, `price`, `quantity`, `subtotal`), `total_amount`, `status`, dan waktu.
- [ ] Backend tidak punya endpoint publik untuk membaca order, sehingga data berasal dari response `POST /api/checkout`. Simpan sementara di `sessionStorage` agar halaman tetap tampil saat refresh.
- [ ] Jika dibuka tanpa data order, arahkan ke `/`.
- [ ] Tersedia tautan "Lanjut belanja".

---

## 5. Kebutuhan Fungsional — Admin

### FR-AUTH-01 Login
- [ ] `POST /api/login` dengan `email` dan `password`. Response berisi `token` dan `user`.
- [ ] Error `422` dan kredensial salah ditampilkan pada form. Error `429` (5 request/menit per IP) menampilkan pesan tunggu.
- [ ] Jika berhasil, simpan token dan arahkan ke `/admin`.

### FR-AUTH-02 Proteksi route
- [ ] Semua `/admin/*` kecuali `/admin/login` mensyaratkan token.
- [ ] Tanpa token, arahkan ke `/admin/login`.
- [ ] Setiap request admin mengirim `Authorization: Bearer <token>`.
- [ ] Response `401` pada request admin: hapus token, arahkan ke login dengan pesan "Sesi berakhir".
- [ ] Response `403`: tampilkan halaman "Tidak punya akses".
- [ ] Token Sanctum tidak punya masa kedaluwarsa dan tidak ada refresh, sehingga satu-satunya penanda sesi habis adalah `401`.

> **Keputusan terbuka — penyimpanan token:**
> (a) `localStorage`: sederhana, tetapi terekspos ke XSS.
> (b) Cookie `httpOnly` melalui Route Handler / proxy Next.js: lebih aman dan memungkinkan proteksi route di middleware, tetapi lebih banyak kode.
> Untuk skala technical test, opsi (a) dapat diterima dan dicatat di Known Limitations.

### FR-AUTH-03 Logout
- [ ] `POST /api/logout`. Apa pun hasilnya, hapus token lokal dan arahkan ke login.

### FR-ADM-PRD-01 Daftar produk
- [ ] `GET /api/admin/products` dengan pagination (default `limit` 10).
- [ ] Filter: `search`, `category_id`, `status` (`active` / `trashed` / `all`, default `all`).
- [ ] Sort: `name`, `price`, `stock`, `created_at`, dengan `direction`.
- [ ] Kolom: gambar kecil, nama, kategori, harga, stok, status (aktif atau terhapus), aksi.
- [ ] Produk berstatus terhapus hanya tampil (read-only); tidak ada aksi edit, hapus, maupun restore.

### FR-ADM-PRD-02 Tambah produk
- [ ] `POST /api/admin/products`.
- [ ] Field: `name`, `category_id` (dropdown dari daftar kategori), `price`, `stock`, `description`, `image_url`.
- [ ] Validasi client: `price` ≥ 1000, `stock` ≥ 0 dan bilangan bulat, `image_url` berawalan `http://` atau `https://`.
- [ ] Error `422` dipetakan ke field masing-masing.
- [ ] Pratinjau gambar dari URL pada form.

### FR-ADM-PRD-03 Edit produk
- [ ] Data awal dari `GET /api/admin/products/{id}` (hanya produk aktif; `404` untuk produk terhapus).
- [ ] Simpan dengan `PUT` (penuh) atau `PATCH` (parsial). Form edit mengirim data penuh melalui `PUT`.

### FR-ADM-PRD-04 Hapus produk
- [ ] Dialog konfirmasi, lalu `DELETE /api/admin/products/{id}` (soft delete).
- [ ] Setelah berhasil, daftar dimuat ulang dan notifikasi sukses ditampilkan.

### FR-ADM-CAT-01 Kelola kategori
- [ ] Daftar dari `GET /api/admin/categories` (pagination, `search`, sort `name` / `created_at`), dengan `products_count`.
- [ ] Tambah dengan `POST` (field `name`; slug dibuat otomatis oleh backend).
- [ ] Edit dengan `PATCH` (nama dan slug diperbarui oleh backend).
- [ ] Detail dengan `GET /api/admin/categories/{id}` bila diperlukan form edit.

### FR-ADM-CAT-02 Hapus kategori (alur `409`)
- [ ] Kirim `DELETE /api/admin/categories/{id}`.
- [ ] Jika `409` tanpa `data.requires_confirmation`: kategori masih punya produk aktif. Tampilkan pesan dari backend dan jangan ulangi request.
- [ ] Jika `409` dengan `data.requires_confirmation = true`: tampilkan dialog dengan `message` dan `trashed_products_count`. Jika admin menyetujui, kirim ulang `DELETE ...?confirm=true`.
- [ ] Jika `200`: muat ulang daftar dan tampilkan notifikasi sukses.

### FR-ADM-ORD-01 Daftar order
- [ ] `GET /api/admin/orders` dengan pagination (default `limit` 10).
- [ ] Filter: `search` (nomor order, nama, atau email), `status` (`pending` / `completed` / `cancelled`), `date_from` dan `date_to` (format `YYYY-MM-DD`).
- [ ] Sort: `created_at`, `total_amount`, dengan `direction`.
- [ ] Kolom: `order_number`, pelanggan, `items_count`, `total_amount`, `status`, tanggal.
- [ ] Semua filter tersimpan di URL query.

### FR-ADM-ORD-02 Detail order
- [ ] `GET /api/admin/orders/{id}`.
- [ ] Menampilkan data pelanggan, status, total, dan daftar `items` (snapshot nama dan harga saat order).
- [ ] Read-only: tidak ada aksi ubah status atau hapus.

---

## 6. Kebutuhan Lintas Fitur

### Integrasi API
- [ ] Satu API client terpusat (base URL dari `NEXT_PUBLIC_API_URL`) yang menangani: header `Accept: application/json`, penyisipan token untuk request admin, dan normalisasi error.
- [ ] Normalisasi respons error:
  - `422` → `{ message, errors }`.
  - `409` → `{ success: false, message, data? }`.
  - `401`, `403`, `404`, `405`, `429`, `500` → `{ message }`.
- [ ] Respons paginated: baca `data`, `meta` (`current_page`, `limit`, `total`, `last_page`), dan `links`.
- [ ] Parameter `limit` maksimal 100. Frontend tidak mengirim nilai lebih besar.
- [ ] Backend mengizinkan CORS hanya untuk origin pada `FRONTEND_URL` (default `http://localhost:3000`).

### UX dan tampilan
- [ ] Responsif: mobile, tablet, desktop. Tabel admin dapat di-scroll horizontal atau berubah menjadi kartu pada layar kecil.
- [ ] Setiap data fetch punya state *loading*, *empty*, dan *error*.
- [ ] Notifikasi (toast) untuk aksi berhasil atau gagal.
- [ ] Dialog konfirmasi untuk aksi destruktif (hapus produk, hapus kategori, kosongkan cart).
- [ ] Format mata uang Rupiah (`Intl.NumberFormat('id-ID')`) dan tanggal lokal.
- [ ] Aksesibilitas dasar: label pada input, fokus terlihat, navigasi keyboard pada dialog, `alt` pada gambar.
- [ ] Gambar dari URL eksternal: sediakan *fallback* saat gagal dimuat. Domain gambar (misal `picsum.photos`) perlu dikonfigurasi di `next.config` jika memakai `next/image`.

### Keamanan sisi client
- [ ] Tidak menampilkan HTML mentah dari data API (hindari `dangerouslySetInnerHTML`).
- [ ] Token tidak dicatat ke log atau URL.

---

## 7. Konfigurasi

| Variabel | Contoh | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api` | Base URL API backend. |

Akun admin dev dari seeder: `admin@minishop.com` / `password`. Jangan di-hardcode di frontend.

---

## 8. Kriteria Penerimaan (Ringkas)

- [ ] Pengunjung dapat mencari, memfilter, mengurutkan, dan membuka detail produk; state tersimpan di URL.
- [ ] Cart tidak bisa melebihi stok, total dihitung benar, dan cart bertahan setelah refresh.
- [ ] Checkout sukses mengosongkan cart dan menampilkan ringkasan order. Checkout gagal karena stok (`422`) menandai item terkait tanpa menghapus cart.
- [ ] Klik ganda pada tombol checkout hanya mengirim satu request.
- [ ] Admin dapat login, melakukan CRUD produk dan kategori, serta melihat daftar dan detail order.
- [ ] Halaman admin tidak dapat diakses tanpa token; `401` mengembalikan pengguna ke login.
- [ ] Hapus kategori menangani ketiga kondisi (`409` produk aktif, `409` butuh konfirmasi, `200`).
- [ ] Semua halaman dapat dipakai pada lebar layar ponsel.

---

## 9. Known Limitations Frontend (Rencana)

- Token admin disimpan di sisi client dan tidak punya masa kedaluwarsa.
- Cart hanya tersimpan per browser; tidak sinkron antar perangkat.
- Konfirmasi order hilang setelah tab ditutup (tidak ada endpoint baca order publik).
- Stok divalidasi final oleh backend saat checkout; tampilan cart dapat sedikit tertinggal dari stok aktual.
- Produk yang di-soft delete tidak dapat dipulihkan dari UI.
- List produk tidak menampilkan kategori dan deskripsi karena tidak ada di response list (kecuali backend diubah).
