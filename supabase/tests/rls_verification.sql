-- Manual RLS checks for Supabase SQL Editor (rolled back at the end).
-- Create two student accounts and one admin account first, then swap in their UUIDs.

/*
BEGIN;

-- 1. Privilege escalation guard (expect exception)
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '<STUDENT_A_UUID>', true);

-- Expect error: Tidak memiliki izin untuk mengubah peran akun.
-- UPDATE public.profiles SET role = 'ADMIN' WHERE id = '<STUDENT_A_UUID>';

-- 2. Private profile isolation (expect 0 rows)
SELECT count(*) AS should_be_zero_other_profiles
FROM public.profiles
WHERE id = '<STUDENT_B_UUID>';

-- 3. Public profile fields
SELECT id, full_name, faculty, study_program
FROM public.public_profiles
WHERE id = '<STUDENT_B_UUID>';

-- 4. Unauthorized item update (expect 0 rows affected)
UPDATE public.items
SET title = 'Unauthorized Edit'
WHERE owner_id = '<STUDENT_B_UUID>';

-- 5. Notifications isolation (expect 0 rows)
SELECT count(*) AS should_be_zero_other_notifications
FROM public.notifications
WHERE user_id = '<STUDENT_B_UUID>';

-- 6. Reports isolation (expect 0 rows)
SELECT count(*) AS should_be_zero_other_reports
FROM public.reports
WHERE reporter_id = '<STUDENT_B_UUID>';

-- 7. Admin read access
SELECT set_config('request.jwt.claim.sub', '<ADMIN_UUID>', true);
SELECT count(*) AS admin_can_view_all_profiles FROM public.profiles;
SELECT count(*) AS admin_can_view_all_reports FROM public.reports;

ROLLBACK;
*/
