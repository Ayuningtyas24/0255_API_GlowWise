const pool = require('../config/db');

// GET /api/reviews/product/:product_id (Read & Search/Filter berdasarkan jenis_kulit atau rating)
const getReviewsByProduct = async (req, res) => {
    try {
        const { product_id } = req.params;
        const { jenis_kulit, rating } = req.query;

        let query = `
            SELECT r.*, u.nama AS nama_pengguna, u.jenis_kulit
            FROM product_reviews r
            JOIN users u ON r.user_id = u.id
            WHERE r.product_id = $1
        `;
        const params = [product_id];

        if (jenis_kulit) {
            params.push(`%${jenis_kulit}%`);
            query += ` AND u.jenis_kulit ILIKE $${params.length}`;
        }
        if (rating) {
            params.push(parseInt(rating, 10));
            query += ` AND r.rating = $${params.length}`;
        }

        query += ' ORDER BY r.created_at DESC';
        const result = await pool.query(query, params);

        const stats = await pool.query(
            `SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS avg_rating, COUNT(*)::int AS total_reviews
             FROM product_reviews WHERE product_id = $1`,
            [product_id]
        );

        return res.status(200).json({
            success: true,
            avg_rating: parseFloat(stats.rows[0].avg_rating),
            total_reviews: stats.rows[0].total_reviews,
            data: result.rows,
        });
    } catch (error) {
        console.error('getReviewsByProduct error:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil ulasan produk' });
    }
};

// POST /api/reviews (Create)
const createReview = async (req, res) => {
    try {
        const { product_id, rating, efek_kulit, ulasan } = req.body;
        if (!product_id || !rating || !ulasan || ulasan.trim().length < 10) {
            return res.status(400).json({
                success: false,
                message: 'Produk, rating (1-5), dan teks ulasan minimal 10 karakter wajib diisi',
            });
        }

        const result = await pool.query(
            `INSERT INTO product_reviews (user_id, product_id, rating, efek_kulit, ulasan)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [req.user.id, product_id, rating, efek_kulit || null, ulasan.trim()]
        );
        return res.status(201).json({ success: true, message: 'Ulasan berhasil ditambahkan', data: result.rows[0] });
    } catch (error) {
        console.error('createReview error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menambahkan ulasan' });
    }
};

// PUT /api/reviews/:id (Update ulasan milik sendiri)
const updateReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { rating, efek_kulit, ulasan } = req.body;

        const existing = await pool.query('SELECT user_id FROM product_reviews WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Ulasan tidak ditemukan' });
        }
        if (existing.rows[0].user_id !== req.user.id) {
            return res.status(403).json({ success: false, message: 'Anda tidak dapat mengubah ulasan milik pengguna lain' });
        }

        const result = await pool.query(
            `UPDATE product_reviews
             SET rating = COALESCE($1, rating),
                 efek_kulit = COALESCE($2, efek_kulit),
                 ulasan = COALESCE($3, ulasan)
             WHERE id = $4 RETURNING *`,
            [rating, efek_kulit, ulasan, id]
        );
        return res.status(200).json({ success: true, message: 'Ulasan berhasil diperbarui', data: result.rows[0] });
    } catch (error) {
        console.error('updateReview error:', error);
        return res.status(500).json({ success: false, message: 'Gagal memperbarui ulasan' });
    }
};

// DELETE /api/reviews/:id (Delete ulasan sendiri atau Admin)
const deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        const existing = await pool.query('SELECT user_id FROM product_reviews WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Ulasan tidak ditemukan' });
        }
        if (existing.rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Akses ditolak untuk menghapus ulasan ini' });
        }

        await pool.query('DELETE FROM product_reviews WHERE id = $1', [id]);
        return res.status(200).json({ success: true, message: 'Ulasan berhasil dihapus' });
    } catch (error) {
        console.error('deleteReview error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menghapus ulasan' });
    }
};

module.exports = { getReviewsByProduct, createReview, updateReview, deleteReview };
