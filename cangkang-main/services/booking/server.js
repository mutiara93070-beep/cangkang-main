const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:5001';
const PROPERTY_SERVICE_URL = process.env.PROPERTY_SERVICE_URL || 'http://localhost:5002';

// === KONEKSI DATABASE BOOKING_DB ===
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
        console.error('❌ [Booking] Gagal terhubung ke MySQL:', err.message);
    } else {
        console.log('✅ [Booking] Berhasil terhubung ke database booking_db!');
        connection.release();
    }
});

// Helper HTTP antar service dengan timeout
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

// === AJUKAN SEWA (BOOKING) ===
app.post('/api/booking', (req, res) => {
    const { gedung_id, penyewa_id } = req.body;

    const checkQuery = 'SELECT id FROM bookings WHERE gedung_id = ? AND penyewa_id = ? AND status = "pending"';
    db.query(checkQuery, [gedung_id, penyewa_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });

        if (results.length > 0) {
            return res.status(400).json({
                message: 'Anda sudah memiliki pengajuan sewa yang sedang menunggu konfirmasi untuk properti ini.'
            });
        }

        const insertQuery = 'INSERT INTO bookings (gedung_id, penyewa_id) VALUES (?, ?)';
        db.query(insertQuery, [gedung_id, penyewa_id], (insertErr) => {
            if (insertErr) return res.status(500).json({ error: insertErr.message });
            res.status(201).json({ message: 'Berhasil mengajukan sewa! Silakan pantau di Dashboard Anda.' });
        });
    });
});

// === RIWAYAT BOOKING PENYEWA ===
app.get('/api/booking/penyewa/:penyewa_id', (req, res) => {
    const penyewaId = req.params.penyewa_id;

    const query = `
        SELECT id AS booking_id, gedung_id, status, tanggal_booking
        FROM bookings
        WHERE penyewa_id = ?
        ORDER BY tanggal_booking DESC
    `;

    db.query(query, [penyewaId], async (err, bookings) => {
        if (err) return res.status(500).json({ error: err.message });
        if (bookings.length === 0) return res.json([]);

        try {
            const uniqueGedungIds = [...new Set(bookings.map(b => b.gedung_id))];
            const gedungMap = new Map();

            await Promise.all(uniqueGedungIds.map(async (gid) => {
                try {
                    const g = await fetchServiceJson(`${PROPERTY_SERVICE_URL}/internal/gedung/${gid}`);
                    gedungMap.set(gid, g);
                } catch (e) {
                    if (e.status === 404) return;
                    throw e;
                }
            }));

            const ownerIds = [...new Set(
                [...gedungMap.values()].map(g => g.owner_id).filter(Boolean)
            )];
            const ownerMap = new Map();
            if (ownerIds.length > 0) {
                const owners = await fetchServiceJson(`${AUTH_SERVICE_URL}/internal/users?ids=${ownerIds.join(',')}`);
                for (const u of owners) ownerMap.set(u.id, u);
            }

            const results = bookings
                .filter(b => gedungMap.has(b.gedung_id))
                .map(b => {
                    const g = gedungMap.get(b.gedung_id);
                    const owner = ownerMap.get(g.owner_id) || {};
                    return {
                        booking_id: b.booking_id,
                        status: b.status,
                        tanggal_booking: b.tanggal_booking,
                        gedung_id: g.id,
                        nama_gedung: g.nama_gedung,
                        harga: g.harga,
                        tipe_sewa: g.tipe_sewa,
                        kategori: g.kategori,
                        alamat: g.alamat,
                        foto_utama: g.foto_utama || null,
                        nama_pemilik: owner.nama || null,
                        email_pemilik: owner.email || null
                    };
                });

            res.json(results);
        } catch (serviceErr) {
            res.status(503).json({
                message: 'Gagal mengambil detail gedung atau pemilik dari service lain.',
                error: serviceErr.message
            });
        }
    });
});

// === DAFTAR PERMINTAAN SEWA MASUK UNTUK ADMIN ===
app.get('/api/booking/admin/:owner_id', async (req, res) => {
    const ownerId = req.params.owner_id;

    let gedungList;
    try {
        gedungList = await fetchServiceJson(`${PROPERTY_SERVICE_URL}/internal/gedung/owner/${ownerId}`);
    } catch (serviceErr) {
        return res.status(503).json({
            message: 'Gagal mengambil data gedung milik admin dari Property service.',
            error: serviceErr.message
        });
    }

    if (!gedungList || gedungList.length === 0) {
        return res.json([]);
    }

    const gedungMap = new Map(gedungList.map(g => [g.id, g]));
    const gedungIds = gedungList.map(g => g.id);

    const query = `
        SELECT id AS booking_id, gedung_id, penyewa_id, status, tanggal_booking
        FROM bookings
        WHERE gedung_id IN (?)
        ORDER BY tanggal_booking DESC
    `;

    db.query(query, [gedungIds], async (err, bookings) => {
        if (err) return res.status(500).json({ error: err.message });
        if (bookings.length === 0) return res.json([]);

        try {
            const penyewaIds = [...new Set(bookings.map(b => b.penyewa_id))];
            const penyewaMap = new Map();
            if (penyewaIds.length > 0) {
                const users = await fetchServiceJson(`${AUTH_SERVICE_URL}/internal/users?ids=${penyewaIds.join(',')}`);
                for (const u of users) penyewaMap.set(u.id, u);
            }

            const results = bookings.map(b => {
                const g = gedungMap.get(b.gedung_id) || {};
                const penyewa = penyewaMap.get(b.penyewa_id) || {};
                return {
                    booking_id: b.booking_id,
                    status: b.status,
                    tanggal_booking: b.tanggal_booking,
                    nama_gedung: g.nama_gedung || null,
                    kategori: g.kategori || null,
                    nama_penyewa: penyewa.nama || null,
                    email_penyewa: penyewa.email || null
                };
            });

            res.json(results);
        } catch (serviceErr) {
            res.status(503).json({
                message: 'Gagal mengambil data penyewa dari Auth service.',
                error: serviceErr.message
            });
        }
    });
});

// === UPDATE STATUS BOOKING (SETUJUI / TOLAK) ===
app.put('/api/booking/:id/status', (req, res) => {
    const { status } = req.body;
    const bookingId = req.params.id;

    db.query('SELECT id, gedung_id FROM bookings WHERE id = ?', [bookingId], async (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        if (rows.length === 0) return res.status(404).json({ message: 'Booking tidak ditemukan' });

        const booking = rows[0];

        if (status === 'disetujui') {
            try {
                await fetchServiceJson(`${PROPERTY_SERVICE_URL}/internal/gedung/${booking.gedung_id}/kurangi-kamar`, {
                    method: 'PUT'
                });
            } catch (serviceErr) {
                return res.status(503).json({
                    message: 'Gagal mengurangi sisa kamar di Property service. Pastikan Property service berjalan.',
                    error: serviceErr.message
                });
            }
        }

        db.query('UPDATE bookings SET status = ? WHERE id = ?', [status, bookingId], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: updateErr.message });
            res.json({ message: `Permintaan sewa berhasil ${status}!` });
        });
    });
});

// === INTERNAL ENDPOINTS (TIDAK DITERUSKAN GATEWAY) ===
app.get('/internal/stats', (req, res) => {
    const query = `
        SELECT
            COUNT(*) AS total_booking,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS booking_pending
        FROM bookings
    `;
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        const row = results[0] || {};
        res.json({
            total_booking: Number(row.total_booking || 0),
            booking_pending: Number(row.booking_pending || 0)
        });
    });
});

app.delete('/internal/booking/gedung/:gedung_id', (req, res) => {
    db.query('DELETE FROM bookings WHERE gedung_id = ?', [req.params.gedung_id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Booking terkait gedung dihapus', affectedRows: result.affectedRows });
    });
});

app.delete('/internal/booking/penyewa/:penyewa_id', (req, res) => {
    db.query('DELETE FROM bookings WHERE penyewa_id = ?', [req.params.penyewa_id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Booking milik penyewa dihapus', affectedRows: result.affectedRows });
    });
});

const PORT = process.env.PORT || 5003;
app.listen(PORT, () => {
    console.log(`🚀 Booking Service berjalan di http://localhost:${PORT}`);
});
