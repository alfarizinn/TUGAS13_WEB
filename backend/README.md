# Backend AYOKERJA!

Layanan REST API backend untuk aplikasi portal lowongan kerja AYOKERJA! menggunakan NestJS, Prisma ORM, dan PostgreSQL.

## Menjalankan Server

1. Salin file environment:
   ```bash
   cp .env.example .env
   ```
   Isi konfigurasi `DATABASE_URL` dengan kredensial PostgreSQL lokal.

2. Jalankan migrasi tabel Prisma:
   ```bash
   npx prisma migrate dev
   ```

3. Jalankan server:
   ```bash
   npm run start:dev
   ```
   API berjalan di `http://localhost:3000`.
