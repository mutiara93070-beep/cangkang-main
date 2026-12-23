const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PROPERTY_SERVICE_URL = process.env.PROPERTY_SERVICE_URL || 'http://localhost:5002';
const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || 'http://localhost:5003';

// === KONEKSI DATABASE AUTH_DB ===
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
        console.error('❌ [Auth] Gagal terhubung ke MySQL:', err.message);
    } else {
        console.log('✅ [Auth] Berhasil terhubung ke database auth_db!');
        connection.release();
    }
});

// Helper HTTP antar service dengan timeout agar tidak crash jika service lain mati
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

// === REGISTER ===
app.post('/api/register', (req, res) => {
    const { nama, email, password, role } = req.body;
    const finalRole = (role === 'admin' || role === 'penyewa') ? role : 'penyewa';

    const query = 'INSERT INTO users (nama, email, password, role) VALUES (?, ?, ?, ?)';
    db.query(query, [nama, email, password, finalRole], (err) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ message: 'Email sudah terdaftar!' });
            }
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ message: 'Pendaftaran berhasil! Silakan login.' });
    });
});

// === LOGIN ===
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    const query = 'SELECT id, nama, email, role FROM users WHERE email = ? AND password = ?';
    db.query(query, [email, password], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });

        if (results.length === 0) {
            return res.status(401).json({ message: 'Email atau password salah!' });
        }

        res.json({
            message: 'Login sukses',
            user: results[0]
        });
    });
});

// === MIDDLEWARE SUPER ADMIN ===
function hanyaSuperAdmin(req, res, next) {
    const uid = parseInt(req.headers['x-user-id']);
    if (!uid) return res.status(401).json({ message: 'Tidak diizinkan' });
    db.query('SELECT role FROM users WHERE id = ?', [uid], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        if (rows.length === 0 || rows[0].role !== 'super_admin') {
            return res.status(403).json({ message: 'Khusus Super Admin' });
        }
        next();
    });
}

// === SUPER ADMIN: STATISTIK ===
app.get('/api/super/stats', hanyaSuperAdmin, (req, res) => {
    const query = `
        SELECT
            (SELECT COUNT(*) FROM users) AS total_user,
            (SELECT COUNT(*) FROM users WHERE role = 'admin') AS total_admin,
            (SELECT COUNT(*) FROM users WHERE role = 'penyewa') AS total_penyewa
    `;
    db.query(query, async (err, results) => {
        if (err) return res.status(500).json({ error: err.message });

        try {
            const [propertyStats, bookingStats] = await Promise.all([
                fetchServiceJson(`${PROPERTY_SERVICE_URL}/internal/stats`),
                fetchServiceJson(`${BOOKING_SERVICE_URL}/internal/stats`)
            ]);

            res.json({
                ...results[0],
                total_gedung: propertyStats.total_gedung ?? 0,
                total_booking: bookingStats.total_booking ?? 0,
                booking_pending: bookingStats.booking_pending ?? 0
            });
        } catch (serviceErr) {
            res.status(503).json({
                message: 'Gagal mengambil statistik dari Property atau Booking service. Pastikan semua service berjalan.',
                error: serviceErr.message
            });
        }
    });
});

// === SUPER ADMIN: DAFTAR USER ===
app.get('/api/super/users', hanyaSuperAdmin, (req, res) => {
    db.query('SELECT id, nama, email, role, created_at FROM users ORDER BY created_at DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// === SUPER ADMIN: HAPUS USER ===
app.delete('/api/super/users/:id', hanyaSuperAdmin, (req, res) => {
    const userId = req.params.id;

    db.query('SELECT id, role FROM users WHERE id = ?', [userId], async (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        if (rows.length === 0 || rows[0].role === 'super_admin') {
            return res.status(400).json({ message: 'User tidak ditemukan atau tidak boleh dihapus' });
        }

        try {
            await fetchServiceJson(`${PROPERTY_SERVICE_URL}/internal/gedung/owner/${userId}`, {
                method: 'DELETE'
            });
            await fetchServiceJson(`${BOOKING_SERVICE_URL}/internal/booking/penyewa/${userId}`, {
                method: 'DELETE'
            });
        } catch (serviceErr) {
            return res.status(503).json({
                message: 'Gagal membersihkan data terkait di Property atau Booking service.',
                error: serviceErr.message
            });
        }

        db.query("DELETE FROM users WHERE id = ? AND role <> 'super_admin'", [userId], (delErr, result) => {
            if (delErr) return res.status(500).json({ error: delErr.message });
            if (result.affectedRows === 0) {
                return res.status(400).json({ message: 'User tidak ditemukan atau tidak boleh dihapus' });
            }
            res.json({ message: 'User berhasil dihapus!' });
        });
    });
});

// === INTERNAL ENDPOINTS (TIDAK DITERUSKAN GATEWAY) ===
app.get('/internal/users/:id', (req, res) => {
    db.query('SELECT id, nama, email, role FROM users WHERE id = ?', [req.params.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: 'User tidak ditemukan' });
        res.json(results[0]);
    });
});

app.get('/internal/users', (req, res) => {
    const idsParam = req.query.ids;
    if (!idsParam) {
        return res.status(400).json({ message: 'Parameter ids wajib diisi' });
    }
    const ids = idsParam.split(',').map(id => parseInt(id, 10)).filter(id => !isNaN(id));
    if (ids.length === 0) return res.json([]);

    db.query('SELECT id, nama, email, role FROM users WHERE id IN (?)', [ids], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`🚀 Auth Service berjalan di http://localhost:${PORT}`);
});
