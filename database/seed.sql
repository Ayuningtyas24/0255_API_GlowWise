-- Data Awal (Seeder) untuk Database PostgreSQL glowwise_db

-- 1. Akun Admin (password: admin1234 -> hash bcrypt)
INSERT INTO users (nama, email, password_hash, jenis_kulit, role)
VALUES (
    'Admin GlowWise',
    'admin@glowwise.id',
    '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Normal',
    'admin'
) ON CONFLICT (email) DO NOTHING;

-- 2. Master Bahan Aktif Skincare
INSERT INTO skincare_ingredients (nama_bahan, jenis_kulit_target, fungsi_utama, waktu_pakai, pantangan_kombinasi)
VALUES
    ('Niacinamide', 'Berminyak, Berjerawat, Kombinasi', 'Mengontrol produksi sebum, mencerahkan noda hitam, dan memperkuat skin barrier.', 'Pagi & Malam', NULL),
    ('Salicylic Acid (BHA)', 'Berminyak, Berjerawat', 'Eksfoliasi pori-pori tersumbat dan meredakan jerawat meradang.', 'Malam', 'Retinol, Vitamin C (Ascorbic Acid)'),
    ('Retinol', 'Normal, Kering, Menua', 'Mempercepat regenerasi sel kulit, menyamarkan garis halus, dan memperbaiki tekstur.', 'Malam', 'Salicylic Acid (BHA), Vitamin C (Ascorbic Acid)'),
    ('Hyaluronic Acid', 'Kering, Sensitif, Semua Jenis Kulit', 'Menarik dan mengunci kelembapan air di lapisan epidermis kulit.', 'Pagi & Malam', NULL),
    ('Vitamin C (Ascorbic Acid)', 'Normal, Kusam, Kombinasi', 'Antioksidan pencerah wajah dan pelindung terhadap radikal bebas.', 'Pagi', 'Retinol, Salicylic Acid (BHA)')
ON CONFLICT (nama_bahan) DO NOTHING;

-- 3. Katalog Produk Skincare Awal
INSERT INTO skincare_products (ingredient_id, nama_produk, merk, kategori, foto_url)
SELECT id, '10% Niacinamide + Zinc Serum', 'GlowLab', 'Serum', 'https://example.com/niacinamide.jpg'
FROM skincare_ingredients WHERE nama_bahan = 'Niacinamide'
ON CONFLICT DO NOTHING;

INSERT INTO skincare_products (ingredient_id, nama_produk, merk, kategori, foto_url)
SELECT id, '2% BHA Gentle Exfoliating Toner', 'ClearSkin', 'Toner', 'https://example.com/bha-toner.jpg'
FROM skincare_ingredients WHERE nama_bahan = 'Salicylic Acid (BHA)'
ON CONFLICT DO NOTHING;

INSERT INTO skincare_products (ingredient_id, nama_produk, merk, kategori, foto_url)
SELECT id, '0.5% Encapsulated Retinol Night Cream', 'YouthCare', 'Moisturizer', 'https://example.com/retinol-cream.jpg'
FROM skincare_ingredients WHERE nama_bahan = 'Retinol'
ON CONFLICT DO NOTHING;

INSERT INTO skincare_products (ingredient_id, nama_produk, merk, kategori, foto_url)
SELECT id, 'Hydra-Barrier Hyaluronic Gel', 'AquaPure', 'Moisturizer', 'https://example.com/hyaluronic-gel.jpg'
FROM skincare_ingredients WHERE nama_bahan = 'Hyaluronic Acid'
ON CONFLICT DO NOTHING;

INSERT INTO skincare_products (ingredient_id, nama_produk, merk, kategori, foto_url)
SELECT id, '15% Vitamin C Brightening Drops', 'SunGlow', 'Serum', 'https://example.com/vitc-serum.jpg'
FROM skincare_ingredients WHERE nama_bahan = 'Vitamin C (Ascorbic Acid)'
ON CONFLICT DO NOTHING;
