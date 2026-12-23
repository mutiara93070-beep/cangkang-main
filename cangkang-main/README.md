# Cangkang - Pencarian Kos & Kontrakan (Versi Microservices)

> **Status:** sudah dimigrasi ke arsitektur microservices (`gateway/`, `services/auth/`, `services/property/`, `services/booking/`). Dapat dijalankan sekaligus di Windows lewat `start-all.bat`.

Web pencarian kos/kontrakan dengan geolocation (Leaflet + Haversine), multi-role (super_admin, admin/pemilik, penyewa), dibangun dengan Express + MySQL.

## Arsitektur

```mermaid
flowchart LR
  B[Browser] --> G[API Gateway :5000]
  G --> A[Auth Service :5001]
  G --> P[Property Service :5002]
  G --> K[Booking Service :5003]
  A --> DA[(auth_db)]
  P --> DP[(property_db)]
  K --> DK[(booking_db)]
  K -. data gedung .-> P
  K -. data user .-> A
```

| Service | Port | Database | Tanggung jawab |
|---|---|---|---|
| Gateway | 5000 | - | Menyajikan frontend dan meneruskan request |
| Auth | 5001 | `auth_db` (users) | Register, login, super admin |
| Property | 5002 | `property_db` (gedung, gedung_photos) | Data gedung, foto, pencarian terdekat |
| Booking | 5003 | `booking_db` (bookings) | Pengajuan dan persetujuan sewa |

## Struktur folder

```
gateway/              server.js
services/
  auth/               server.js, database.sql, .env
  property/           server.js, database.sql, .env, uploads/
  booking/            server.js, database.sql, .env
frontend/
```

## Endpoint (lewat gateway)

| Method | Endpoint | Service |
|---|---|---|
| POST | `/api/register`, `/api/login` | Auth |
| GET | `/api/super/stats`, `/api/super/users` | Auth |
| DELETE | `/api/super/users/:id` | Auth |
| GET, POST | `/api/gedung` | Property |
| GET | `/api/gedung/terdekat`, `/api/gedung/owner/:owner_id` | Property |
| GET, PUT, DELETE | `/api/gedung/:id` | Property |
| POST | `/api/gedung/:id/photos` | Property |
| POST | `/api/booking` | Booking |
| GET | `/api/booking/penyewa/:penyewa_id`, `/api/booking/admin/:owner_id` | Booking |
| PUT | `/api/booking/:id/status` | Booking |

## Komunikasi antar service

Setiap service hanya mengakses database miliknya. Data milik service lain diminta lewat HTTP.

- **Riwayat booking:** Booking mengambil data gedung dari Property dan data user dari Auth.
- **Booking disetujui:** Booking meminta Property mengurangi `sisa_kamar`.
- **Gedung atau user dihapus:** data terkait di service lain ikut dihapus lewat endpoint internal.
- **Statistik super admin:** Auth mengumpulkan jumlah data dari Property dan Booking.

Endpoint internal tidak diteruskan oleh gateway.

## Cara menjalankan

1. Siapkan MySQL, lalu import `database.sql` milik tiap service.
2. Isi `.env` di tiap service:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASS=
   DB_NAME=auth_db
   PORT=5001
   ```
   Sesuaikan `DB_NAME` dan `PORT` untuk service lain.
3. Di folder `gateway` dan tiap service, jalankan di terminal terpisah:
   ```
   npm install
   npm start
   ```
4. Buka http://localhost:5000

## Akun demo

| Role | Email | Password |
|---|---|---|
| Super Admin | super@cangkang.com | rahasia123 |
| Admin | admin@cangkang.com | admin123 |
| Penyewa | penyewa@cangkang.com | penyewa123 |

## Catatan keamanan

Password masih disimpan plaintext dan API belum memakai token/JWT. Cukup untuk tugas kuliah atau demo. Untuk produksi, gunakan bcrypt dan JWT.
