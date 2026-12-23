-- =====================================================
-- DATABASE AUTH SERVICE (auth_db)
-- =====================================================

CREATE DATABASE IF NOT EXISTS auth_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE auth_db;

DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nama        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('super_admin','admin','penyewa') NOT NULL DEFAULT 'penyewa',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Data awal (ID dipertahankan agar sesuai dengan service lain)
INSERT INTO users (id, nama, email, password, role) VALUES
  (1, 'Super Admin',  'super@cangkang.com',   'rahasia123', 'super_admin'),
  (2, 'Bu Rahma',     'admin@cangkang.com',   'admin123',   'admin'),
  (3, 'Budi Penyewa', 'penyewa@cangkang.com', 'penyewa123', 'penyewa');
