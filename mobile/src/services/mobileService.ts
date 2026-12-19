import { Linking, Platform } from 'react-native';
import { isMobileSupabaseConfigured, supabase } from '../lib/supabase';
import { SMS_PREFILLED_MESSAGE, WHATSAPP_PREFILLED_MESSAGE } from '../theme';
import type {
  GenderPreference,
  MobileActivity,
  MobileContact911,
  MobileSettings,
  MobileVerse,
} from '../types';

const DEMO_SETTINGS: MobileSettings = {
  platform_name: 'HUSAI',
  platform_subtitle: 'Asistente Digital Juvenil',
  welcome_title: '¡Bienvenido a HUSAI!',
  welcome_message:
    'Tu espacio digital de información, organización, comunión y acompañamiento juvenil.',
  registration_form_url: null,
  data_update_url: null,
  data_update_message:
    '¡Queremos mantenernos conectados contigo! Necesitamos actualizar nuestra base de datos. Por favor, ingresa al siguiente enlace y completa tu información.',
  emergency_note:
    'Este espacio ofrece acompañamiento y orientación. Si tú u otra persona están en peligro inmediato, comunícate con los servicios oficiales de emergencia.',
};

const DEMO_VERSES: MobileVerse[] = [
  {
    id: 'mv-1',
    verse_text:
      'Ninguno tenga en poco tu juventud, sino sé ejemplo de los creyentes en palabra, conducta, amor, espíritu, fe y pureza.',
    reference: '1 Timoteo 4:12',
    image_url: null,
    gradient_preset: 'midnight-purple',
  },
  {
    id: 'mv-2',
    verse_text:
      'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.',
    reference: 'Josué 1:9',
    image_url: null,
    gradient_preset: 'royal-indigo',
  },
];

const DEMO_ACTIVITIES: MobileActivity[] = [
  {
    id: 'ma-1',
    title: 'Noche de Adoración y Palabra',
    description: 'Encuentro juvenil de alabanza, oración y reflexión bíblica.',
    activity_date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    start_time: '19:00',
    end_time: '21:00',
    location: 'Auditorio Principal',
    category: 'Cultos juveniles',
    responsible_name: 'Líder Daniel Morales',
  },
  {
    id: 'ma-2',
    title: 'Integración Juvenil: Tarde de Juegos y Fogata',
    description: 'Dinámicas en equipo, música acústica y refrigerios para hacer nuevos amigos.',
    activity_date: new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10),
    start_time: '16:00',
    end_time: '19:30',
    location: 'Parque Central',
    category: 'Integraciones',
    responsible_name: 'Valeria Gómez',
  },
];

const DEMO_CONTACTS: MobileContact911[] = [
  {
    id: 'mc-1',
    first_name: 'Andrés',
    last_name: 'Castillo',
    role_title: 'Pastor de Jóvenes',
    category: 'Consejería Pastoral',
    short_description: 'Acompañamiento espiritual y escucha confidencial.',
    welcome_message: 'Hola, soy Andrés. Estoy aquí para escucharte sin juzgar y acompañarte.',
    phone: '+573001112233',
    whatsapp_url: null,
    gender: 'hombre',
    photo_url: null,
    priority: 1,
    status: 'activo',
    is_available: true,
    allow_whatsapp: true,
    allow_call: true,
    allow_sms: true,
  },
  {
    id: 'mc-2',
    first_name: 'Camila',
    last_name: 'Mendoza',
    role_title: 'Líder de Acompañamiento Juvenil',
    category: 'Acompañamiento Cercano',
    short_description: 'Escucha activa y orientación cercana para jóvenes.',
    welcome_message: '¡Hola! Soy Camila. Puedes escribirme o llamarme con total tranquilidad.',
    phone: '+573002223344',
    whatsapp_url: null,
    gender: 'mujer',
    photo_url: null,
    priority: 2,
    status: 'activo',
    is_available: true,
    allow_whatsapp: true,
    allow_call: true,
    allow_sms: true,
  },
  {
    id: 'mc-3',
    first_name: 'Samuel',
    last_name: 'Vargas',
    role_title: 'Mentor Juvenil',
    category: 'Mentoría y Oración',
    short_description: 'Apoyo en retos académicos, familiares y fe diaria.',
    welcome_message: 'Hola, soy Samuel. No estás solo; escríbeme cuando te sientas listo.',
    phone: '+573003334455',
    whatsapp_url: null,
    gender: 'hombre',
    photo_url: null,
    priority: 3,
    status: 'activo',
    is_available: true,
    allow_whatsapp: true,
    allow_call: true,
    allow_sms: true,
  },
  {
    id: 'mc-4',
    first_name: 'Laura',
    last_name: 'Paredes',
    role_title: 'Consejera Juvenil',
    category: 'Consejería y Orientación',
    short_description: 'Escucha empática y acompañamiento para jóvenes.',
    welcome_message: 'Hola, soy Laura. Estoy disponible para escucharte con cariño y respeto.',
    phone: '+573004445566',
    whatsapp_url: null,
    gender: 'mujer',
    photo_url: null,
    priority: 4,
    status: 'activo',
    is_available: true,
    allow_whatsapp: true,
    allow_call: true,
    allow_sms: true,
  },
];

export async function loadMobileHomeData(): Promise<{
  settings: MobileSettings;
  verses: MobileVerse[];
  activities: MobileActivity[];
}> {
  if (isMobileSupabaseConfigured && supabase) {
    const [sRes, vRes, aRes] = await Promise.all([
      supabase.from('app_settings').select('*').eq('id', 1).single(),
      supabase.from('bible_verses').select('*').eq('is_active', true).order('display_order'),
      supabase.from('activities').select('*').eq('status', 'publicada').order('activity_date'),
    ]);
    return {
      settings: (sRes.data as MobileSettings) || DEMO_SETTINGS,
      verses: (vRes.data as MobileVerse[]) || DEMO_VERSES,
      activities: (aRes.data as MobileActivity[]) || [],
    };
  }
  return {
    settings: DEMO_SETTINGS,
    verses: DEMO_VERSES,
    activities: DEMO_ACTIVITIES,
  };
}

export async function loadMobileContacts911(): Promise<MobileContact911[]> {
  if (isMobileSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('support_contacts_911')
      .select('*')
      .eq('status', 'activo')
      .eq('voluntary_consent_verified', true)
      .order('priority', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as MobileContact911[];
  }
  return DEMO_CONTACTS;
}

/**
 * Calls the exact same server-side Supabase RPC `assign_random_911_contact`
 * used by the Web app so random assignment is secure and identical across platforms.
 * Privacy: gender preference is NEVER saved to AsyncStorage or database.
 */
export async function assignRandom911Mobile(
  preference: GenderPreference,
  excludedIds: string[]
): Promise<{ contact: MobileContact911 | null; remainingAlternatives: number }> {
  if (isMobileSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('assign_random_911_contact', {
      p_preference: preference,
      p_excluded_ids: excludedIds,
    });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as (MobileContact911 & { remaining_alternatives?: number })[];
    if (rows.length === 0) return { contact: null, remainingAlternatives: 0 };
    return {
      contact: rows[0],
      remainingAlternatives: rows[0].remaining_alternatives ?? 0,
    };
  }

  const excluded = new Set(excludedIds);
  const eligible = DEMO_CONTACTS.filter((c) => {
    if (c.status !== 'activo' || !c.is_available) return false;
    if (preference !== 'sin_preferencia' && c.gender !== preference) return false;
    if (excluded.has(c.id)) return false;
    return true;
  });
  if (eligible.length === 0) return { contact: null, remainingAlternatives: 0 };
  const idx = Math.floor(Math.random() * eligible.length);
  return {
    contact: eligible[idx],
    remainingAlternatives: Math.max(eligible.length - 1, 0),
  };
}

export function openWhatsApp(contact: MobileContact911): Promise<void> {
  const encodedText = encodeURIComponent(WHATSAPP_PREFILLED_MESSAGE);
  if (contact.whatsapp_url && contact.whatsapp_url.trim().length > 0) {
    const base = contact.whatsapp_url.trim();
    const url = /[?&]text=/i.test(base)
      ? base
      : `${base}${base.includes('?') ? '&' : '?'}text=${encodedText}`;
    return Linking.openURL(url);
  }
  const url = `https://wa.me/${contact.phone.replace(/\D/g, '')}?text=${encodedText}`;
  return Linking.openURL(url);
}

export function openPhoneCall(phone: string): Promise<void> {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return Linking.openURL(`tel:${cleaned}`);
}

export function openPrefilledSms(phone: string): Promise<void> {
  const cleaned = phone.replace(/[^\d+]/g, '');
  const sep = Platform.OS === 'ios' ? '&' : '?';
  const url = `sms:${cleaned}${sep}body=${encodeURIComponent(SMS_PREFILLED_MESSAGE)}`;
  return Linking.openURL(url);
}
