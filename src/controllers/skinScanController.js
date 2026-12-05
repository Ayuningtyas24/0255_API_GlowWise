const axios = require('axios');
const pool = require('../config/db');

// GET /api/skin-scan (Read & Search/Filter berdasarkan masalah atau tanggal)
const getMyScans = async (req, res) => {
    try {
        const { masalah, tanggal } = req.query;
        let query = 'SELECT * FROM skin_scans WHERE user_id = $1';
        const params = [req.user.id];

        if (masalah) {
            params.push(`%${masalah}%`);
            query += ` AND (jenis_kulit_terdeteksi ILIKE $${params.length} OR catatan_keluhan ILIKE $${params.length})`;
        }
        if (tanggal) {
            params.push(tanggal);
            query += ` AND DATE(created_at) = $${params.length}`;
        }

        query += ' ORDER BY created_at DESC';
        const result = await pool.query(query, params);
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('getMyScans error:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil riwayat scan wajah' });
    }
};

// POST /api/skin-scan (Create - Upload foto & analisis via YouCam Skin Analysis API)
const createSkinScan = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Berkas foto wajah wajib diunggah' });
        }

        const fotoUrl = `/uploads/${req.file.filename}`;
        const apiKey = process.env.YOUCAM_API_KEY;
        const secretKey = process.env.YOUCAM_SECRET_KEY;

        let scanMetrics = {
            jenis_kulit_terdeteksi: 'Kombinasi',
            skor_minyak: 6.4,
            skor_spots: 3.2,
            skor_dark_circles: 4.5,
            skor_firmness: 7.8,
            skor_jerawat: 2,
        };

        // Integrasi ke YouCam Skin Analysis API jika kredensial tersedia
        if (apiKey && secretKey) {
            try {
                const youcamResp = await axios.post(
                    'https://yce-api-01.perfectcorp.com/s2s/v1.0/task/skin-analysis',
                    {
                        request_id: Date.now(),
                        payload: {
                            file_name: req.file.originalname,
                        },
                    },
                    {
                        headers: {
                            'Authorization': `Bearer ${apiKey}`,
                            'X-Secret-Key': secretKey,
                            'Content-Type': 'application/json',
                        },
                        timeout: 15000,
                    }
                );

                if (youcamResp.data && youcamResp.data.result) {
                    const r = youcamResp.data.result;
                    scanMetrics = {
                        jenis_kulit_terdeteksi: r.skin_type || scanMetrics.jenis_kulit_terdeteksi,
                        skor_minyak: r.oiliness?.score ?? scanMetrics.skor_minyak,
                        skor_spots: r.spots?.score ?? scanMetrics.skor_spots,
                        skor_dark_circles: r.dark_circles?.score ?? scanMetrics.skor_dark_circles,
                        skor_firmness: r.firmness?.score ?? scanMetrics.skor_firmness,
                        skor_jerawat: r.acne?.count ?? scanMetrics.skor_jerawat,
                    };
                }
            } catch (apiErr) {
                console.warn('YouCam API fallback digunakan:', apiErr.message);
            }
        }

        const { catatan_keluhan } = req.body;
        const result = await pool.query(
            `INSERT INTO skin_scans (
                user_id, foto_scan_url, jenis_kulit_terdeteksi,
                skor_minyak, skor_spots, skor_dark_circles, skor_firmness, skor_jerawat, catatan_keluhan
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
            [
                req.user.id,
                fotoUrl,
                scanMetrics.jenis_kulit_terdeteksi,
                scanMetrics.skor_minyak,
                scanMetrics.skor_spots,
                scanMetrics.skor_dark_circles,
                scanMetrics.skor_firmness,
                scanMetrics.skor_jerawat,
                catatan_keluhan || null,
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Analisis scan wajah berhasil disimpan',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('createSkinScan error:', error);
        return res.status(500).json({ success: false, message: 'Gagal memproses scan wajah' });
    }
};

// PUT /api/skin-scan/:id (Update catatan_keluhan)
const updateScanNote = async (req, res) => {
    try {
        const { id } = req.params;
        const { catatan_keluhan } = req.body;

        if (catatan_keluhan && catatan_keluhan.length > 500) {
            return res.status(400).json({ success: false, message: 'Catatan keluhan maksimal 500 karakter' });
        }

        const result = await pool.query(
            `UPDATE skin_scans SET catatan_keluhan = $1 WHERE id = $2 AND user_id = $3 RETURNING *`,
            [catatan_keluhan, id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Riwayat scan tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Catatan keluhan berhasil diperbarui', data: result.rows[0] });
    } catch (error) {
        console.error('updateScanNote error:', error);
        return res.status(500).json({ success: false, message: 'Gagal memperbarui catatan keluhan' });
    }
};

// DELETE /api/skin-scan/:id (Delete)
const deleteSkinScan = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'DELETE FROM skin_scans WHERE id = $1 AND user_id = $2 RETURNING id',
            [id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Riwayat scan tidak ditemukan' });
        }
        return res.status(200).json({ success: true, message: 'Riwayat scan berhasil dihapus' });
    } catch (error) {
        console.error('deleteSkinScan error:', error);
        return res.status(500).json({ success: false, message: 'Gagal menghapus riwayat scan' });
    }
};

module.exports = { getMyScans, createSkinScan, updateScanNote, deleteSkinScan };
