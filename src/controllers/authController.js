const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateTokens = (user) => {
    const payload = { id: user.id, email: user.email, role: user.role };
    const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
        expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    });
    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    });
    return { accessToken, refreshToken };
};

// POST /api/auth/register
const register = async (req, res) => {
    try {
        const { nama, email, password, jenis_kulit } = req.body;

        if (!nama || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Nama, email, dan kata sandi wajib diisi',
            });
        }
        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Format email tidak valid',
            });
        }
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Kata sandi minimal harus terdiri dari 8 karakter',
            });
        }

        const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email sudah terdaftar',
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO users (nama, email, password_hash, jenis_kulit, role)
             VALUES ($1, $2, $3, $4, 'user')
             RETURNING id, nama, email, jenis_kulit, role, created_at`,
            [nama, email, passwordHash, jenis_kulit || null]
        );

        return res.status(201).json({
            success: true,
            message: 'Registrasi akun berhasil',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('Register error:', error);
        return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' });
    }
};

// POST /api/auth/login
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email dan kata sandi wajib diisi',
            });
        }

        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Email atau kata sandi salah',
            });
        }

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Email atau kata sandi salah',
            });
        }

        const { accessToken, refreshToken } = generateTokens(user);

        return res.status(200).json({
            success: true,
            message: 'Login berhasil',
            data: {
                access_token: accessToken,
                refresh_token: refreshToken,
                user: {
                    id: user.id,
                    nama: user.nama,
                    email: user.email,
                    jenis_kulit: user.jenis_kulit,
                    role: user.role,
                },
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' });
    }
};

// POST /api/auth/refresh
const refreshToken = async (req, res) => {
    try {
        const { refresh_token } = req.body;
        if (!refresh_token) {
            return res.status(400).json({
                success: false,
                message: 'Refresh token wajib disertakan',
            });
        }

        jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET, async (err, decoded) => {
            if (err) {
                return res.status(401).json({
                    success: false,
                    message: 'Sesi Anda telah berakhir, silakan masuk kembali',
                });
            }

            const result = await pool.query('SELECT id, email, role FROM users WHERE id = $1', [decoded.id]);
            if (result.rows.length === 0) {
                return res.status(401).json({ success: false, message: 'Pengguna tidak ditemukan' });
            }

            const tokens = generateTokens(result.rows[0]);
            return res.status(200).json({
                success: true,
                message: 'Token berhasil diperbarui',
                data: {
                    access_token: tokens.accessToken,
                    refresh_token: tokens.refreshToken,
                },
            });
        });
    } catch (error) {
        console.error('Refresh token error:', error);
        return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' });
    }
};

// GET /api/auth/me
const getProfile = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, nama, email, jenis_kulit, role, created_at FROM users WHERE id = $1',
            [req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Profil tidak ditemukan' });
        }
        return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Get profile error:', error);
        return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' });
    }
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
    try {
        const { nama, jenis_kulit, password } = req.body;
        let passwordHash = null;

        if (password) {
            if (password.length < 8) {
                return res.status(400).json({
                    success: false,
                    message: 'Kata sandi baru minimal harus terdiri dari 8 karakter',
                });
            }
            passwordHash = await bcrypt.hash(password, 10);
        }

        const result = await pool.query(
            `UPDATE users
             SET nama = COALESCE($1, nama),
                 jenis_kulit = COALESCE($2, jenis_kulit),
                 password_hash = COALESCE($3, password_hash)
             WHERE id = $4
             RETURNING id, nama, email, jenis_kulit, role, created_at`,
            [nama || null, jenis_kulit || null, passwordHash, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
        }

        return res.status(200).json({
            success: true,
            message: 'Profil berhasil diperbarui',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('updateProfile error:', error);
        return res.status(500).json({ success: false, message: 'Gagal memperbarui profil' });
    }
};

// GET /api/auth/users (Khusus Admin - Search & Read daftar pengguna)
const getAllUsers = async (req, res) => {
    try {
        const { search } = req.query;
        let query = 'SELECT id, nama, email, jenis_kulit, role, created_at FROM users WHERE 1=1';
        const params = [];

        if (search) {
            params.push(`%${search}%`);
            query += ` AND (nama ILIKE $1 OR email ILIKE $1)`;
        }

        query += ' ORDER BY created_at DESC';
        const result = await pool.query(query, params);
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('getAllUsers error:', error);
        return res.status(500).json({ success: false, message: 'Gagal mengambil daftar pengguna' });
    }
};

module.exports = { register, login, refreshToken, getProfile, updateProfile, getAllUsers };
