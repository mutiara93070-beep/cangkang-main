-- =====================================================
-- DATABASE BOOKING SERVICE (booking_db)
-- =====================================================

CREATE DATABASE IF NOT EXISTS booking_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE booking_db;

DROP TABLE IF EXISTS bookings;

CREATE TABLE bookings (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  gedung_id        INT NOT NULL,
  penyewa_id       INT NOT NULL,
  status           ENUM('pending','disetujui','ditolak') NOT NULL DEFAULT 'pending',
  tanggal_booking  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Data awal (ID dipertahankan agar sesuai dengan service lain)
INSERT INTO bookings (id, gedung_id, penyewa_id, status) VALUES
  (1, 1, 3, 'pending');
