-- =============================================================================
-- SIBA – Asistente Digital Juvenil
-- Migration 002: Google OAuth Profiles & Activity Email Notifications
-- Safe/idempotent: can be run after 001_initial_schema.sql
-- =============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email_notifications boolean NOT NULL DEFAULT true;

-- Log of email notifications sent by admins for upcoming activities
CREATE TABLE IF NOT EXISTS public.activity_notifications_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  sent_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_count integer NOT NULL DEFAULT 0,
  subject text NOT NULL,
  channel text NOT NULL DEFAULT 'email',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_notifications_activity
  ON public.activity_notifications_log (activity_id, created_at DESC);

ALTER TABLE public.activity_notifications_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "activity_notifications_admin_all" ON public.activity_notifications_log;
CREATE POLICY "activity_notifications_admin_all" ON public.activity_notifications_log
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
