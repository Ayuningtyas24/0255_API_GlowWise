# 0255_API_GlowWise

Backend REST API untuk aplikasi mobile **GlowWise** (*Aplikasi Identifikasi Masalah Kulit Wajah, Rekomendasi Kandungan Skincare, dan Jadwal Perawatan Harian Berbasis Jetpack Compose*) — Proyek Akhir Praktikum Pengembangan Aplikasi Mobile (PAM) 2026.

---

## Teknologi yang Digunakan
- **Runtime & Framework:** Node.js v18+ & Express.js
- **Basis Data:** PostgreSQL 14+ (6 Tabel Relasional: `users`, `skincare_ingredients`, `skincare_products`, `skin_scans`, `daily_routines`, `product_reviews`)
- **Keamanan & Otentikasi:** `bcrypt` (salt round 10), JWT (*Access Token* 15 menit & *Refresh Token* 7 hari), serta *Role-Based Access Control* (`user` & `admin`)
- **Unggahan Berkas & API Eksternal:** `multer` (maksimal 2 MB) & *YouCam Skin Analysis API* (Perfect Corp)

---

## Struktur Direktori Proyek

```text
0255_API_GlowWise/
├── database/
│   └── schema.sql                  # Skrip DDL 6 tabel relasional PostgreSQL
├── src/
│   ├── config/
│   │   └── db.js                   # Konfigurasi koneksi Pool PostgreSQL
│   ├── controllers/
│   │   ├── authController.js       # Logika register, login, refresh token, & profil
│   │   ├── ingredientController.js # CRUDS bahan aktif & algoritma Conflict Checker
│   │   ├── productController.js    # CRUDS katalog produk & rata-rata rating
│   │   ├── reviewController.js     # CRUDS ulasan & rating produk skincare
│   │   ├── routineController.js    # CRUDS jadwal rutinitas AM/PM & toggle checklist
│   │   └── skinScanController.js   # CRUDS scan wajah & integrasi YouCam API
│   ├── middleware/
│   │   └── authMiddleware.js       # Verifikasi JWT (verifyToken) & RBAC (requireRole)
│   ├── routes/
│   │   ├── authRoutes.js           # Routing /api/auth
│   │   ├── ingredientRoutes.js     # Routing /api/ingredients
│   │   ├── productRoutes.js        # Routing /api/products
│   │   ├── reviewRoutes.js         # Routing /api/reviews
│   │   ├── routineRoutes.js        # Routing /api/routines
│   │   └── skinScanRoutes.js       # Routing /api/skin-scan
│   └── server.js                   # Entry point server Express.js
├── uploads/                        # Penyimpanan sementara foto hasil scan wajah
├── .env.example                    # Template variabel lingkungan
├── .gitignore                      # Daftar file/folder yang diabaikan Git
├── package.json                    # Daftar dependensi & skrip npm
└── README.md                       # Dokumentasi teknis backend
```

---

## Daftar Endpoint REST API

### 1. Otentikasi & Otorisasi (`/api/auth`)
| Metode | Endpoint | Akses | Keterangan |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Publik | Registrasi akun baru (`user`) |
| `POST` | `/api/auth/login` | Publik | Login dan mendapatkan *Access* & *Refresh Token* |
| `POST` | `/api/auth/refresh` | Publik | Memperbarui *Access Token* menggunakan *Refresh Token* |
| `GET` | `/api/auth/me` | User/Admin | Mengambil profil pengguna yang sedang login |

### 2. Scan Wajah & Identifikasi Kulit (`/api/skin-scan`)
| Metode | Endpoint | Akses | Keterangan |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/skin-scan` | User | Mengambil riwayat & filter scan wajah (`?masalah=&tanggal=`) |
| `POST` | `/api/skin-scan` | User | Unggah foto wajah (`multipart/form-data`) & analisis YouCam API |
| `PUT` | `/api/skin-scan/:id` | User | Memperbarui catatan keluhan pada riwayat scan |
| `DELETE` | `/api/skin-scan/:id` | User | Menghapus riwayat scan wajah |

### 3. Bahan Aktif & *Conflict Checker* (`/api/ingredients`)
| Metode | Endpoint | Akses | Keterangan |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/ingredients` | User/Admin | Melihat & mencari bahan aktif (`?search=&jenis_kulit=`) |
| `POST` | `/api/ingredients/check-conflict` | User/Admin | Validasi otomatis pantangan kombinasi bahan aktif |
| `POST` | `/api/ingredients` | Admin | Menambahkan master bahan aktif baru |
| `PUT` | `/api/ingredients/:id` | Admin | Memperbarui data & pantangan bahan aktif |
| `DELETE` | `/api/ingredients/:id` | Admin | Menghapus data bahan aktif |

### 4. Katalog Produk Skincare (`/api/products`)
| Metode | Endpoint | Akses | Keterangan |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/products` | User/Admin | Menjelajah & memfilter katalog (`?search=&kategori=&jenis_kulit=`) |
| `GET` | `/api/products/:id` | User/Admin | Melihat detail produk, bahan aktif, & rata-rata rating |
| `POST` | `/api/products` | Admin | Menambahkan produk skincare baru |
| `PUT` | `/api/products/:id` | Admin | Memperbarui informasi produk |
| `DELETE` | `/api/products/:id` | Admin | Menghapus produk dari katalog |

### 5. Jadwal Rutinitas Harian (`/api/routines`)
| Metode | Endpoint | Akses | Keterangan |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/routines` | User | Melihat & memfilter jadwal (`?waktu_rutinitas=AM/PM&hari=`) |
| `POST` | `/api/routines` | User | Menambahkan produk ke jadwal rutinitas |
| `PATCH` | `/api/routines/:id/toggle` | User | Mengubah status centang selesai (*checklist*) harian |
| `DELETE` | `/api/routines/:id` | User | Menghapus produk dari jadwal rutinitas |

### 6. Ulasan & Rating Produk (`/api/reviews`)
| Metode | Endpoint | Akses | Keterangan |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/reviews/product/:product_id` | User/Admin | Melihat & memfilter ulasan produk (`?jenis_kulit=&rating=`) |
| `POST` | `/api/reviews` | User | Menulis ulasan & rating bintang (1–5) |
| `PUT` | `/api/reviews/:id` | User | Memperbarui ulasan milik sendiri |
| `DELETE` | `/api/reviews/:id` | User/Admin | Menghapus ulasan |

---

## Cara Menjalankan Secara Lokal

1. **Buat database PostgreSQL** bernama `glowwise_db`, lalu jalankan skrip pada `database/schema.sql`.
2. **Salin `.env.example` menjadi `.env`** dan sesuaikan kredensial `DB_PASSWORD`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, serta `YOUCAM_API_KEY` & `YOUCAM_SECRET_KEY`.
3. **Instal dependensi:**
   ```bash
   npm install
   ```
4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Server akan berjalan di `http://localhost:3000` (akses dari Android Emulator menggunakan `http://10.0.2.2:3000`).
