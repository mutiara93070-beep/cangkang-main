# Daftar Endpoint API Cangkang (Microservices)

Semua request dari frontend dikirim ke **API Gateway** (`http://localhost:5000`). Endpoint dengan prefix `/internal` hanya digunakan untuk komunikasi antar service dan tidak diteruskan oleh gateway.

---

## 1. Routing API Gateway (`gateway/server.js` — Port `5000`)

| Prefix | Target Service | Keterangan |
|---|---|---|
| `/api/login`, `/api/register`, `/api/super` | Auth Service (`http://localhost:5001`) | Autentikasi & Super Admin |
| `/api/gedung`, `/uploads` | Property Service (`http://localhost:5002`) | Data properti, pencarian terdekat, & file foto |
| `/api/booking` | Booking Service (`http://localhost:5003`) | Pengajuan & persetujuan sewa |
| `/*` (statis) | `frontend/` | Menyajikan halaman HTML/JS/CSS |
| `/internal/*` | *(Diblokir / 404)* | Tidak diteruskan ke service mana pun |

---

## 2. Auth Service (`services/auth/server.js` — Port `5001`, DB: `auth_db`)

### Endpoint Publik (via Gateway `5000`)

| Method | Endpoint | Body / Header | Deskripsi |
|---|---|---|---|
| `POST` | `/api/register` | Body: `{ nama, email, password, role }` (`admin` / `penyewa`) | Mendaftarkan akun baru |
| `POST` | `/api/login` | Body: `{ email, password }` | Login dan mengembalikan `{ message, user }` |
| `GET` | `/api/super/stats` | Header: `x-user-id` (role `super_admin`) | Statistik total user, admin, penyewa, gedung, dan booking |
| `GET` | `/api/super/users` | Header: `x-user-id` (role `super_admin`) | Daftar seluruh pengguna |
| `DELETE` | `/api/super/users/:id` | Header: `x-user-id` (role `super_admin`) | Menghapus user (non-`super_admin`) beserta properti & booking terkait |

### Endpoint Internal (`5001` saja)

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/internal/users/:id` | Mengambil data ringkas 1 user (`id, nama, email, role`) |
| `GET` | `/internal/users?ids=1,2,3` | Mengambil data beberapa user sekaligus berdasarkan daftar ID |

---

## 3. Property Service (`services/property/server.js` — Port `5002`, DB: `property_db`)

### Endpoint Publik (via Gateway `5000`)

| Method | Endpoint | Parameter / Body | Deskripsi |
|---|---|---|---|
| `GET` | `/api/gedung` | - | Mengambil semua properti beserta `foto_utama` |
| `GET` | `/api/gedung/terdekat` | Query: `?lat=...&lng=...` | Pencarian properti radius ≤ 10 km (Haversine) |
| `GET` | `/api/gedung/owner/:owner_id` | Param: `owner_id` | Mengambil daftar properti milik pemilik tertentu |
| `GET` | `/api/gedung/:id` | Param: `id` | Detail 1 properti, array `fotos`, serta info pemilik dari Auth Service |
| `POST` | `/api/gedung` | Body: `{ owner_id, nama_gedung, kategori, deskripsi, harga, tipe_sewa, sisa_kamar, latitude, longitude, alamat }` | Menambah properti baru, mengembalikan `{ message, gedung_id }` |
| `PUT` | `/api/gedung/:id` | Body: `{ nama_gedung, kategori, deskripsi, harga, tipe_sewa, sisa_kamar, latitude, longitude, alamat }` | Memperbarui data properti |
| `DELETE` | `/api/gedung/:id` | Param: `id` | Menghapus properti & foto, serta membersihkan booking terkait di Booking Service |
| `POST` | `/api/gedung/:id/photos` | `multipart/form-data` field `fotos` (maks. 5 file) | Mengunggah foto properti ke `services/property/uploads/` |
| `GET` | `/uploads/:filename` | Param: `filename` | Mengakses file foto properti |

### Endpoint Internal (`5002` saja)

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/internal/stats` | Mengembalikan `{ total_gedung }` |
| `GET` | `/internal/gedung/owner/:owner_id` | Mengambil daftar properti milik `owner_id` |
| `GET` | `/internal/gedung/:id` | Mengambil data 1 properti beserta `foto_utama` |
| `PUT` | `/internal/gedung/:id/kurangi-kamar` | Mengurangi `sisa_kamar` sebanyak 1 (hanya jika `sisa_kamar > 0`) |
| `DELETE` | `/internal/gedung/owner/:owner_id` | Menghapus semua properti milik `owner_id` dan booking terkaitnya |

---

## 4. Booking Service (`services/booking/server.js` — Port `5003`, DB: `booking_db`)

### Endpoint Publik (via Gateway `5000`)

| Method | Endpoint | Parameter / Body | Deskripsi |
|---|---|---|---|
| `POST` | `/api/booking` | Body: `{ gedung_id, penyewa_id }` | Mengajukan sewa baru (mencegah duplikasi jika masih `pending`) |
| `GET` | `/api/booking/penyewa/:penyewa_id` | Param: `penyewa_id` | Riwayat booking penyewa (digabung dengan info gedung & pemilik via HTTP) |
| `GET` | `/api/booking/admin/:owner_id` | Param: `owner_id` | Daftar permintaan sewa masuk untuk pemilik (digabung dengan info penyewa) |
| `PUT` | `/api/booking/:id/status` | Body: `{ status }` (`disetujui` / `ditolak`) | Mengubah status booking; jika `disetujui`, otomatis mengurangi `sisa_kamar` di Property Service |

### Endpoint Internal (`5003` saja)

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/internal/stats` | Mengembalikan `{ total_booking, booking_pending }` |
| `DELETE` | `/internal/booking/gedung/:gedung_id` | Menghapus seluruh booking terkait `gedung_id` |
| `DELETE` | `/internal/booking/penyewa/:penyewa_id` | Menghapus seluruh booking milik `penyewa_id` |
