-- GrowFriends Initial Schema Migration
-- Tables: profiles, categories, items, item_images, needs,
--         item_requests, need_responses, transactions, notifications, reports

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- ENUM TYPES
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('STUDENT', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.sharing_method AS ENUM ('DONATION', 'BORROWING', 'EXCHANGE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.item_condition AS ENUM ('NEW', 'LIKE_NEW', 'GOOD', 'FAIR');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.item_status AS ENUM ('AVAILABLE', 'PENDING', 'UNAVAILABLE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.need_status AS ENUM ('OPEN', 'FULFILLED', 'CLOSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.request_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.transaction_status AS ENUM ('IN_PROGRESS', 'RETURN_SUBMITTED', 'COMPLETED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.report_target_type AS ENUM ('ITEM', 'NEED', 'USER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.report_status AS ENUM ('OPEN', 'REVIEWED', 'RESOLVED', 'DISMISSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.notification_type AS ENUM (
    'REQUEST_RECEIVED',
    'REQUEST_APPROVED',
    'REQUEST_REJECTED',
    'REQUEST_CANCELLED',
    'BORROW_DUE_SOON',
    'ITEM_RETURNED',
    'TRANSACTION_COMPLETED',
    'NEED_RESPONSE',
    'SYSTEM'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES (Linked 1:1 with auth.users; NEVER stores passwords)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
  nim text NOT NULL UNIQUE CHECK (char_length(trim(nim)) BETWEEN 4 AND 32),
  university_email text NOT NULL UNIQUE CHECK (position('@' IN university_email) > 1),
  faculty text NOT NULL CHECK (char_length(trim(faculty)) BETWEEN 2 AND 120),
  study_program text NOT NULL CHECK (char_length(trim(study_program)) BETWEEN 2 AND 120),
  avatar_url text,
  bio text CHECK (bio IS NULL OR char_length(bio) <= 400),
  contact_whatsapp text CHECK (contact_whatsapp IS NULL OR char_length(trim(contact_whatsapp)) BETWEEN 8 AND 24),
  show_contact_on_approved boolean NOT NULL DEFAULT true,
  role public.user_role NOT NULL DEFAULT 'STUDENT',
  is_suspended boolean NOT NULL DEFAULT false,
  suspended_reason text CHECK (suspended_reason IS NULL OR char_length(suspended_reason) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_faculty ON public.profiles(faculty);
CREATE INDEX IF NOT EXISTS idx_profiles_is_suspended ON public.profiles(is_suspended);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. CATEGORIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  description text CHECK (description IS NULL OR char_length(description) <= 240),
  icon_name text NOT NULL DEFAULT 'package',
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_active_order ON public.categories(is_active, sort_order);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. ITEMS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 140),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 10 AND 3000),
  condition public.item_condition NOT NULL,
  sharing_method public.sharing_method NOT NULL,
  status public.item_status NOT NULL DEFAULT 'AVAILABLE',
  location_note text CHECK (location_note IS NULL OR char_length(location_note) <= 180),
  borrow_max_days integer CHECK (borrow_max_days IS NULL OR borrow_max_days BETWEEN 1 AND 180),
  exchange_preference text CHECK (exchange_preference IS NULL OR char_length(exchange_preference) <= 300),
  is_removed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_items_owner_id ON public.items(owner_id);
CREATE INDEX IF NOT EXISTS idx_items_category_id ON public.items(category_id);
CREATE INDEX IF NOT EXISTS idx_items_browse ON public.items(is_removed, status, sharing_method, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_items_created_at ON public.items(created_at DESC);

DROP TRIGGER IF EXISTS trg_items_updated_at ON public.items;
CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. ITEM_IMAGES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.item_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  storage_path text NOT NULL CHECK (char_length(trim(storage_path)) > 0),
  public_url text NOT NULL CHECK (char_length(trim(public_url)) > 0),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_item_images_item_id ON public.item_images(item_id, sort_order);

DROP TRIGGER IF EXISTS trg_item_images_updated_at ON public.item_images;
CREATE TRIGGER trg_item_images_updated_at
  BEFORE UPDATE ON public.item_images
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. NEEDS (Papan Kebutuhan)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.needs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 5 AND 140),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 10 AND 2000),
  preferred_method public.sharing_method NOT NULL,
  status public.need_status NOT NULL DEFAULT 'OPEN',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_needs_owner_id ON public.needs(owner_id);
CREATE INDEX IF NOT EXISTS idx_needs_category_status ON public.needs(category_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_needs_status_created ON public.needs(status, created_at DESC);

DROP TRIGGER IF EXISTS trg_needs_updated_at ON public.needs;
CREATE TRIGGER trg_needs_updated_at
  BEFORE UPDATE ON public.needs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. ITEM_REQUESTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.item_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sharing_method public.sharing_method NOT NULL,
  status public.request_status NOT NULL DEFAULT 'PENDING',
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 5 AND 1500),
  borrow_start_date date,
  borrow_end_date date,
  exchange_item_title text,
  exchange_item_description text,
  owner_note text CHECK (owner_note IS NULL OR char_length(owner_note) <= 1000),
  handover_note text CHECK (handover_note IS NULL OR char_length(handover_note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_item_requests_not_self CHECK (requester_id <> owner_id),
  CONSTRAINT chk_item_requests_borrowing_dates CHECK (
    sharing_method <> 'BORROWING'
    OR (borrow_start_date IS NOT NULL AND borrow_end_date IS NOT NULL AND borrow_end_date >= borrow_start_date)
  ),
  CONSTRAINT chk_item_requests_exchange_details CHECK (
    sharing_method <> 'EXCHANGE'
    OR (
      char_length(trim(coalesce(exchange_item_title, ''))) >= 2
      AND char_length(trim(coalesce(exchange_item_description, ''))) >= 5
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_item_requests_item_id ON public.item_requests(item_id, status);
CREATE INDEX IF NOT EXISTS idx_item_requests_requester ON public.item_requests(requester_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_item_requests_owner ON public.item_requests(owner_id, status, created_at DESC);

-- Prevent duplicate active requests by the same student for the same item
CREATE UNIQUE INDEX IF NOT EXISTS uq_item_requests_active_per_user
  ON public.item_requests (item_id, requester_id)
  WHERE status IN ('PENDING', 'APPROVED');

-- Prevent race conditions: at most ONE approved request per item at any time
CREATE UNIQUE INDEX IF NOT EXISTS uq_item_requests_single_approved
  ON public.item_requests (item_id)
  WHERE status = 'APPROVED';

DROP TRIGGER IF EXISTS trg_item_requests_updated_at ON public.item_requests;
CREATE TRIGGER trg_item_requests_updated_at
  BEFORE UPDATE ON public.item_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. NEED_RESPONSES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.need_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  need_id uuid NOT NULL REFERENCES public.needs(id) ON DELETE CASCADE,
  responder_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  offered_item_id uuid REFERENCES public.items(id) ON DELETE SET NULL,
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 5 AND 1500),
  contact_note text CHECK (contact_note IS NULL OR char_length(contact_note) <= 240),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_need_responses_need_id ON public.need_responses(need_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_need_responses_responder_id ON public.need_responses(responder_id);

DROP TRIGGER IF EXISTS trg_need_responses_updated_at ON public.need_responses;
CREATE TRIGGER trg_need_responses_updated_at
  BEFORE UPDATE ON public.need_responses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. TRANSACTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE REFERENCES public.item_requests(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sharing_method public.sharing_method NOT NULL,
  status public.transaction_status NOT NULL DEFAULT 'IN_PROGRESS',
  handover_location text CHECK (handover_location IS NULL OR char_length(handover_location) <= 240),
  handover_confirmed_by_owner boolean NOT NULL DEFAULT false,
  handover_confirmed_by_requester boolean NOT NULL DEFAULT false,
  expected_return_date date,
  return_confirmed_by_borrower boolean NOT NULL DEFAULT false,
  return_confirmed_by_owner boolean NOT NULL DEFAULT false,
  returned_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_transactions_not_self CHECK (owner_id <> requester_id)
);

CREATE INDEX IF NOT EXISTS idx_transactions_owner ON public.transactions(owner_id, status);
CREATE INDEX IF NOT EXISTS idx_transactions_requester ON public.transactions(requester_id, status);
CREATE INDEX IF NOT EXISTS idx_transactions_return_due ON public.transactions(expected_return_date)
  WHERE sharing_method = 'BORROWING' AND status IN ('IN_PROGRESS', 'RETURN_SUBMITTED');

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 9. NOTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type public.notification_type NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 2 AND 600),
  link_url text CHECK (link_url IS NULL OR link_url LIKE '/%'),
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

DROP TRIGGER IF EXISTS trg_notifications_updated_at ON public.notifications;
CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 10. REPORTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type public.report_target_type NOT NULL,
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 120),
  details text CHECK (details IS NULL OR char_length(details) <= 1500),
  status public.report_status NOT NULL DEFAULT 'OPEN',
  admin_notes text CHECK (admin_notes IS NULL OR char_length(admin_notes) <= 1500),
  resolved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_status_created ON public.reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON public.reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_reports_target ON public.reports(target_type, target_id);

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- PUBLIC PROFILES VIEW (Non-private campus identity fields only)
-- Never exposes university_email, nim, contact_whatsapp, or suspended_reason
-- ============================================================================
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
  id,
  full_name,
  faculty,
  study_program,
  avatar_url,
  bio,
  is_suspended,
  created_at
FROM public.profiles;

-- ============================================================================
-- AUTH TRIGGER: Auto-create STUDENT profile when a user registers via Supabase Auth
-- Role is ALWAYS hardcoded to 'STUDENT' regardless of client metadata
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_nim text;
  v_faculty text;
  v_study_program text;
  v_email text;
BEGIN
  v_email := lower(trim(coalesce(NEW.email, '')));
  v_full_name := trim(coalesce(NEW.raw_user_meta_data ->> 'full_name', split_part(v_email, '@', 1)));
  IF char_length(v_full_name) < 2 THEN
    v_full_name := 'Mahasiswa GrowFriends';
  END IF;

  v_nim := trim(coalesce(NEW.raw_user_meta_data ->> 'nim', 'NIM-' || substr(replace(NEW.id::text, '-', ''), 1, 10)));
  v_faculty := trim(coalesce(NEW.raw_user_meta_data ->> 'faculty', 'Belum diisi'));
  v_study_program := trim(coalesce(NEW.raw_user_meta_data ->> 'study_program', 'Belum diisi'));

  INSERT INTO public.profiles (
    id,
    full_name,
    nim,
    university_email,
    faculty,
    study_program,
    role
  )
  VALUES (
    NEW.id,
    left(v_full_name, 120),
    left(v_nim, 32),
    v_email,
    left(v_faculty, 120),
    left(v_study_program, 120),
    'STUDENT'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- PRIVILEGE ESCALATION GUARD ON PROFILES
-- Prevents non-admin authenticated users from changing role or suspension state
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_caller_is_admin boolean := false;
BEGIN
  -- Allow direct SQL / service migrations where auth.uid() is null
  IF v_caller IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_caller AND role = 'ADMIN' AND is_suspended = false
  ) INTO v_caller_is_admin;

  IF NOT v_caller_is_admin THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Tidak memiliki izin untuk mengubah peran akun.';
    END IF;
    IF NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
       OR NEW.suspended_reason IS DISTINCT FROM OLD.suspended_reason THEN
      RAISE EXCEPTION 'Tidak memiliki izin untuk mengubah status penangguhan akun.';
    END IF;
    IF NEW.university_email IS DISTINCT FROM OLD.university_email THEN
      RAISE EXCEPTION 'Email universitas dikelola melalui autentikasi akun.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_privilege_guard ON public.profiles;
CREATE TRIGGER trg_profiles_privilege_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();
