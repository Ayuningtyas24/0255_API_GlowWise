const pool = require('../config/db');

// GET /api/routines (Read & Search/Filter berdasarkan waktu AM/PM atau hari)
const getMyRoutines = async (req, res) => {
    try {
        const { waktu_rutinitas, hari } = req.query;
        let query = `
            SELECT r.*, p.nama_produk, p.merk, p.kategori, p.foto_url, i.nama_bahan
            FROM daily_routines r
            JOIN skincare_products p ON r.product_id = p.id
            LEFT JOIN skincare_ingredients i ON p.ingredient_id = i.id
            WHERE r.user_id = $1
        `;
        const params = [req.user.id];

        if (waktu_rutinitas) {
            params.push(waktu_rutinitas.toUpperCase());
            query += ` AND r.waktu_rutinitas = $${params.length}`;
        }
        if (hari) {
            params.push(hari);
            query += ` AND LOWER(r.hari) = LOWER($${params.length})`;
        }

        query += ' ORDER BY r.waktu_rutinitas ASC, r.urutan_langkah ASC';
        const result = await pool.query(query, params);
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('getMyRoutines error:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil jadwal rutinitas' });
    }
};

// POST /api/routines (Create)
const createRoutine = async (req, res) => {
    try {
        const { product_id, waktu_rutinitas, urutan_langkah, hari } = req.body;
        if (!product_id || !waktu_rutinitas) {
            return res.status(400).json({ success: false, message: 'Produk dan waktu rutinitas (AM/PM) wajib diisi' });
        }

        const dup = await pool.query(
            'SELECT id FROM daily_routines WHERE user_id = $1 AND product_id = $2 AND waktu_rutinitas = $3',
            [req.user.id, product_id, waktu_rutinitas.toUpperCase()]
        );
        if (dup.rows.length > 0) {
            return res.status(409).json({ success: false, message: 'Produk ini sudah ada di dalam jadwal rutinitas Anda' });
        }

        const result = await pool.query(
            `INSERT INTO daily_routines (user_id, product_id, waktu_rutinitas, urutan_langkah, hari)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [req.user.id, product_id, waktu_rutinitas.toUpperCase(), urutan_langkah || 1, hari || 'Setiap Hari']
        );
        return res.status(201).json({ success: true, message: 'Jadwal rutinitas berhasil ditambahkan', data: result.rows[0] });
    } catch (error) {
        console.error('createRoutine error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menambahkan jadwal rutinitas' });
    }
};

// PATCH /api/routines/:id/toggle (Update status_selesai checklist)
const toggleRoutineStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `UPDATE daily_routines
             SET status_selesai = NOT status_selesai
             WHERE id = $1 AND user_id = $2 RETURNING *`,
            [id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Jadwal rutinitas tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Status rutinitas diperbarui', data: result.rows[0] });
    } catch (error) {
        console.error('toggleRoutineStatus error:', error);
        return res.status(500).json({ success: false, message: 'Gagal memperbarui status rutinitas' });
    }
};

// DELETE /api/routines/:id (Delete)
const deleteRoutine = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'DELETE FROM daily_routines WHERE id = $1 AND user_id = $2 RETURNING id',
            [id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Jadwal rutinitas tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Jadwal rutinitas berhasil dihapus' });
    } catch (error) {
        console.error('deleteRoutine error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menghapus jadwal rutinitas' });
    }
};

module.exports = { getMyRoutines, createRoutine, toggleRoutineStatus, deleteRoutine };
