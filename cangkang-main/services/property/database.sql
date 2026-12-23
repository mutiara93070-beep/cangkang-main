-- =====================================================
-- DATABASE PROPERTY SERVICE (property_db)
-- =====================================================

CREATE DATABASE IF NOT EXISTS property_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE property_db;

DROP TABLE IF EXISTS gedung_photos;
DROP TABLE IF EXISTS gedung;

CREATE TABLE gedung (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  owner_id     INT NOT NULL,
  nama_gedung  VARCHAR(150) NOT NULL,
  kategori     ENUM('kos-kosan','kontrakan') NOT NULL DEFAULT 'kos-kosan',
  deskripsi    TEXT,
  harga        BIGINT NOT NULL DEFAULT 0,
  tipe_sewa    ENUM('bulan','tahun') NOT NULL DEFAULT 'bulan',
  sisa_kamar   INT NOT NULL DEFAULT 0,
  latitude     DOUBLE NOT NULL,
  longitude    DOUBLE NOT NULL,
  alamat       VARCHAR(255),
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE gedung_photos (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  gedung_id   INT NOT NULL,
  nama_file   VARCHAR(255) NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_photo_gedung FOREIGN KEY (gedung_id)
    REFERENCES gedung(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Data awal (ID dipertahankan agar sesuai dengan service lain)
INSERT INTO gedung (id, owner_id, nama_gedung, kategori, deskripsi, harga, tipe_sewa, sisa_kamar, latitude, longitude, alamat) VALUES
  (1, 2, 'Kos Melati Putri',     'kos-kosan', 'Kamar bersih, AC, WiFi, kamar mandi dalam. Dekat stasiun.',            1500000, 'bulan', 5, -6.2349, 106.9896, 'Jl. Ahmad Yani, Bekasi Selatan'),
  (2, 2, 'Kos Anggrek Putra',    'kos-kosan', 'Kos putra, parkir luas, dapur bersama, listrik termasuk.',            1200000, 'bulan', 3, -6.2441, 106.9921, 'Jl. Kemakmuran, Bekasi Selatan'),
  (3, 2, 'Kontrakan Harapan',    'kontrakan', 'Rumah 2 kamar tidur, 1 kamar mandi, carport. Cocok untuk keluarga.', 18000000, 'tahun', 1, -6.2788, 107.0012, 'Jl. Raya Narogong, Bekasi'),
  (4, 2, 'Kontrakan Griya Asri', 'kontrakan', 'Rumah 3 kamar, dapur, halaman kecil, lingkungan aman.',              24000000, 'tahun', 2, -6.2215, 106.9770, 'Jl. Pekayon Jaya, Bekasi'),
  (5, 2, 'Kos Mawar Eksklusif',  'kos-kosan', 'Kos eksklusif full furnished, laundry, CCTV 24 jam.',                 2200000, 'bulan', 0, -6.2530, 107.0150, 'Jl. Cut Meutia, Bekasi Timur'),
  (6, 2, 'Kos Eksekutif Bekasi', 'kos-kosan', 'Kos eksklusif nyaman, AC, WiFi kencang, kamar mandi dalam, dekat pusat kota.', 1950000, 'bulan', 4, -6.2410, 106.9980, 'Jl. Ir. H. Juanda No. 114, Bekasi');

INSERT INTO gedung_photos (id, gedung_id, nama_file) VALUES
  (1, 1, 'foto1.jpg'),
  (2, 2, 'foto2.jpg'),
  (3, 3, 'foto3.jpg'),
  (4, 4, 'foto4.jpg'),
  (5, 5, 'foto5.jpg'),
  (6, 6, 'foto6.jpg');
