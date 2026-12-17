import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  INITIAL_ACTIVITIES,
  INITIAL_CONTACTS_911,
  INITIAL_SETTINGS,
  INITIAL_USAGE_STATS,
  INITIAL_USERS,
  INITIAL_VERSES,
} from '../data/seedData';
import type {
  Activity,
  AppSettings,
  AssignedContactResult,
  BibleVerse,
  DailyUsageStat,
  DashboardStats,
  GenderPreference,
  SupportContact911,
  UserProfile,
  UserRole,
} from '../types';
import { isUpcomingActivity, toLocalDateISO } from '../utils/date';

const STORAGE_KEY = 'husai_local_db_v1';

interface LocalDb {
  settings: AppSettings;
  verses: BibleVerse[];
  activities: Activity[];
  contacts: SupportContact911[];
  users: UserProfile[];
  stats: DailyUsageStat[];
}

function getLocalDb(): LocalDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDb;
      if (parsed && parsed.settings && Array.isArray(parsed.activities)) {
        parsed.settings = { ...INITIAL_SETTINGS, ...parsed.settings };
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  const fresh: LocalDb = {
    settings: { ...INITIAL_SETTINGS },
    verses: [...INITIAL_VERSES],
    activities: [...INITIAL_ACTIVITIES],
    contacts: [...INITIAL_CONTACTS_911],
    users: [...INITIAL_USERS],
    stats: [...INITIAL_USAGE_STATS],
  };
  saveLocalDb(fresh);
  return fresh;
}

function saveLocalDb(db: LocalDb): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors
  }
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Cryptographically unbiased uniform random index in [0, length - 1].
 */
function secureRandomIndex(length: number): number {
  if (length <= 1) return 0;
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % length;
  }
  return Math.floor(Math.random() * length);
}

// -----------------------------------------------------------------------------
// SETTINGS
// -----------------------------------------------------------------------------
export async function fetchSettings(): Promise<AppSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('id', 1)
      .single();
    if (error) throw new Error(error.message);
    return data as AppSettings;
  }
  return getLocalDb().settings;
}

export async function updateSettings(
  updates: Partial<Omit<AppSettings, 'id' | 'updated_at'>>
): Promise<AppSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('app_settings')
      .update(updates)
      .eq('id', 1)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AppSettings;
  }
  const db = getLocalDb();
  db.settings = { ...db.settings, ...updates, updated_at: new Date().toISOString() };
  saveLocalDb(db);
  return db.settings;
}

// -----------------------------------------------------------------------------
// BIBLE VERSES
// -----------------------------------------------------------------------------
export async function fetchBibleVerses(onlyActive = false): Promise<BibleVerse[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('bible_verses')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (onlyActive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as BibleVerse[];
  }
  const db = getLocalDb();
  return db.verses
    .filter((v) => (!onlyActive ? true : v.is_active))
    .sort((a, b) => a.display_order - b.display_order);
}

export async function upsertBibleVerse(
  input: Omit<BibleVerse, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<BibleVerse> {
  if (isSupabaseConfigured && supabase) {
    if (input.id) {
      const { id, ...rest } = input;
      const { data, error } = await supabase
        .from('bible_verses')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as BibleVerse;
    }
    const { data, error } = await supabase
      .from('bible_verses')
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as BibleVerse;
  }
  const db = getLocalDb();
  const now = new Date().toISOString();
  if (input.id) {
    const idx = db.verses.findIndex((v) => v.id === input.id);
    if (idx !== -1) {
      db.verses[idx] = { ...db.verses[idx], ...input, updated_at: now };
      saveLocalDb(db);
      return db.verses[idx];
    }
  }
  const created: BibleVerse = {
    ...input,
    id: generateId('verse'),
    created_at: now,
    updated_at: now,
  };
  db.verses.push(created);
  saveLocalDb(db);
  return created;
}

export async function deleteBibleVerse(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('bible_verses').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = getLocalDb();
  db.verses = db.verses.filter((v) => v.id !== id);
  saveLocalDb(db);
}

// -----------------------------------------------------------------------------
// ACTIVITIES & INTEGRATIONS
// -----------------------------------------------------------------------------
export async function fetchActivities(onlyPublished = false): Promise<Activity[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('activities')
      .select('*')
      .order('activity_date', { ascending: true })
      .order('start_time', { ascending: true });
    if (onlyPublished) query = query.eq('status', 'publicada');
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as Activity[];
  }
  const db = getLocalDb();
  return db.activities
    .filter((a) => (!onlyPublished ? true : a.status === 'publicada'))
    .sort((a, b) =>
      `${a.activity_date} ${a.start_time}`.localeCompare(`${b.activity_date} ${b.start_time}`)
    );
}

export async function upsertActivity(
  input: Omit<Activity, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<Activity> {
  if (isSupabaseConfigured && supabase) {
    if (input.id) {
      const { id, ...rest } = input;
      const { data, error } = await supabase
        .from('activities')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Activity;
    }
    const { data, error } = await supabase
      .from('activities')
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Activity;
  }
  const db = getLocalDb();
  const now = new Date().toISOString();
  if (input.id) {
    const idx = db.activities.findIndex((a) => a.id === input.id);
    if (idx !== -1) {
      db.activities[idx] = { ...db.activities[idx], ...input, updated_at: now };
      saveLocalDb(db);
      return db.activities[idx];
    }
  }
  const created: Activity = {
    ...input,
    id: generateId('act'),
    created_at: now,
    updated_at: now,
  };
  db.activities.push(created);
  saveLocalDb(db);
  return created;
}

export async function deleteActivity(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('activities').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = getLocalDb();
  db.activities = db.activities.filter((a) => a.id !== id);
  saveLocalDb(db);
}

// -----------------------------------------------------------------------------
// 911 SUPPORT CONTACTS & SECURE RANDOM ASSIGNMENT
// -----------------------------------------------------------------------------
export async function fetchContacts911(onlyActiveForDirectory = false): Promise<SupportContact911[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('support_contacts_911')
      .select('*')
      .order('priority', { ascending: true })
      .order('first_name', { ascending: true });
    if (onlyActiveForDirectory) {
      query = query.eq('status', 'activo').eq('voluntary_consent_verified', true);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as SupportContact911[];
  }
  const db = getLocalDb();
  return db.contacts
    .filter((c) =>
      onlyActiveForDirectory ? c.status === 'activo' && c.voluntary_consent_verified : true
    )
    .sort((a, b) => a.priority - b.priority || a.first_name.localeCompare(b.first_name));
}

export async function upsertContact911(
  input: Omit<SupportContact911, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<SupportContact911> {
  if (isSupabaseConfigured && supabase) {
    if (input.id) {
      const { id, ...rest } = input;
      const { data, error } = await supabase
        .from('support_contacts_911')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as SupportContact911;
    }
    const { data, error } = await supabase
      .from('support_contacts_911')
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as SupportContact911;
  }
  const db = getLocalDb();
  const now = new Date().toISOString();
  if (input.id) {
    const idx = db.contacts.findIndex((c) => c.id === input.id);
    if (idx !== -1) {
      db.contacts[idx] = { ...db.contacts[idx], ...input, updated_at: now };
      saveLocalDb(db);
      return db.contacts[idx];
    }
  }
  const created: SupportContact911 = {
    ...input,
    id: generateId('c911'),
    created_at: now,
    updated_at: now,
  };
  db.contacts.push(created);
  saveLocalDb(db);
  return created;
}

export async function deleteContact911(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('support_contacts_911').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = getLocalDb();
  db.contacts = db.contacts.filter((c) => c.id !== id);
  saveLocalDb(db);
}

/**
 * Performs random 911 assignment.
 * - On Supabase: calls the secure server-side Postgres RPC `assign_random_911_contact`
 *   using ORDER BY random(), so the client cannot manipulate selection.
 * - On Local Demo Mode: applies identical strict filtering & unbiased crypto randomness.
 * - Privacy: NEVER persists gender preference or user identity anywhere.
 */
export async function assignRandom911Contact(
  preference: GenderPreference,
  excludedIds: string[] = []
): Promise<AssignedContactResult> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('assign_random_911_contact', {
      p_preference: preference,
      p_excluded_ids: excludedIds,
    });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as (SupportContact911 & { remaining_alternatives?: number })[];
    if (rows.length === 0) {
      return { contact: null, remainingAlternatives: 0 };
    }
    const row = rows[0];
    return {
      contact: row,
      remainingAlternatives: row.remaining_alternatives ?? 0,
    };
  }

  // Local mode mirrors exact SQL RPC logic without storing preference anywhere
  const db = getLocalDb();
  const excludedSet = new Set(excludedIds);
  const eligible = db.contacts.filter((c) => {
    if (c.status !== 'activo' || !c.is_available || !c.voluntary_consent_verified) return false;
    if (preference !== 'sin_preferencia' && c.gender !== preference) return false;
    if (excludedSet.has(c.id)) return false;
    return true;
  });

  if (eligible.length === 0) {
    return { contact: null, remainingAlternatives: 0 };
  }

  const chosen = eligible[secureRandomIndex(eligible.length)];
  return {
    contact: chosen,
    remainingAlternatives: Math.max(eligible.length - 1, 0),
  };
}

// -----------------------------------------------------------------------------
// USERS & ROLES
// -----------------------------------------------------------------------------
export async function fetchUsers(): Promise<UserProfile[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as UserProfile[];
  }
  return getLocalDb().users;
}

export async function updateUserRoleAndStatus(
  userId: string,
  updates: { role?: UserRole; is_active?: boolean; full_name?: string }
): Promise<UserProfile> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as UserProfile;
  }
  const db = getLocalDb();
  const idx = db.users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Usuario no encontrado');
  db.users[idx] = { ...db.users[idx], ...updates, updated_at: new Date().toISOString() };
  saveLocalDb(db);
  return db.users[idx];
}

export function upsertLocalUser(user: UserProfile): UserProfile {
  const db = getLocalDb();
  const idx = db.users.findIndex((u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase());
  if (idx !== -1) {
    db.users[idx] = { ...db.users[idx], ...user, updated_at: new Date().toISOString() };
    saveLocalDb(db);
    return db.users[idx];
  }
  db.users.unshift(user);
  saveLocalDb(db);
  return user;
}

// -----------------------------------------------------------------------------
// ANONYMOUS USAGE STATS (Zero PII, Zero 911 Preferences)
// -----------------------------------------------------------------------------
export async function recordAnonymousMetric(
  metric: 'page_view' | 'calendar_view' | 'support_911_open'
): Promise<void> {
  try {
    if (isSupabaseConfigured && supabase) {
      await supabase.rpc('record_anonymous_metric', { p_metric: metric });
      return;
    }
    const db = getLocalDb();
    const todayIso = toLocalDateISO();
    let row = db.stats.find((s) => s.stat_date === todayIso);
    if (!row) {
      row = { stat_date: todayIso, page_views: 0, calendar_views: 0, support_911_opens: 0 };
      db.stats.push(row);
    }
    if (metric === 'page_view') row.page_views += 1;
    if (metric === 'calendar_view') row.calendar_views += 1;
    if (metric === 'support_911_open') row.support_911_opens += 1;
    saveLocalDb(db);
  } catch {
    // Non-blocking telemetry
  }
}

export async function fetchDashboardStats(): Promise<{
  summary: DashboardStats;
  daily: DailyUsageStat[];
}> {
  const [activities, contacts, verses, users] = await Promise.all([
    fetchActivities(false),
    fetchContacts911(false),
    fetchBibleVerses(false),
    fetchUsers(),
  ]);

  let daily: DailyUsageStat[] = [];
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('usage_stats_daily')
      .select('*')
      .order('stat_date', { ascending: true })
      .limit(14);
    daily = (data ?? []) as DailyUsageStat[];
  } else {
    daily = getLocalDb().stats.slice(-7);
  }

  const recent7 = daily.slice(-7);
  const summary: DashboardStats = {
    totalActivities: activities.length,
    upcomingActivities: activities.filter(
      (a) => a.status === 'publicada' && isUpcomingActivity(a.activity_date)
    ).length,
    totalIntegrations: activities.filter(
      (a) => a.category === 'Integraciones' && a.status === 'publicada'
    ).length,
    active911Contacts: contacts.filter((c) => c.status === 'activo').length,
    available911Contacts: contacts.filter((c) => c.status === 'activo' && c.is_available).length,
    activeVerses: verses.filter((v) => v.is_active).length,
    totalUsers: users.length,
    totalAdmins: users.filter((u) => u.role === 'admin' && u.is_active).length,
    weeklyPageViews: recent7.reduce((acc, s) => acc + s.page_views, 0),
    weeklyCalendarViews: recent7.reduce((acc, s) => acc + s.calendar_views, 0),
    weekly911Opens: recent7.reduce((acc, s) => acc + s.support_911_opens, 0),
  };

  return { summary, daily: recent7 };
}

// -----------------------------------------------------------------------------
// IMAGE STORAGE UPLOAD (Supabase Storage or Local Data URL)
// -----------------------------------------------------------------------------
export async function uploadImageAsset(
  bucket: 'activities' | 'verses' | 'contacts' | 'branding',
  file: File
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Por favor selecciona un archivo de imagen válido (JPG, PNG, WebP).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('La imagen supera el límite de 5 MB.');
  }

  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${bucket}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw new Error(`Error al subir imagen: ${error.message}`);
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  // Local Demo Mode: convert to compressed data URL
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });
}
