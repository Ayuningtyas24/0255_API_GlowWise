const pool = require('../config/db');

// GET /api/products (Read & Search/Filter)
const getAllProducts = async (req, res) => {
    try {
        const { search, kategori, jenis_kulit } = req.query;
        let query = `
            SELECT p.*, i.nama_bahan, i.jenis_kulit_target, i.fungsi_utama, i.pantangan_kombinasi
            FROM skincare_products p
            LEFT JOIN skincare_ingredients i ON p.ingredient_id = i.id
            WHERE 1=1
        `;
        const params = [];

        if (search) {
            params.push(`%${search}%`);
            query += ` AND (p.nama_produk ILIKE $${params.length} OR p.merk ILIKE $${params.length})`;
        }
        if (kategori) {
            params.push(kategori);
            query += ` AND LOWER(p.kategori) = LOWER($${params.length})`;
        }
        if (jenis_kulit) {
            params.push(`%${jenis_kulit}%`);
            query += ` AND i.jenis_kulit_target ILIKE $${params.length}`;
        }

        query += ' ORDER BY p.id DESC';
        const result = await pool.query(query, params);
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('getAllProducts error:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil katalog produk' });
    }
};

// GET /api/products/:id (Read Detail + Rata-rata Rating)
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `SELECT p.*, i.nama_bahan, i.jenis_kulit_target, i.fungsi_utama, i.waktu_pakai, i.pantangan_kombinasi,
                    COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS avg_rating,
                    COUNT(r.id)::int AS total_reviews
             FROM skincare_products p
             LEFT JOIN skincare_ingredients i ON p.ingredient_id = i.id
             LEFT JOIN product_reviews r ON p.id = r.product_id
             WHERE p.id = $1
             GROUP BY p.id, i.id`,
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
        }
        return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('getProductById error:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil detail produk' });
    }
};

// POST /api/products (Admin - Create)
const createProduct = async (req, res) => {
    try {
        const { ingredient_id, nama_produk, merk, kategori, foto_url } = req.body;
        if (!nama_produk || !merk || !kategori) {
            return res.status(400).json({ success: false, message: 'Nama produk, merk, dan kategori wajib diisi' });
        }

        const result = await pool.query(
            `INSERT INTO skincare_products (ingredient_id, nama_produk, merk, kategori, foto_url)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [ingredient_id || null, nama_produk, merk, kategori, foto_url || null]
        );
        return res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan', data: result.rows[0] });
    } catch (error) {
        console.error('createProduct error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menambahkan produk' });
    }
};

// PUT /api/products/:id (Admin - Update)
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { ingredient_id, nama_produk, merk, kategori, foto_url } = req.body;

        const result = await pool.query(
            `UPDATE skincare_products
             SET ingredient_id = COALESCE($1, ingredient_id),
                 nama_produk = COALESCE($2, nama_produk),
                 merk = COALESCE($3, merk),
                 kategori = COALESCE($4, kategori),
                 foto_url = COALESCE($5, foto_url)
             WHERE id = $6 RETURNING *`,
            [ingredient_id, nama_produk, merk, kategori, foto_url, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Produk berhasil diperbarui', data: result.rows[0] });
    } catch (error) {
        console.error('updateProduct error:', error);
        return res.status(500).json({ success: false, message: 'Gagal memperbarui produk' });
    }
};

// DELETE /api/products/:id (Admin - Delete)
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM skincare_products WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Produk berhasil dihapus' });
    } catch (error) {
        console.error('deleteProduct error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menghapus produk' });
    }
};

module.exports = { getAllProducts, getProductById, createProduct, updateProduct, deleteProduct };
