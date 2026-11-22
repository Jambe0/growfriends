-- GrowFriends Initial Seed Data
-- Run after applying all files in supabase/migrations/

INSERT INTO public.categories (name, slug, description, icon_name, sort_order, is_active)
VALUES
  (
    'Buku & Materi Kuliah',
    'buku-materi-kuliah',
    'Buku teks, diktat, catatan praktikum, dan referensi mata kuliah lintas jurusan.',
    'book-open',
    1,
    true
  ),
  (
    'Alat Tulis',
    'alat-tulis',
    'Kalkulator, penggaris arsitektur, binder, papan jalan, dan perlengkapan tulis kampus.',
    'pen-tool',
    2,
    true
  ),
  (
    'Elektronik',
    'elektronik',
    'Adaptor, kabel HDMI, mouse, powerbank, lampu meja belajar, dan perangkat pendukung kuliah.',
    'laptop',
    3,
    true
  ),
  (
    'Peralatan Praktikum',
    'peralatan-praktikum',
    'Jas laboratorium, multimeter, kit elektronika, kacamata pengaman, dan alat bengkel.',
    'flask-conical',
    4,
    true
  ),
  (
    'Perlengkapan Kos',
    'perlengkapan-kos',
    'Rak buku lipat, kipas angin kecil, dispenser mini, setrika, dan kebutuhan kamar mahasiswa.',
    'home',
    5,
    true
  ),
  (
    'Pakaian & Aksesori',
    'pakaian-aksesori',
    'Kemeja sidang, jas almamater cadangan, tas kuliah, dan perlengkapan organisasi.',
    'shirt',
    6,
    true
  ),
  (
    'Lainnya',
    'lainnya',
    'Perlengkapan olahraga kampus, alat musik akustik, dan barang bermanfaat lainnya.',
    'package',
    7,
    true
  )
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon_name = EXCLUDED.icon_name,
    sort_order = EXCLUDED.sort_order,
    is_active = EXCLUDED.is_active;

-- ============================================================================
-- PROVISIONING INITIAL ADMIN ACCOUNT (Run manually in Supabase SQL Editor)
-- ============================================================================
-- Never assign ADMIN role through public registration.
-- 1. Register your administrator account via /register (or Supabase Auth Dashboard).
-- 2. Run the query below with the administrator's university email:
--
-- UPDATE public.profiles
-- SET role = 'ADMIN'
-- WHERE university_email = 'admin@kampus.ac.id';
