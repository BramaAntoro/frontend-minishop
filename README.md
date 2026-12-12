# MiniShop Frontend

## 1. Overview

MiniShop Frontend adalah aplikasi toko online berbasis Next.js. Pengunjung dapat melihat katalog, mencari dan memfilter produk, mengelola cart, melakukan checkout, serta melihat ringkasan order berhasil. Admin dapat login dan mengelola produk, kategori, serta membaca order melalui area `/admin`.

Frontend berkomunikasi dengan REST API Laravel pada repository `backend-minishop`. Cart disimpan di browser dan harga final order selalu ditentukan backend.

## 2. Tech Stack & Alasan

| Layer | Teknologi | Alasan |
| --- | --- | --- |
| Framework | Next.js `16.5.1` | App Router, routing berbasis file, dan optimasi produksi. |
| UI | React `19.3.1` | Komponen interaktif untuk katalog, cart, checkout, dan admin. |
| Bahasa | TypeScript | Tipe request/response API dan state lebih aman. |
| Styling | Tailwind CSS `4.3.3` | Responsive design dengan perubahan kode yang kecil. |
| API client | `fetch` terpusat di `lib/api.ts` | Header, token Sanctum, dan normalisasi error konsisten. |
| Penyimpanan client | `localStorage` dan `sessionStorage` | Persist cart dan ringkasan order tanpa endpoint order publik. |

## 3. Menjalankan Lokal

### Prasyarat

- Node.js dan npm.
- Backend Laravel berjalan, misalnya pada `http://127.0.0.1:8001`.

### Instalasi

```bash
git clone https://github.com/BramaAntoro/frontend-minishop.git
cd frontend-minishop
npm install
cp .env.example .env.local
```

Isi `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8001
```

Jalankan development server:

```bash
npm run dev
```

Buka `http://localhost:3000`.

### Data development

Data produk, kategori, admin, dan order dibuat oleh backend:

```bash
cd ../backend-minishop
php artisan migrate:fresh --seed
php artisan db:seed --class=OrderSeeder
```

Akun admin development: `admin@minishop.com` / `password`.

### Pemeriksaan kode

```bash
npm run lint
npx tsc --noEmit
```

## 4. Endpoint API yang Dipakai

Semua pemanggilan API dilakukan melalui `lib/api.ts`, `lib/catalog.ts`, `lib/checkout.ts`, `lib/adminProducts.ts`, `lib/adminCategories.ts`, dan `lib/adminOrders.ts`.

| Method | Endpoint | Akses | Pemakaian |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | Publik | Filter kategori katalog. |
| `GET` | `/api/products?search=&category=&page=&limit=&sort=&direction=` | Publik | Daftar katalog dan pagination. |
| `GET` | `/api/products/{slug}` | Publik | Detail produk dan refresh data cart. |
| `POST` | `/api/checkout` | Publik | Membuat order dari `customer_name`, `customer_email`, dan `items`. |
| `POST` | `/api/login` | Publik | Login admin dan menerima bearer token. |
| `POST` | `/api/logout` | Bearer | Logout admin. |
| `GET` | `/api/admin/products` | Admin | Daftar produk admin. |
| `POST` | `/api/admin/products` | Admin | Tambah produk. |
| `GET` | `/api/admin/products/{id}` | Admin | Detail produk. |
| `PATCH` | `/api/admin/products/{id}` | Admin | Edit produk. |
| `DELETE` | `/api/admin/products/{id}` | Admin | Soft delete produk. |
| `GET` | `/api/admin/categories` | Admin | Daftar kategori. |
| `POST` | `/api/admin/categories` | Admin | Tambah kategori. |
| `GET` | `/api/admin/categories/{id}` | Admin | Detail kategori. |
| `PATCH` | `/api/admin/categories/{id}` | Admin | Edit kategori. |
| `DELETE` | `/api/admin/categories/{id}?confirm=true` | Admin | Hapus kategori dengan konfirmasi permanen bila diperlukan. |
| `GET` | `/api/admin/orders` | Admin | Daftar order. |
| `GET` | `/api/admin/orders/{id}` | Admin | Detail order dan snapshot item. |

Contoh request checkout:

```json
{
  "customer_name": "Budi",
  "customer_email": "budi@example.com",
  "items": [{ "product_id": 1, "quantity": 2 }]
}
```

Contoh response sukses:

```json
{
  "success": true,
  "message": "Order berhasil dibuat.",
  "data": {
    "order_number": "ORD-20261212-ABC123",
    "total_amount": "230000.00",
    "status": "completed",
    "items": []
  }
}
```

Format error yang dipakai frontend:

```json
{ "message": "Data yang diberikan tidak valid.", "errors": { "customer_email": ["Email tidak valid."] } }
```

Request admin menyertakan:

```http
Authorization: Bearer <token>
```

## 5. Known Limitations

- Payment gateway belum tersedia; checkout langsung menghasilkan status order dari backend.
- Belum ada halaman publik untuk membaca order lama; ringkasan hanya tersedia setelah checkout melalui `sessionStorage`.
- Cart tersimpan per browser dan tidak tersinkron antar perangkat.
- Token admin disimpan di sisi client dan tidak memakai cookie `httpOnly`.
- UI frontend tidak menyediakan restore produk soft delete atau perubahan status order.
- Detail order hanya read-only.
- Jika backend tidak berjalan atau URL API salah, katalog, cart refresh, dan checkout tidak dapat mengambil data.
- URL gambar lokal membutuhkan backend aktif dan route `/storage` yang dapat diakses.
- Pengujian manual browser dan test end-to-end terhadap PostgreSQL perlu dijalankan bersama backend yang aktif.
