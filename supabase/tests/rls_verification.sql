-- GrowFriends RLS & Workflow Verification Script
-- Run in Supabase SQL Editor (wrapped in a transaction that ROLLS BACK so no test rows remain).
-- Precondition: create two student accounts and one admin account in Auth, then replace the UUIDs below.

/*
BEGIN;

-- Replace these placeholders with real auth.users UUIDs from your Supabase project
-- \set student_a '00000000-0000-0000-0000-000000000001'
-- \set student_b '00000000-0000-0000-0000-000000000002'
-- \set admin_u   '00000000-0000-0000-0000-000000000003'

-- 1. Test privilege escalation protection (must FAIL with exception)
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '<STUDENT_A_UUID>', true);

-- Expect error: Tidak memiliki izin untuk mengubah peran akun.
-- UPDATE public.profiles SET role = 'ADMIN' WHERE id = '<STUDENT_A_UUID>';

-- 2. Test private profile isolation (must return 0 rows for another student)
SELECT count(*) AS should_be_zero_other_profiles
FROM public.profiles
WHERE id = '<STUDENT_B_UUID>';

-- 3. Test public_profiles view (must return public campus fields only)
SELECT id, full_name, faculty, study_program
FROM public.public_profiles
WHERE id = '<STUDENT_B_UUID>';

-- 4. Test unauthorized item edit (must affect 0 rows)
UPDATE public.items
SET title = 'Unauthorized Edit'
WHERE owner_id = '<STUDENT_B_UUID>';

-- 5. Test private notifications isolation (must return 0 rows for another student)
SELECT count(*) AS should_be_zero_other_notifications
FROM public.notifications
WHERE user_id = '<STUDENT_B_UUID>';

-- 6. Test report access isolation (student A cannot view student B's reports)
SELECT count(*) AS should_be_zero_other_reports
FROM public.reports
WHERE reporter_id = '<STUDENT_B_UUID>';

-- 7. Test admin visibility
SELECT set_config('request.jwt.claim.sub', '<ADMIN_UUID>', true);
SELECT count(*) AS admin_can_view_all_profiles FROM public.profiles;
SELECT count(*) AS admin_can_view_all_reports FROM public.reports;

ROLLBACK;
*/
