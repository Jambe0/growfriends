-- Replace public_profiles view with an RLS-protected read-only table synced from profiles.
-- Avoids SECURITY DEFINER view warnings while keeping PII columns locked in public.profiles.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'public_profiles'
      AND c.relkind = 'v'
  ) THEN
    EXECUTE 'DROP VIEW public.public_profiles';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.public_profiles (
  id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  faculty text NOT NULL,
  study_program text NOT NULL,
  avatar_url text,
  bio text,
  is_suspended boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_public_profiles_is_suspended
  ON public.public_profiles(is_suspended);

ALTER TABLE public.public_profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.public_profiles FROM anon, authenticated, public;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

DROP POLICY IF EXISTS "public_profiles_select_anon" ON public.public_profiles;
CREATE POLICY "public_profiles_select_anon"
  ON public.public_profiles FOR SELECT
  TO anon
  USING (is_suspended = false);

DROP POLICY IF EXISTS "public_profiles_select_authenticated" ON public.public_profiles;
CREATE POLICY "public_profiles_select_authenticated"
  ON public.public_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Sync public_profiles whenever profile display fields change.
CREATE OR REPLACE FUNCTION public.sync_public_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.public_profiles (
    id,
    full_name,
    faculty,
    study_program,
    avatar_url,
    bio,
    is_suspended,
    created_at
  )
  VALUES (
    NEW.id,
    NEW.full_name,
    NEW.faculty,
    NEW.study_program,
    NEW.avatar_url,
    NEW.bio,
    NEW.is_suspended,
    NEW.created_at
  )
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      faculty = EXCLUDED.faculty,
      study_program = EXCLUDED.study_program,
      avatar_url = EXCLUDED.avatar_url,
      bio = EXCLUDED.bio,
      is_suspended = EXCLUDED.is_suspended;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_sync_public ON public.profiles;
CREATE TRIGGER trg_profiles_sync_public
  AFTER INSERT OR UPDATE OF full_name, faculty, study_program, avatar_url, bio, is_suspended
  ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_public_profile();

-- Backfill existing profiles.
INSERT INTO public.public_profiles (
  id,
  full_name,
  faculty,
  study_program,
  avatar_url,
  bio,
  is_suspended,
  created_at
)
SELECT
  id,
  full_name,
  faculty,
  study_program,
  avatar_url,
  bio,
  is_suspended,
  created_at
FROM public.profiles
ON CONFLICT (id) DO UPDATE
SET full_name = EXCLUDED.full_name,
    faculty = EXCLUDED.faculty,
    study_program = EXCLUDED.study_program,
    avatar_url = EXCLUDED.avatar_url,
    bio = EXCLUDED.bio,
    is_suspended = EXCLUDED.is_suspended;

ALTER FUNCTION public.set_updated_at() SET search_path = public;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'format_idr'
  ) THEN
    EXECUTE 'ALTER FUNCTION public.format_idr(integer) SET search_path = public';
  END IF;
END $$;
