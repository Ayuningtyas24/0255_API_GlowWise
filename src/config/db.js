const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'glowwise_db',
});

pool.on('connect', () => {
    console.log('Terhubung ke database PostgreSQL glowwise_db');
});

pool.on('error', (err) => {
    console.error('Kesalahan koneksi PostgreSQL:', err.message);
});

module.exports = pool;
