CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    jenis_kulit VARCHAR(50),
    role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS skincare_ingredients (
    id SERIAL PRIMARY KEY,
    nama_bahan VARCHAR(120) UNIQUE NOT NULL,
    jenis_kulit_target VARCHAR(100) NOT NULL,
    fungsi_utama TEXT NOT NULL,
    waktu_pakai VARCHAR(30) NOT NULL,
    pantangan_kombinasi TEXT
);

CREATE TABLE IF NOT EXISTS skincare_products (
    id SERIAL PRIMARY KEY,
    ingredient_id INTEGER REFERENCES skincare_ingredients(id) ON DELETE SET NULL,
    nama_produk VARCHAR(150) NOT NULL,
    merk VARCHAR(100) NOT NULL,
    kategori VARCHAR(60) NOT NULL,
    foto_url TEXT
);

CREATE TABLE IF NOT EXISTS skin_scans (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    foto_scan_url TEXT NOT NULL,
    jenis_kulit_terdeteksi VARCHAR(50),
    skor_minyak FLOAT DEFAULT 0.0,
    skor_spots FLOAT DEFAULT 0.0,
    skor_dark_circles FLOAT DEFAULT 0.0,
    skor_firmness FLOAT DEFAULT 0.0,
    skor_jerawat INTEGER DEFAULT 0,
    catatan_keluhan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS daily_routines (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES skincare_products(id) ON DELETE CASCADE,
    waktu_rutinitas VARCHAR(10) NOT NULL CHECK (waktu_rutinitas IN ('AM', 'PM')),
    urutan_langkah INTEGER NOT NULL DEFAULT 1,
    status_selesai BOOLEAN NOT NULL DEFAULT FALSE,
    hari VARCHAR(20) NOT NULL DEFAULT 'Setiap Hari'
);

CREATE TABLE IF NOT EXISTS product_reviews (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES skincare_products(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    efek_kulit VARCHAR(100),
    ulasan TEXT NOT NULL,
    tgl_ulasan DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
