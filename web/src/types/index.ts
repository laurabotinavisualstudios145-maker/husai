export type UserRole = 'joven' | 'admin';

export type ActivityCategory =
  | 'Cultos juveniles'
  | 'Integraciones'
  | 'Actividades misioneras'
  | 'Ensayos'
  | 'Reuniones'
  | 'Campamentos'
  | 'Eventos especiales';

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'Cultos juveniles',
  'Integraciones',
  'Actividades misioneras',
  'Ensayos',
  'Reuniones',
  'Campamentos',
  'Eventos especiales',
];

export type ActivityStatus = 'borrador' | 'publicada' | 'archivada';

export type ContactStatus = 'activo' | 'inactivo' | 'no_disponible';

export type ContactGender = 'hombre' | 'mujer';

export type GenderPreference = 'hombre' | 'mujer' | 'sin_preferencia';

export type VerseGradientPreset =
  | 'midnight-purple'
  | 'royal-indigo'
  | 'velvet-gold'
  | 'deep-cosmos';

export const VERSE_GRADIENT_PRESETS: { value: VerseGradientPreset; label: string; className: string }[] = [
  { value: 'midnight-purple', label: 'Noche & Morado Real', className: 'gradient-midnight-purple' },
  { value: 'royal-indigo', label: 'Índigo Profundo', className: 'gradient-royal-indigo' },
  { value: 'velvet-gold', label: 'Terciopelo & Dorado', className: 'gradient-velvet-gold' },
  { value: 'deep-cosmos', label: 'Cosmos Nocturno', className: 'gradient-deep-cosmos' },
];

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  email_notifications: boolean;
  created_at: string;
  updated_at: string;
}

export interface AppSettings {
  id: number;
  platform_name: string;
  platform_subtitle: string;
  logo_url: string | null;
  welcome_title: string;
  welcome_message: string;
  registration_form_url: string | null;
  data_update_url: string | null;
  data_update_message: string;
  emergency_note: string;
  updated_at: string;
}

export interface BibleVerse {
  id: string;
  verse_text: string;
  reference: string;
  image_url: string | null;
  gradient_preset: VerseGradientPreset;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  title: string;
  description: string;
  activity_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM or HH:MM:SS
  end_time: string; // HH:MM or HH:MM:SS
  location: string;
  cover_image_url: string | null;
  category: ActivityCategory;
  responsible_name: string;
  status: ActivityStatus;
  is_featured: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportContact911 {
  id: string;
  first_name: string;
  last_name: string;
  role_title: string;
  category: string;
  short_description: string;
  welcome_message: string;
  phone: string;
  whatsapp_url: string | null;
  gender: ContactGender;
  photo_url: string | null;
  priority: number;
  status: ContactStatus;
  is_available: boolean;
  allow_whatsapp: boolean;
  allow_call: boolean;
  allow_sms: boolean;
  voluntary_consent_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface AssignedContactResult {
  contact: SupportContact911 | null;
  remainingAlternatives: number;
}

export interface DailyUsageStat {
  stat_date: string;
  page_views: number;
  calendar_views: number;
  support_911_opens: number;
}

export interface YouthMember {
  id: string;
  user_id: string | null;
  full_name: string;
  birth_date: string | null; // YYYY-MM-DD or null ("Sin fecha")
  phone: string;
  alt_phone: string | null;
  address: string;
  neighborhood: string;
  is_baptized: boolean;
  is_promised: boolean;
  marital_status?: string | null;
  data_protection_accepted: boolean;
  data_protection_accepted_at: string;
  data_protection_version: string;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  totalActivities: number;
  upcomingActivities: number;
  totalIntegrations: number;
  active911Contacts: number;
  available911Contacts: number;
  activeVerses: number;
  totalUsers: number;
  totalAdmins: number;
  weeklyPageViews: number;
  weeklyCalendarViews: number;
  weekly911Opens: number;
}
