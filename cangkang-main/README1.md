# Cangkang - Pencarian Kos & Kontrakan

Web pencarian kos/kontrakan dengan geolocation (Leaflet + Haversine), multi-role (super_admin, admin/pemilik, penyewa), backend Express + MySQL.

## Cara menjalankan

1. **Siapkan MySQL** (XAMPP/Laragon/MySQL biasa) lalu import database:
   ```
   mysql -u root -p < backend/database.sql
   ```
   (atau import `backend/database.sql` lewat phpMyAdmin)

2. **Cek `backend/.env`** - sesuaikan `DB_USER` / `DB_PASS` dengan MySQL Anda.

3. **Install & jalankan backend:**
   ```
   cd backend
   npm install
   npm run dev      # atau: npm start
   ```
   Harus muncul: `Berhasil terhubung ke database cangkang_db!`

4. **Buka aplikasi:** http://localhost:5000  (frontend ikut disajikan oleh backend)

## Akun demo

| Role        | Email                  | Password    |
|-------------|------------------------|-------------|
| Super Admin | super@cangkang.com     | rahasia123  |
| Admin       | admin@cangkang.com     | admin123    |
| Penyewa     | penyewa@cangkang.com   | penyewa123  |

## Struktur

```
backend/   server.js (REST API), database.sql, uploads/, .env
frontend/  index, login, register, pencarian, detail, dashboard-admin, dashboard-penyewa, dashboard-super
```

## Catatan
- Password masih disimpan plaintext dan API belum memakai token/JWT. Cukup untuk tugas kuliah/demo; untuk produksi ganti dengan bcrypt + JWT.
- Frontend memanggil API di `http://localhost:5000`; jika port diubah, ganti di file frontend.
