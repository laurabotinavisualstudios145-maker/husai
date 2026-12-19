-- =============================================================================
-- SIBA – Asistente Digital Juvenil
-- SCRIPT COMPLETO (Todo en uno): Tablas + RLS + Storage + RPC 911 + Seed
-- Copia y pega TODO este archivo en Supabase -> SQL Editor -> Run
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('joven', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.activity_category AS ENUM (
    'Cultos juveniles',
    'Integraciones',
    'Actividades misioneras',
    'Ensayos',
    'Reuniones',
    'Campamentos',
    'Eventos especiales'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.activity_status AS ENUM ('borrador', 'publicada', 'archivada');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.contact_status AS ENUM ('activo', 'inactivo', 'no_disponible');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.contact_gender AS ENUM ('hombre', 'mujer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- -----------------------------------------------------------------------------
-- 2. TABLES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  avatar_url text,
  role public.user_role NOT NULL DEFAULT 'joven',
  is_active boolean NOT NULL DEFAULT true,
  email_notifications boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.app_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  platform_name text NOT NULL DEFAULT 'SIBA',
  platform_subtitle text NOT NULL DEFAULT 'Asistente Digital Juvenil',
  logo_url text,
  welcome_title text NOT NULL DEFAULT '¡Bienvenido a SIBA!',
  welcome_message text NOT NULL DEFAULT 'Tu espacio digital de información, organización, comunión y acompañamiento juvenil.',
  registration_form_url text DEFAULT NULL,
  data_update_url text DEFAULT NULL,
  data_update_message text NOT NULL DEFAULT '¡Queremos mantenernos conectados contigo! Necesitamos actualizar nuestra base de datos. Por favor, completa tu información.',
  emergency_note text NOT NULL DEFAULT 'Este espacio ofrece acompañamiento y orientación. Si tú u otra persona están en peligro inmediato, comunícate con los servicios oficiales de emergencia.',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bible_verses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  verse_text text NOT NULL,
  reference text NOT NULL,
  image_url text,
  gradient_preset text NOT NULL DEFAULT 'midnight-purple',
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  activity_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  location text NOT NULL,
  cover_image_url text,
  category public.activity_category NOT NULL DEFAULT 'Cultos juveniles',
  responsible_name text NOT NULL,
  status public.activity_status NOT NULL DEFAULT 'publicada',
  is_featured boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT valid_time_range CHECK (end_time >= start_time)
);

CREATE TABLE IF NOT EXISTS public.support_contacts_911 (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  role_title text NOT NULL,
  category text NOT NULL DEFAULT 'Liderazgo Juvenil',
  short_description text NOT NULL DEFAULT '',
  welcome_message text NOT NULL DEFAULT 'Estoy aquí para escucharte y acompañarte con respeto y confidencialidad.',
  phone text NOT NULL,
  whatsapp_url text,
  gender public.contact_gender NOT NULL,
  photo_url text,
  priority integer NOT NULL DEFAULT 10,
  status public.contact_status NOT NULL DEFAULT 'activo',
  is_available boolean NOT NULL DEFAULT true,
  allow_whatsapp boolean NOT NULL DEFAULT true,
  allow_call boolean NOT NULL DEFAULT true,
  allow_sms boolean NOT NULL DEFAULT true,
  voluntary_consent_verified boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.usage_stats_daily (
  stat_date date PRIMARY KEY DEFAULT CURRENT_DATE,
  page_views integer NOT NULL DEFAULT 0,
  calendar_views integer NOT NULL DEFAULT 0,
  support_911_opens integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.activity_notifications_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  sent_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_count integer NOT NULL DEFAULT 0,
  subject text NOT NULL,
  channel text NOT NULL DEFAULT 'email',
  created_at timestamptz NOT NULL DEFAULT now()
);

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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_activities_date_status ON public.activities (activity_date, status);
CREATE INDEX IF NOT EXISTS idx_activities_category ON public.activities (category);
CREATE INDEX IF NOT EXISTS idx_bible_verses_active_order ON public.bible_verses (is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_contacts_911_eligible ON public.support_contacts_911 (status, is_available, gender, priority);
CREATE INDEX IF NOT EXISTS idx_youth_members_neighborhood ON public.youth_members (lower(trim(neighborhood)));
CREATE INDEX IF NOT EXISTS idx_youth_members_user_id ON public.youth_members (user_id);

-- -----------------------------------------------------------------------------
-- 3. FUNCTIONS & TRIGGERS
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER trg_app_settings_updated_at BEFORE UPDATE ON public.app_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bible_verses_updated_at ON public.bible_verses;
CREATE TRIGGER trg_bible_verses_updated_at BEFORE UPDATE ON public.bible_verses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_activities_updated_at ON public.activities;
CREATE TRIGGER trg_activities_updated_at BEFORE UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_contacts_911_updated_at ON public.support_contacts_911;
CREATE TRIGGER trg_contacts_911_updated_at BEFORE UPDATE ON public.support_contacts_911 FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_youth_members_updated_at ON public.youth_members;
CREATE TRIGGER trg_youth_members_updated_at BEFORE UPDATE ON public.youth_members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url, role, email_notifications)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
    CASE WHEN lower(NEW.email) = 'lauravbotina@gmail.com' THEN 'admin'::public.user_role ELSE 'joven'::public.user_role END,
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.role := OLD.role;
    NEW.is_active := OLD.is_active;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_self_escalation BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();

-- Sync any existing Auth users into public.profiles
INSERT INTO public.profiles (id, full_name, email, role, email_notifications)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
  u.email,
  CASE WHEN lower(u.email) = 'lauravbotina@gmail.com' THEN 'admin'::public.user_role ELSE 'joven'::public.user_role END,
  true
FROM auth.users u
WHERE u.email IS NOT NULL
ON CONFLICT (id) DO UPDATE SET
  role = CASE WHEN lower(EXCLUDED.email) = 'lauravbotina@gmail.com' THEN 'admin'::public.user_role ELSE public.profiles.role END;

-- -----------------------------------------------------------------------------
-- 4. SECURE RPCs (911 Random Assignment & Anonymous Metrics)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assign_random_911_contact(
  p_preference text DEFAULT 'sin_preferencia',
  p_excluded_ids uuid[] DEFAULT ARRAY[]::uuid[]
)
RETURNS TABLE (
  id uuid, first_name text, last_name text, role_title text, category text,
  short_description text, welcome_message text, phone text, whatsapp_url text,
  gender public.contact_gender, photo_url text, priority integer,
  allow_whatsapp boolean, allow_call boolean, allow_sms boolean,
  remaining_alternatives integer
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_total_eligible integer;
BEGIN
  IF p_preference NOT IN ('hombre', 'mujer', 'sin_preferencia') THEN
    RAISE EXCEPTION 'Preferencia inválida';
  END IF;

  SELECT count(*)::integer INTO v_total_eligible
  FROM public.support_contacts_911 c
  WHERE c.status = 'activo'
    AND c.is_available = true
    AND c.voluntary_consent_verified = true
    AND (p_preference = 'sin_preferencia' OR c.gender::text = p_preference)
    AND NOT (c.id = ANY(COALESCE(p_excluded_ids, ARRAY[]::uuid[])));

  IF v_total_eligible = 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    c.id, c.first_name, c.last_name, c.role_title, c.category,
    c.short_description, c.welcome_message, c.phone, c.whatsapp_url,
    c.gender, c.photo_url, c.priority, c.allow_whatsapp, c.allow_call, c.allow_sms,
    GREATEST(v_total_eligible - 1, 0) AS remaining_alternatives
  FROM public.support_contacts_911 c
  WHERE c.status = 'activo'
    AND c.is_available = true
    AND c.voluntary_consent_verified = true
    AND (p_preference = 'sin_preferencia' OR c.gender::text = p_preference)
    AND NOT (c.id = ANY(COALESCE(p_excluded_ids, ARRAY[]::uuid[])))
  ORDER BY random()
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.assign_random_911_contact(text, uuid[]) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_anonymous_metric(p_metric text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.usage_stats_daily (stat_date, page_views, calendar_views, support_911_opens)
  VALUES (
    CURRENT_DATE,
    CASE WHEN p_metric = 'page_view' THEN 1 ELSE 0 END,
    CASE WHEN p_metric = 'calendar_view' THEN 1 ELSE 0 END,
    CASE WHEN p_metric = 'support_911_open' THEN 1 ELSE 0 END
  )
  ON CONFLICT (stat_date) DO UPDATE SET
    page_views = public.usage_stats_daily.page_views + CASE WHEN p_metric = 'page_view' THEN 1 ELSE 0 END,
    calendar_views = public.usage_stats_daily.calendar_views + CASE WHEN p_metric = 'calendar_view' THEN 1 ELSE 0 END,
    support_911_opens = public.usage_stats_daily.support_911_opens + CASE WHEN p_metric = 'support_911_open' THEN 1 ELSE 0 END;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_anonymous_metric(text) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bible_verses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_contacts_911 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_stats_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_notifications_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youth_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles FOR UPDATE USING (auth.uid() = id OR public.is_admin()) WITH CHECK (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "app_settings_public_read" ON public.app_settings;
CREATE POLICY "app_settings_public_read" ON public.app_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "app_settings_admin_write" ON public.app_settings;
CREATE POLICY "app_settings_admin_write" ON public.app_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "bible_verses_read_active_or_admin" ON public.bible_verses;
CREATE POLICY "bible_verses_read_active_or_admin" ON public.bible_verses FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "bible_verses_admin_write" ON public.bible_verses;
CREATE POLICY "bible_verses_admin_write" ON public.bible_verses FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "activities_read_published_or_admin" ON public.activities;
CREATE POLICY "activities_read_published_or_admin" ON public.activities FOR SELECT USING (status = 'publicada' OR public.is_admin());

DROP POLICY IF EXISTS "activities_admin_write" ON public.activities;
CREATE POLICY "activities_admin_write" ON public.activities FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "contacts_911_read_public_or_admin" ON public.support_contacts_911;
CREATE POLICY "contacts_911_read_public_or_admin" ON public.support_contacts_911 FOR SELECT TO anon, authenticated
  USING ((status = 'activo' AND voluntary_consent_verified = true) OR public.is_admin());

DROP POLICY IF EXISTS "contacts_911_admin_write" ON public.support_contacts_911;
CREATE POLICY "contacts_911_admin_write" ON public.support_contacts_911 FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "usage_stats_admin_read" ON public.usage_stats_daily;
CREATE POLICY "usage_stats_admin_read" ON public.usage_stats_daily FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "activity_notifications_admin_all" ON public.activity_notifications_log;
CREATE POLICY "activity_notifications_admin_all" ON public.activity_notifications_log FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "youth_members_insert_consented" ON public.youth_members;
CREATE POLICY "youth_members_insert_consented" ON public.youth_members FOR INSERT TO anon, authenticated
  WITH CHECK (data_protection_accepted = true AND (user_id IS NULL OR user_id = auth.uid() OR public.is_admin()));

DROP POLICY IF EXISTS "youth_members_select_own_or_admin" ON public.youth_members;
CREATE POLICY "youth_members_select_own_or_admin" ON public.youth_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "youth_members_update_own_or_admin" ON public.youth_members;
CREATE POLICY "youth_members_update_own_or_admin" ON public.youth_members FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (data_protection_accepted = true AND (user_id = auth.uid() OR public.is_admin()));

DROP POLICY IF EXISTS "youth_members_delete_admin" ON public.youth_members;
CREATE POLICY "youth_members_delete_admin" ON public.youth_members FOR DELETE TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. STORAGE BUCKETS & POLICIES
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('activities', 'activities', true),
  ('verses', 'verses', true),
  ('contacts', 'contacts', true),
  ('branding', 'branding', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "husai_storage_public_read" ON storage.objects;
CREATE POLICY "husai_storage_public_read" ON storage.objects FOR SELECT USING (bucket_id IN ('activities', 'verses', 'contacts', 'branding'));

DROP POLICY IF EXISTS "husai_storage_admin_insert" ON storage.objects;
CREATE POLICY "husai_storage_admin_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('activities', 'verses', 'contacts', 'branding') AND public.is_admin());

DROP POLICY IF EXISTS "husai_storage_admin_update" ON storage.objects;
CREATE POLICY "husai_storage_admin_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id IN ('activities', 'verses', 'contacts', 'branding') AND public.is_admin());

DROP POLICY IF EXISTS "husai_storage_admin_delete" ON storage.objects;
CREATE POLICY "husai_storage_admin_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN ('activities', 'verses', 'contacts', 'branding') AND public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. DATOS INICIALES (SEED)
-- -----------------------------------------------------------------------------
INSERT INTO public.app_settings (
  id, platform_name, platform_subtitle, logo_url, welcome_title, welcome_message,
  registration_form_url, data_update_url, data_update_message, emergency_note
) VALUES (
  1, 'SIBA', 'Asistente Digital Juvenil', NULL, '¡Bienvenido a SIBA!',
  'Tu espacio digital de comunión, actividades, crecimiento espiritual y acompañamiento cercano.',
  NULL, NULL,
  '¡Queremos mantenernos conectados contigo! Necesitamos actualizar nuestra base de datos. Por favor, completa tu información.',
  'Este espacio ofrece acompañamiento y orientación. Si tú u otra persona están en peligro inmediato, comunícate con los servicios oficiales de emergencia.'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bible_verses (verse_text, reference, image_url, gradient_preset, is_active, display_order)
SELECT v.verse_text, v.reference, v.image_url, v.gradient_preset, v.is_active, v.display_order
FROM (VALUES
  ('Ninguno tenga en poco tu juventud, sino sé ejemplo de los creyentes en palabra, conducta, amor, espíritu, fe y pureza.', '1 Timoteo 4:12', NULL, 'midnight-purple', true, 1),
  ('Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.', 'Josué 1:9', NULL, 'royal-indigo', true, 2),
  ('Lámpara es a mis pies tu palabra, y lumbrera a mi camino.', 'Salmos 119:105', NULL, 'velvet-gold', true, 3),
  ('Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.', 'Jeremías 29:11', NULL, 'deep-cosmos', true, 4)
) AS v(verse_text, reference, image_url, gradient_preset, is_active, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.bible_verses LIMIT 1);

INSERT INTO public.activities (
  title, description, activity_date, start_time, end_time, location,
  category, responsible_name, status, is_featured
)
SELECT * FROM (VALUES
  ('Noche de Adoración y Palabra', 'Un tiempo especial de alabanza, oración y reflexión bíblica preparado por y para los jóvenes de la congregación.', CURRENT_DATE + 3, TIME '19:00', TIME '21:00', 'Auditorio Principal', 'Cultos juveniles'::public.activity_category, 'Líder Daniel Morales', 'publicada'::public.activity_status, true),
  ('Integración Juvenil: Tarde de Juegos y Fogata', 'Dinámicas en equipo, música acústica, refrigerios y un espacio para conocer nuevos amigos.', CURRENT_DATE + 7, TIME '16:00', TIME '19:30', 'Parque Central – Zona Campestre', 'Integraciones'::public.activity_category, 'Coordinadora Valeria Gómez', 'publicada'::public.activity_status, false),
  ('Ensayo General de Alabanza Juvenil', 'Preparación musical y técnica para el culto juvenil mensual.', CURRENT_DATE + 5, TIME '18:00', TIME '20:00', 'Salón de Música', 'Ensayos'::public.activity_category, 'Sofía Ramírez', 'publicada'::public.activity_status, false),
  ('Jornada Misionera: Manos que Abrazan', 'Visita comunitaria con entrega de kits solidarios, oración y actividades recreativas.', CURRENT_DATE + 12, TIME '08:30', TIME '13:00', 'Punto de encuentro: Templo Central', 'Actividades misioneras'::public.activity_category, 'Mateo Herrera', 'publicada'::public.activity_status, false)
) AS a(title, description, activity_date, start_time, end_time, location, category, responsible_name, status, is_featured)
WHERE NOT EXISTS (SELECT 1 FROM public.activities LIMIT 1);

INSERT INTO public.support_contacts_911 (
  first_name, last_name, role_title, category, short_description, welcome_message,
  phone, gender, priority, status, is_available, allow_whatsapp, allow_call, allow_sms, voluntary_consent_verified
)
SELECT * FROM (VALUES
  ('Andrés', 'Castillo', 'Pastor de Jóvenes', 'Consejería Pastoral', 'Acompañamiento espiritual, orientación personal y escucha confidencial para jóvenes.', 'Hola, soy Andrés. Estoy aquí para escucharte sin juzgar y orar contigo.', '+573001112233', 'hombre'::public.contact_gender, 1, 'activo'::public.contact_status, true, true, true, true, true),
  ('Camila', 'Mendoza', 'Líder de Acompañamiento Juvenil', 'Acompañamiento Cercano', 'Orientación juvenil, escucha activa y apoyo en momentos de ansiedad o decisiones importantes.', '¡Hola! Soy Camila. Puedes escribirme o llamarme con total tranquilidad.', '+573002223344', 'mujer'::public.contact_gender, 2, 'activo'::public.contact_status, true, true, true, true, true),
  ('Samuel', 'Vargas', 'Mentor Juvenil', 'Mentoría y Oración', 'Acompañamiento fraterno en retos académicos, familiares y vida cristiana diaria.', 'Hola, soy Samuel. No tienes que cargar esto solo; escríbeme cuando te sientas listo.', '+573003334455', 'hombre'::public.contact_gender, 3, 'activo'::public.contact_status, true, true, true, true, true),
  ('Laura', 'Paredes', 'Consejera Juvenil', 'Consejería y Orientación', 'Escucha empática, apoyo emocional desde la fe y acompañamiento juvenil.', 'Hola, soy Laura. Estoy disponible para escucharte con cariño y confidencialidad.', '+573004445566', 'mujer'::public.contact_gender, 4, 'activo'::public.contact_status, true, true, true, true, true)
) AS c(first_name, last_name, role_title, category, short_description, welcome_message, phone, gender, priority, status, is_available, allow_whatsapp, allow_call, allow_sms, voluntary_consent_verified)
WHERE NOT EXISTS (SELECT 1 FROM public.support_contacts_911 LIMIT 1);
