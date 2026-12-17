export type GenderPreference = 'hombre' | 'mujer' | 'sin_preferencia';

export interface MobileSettings {
  platform_name: string;
  platform_subtitle: string;
  welcome_title: string;
  welcome_message: string;
  registration_form_url: string | null;
  data_update_url: string | null;
  data_update_message: string;
  emergency_note: string;
}

export interface MobileVerse {
  id: string;
  verse_text: string;
  reference: string;
  image_url: string | null;
  gradient_preset: string;
}

export interface MobileActivity {
  id: string;
  title: string;
  description: string;
  activity_date: string;
  start_time: string;
  end_time: string;
  location: string;
  category: string;
  responsible_name: string;
}

export interface MobileContact911 {
  id: string;
  first_name: string;
  last_name: string;
  role_title: string;
  category: string;
  short_description: string;
  welcome_message: string;
  phone: string;
  whatsapp_url: string | null;
  gender: 'hombre' | 'mujer';
  photo_url: string | null;
  priority: number;
  status: 'activo' | 'inactivo' | 'no_disponible';
  is_available: boolean;
  allow_whatsapp: boolean;
  allow_call: boolean;
  allow_sms: boolean;
}
