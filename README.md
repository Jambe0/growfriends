# GrowFriends

> **"Yang kamu butuhkan, mungkin dimiliki temanmu."**

GrowFriends adalah platform berbagi berbasis komunitas untuk mahasiswa di lingkungan universitas. Mahasiswa dapat saling membantu melalui tiga metode utama: **Donasi**, **Pinjam**, dan **Tukar**, serta opsi **Tawar Beli** yang terstruktur (opsional dari pemilik) khusus untuk barang Pinjam atau Tukar.

Katalog barang tersedia (`/`) dan halaman jelajah (`/explore`) dapat dilihat langsung tanpa login. Login atau pendaftaran diperlukan saat mahasiswa ingin membuka detail lengkap barang, mengajukan permintaan, menawar beli, mempublikasikan barang/kebutuhan, atau melihat aktivitas akun.

---

## Fitur Utama

1. **Autentikasi & Manajemen Akun Mahasiswa**
   - Pendaftaran dengan Nama Lengkap, NIM, Email (diutamakan email student UIN `NIM@student.uinsgd.ac.id`, email biasa diperbolehkan), Fakultas, Program Studi, dan Kata Sandi melalui Supabase Auth.
   - Masuk, keluar, pemulihan kata sandi, sesi berbasis cookie aman (Next.js 16 `proxy.ts` + `@supabase/ssr`).
   - Privasi profil: NIM, email universitas, dan nomor WhatsApp tidak ditampilkan publik; kontak koordinasi hanya dibuka setelah permintaan disetujui sesuai persetujuan pemilik profil.
2. **Berbagi Barang (Donasi, Pinjam, Tukar)**
   - CRUD lengkap barang (buat, lihat, ubah, hapus, atur status ketersediaan).
   - Unggah foto barang hingga 5 foto ke Supabase Storage (`item-images`) dengan validasi tipe file (JPEG, PNG, WebP), magic bytes, dan batas ukuran 5 MB.
   - Pencarian, filter kategori, filter metode berbagi, filter kondisi, dan pengurutan.
3. **Papan Kebutuhan (Need Board)**
   - Mahasiswa dapat mempublikasikan barang yang sedang dibutuhkan beserta metode berbagi yang diinginkan.
   - Fitur **"Saya Bisa Membantu"** bagi teman sekampus untuk menawarkan bantuan dan menautkan barang yang sudah diunggah.
   - Pembuat kebutuhan dapat menandai kebutuhan sudah terpenuhi, mengubah, atau menghapus postingan.
4. **Alur Permintaan, Negosiasi Tawar Beli & Transaksi**
   - **Donasi**: pengajuan gratis, persetujuan/penolakan pemilik, konfirmasi serah terima dua pihak, transaksi selesai (Tawar Beli dinonaktifkan demi menjaga donasi tetap murni gratis dan adil).
   - **Pinjam**: pengajuan rentang tanggal pinjam & pengembalian, persetujuan, serah terima, pengingat tenggat pengembalian, konfirmasi pengembalian oleh peminjam lalu pemilik (barang otomatis kembali berstatus tersedia).
   - **Tukar**: pengajuan deskripsi barang tawaran, persetujuan kedua pihak, serah terima selesai.
   - **Tawar Beli (Opt-In untuk Pinjam & Tukar)**: pemilik dapat mengaktifkan opsi "Buka opsi Tawar Beli" beserta harga patokan opsional. Pemohon dapat mengajukan tawaran harga dalam Rupiah, lalu pemilik dan pemohon dapat bergantian menerima, menolak, menaikkan, atau menurunkan harga balik (maksimal 5 ronde) dengan riwayat negosiasi tercatat (`offer_negotiations`). Setelah harga disepakati, serah terima dan pembayaran dilakukan langsung di kampus (COD/tunai/transfer langsung) lalu transaksi selesai permanen.
   - Perlindungan race condition di level database (`FOR UPDATE` row locking + unique partial index `uq_item_requests_single_approved`).
5. **Aktivitas & Notifikasi Persisten**
   - Halaman Aktivitas dengan filter: Semua, Permintaan Masuk, Permintaan Keluar, Sedang Berlangsung, dan Selesai.
   - Notifikasi tersimpan di PostgreSQL (`notifications`) dan didukung pembaruan otomatis opsional melalui Supabase Realtime.
6. **Dashboard Administrator**
   - Ringkasan data platform langsung dari database (tanpa angka fiktif).
   - Moderasi pengguna (tangguhkan/aktifkan akun, atur peran), moderasi listing barang, pengelolaan kategori, dan peninjauan laporan komunitas.
   - Dilindungi pemeriksaan peran di sisi server dan Row Level Security (RLS) PostgreSQL.

---

## Arsitektur Sistem

```text
USER BROWSER
    |
    v
VERCEL (Next.js 16 App Router)
    |-- Server Components
    |-- Server Actions (src/lib/actions/)
    |-- Route Handlers (src/app/api/, src/app/auth/callback/)
    |-- Request Proxy (src/proxy.ts)
    |
    v
SUPABASE
    |-- PostgreSQL Database (12 tabel + RPC atomik)
    |-- Authentication (Cookie SSR)
    |-- Storage (item-images, avatars)
    |-- Row Level Security (RLS)
```

---

## Teknologi yang Digunakan

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Radix UI), Lucide React, React Hook Form, Zod.
- **Backend**: Next.js Server Components, Server Actions, Route Handlers, `src/proxy.ts`.
- **Database, Auth & Storage**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL dengan Row Level Security.
- **Pengujian**: Vitest.
- **Hosting**: Vercel.

---

## Panduan Setup Supabase (Langkah demi Langkah)

Jika Anda baru menggunakan Next.js dan Supabase, ikuti urutan berikut:

### 1. Buat Project Supabase

1. Masuk ke [supabase.com](https://supabase.com) dan buat project baru.
2. Pilih region terdekat (misalnya `ap-southeast-1` / Singapura).
3. Tunggu hingga provisioning database selesai.

### 2. Jalankan Migrasi Database & Seed

Buka **Supabase Dashboard -> SQL Editor**, lalu jalankan isi file berikut secara berurutan:

1. `supabase/migrations/202611220001_initial_schema.sql` (membuat 10 tabel, enum, index, constraint, view `public_profiles`, trigger pembuatan profil otomatis, dan proteksi eskalasi peran).
2. `supabase/migrations/202611220002_rls_and_workflows.sql` (mengaktifkan RLS di semua tabel, seluruh kebijakan keamanan, serta fungsi transaksi atomik).
3. `supabase/migrations/202611220003_storage_buckets.sql` (membuat bucket `item-images` dan `avatars` beserta kebijakan RLS storage terpisah).
4. `supabase/migrations/202612120001_public_browse.sql` (membuka akses baca `anon` yang aman untuk katalog barang `AVAILABLE`, foto barang, kebutuhan `OPEN`, dan `public_profiles` tanpa mengekspos PII).
5. `supabase/migrations/202612120002_buyout_negotiations.sql` (menambahkan fitur Tawar Beli opt-in pada Pinjam/Tukar, constraint pelarangan Tawar Beli untuk Donasi, tabel `offer_negotiations`, serta RPC negosiasi bergiliran yang atomik).
6. `supabase/migrations/202612120003_fix_public_profiles_security.sql` (mengganti view `SECURITY DEFINER` `public_profiles` menjadi tabel read-only ber-RLS yang tersinkron otomatis lewat trigger agar lulus Supabase Security Advisor tanpa membocorkan PII).
7. `supabase/seed.sql` (mengisi 7 kategori resmi GrowFriends).

### 3. Verifikasi Bucket Storage

Buka **Supabase Dashboard -> Storage** dan pastikan dua bucket berikut sudah terbuat:
- `item-images` (Public read, batas 5 MB, MIME: `image/jpeg`, `image/png`, `image/webp`)
- `avatars` (Public read, batas 5 MB, MIME: `image/jpeg`, `image/png`, `image/webp`)

Semua unggahan disimpan di bawah folder `<user_id>/...` dan dilindungi oleh Storage RLS sehingga pengguna hanya dapat mengunggah, mengubah, atau menghapus file miliknya sendiri.

### 4. Dapatkan Environment Variables

Buka **Supabase Dashboard -> Project Settings -> API**, lalu salin:
- **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable Key** (atau anon public key jika project lama) -> `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Salin `.env.example` menjadi `.env.local`:

```bash
cp .env.example .env.local
```

Isi `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Penting:** Jangan pernah menaruh `service_role` / secret key pada variabel `NEXT_PUBLIC_` atau mengirimkannya ke browser, dan jangan pernah meng-commit `.env.local` ke Git.

### 5. Konfigurasi URL Autentikasi di Supabase

Buka **Supabase Dashboard -> Authentication -> URL Configuration**:
- **Site URL**: `http://localhost:3000` (saat pengembangan lokal) atau URL produksi Vercel Anda (misalnya `https://growfriends.vercel.app`).
- **Redirect URLs**: tambahkan:
  - `http://localhost:3000/auth/callback`
  - `https://<domain-vercel-anda>/auth/callback`
  - `https://*-<tim-atau-user-anda>.vercel.app/auth/callback` (untuk Preview Deployment Vercel)

### 6. Membuat Akun Administrator Pertama

Pendaftaran publik selalu menetapkan peran `STUDENT` secara otomatis di level database. Untuk menunjuk administrator:
1. Daftar akun terlebih dahulu melalui `/register`.
2. Jalankan perintah berikut di **Supabase SQL Editor**:

```sql
UPDATE public.profiles
SET role = 'ADMIN'
WHERE university_email = 'admin@student.uinsgd.ac.id';
```

---

## Pengembangan Lokal

Pastikan Node.js 20+ telah terpasang.

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan
npm run dev
```

Buka `http://localhost:3000` di browser.

Perintah berguna lainnya:
- `npm run typecheck` : pemeriksaan tipe TypeScript
- `npm run lint` : pemeriksaan ESLint
- `npm test` : menjalankan pengujian otomatis Vitest
- `npm run build` : membangun versi produksi Next.js

---

## Deployment ke Vercel

1. Inisialisasi Git dan unggah repositori ini ke GitHub.
2. Buka [vercel.com](https://vercel.com), klik **Add New -> Project**, lalu pilih repositori GrowFriends.
3. Vercel akan mendeteksi framework **Next.js** secara otomatis.
4. Di bagian **Environment Variables**, tambahkan untuk Production dan Preview:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (isi dengan domain produksi Vercel untuk Production)
5. Klik **Deploy**.
6. Setelah URL produksi aktif, tambahkan `<URL-produksi>/auth/callback` ke **Supabase Authentication -> URL Configuration -> Redirect URLs**.

---

## Pengujian

### 1. Pengujian Otomatis (Unit, Validasi, Keamanan & Integritas Skema)

```bash
npm test
```

### 2. Pengujian End-to-End dengan Supabase Aktif

Setelah `.env.local` terisi dan migrasi dijalankan, siapkan minimal 2 akun mahasiswa (`mahasiswa1@...`, `mahasiswa2@...`) dan 1 akun admin untuk menguji:
- Registrasi, verifikasi email (jika aktif), masuk, keluar, dan lupa kata sandi.
- Unggah barang dengan foto (JPEG/PNG/WebP <= 5 MB), ubah barang, hapus barang, pencarian & filter.
- Pasang kebutuhan di `/needs`, respons dengan tombol **"Saya Bisa Membantu"**, dan tandai terpenuhi.
- Alur permintaan **Donasi**, **Pinjam** (termasuk konfirmasi pengembalian oleh peminjam lalu pemilik), dan **Tukar**.
- Verifikasi isolasi RLS menggunakan `supabase/tests/rls_verification.sql` di Supabase SQL Editor.

---

## Keterbatasan Saat Ini

- Pengingat tenggat peminjaman (`BORROW_DUE_SOON`) dievaluasi saat pengguna membuka halaman Notifikasi melalui RPC `check_due_borrowings()` agar kompatibel dengan serverless tanpa cron berbayar. Untuk pengiriman pengingat terjadwal secara otomatis setiap pagi, dapat ditambahkan Supabase Edge Function + `pg_cron` atau Vercel Cron Job.
- Pendaftaran mengutamakan email student UIN (`NIM@student.uinsgd.ac.id`) tetapi tetap mengizinkan email biasa agar mahasiswa baru atau civitas yang belum mengaktifkan akun student tetap bisa bergabung. Jika suatu saat ingin mengunci domain email secara ketat, aturan pembatasan dapat ditambahkan di `registerSchema` (`src/lib/validations/schemas.ts`) dan trigger PostgreSQL.
