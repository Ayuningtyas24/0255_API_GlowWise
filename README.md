# 0255_API_GlowWise

Backend REST API untuk aplikasi mobile **GlowWise** (Proyek Akhir Praktikum Pengembangan Aplikasi Mobile 2026).

## Teknologi
- **Runtime:** Node.js v18+ & Express.js
- **Database:** PostgreSQL 14+ (6 Tabel Relasional: `users`, `skincare_ingredients`, `skincare_products`, `skin_scans`, `daily_routines`, `product_reviews`)
- **Keamanan:** `bcrypt` + JWT (*Access Token* 15 menit & *Refresh Token* 7 hari) + RBAC (`user` & `admin`)
- **Integrasi Eksternal:** YouCam Skin Analysis API (*gateway* sisi server)

## Cara Menjalankan
1. Salin `.env.example` menjadi `.env` dan sesuaikan kredensial PostgreSQL serta JWT.
2. Buat database `glowwise_db` di PostgreSQL lalu jalankan `database/schema.sql`.
3. Instal dependensi:
   ```bash
   npm install
   ```
4. Jalankan server:
   ```bash
   npm run dev
   ```
