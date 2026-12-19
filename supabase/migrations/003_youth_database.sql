-- =============================================================================
-- SIBA – Asistente Digital Juvenil
-- Migration 003: Youth Members Database (Base de Datos Juvenil Interna)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.youth_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  birth_date date NOT NULL,
  phone text NOT NULL,
  alt_phone text,
  address text NOT NULL,
  neighborhood text NOT NULL,
  is_baptized boolean NOT NULL DEFAULT false,
  is_promised boolean NOT NULL DEFAULT false,
  data_protection_accepted boolean NOT NULL CHECK (data_protection_accepted = true),
  data_protection_accepted_at timestamptz NOT NULL DEFAULT now(),
  data_protection_version text NOT NULL DEFAULT 'v1.0',
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_youth_members_neighborhood
  ON public.youth_members (lower(trim(neighborhood)));

CREATE INDEX IF NOT EXISTS idx_youth_members_user_id
  ON public.youth_members (user_id);

DROP TRIGGER IF EXISTS trg_youth_members_updated_at ON public.youth_members;
CREATE TRIGGER trg_youth_members_updated_at
  BEFORE UPDATE ON public.youth_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.youth_members ENABLE ROW LEVEL SECURITY;

-- Anyone (youth visitor or signed-in Google user) can submit their own record
-- provided they explicitly accept the Data Protection Authorization.
DROP POLICY IF EXISTS "youth_members_insert_consented" ON public.youth_members;
CREATE POLICY "youth_members_insert_consented" ON public.youth_members
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    data_protection_accepted = true
    AND (user_id IS NULL OR user_id = auth.uid() OR public.is_admin())
  );

-- Strict privacy: only Admins can read all youth records; a signed-in user can read only their own record.
DROP POLICY IF EXISTS "youth_members_select_own_or_admin" ON public.youth_members;
CREATE POLICY "youth_members_select_own_or_admin" ON public.youth_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- Signed-in youth can update their own record; Admins can update any record.
DROP POLICY IF EXISTS "youth_members_update_own_or_admin" ON public.youth_members;
CREATE POLICY "youth_members_update_own_or_admin" ON public.youth_members
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (
    data_protection_accepted = true
    AND (user_id = auth.uid() OR public.is_admin())
  );

-- Only Admins can delete records.
DROP POLICY IF EXISTS "youth_members_delete_admin" ON public.youth_members;
CREATE POLICY "youth_members_delete_admin" ON public.youth_members
  FOR DELETE TO authenticated
  USING (public.is_admin());
