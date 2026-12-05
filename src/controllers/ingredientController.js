const pool = require('../config/db');

// GET /api/ingredients (Read & Search)
const getAllIngredients = async (req, res) => {
    try {
        const { search, jenis_kulit } = req.query;
        let query = 'SELECT * FROM skincare_ingredients WHERE 1=1';
        const params = [];

        if (search) {
            params.push(`%${search}%`);
            query += ` AND (nama_bahan ILIKE $${params.length} OR fungsi_utama ILIKE $${params.length})`;
        }
        if (jenis_kulit) {
            params.push(`%${jenis_kulit}%`);
            query += ` AND jenis_kulit_target ILIKE $${params.length}`;
        }

        query += ' ORDER BY nama_bahan ASC';
        const result = await pool.query(query, params);
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('getAllIngredients error:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil data bahan aktif' });
    }
};

// POST /api/ingredients (Admin - Create)
const createIngredient = async (req, res) => {
    try {
        const { nama_bahan, jenis_kulit_target, fungsi_utama, waktu_pakai, pantangan_kombinasi } = req.body;
        if (!nama_bahan || !jenis_kulit_target || !fungsi_utama || !waktu_pakai) {
            return res.status(400).json({
                success: false,
                message: 'Nama bahan, target jenis kulit, fungsi utama, dan waktu pakai wajib diisi',
            });
        }

        const dup = await pool.query('SELECT id FROM skincare_ingredients WHERE LOWER(nama_bahan) = LOWER($1)', [nama_bahan]);
        if (dup.rows.length > 0) {
            return res.status(409).json({ success: false, message: 'Nama bahan aktif telah terdaftar' });
        }

        const result = await pool.query(
            `INSERT INTO skincare_ingredients (nama_bahan, jenis_kulit_target, fungsi_utama, waktu_pakai, pantangan_kombinasi)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [nama_bahan, jenis_kulit_target, fungsi_utama, waktu_pakai, pantangan_kombinasi || null]
        );
        return res.status(201).json({ success: true, message: 'Bahan aktif berhasil ditambahkan', data: result.rows[0] });
    } catch (error) {
        console.error('createIngredient error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menambahkan bahan aktif' });
    }
};

// PUT /api/ingredients/:id (Admin - Update)
const updateIngredient = async (req, res) => {
    try {
        const { id } = req.params;
        const { nama_bahan, jenis_kulit_target, fungsi_utama, waktu_pakai, pantangan_kombinasi } = req.body;

        const result = await pool.query(
            `UPDATE skincare_ingredients
             SET nama_bahan = COALESCE($1, nama_bahan),
                 jenis_kulit_target = COALESCE($2, jenis_kulit_target),
                 fungsi_utama = COALESCE($3, fungsi_utama),
                 waktu_pakai = COALESCE($4, waktu_pakai),
                 pantangan_kombinasi = COALESCE($5, pantangan_kombinasi)
             WHERE id = $6 RETURNING *`,
            [nama_bahan, jenis_kulit_target, fungsi_utama, waktu_pakai, pantangan_kombinasi, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Bahan aktif tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Bahan aktif berhasil diperbarui', data: result.rows[0] });
    } catch (error) {
        console.error('updateIngredient error:', error);
        return res.status(500).json({ success: false, message: 'Gagal memperbarui bahan aktif' });
    }
};

// DELETE /api/ingredients/:id (Admin - Delete)
const deleteIngredient = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM skincare_ingredients WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Bahan aktif tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Bahan aktif berhasil dihapus' });
    } catch (error) {
        console.error('deleteIngredient error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menghapus bahan aktif' });
    }
};

// POST /api/ingredients/check-conflict (Validation - Conflict Checker)
const checkConflict = async (req, res) => {
    try {
        const { ingredient_ids } = req.body;
        if (!Array.isArray(ingredient_ids) || ingredient_ids.length < 2) {
            return res.status(200).json({ success: true, has_conflict: false, conflicts: [] });
        }

        const result = await pool.query(
            'SELECT id, nama_bahan, pantangan_kombinasi FROM skincare_ingredients WHERE id = ANY($1::int[])',
            [ingredient_ids]
        );

        const items = result.rows;
        const conflicts = [];

        for (let i = 0; i < items.length; i++) {
            const a = items[i];
            if (!a.pantangan_kombinasi) continue;
            const pantanganLower = a.pantangan_kombinasi.toLowerCase();

            for (let j = 0; j < items.length; j++) {
                if (i === j) continue;
                const b = items[j];
                if (pantanganLower.includes(b.nama_bahan.toLowerCase())) {
                    conflicts.push({
                        bahan_1: a.nama_bahan,
                        bahan_2: b.nama_bahan,
                        peringatan: `${a.nama_bahan} tidak disarankan dipakai bersamaan dengan ${b.nama_bahan} karena berisiko menyebabkan iritasi kulit.`,
                    });
                }
            }
        }

        return res.status(200).json({
            success: true,
            has_conflict: conflicts.length > 0,
            conflicts,
        });
    } catch (error) {
        console.error('checkConflict error:', error);
        return res.status(500).json({ success: false, message: 'Gagal memeriksa konflik bahan aktif' });
    }
};

module.exports = {
    getAllIngredients,
    createIngredient,
    updateIngredient,
    deleteIngredient,
    checkConflict,
};
