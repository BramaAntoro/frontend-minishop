# AI Usage — MiniShop API

## AI Tools yang Digunakan
- **Codex** 

## Contoh Prompt Krusial

### 1. Logika Checkout, Validasi Stok & Konkurensi 
TUGAS: sisi publik toko, yaitu katalog, cart (persist localStorage), checkout, dan halaman "Order berhasil". JANGAN ubah area /admin, auth, dan backend. Kerjakan BERURUTAN dalam 4 bagian; setelah tiap bagian jalankan cek singkatnya sebelum lanjut.

ENDPOINT BACKEND (publik, tanpa login):
- GET /api/categories → data: [{ id, name, slug, products_count }] (tanpa pagination)
- GET /api/products?search=&category=<slug>&page=&limit=&sort=&direction=
  - limit default 12, maks 100; sort: name | price | created_at; direction: asc | desc
  - response: { data: [...], meta: { current_page, limit, total, last_page }, links: { next, prev } }
  - PERIKSA respons nyata (curl/browser): jika item list tidak memuat category/description, tampilkan hanya field yang ada dan laporkan di ringkasan akhir. Jangan menebak field.
- GET /api/products/{slug} → detail: id, name, slug, price (string desimal), description, image_url, stock, category { id, name, slug }; 404 { message } jika tidak ada.
- POST /api/checkout (throttle 10/menit per IP):
  body { customer_name, customer_email, items: [{ product_id, quantity }] }
  - 201 { success, message, data: { id, order_number, customer_name, customer_email, total_amount, status, created_at, items: [{ product_id, product_name, price, quantity, subtotal }] } }
  - 422 { message, errors: { "items.0.quantity": ["Stok X tidak mencukupi. Tersisa N."], "items.1.product_id": ["Produk tidak ditemukan atau sudah tidak tersedia."], "customer_name": [...], "customer_email": [...], "items": [...] } }
  - 429 { message } jika terlalu sering; 500 { message }.
  - Aturan backend: product_id tidak boleh duplikat, quantity integer 1-1000, maks 50 item, nama maks 100, email maks 150. Harga/total dari klien DIABAIKAN (server menghitung sendiri).
- Format gagal ada dua bentuk: { message } dan { message, errors }. lib/api.ts sudah menanganinya.

=== BAGIAN 1: KATALOG ===
- Header: logo, link Katalog, ikon cart dengan badge jumlah item (dari CartContext; sementara 0 sampai bagian 2), footer.
- / (katalog): grid responsif (1 kolom mobile, 2 tablet, 3-4 desktop).
  - ProductCard: gambar, nama, harga (Rupiah), kategori (jika tersedia), badge "Stok habis" jika stock 0, tombol "Tambah ke keranjang" (nonaktif jika stok 0). Kartu mengarah ke detail.
  - Search nama (debounce 400 ms), filter kategori (dari /api/categories), sorting (terbaru, harga naik/turun, nama), pagination dari meta (limit).
  - State di URL query (?search=&category=&sort=&direction=&page=); ubah filter → reset page 1; hindari race condition (AbortController).
  - State lengkap: skeleton, kosong ("Produk tidak ditemukan" + tombol reset filter), error + coba lagi.
- /products/[slug]: gambar besar, nama, harga, deskripsi, kategori, info stok ("Tersisa N" jika <= 5, "Stok habis" jika 0), pemilih jumlah (1..stok), tombol "Tambah ke keranjang". 404 ramah jika slug tidak ada. Beri metadata title per produk.
- Gambar: pakai next/image dengan domain dikonfigurasi di next.config (mis. picsum.photos); gambar null/rusak → placeholder. Jika domain lain muncul dan error, fallback <img> biasa.
CEK BAGIAN 1: search, filter, kombinasi, pagination, refresh di URL ber-query, slug tidak ada, mobile.

=== BAGIAN 2: CART + PERSIST ===
- context/CartContext.tsx + hook useCart (useReducer). Item: { productId, slug, name, price (string), imageUrl, stock, quantity }.
- Aksi: addItem(product, qty=1), setQuantity(productId, qty), removeItem(productId), clear(), refresh().
- Aturan:
  - Menambah produk yang sudah ada → quantity bertambah, bukan baris baru.
  - quantity minimal 1 (kurang dari 1 → konfirmasi hapus atau tombol hapus terpisah), TIDAK boleh melebihi stock. Jika melebihi → clamp ke stock dan tampilkan pesan "Maksimal N sesuai stok". Produk stok 0 tidak bisa ditambahkan.
  - Input quantity: hanya integer; teks kosong/negatif/desimal ditangani tanpa crash.
  - Total dihitung dengan integer (sen) dari string desimal, BUKAN float: subtotal per item = price x quantity, total = jumlah subtotal; format Rupiah hanya saat tampil. Total ini hanya perkiraan tampilan; tulis catatan kecil "Total final dihitung saat checkout".
- Persist: simpan ke localStorage (key dengan versi, mis. "minishop_cart_v1"); semua akses dibungkus try/catch; data korup/format salah → abaikan dan mulai cart kosong (jangan crash). Hindari hydration mismatch (baca localStorage setelah mount; tampilkan skeleton badge/cart sampai siap). Sinkron antar tab lewat event 'storage'. Batasi jumlah item sesuai maks backend (50).
- Penyegaran data (refresh): saat halaman /cart dan /checkout dibuka, ambil ulang tiap item via GET /api/products/{slug} (paralel, dengan batas wajar):
  - harga/stok/nama diperbarui dari server;
  - quantity > stok baru → clamp + tandai item "Stok berubah";
  - harga berubah → tandai "Harga berubah" (tampilkan harga baru);
  - 404 → tandai "Produk tidak tersedia lagi", item tidak bisa di-checkout sampai dihapus;
  - gagal jaringan → pakai data lokal, tampilkan peringatan kecil, jangan menghapus cart.
- Aktifkan tombol "Tambah ke keranjang" di kartu dan halaman detail (toast "Ditambahkan ke keranjang" + tautan Lihat keranjang). Badge header = jumlah total quantity.
- /cart: daftar item (gambar, nama, harga satuan, kontrol qty +/-/input, subtotal, tombol hapus), ringkasan total, tombol "Lanjut ke Checkout" (nonaktif jika cart kosong atau ada item bermasalah), "Kosongkan keranjang" (pakai ConfirmDialog). Cart kosong → EmptyState + tombol ke katalog. Responsif (tabel di desktop, kartu di mobile).
CEK BAGIAN 2: tambah dari list dan detail, tambah produk sama dua kali, qty melebihi stok (di-clamp + pesan), stok 0 tidak bisa ditambah, ubah qty, hapus, total benar (uji harga desimal), refresh browser (cart tetap), dua tab sinkron, localStorage diisi JSON rusak (tidak crash), ubah stok produk di admin lalu buka /cart (ter-clamp + tanda), hapus produk di admin lalu buka /cart (tandai tidak tersedia).

=== BAGIAN 3: CHECKOUT ===
- /checkout: ringkasan cart (read-only) + form: Nama (wajib, maks 100, trim), Email (wajib, format email, maks 150, trim). Validasi client ringan; backend sumber kebenaran. Cart kosong → redirect ke /cart.
- Submit: kirim { customer_name, customer_email, items } dengan items persis sesuai urutan cart dan HANYA { product_id, quantity } (jangan kirim harga/total).
- Tombol "Buat Pesanan" nonaktif + spinner saat proses; cegah klik ganda (guard di handler, bukan hanya disabled).
- Penanganan hasil:
  - 201 → simpan data order ke sessionStorage (key "minishop_last_order"), kosongkan cart (state + localStorage), redirect ke /order-success. Urutan: simpan order dulu, baru kosongkan cart.
  - 422: petakan "customer_name"/"customer_email" ke field form; "items.{i}.quantity" dan "items.{i}.product_id" ke item cart pada indeks i (tampilkan pesan backend di baris item tersebut); "items" ke pesan umum di atas form. Setelah itu panggil refresh() agar stok terbaru tampil dan quantity otomatis ter-clamp; cart TIDAK dikosongkan; user bisa menyesuaikan lalu mencoba lagi. Item product_id tidak tersedia → tawarkan tombol "Hapus item".
  - 429 → pesan "Terlalu banyak percobaan. Coba lagi beberapa saat lagi."; 500/jaringan → pesan umum, cart tetap utuh, bisa coba lagi.
- Pesan non-field di atas form (aria-live), fokus pindah ke error pertama.
CEK BAGIAN 3: checkout sukses (stok berkurang: cek di katalog dan admin produk; order muncul di admin order), nama/email kosong atau email salah, qty melebihi stok yang diubah dari admin (422 tampil di item yang benar, cart tidak hilang), satu item valid + satu stok kurang (seluruh checkout gagal, tidak ada stok berkurang), produk dihapus dari admin saat di cart, klik ganda cepat (hanya satu order), request ke-11 dalam semenit (429), server mati (cart tetap).

=== BAGIAN 4: ORDER BERHASIL ===
- /order-success: baca data dari sessionStorage dan tampilkan: judul "Order berhasil", nomor order, tanggal (format Indonesia, Asia/Jakarta), nama dan email pelanggan, status, tabel item (snapshot: product_name, price, quantity, subtotal), total (total_amount dari server). Tombol "Lanjut Belanja".
- Jika data tidak ada (refresh setelah ditutup, akses langsung) → pesan "Ringkasan order tidak tersedia. Order Anda tetap tersimpan." + tombol ke katalog. Jangan menampilkan error teknis.
- Tampilan cetak sederhana (@media print): sembunyikan header/tombol.
CEK BAGIAN 4: tampil lengkap setelah checkout, refresh (data masih ada di tab yang sama), buka langsung /order-success di tab baru (pesan ramah), cart sudah kosong dan badge 0.

ATURAN UMUM:
- Semua pemanggilan API lewat lib/api.ts (buat lib/catalog.ts, lib/checkout.ts). Tanpa fetch manual di komponen. Type: Product, ProductDetail, Category, PaginationMeta (limit), CartItem, CheckoutPayload, Order, OrderItem.
- Nominal selalu string desimal dari API; aritmatika dengan integer (sen); format Rupiah hanya saat tampil.
- Teks dirender sebagai teks biasa (tanpa HTML mentah). Pesan UI bahasa Indonesia. Jangan hardcode URL API. Jangan menyimpan data sensitif selain isi cart di storage.
- Responsif mobile-first, aksesibilitas dasar (label, alt, aria-live untuk error dan toast, fokus terlihat, focus trap dialog).
- Komponen kecil dan reusable (ProductCard, QuantityInput, CartItemRow, CartSummary, OrderSummary).
- Jika menemukan ketidaksesuaian antara README backend dan respons API nyata, laporkan; jangan diam-diam mengakali.

SETELAH SELESAI, tampilkan: struktur folder, daftar komponen baru dan yang dipakai ulang, temuan ketidaksesuaian API, dan hasil cek manual tiap bagian di atas. Pastikan halaman /admin tetap normal (tanpa regresi).

## Catatan Penggunaan
Seluruh hasil implementasi dan pengujian tetap diperiksa dan diverifikasi secara manual agar sesuai dengan kebutuhan *endpoint*, format respons, dan aturan bisnis aplikasi.