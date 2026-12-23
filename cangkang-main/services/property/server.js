const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:5001';
const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || 'http://localhost:5003';

// Folder uploads publik
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// === KONEKSI DATABASE PROPERTY_DB ===
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('❌ [Property] Gagal terhubung ke MySQL:', err.message);
    } else {
        console.log('✅ [Property] Berhasil terhubung ke database property_db!');
        connection.release();
    }
});

// Helper HTTP antar service
async function fetchServiceJson(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(5000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const err = new Error(data.message || data.error || `HTTP ${response.status}`);
        err.status = response.status;
        throw err;
    }
    return data;
}

// === KONFIGURASI MULTER ===
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, 'uploads'));
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'gedung-' + uniqueSuffix + ext);
    }
});
const upload = multer({ storage });

// === UPLOAD FOTO GEDUNG ===
app.post('/api/gedung/:id/photos', upload.array('fotos', 5), (req, res) => {
    const gedungId = req.params.id;
    const files = req.files;

    if (!files || files.length === 0) {
        return res.status(400).json({ message: 'Tidak ada foto yang diunggah' });
    }

    const values = files.map(file => [gedungId, file.filename]);
    const query = 'INSERT INTO gedung_photos (gedung_id, nama_file) VALUES ?';
    db.query(query, [values], (err) => {
        if (err) return res.status(500).json({ error: err.message });

        res.status(201).json({
            message: 'Foto berhasil disimpan',
            nama_file_tersimpan: files.map(f => f.filename)
        });
    });
});

// === PENCARIAN GEDUNG TERDEKAT (HAVERSINE) ===
app.get('/api/gedung/terdekat', (req, res) => {
    const userLat = parseFloat(req.query.lat);
    const userLng = parseFloat(req.query.lng);
    const radiusMaksimal = 10;

    if (!userLat || !userLng) {
        return res.status(400).json({ message: 'Latitude dan Longitude wajib dikirim' });
    }

    const query = `
        SELECT g.*, 
            (SELECT nama_file FROM gedung_photos gp WHERE gp.gedung_id = g.id LIMIT 1) as foto_utama,
            (6371 * ACOS(
                COS(RADIANS(?)) * COS(RADIANS(g.latitude)) * 
                COS(RADIANS(g.longitude) - RADIANS(?)) + 
                SIN(RADIANS(?)) * SIN(RADIANS(g.latitude))
            )) AS jarak_km 
        FROM gedung g
        HAVING jarak_km <= ?
        ORDER BY jarak_km ASC;
    `;

    db.query(query, [userLat, userLng, userLat, radiusMaksimal], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// === TAMBAH GEDUNG BARU ===
app.post('/api/gedung', (req, res) => {
    const { owner_id, nama_gedung, kategori, deskripsi, harga, tipe_sewa, sisa_kamar, latitude, longitude, alamat } = req.body;

    const query = `
        INSERT INTO gedung (owner_id, nama_gedung, kategori, deskripsi, harga, tipe_sewa, sisa_kamar, latitude, longitude, alamat)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(query, [owner_id, nama_gedung, kategori, deskripsi, harga, tipe_sewa, sisa_kamar, latitude, longitude, alamat], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        res.status(201).json({
            message: 'Gedung berhasil ditambahkan!',
            gedung_id: result.insertId
        });
    });
});

// === AMBIL GEDUNG BERDASARKAN OWNER ===
app.get('/api/gedung/owner/:owner_id', (req, res) => {
    const ownerId = req.params.owner_id;

    const query = `
        SELECT g.*, 
            (SELECT nama_file FROM gedung_photos gp WHERE gp.gedung_id = g.id LIMIT 1) as foto_utama
        FROM gedung g
        WHERE g.owner_id = ?
        ORDER BY g.created_at DESC
    `;

    db.query(query, [ownerId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// === UPDATE (EDIT) GEDUNG ===
app.put('/api/gedung/:id', (req, res) => {
    const { nama_gedung, kategori, deskripsi, harga, tipe_sewa, sisa_kamar, latitude, longitude, alamat } = req.body;
    const query = `
        UPDATE gedung 
        SET nama_gedung=?, kategori=?, deskripsi=?, harga=?, tipe_sewa=?, sisa_kamar=?, latitude=?, longitude=?, alamat=? 
        WHERE id=?`;

    db.query(query, [nama_gedung, kategori, deskripsi, harga, tipe_sewa, sisa_kamar, latitude, longitude, alamat, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Properti berhasil diperbarui!' });
    });
});

// === HAPUS GEDUNG ===
app.delete('/api/gedung/:id', async (req, res) => {
    const gedungId = req.params.id;

    try {
        await fetchServiceJson(`${BOOKING_SERVICE_URL}/internal/booking/gedung/${gedungId}`, {
            method: 'DELETE'
        });
    } catch (serviceErr) {
        return res.status(503).json({
            message: 'Gagal membersihkan data booking terkait di Booking service.',
            error: serviceErr.message
        });
    }

    const query = 'DELETE FROM gedung WHERE id = ?';
    db.query(query, [gedungId], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Properti berhasil dihapus!' });
    });
});

// === AMBIL SEMUA GEDUNG ===
app.get('/api/gedung', (req, res) => {
    const query = `
        SELECT g.*, 
            (SELECT nama_file FROM gedung_photos gp WHERE gp.gedung_id = g.id LIMIT 1) as foto_utama
        FROM gedung g
        ORDER BY g.created_at DESC
    `;

    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// === AMBIL DETAIL 1 GEDUNG BESERTA FOTO & PEMILIK ===
app.get('/api/gedung/:id', (req, res) => {
    const gedungId = req.params.id;
    const queryGedung = 'SELECT * FROM gedung WHERE id = ?';
    const queryPhotos = 'SELECT nama_file FROM gedung_photos WHERE gedung_id = ?';

    db.query(queryGedung, [gedungId], (err, resultsGedung) => {
        if (err) return res.status(500).json({ error: err.message });
        if (resultsGedung.length === 0) return res.status(404).json({ message: 'Properti tidak ditemukan' });

        db.query(queryPhotos, [gedungId], async (photoErr, resultsPhotos) => {
            if (photoErr) return res.status(500).json({ error: photoErr.message });

            const gedung = resultsGedung[0];
            gedung.fotos = resultsPhotos.map(p => p.nama_file);

            try {
                const owner = await fetchServiceJson(`${AUTH_SERVICE_URL}/internal/users/${gedung.owner_id}`);
                gedung.nama_pemilik = owner.nama;
                gedung.email_pemilik = owner.email;
                res.json(gedung);
            } catch (serviceErr) {
                return res.status(503).json({
                    message: 'Gagal mengambil data pemilik dari Auth service.',
                    error: serviceErr.message
                });
            }
        });
    });
});

// === INTERNAL ENDPOINTS (TIDAK DITERUSKAN GATEWAY) ===
app.get('/internal/stats', (req, res) => {
    db.query('SELECT COUNT(*) AS total_gedung FROM gedung', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results[0]);
    });
});

app.get('/internal/gedung/owner/:owner_id', (req, res) => {
    const query = `
        SELECT g.*,
            (SELECT nama_file FROM gedung_photos gp WHERE gp.gedung_id = g.id LIMIT 1) as foto_utama
        FROM gedung g
        WHERE g.owner_id = ?
    `;
    db.query(query, [req.params.owner_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.get('/internal/gedung/:id', (req, res) => {
    const query = `
        SELECT g.*,
            (SELECT nama_file FROM gedung_photos gp WHERE gp.gedung_id = g.id LIMIT 1) as foto_utama
        FROM gedung g
        WHERE g.id = ?
    `;
    db.query(query, [req.params.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: 'Properti tidak ditemukan' });
        res.json(results[0]);
    });
});

app.put('/internal/gedung/:id/kurangi-kamar', (req, res) => {
    const query = 'UPDATE gedung SET sisa_kamar = sisa_kamar - 1 WHERE id = ? AND sisa_kamar > 0';
    db.query(query, [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({
            message: 'Sisa kamar diperbarui',
            affectedRows: result.affectedRows
        });
    });
});

app.delete('/internal/gedung/owner/:owner_id', (req, res) => {
    const ownerId = req.params.owner_id;
    db.query('SELECT id FROM gedung WHERE owner_id = ?', [ownerId], async (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });

        try {
            for (const row of rows) {
                await fetchServiceJson(`${BOOKING_SERVICE_URL}/internal/booking/gedung/${row.id}`, {
                    method: 'DELETE'
                });
            }
        } catch (serviceErr) {
            return res.status(503).json({
                message: 'Gagal membersihkan data booking terkait gedung milik user di Booking service.',
                error: serviceErr.message
            });
        }

        db.query('DELETE FROM gedung WHERE owner_id = ?', [ownerId], (delErr, result) => {
            if (delErr) return res.status(500).json({ error: delErr.message });
            res.json({ message: 'Gedung milik owner dihapus', affectedRows: result.affectedRows });
        });
    });
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => {
    console.log(`🚀 Property Service berjalan di http://localhost:${PORT}`);
});
