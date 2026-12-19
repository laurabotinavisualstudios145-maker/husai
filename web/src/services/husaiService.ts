import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  INITIAL_ACTIVITIES,
  INITIAL_CONTACTS_911,
  INITIAL_SETTINGS,
  INITIAL_USAGE_STATS,
  INITIAL_USERS,
  INITIAL_VERSES,
  INITIAL_YOUTH_MEMBERS,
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
  YouthMember,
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
  youthMembers: YouthMember[];
}

function getLocalDb(): LocalDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDb;
      if (parsed && parsed.settings && Array.isArray(parsed.activities)) {
        parsed.settings = { ...INITIAL_SETTINGS, ...parsed.settings };
        if (parsed.settings.platform_name === 'HUSAI') {
          parsed.settings.platform_name = 'SIBA';
        }
        if (parsed.settings.welcome_title === '¡Bienvenido a HUSAI!') {
          parsed.settings.welcome_title = '¡Bienvenido a SIBA!';
        }
        if (!Array.isArray(parsed.youthMembers)) {
          parsed.youthMembers = [...INITIAL_YOUTH_MEMBERS];
        }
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
    youthMembers: [...INITIAL_YOUTH_MEMBERS],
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
    const { id, created_at: _c, updated_at: _u, ...rest } = input as typeof input & {
      created_at?: string;
      updated_at?: string;
    };

    if (id) {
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
      .insert(rest)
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
    const { id, created_at: _c, updated_at: _u, ...rest } = input as typeof input & {
      created_at?: string;
      updated_at?: string;
    };

    if (id) {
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
      .insert(rest)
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
    const { id, created_at: _c, updated_at: _u, ...rest } = input as typeof input & {
      created_at?: string;
      updated_at?: string;
    };

    if (id) {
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
      .insert(rest)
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
  updates: {
    role?: UserRole;
    is_active?: boolean;
    full_name?: string;
    email_notifications?: boolean;
  }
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

export async function fetchEmailSubscribers(): Promise<UserProfile[]> {
  const [users, youthMembers] = await Promise.all([
    fetchUsers().catch(() => [] as UserProfile[]),
    fetchYouthMembers().catch(() => [] as YouthMember[]),
  ]);

  const byEmail = new Map<string, UserProfile>();

  for (const u of users) {
    if (u.is_active && u.email_notifications !== false && u.email?.trim()) {
      byEmail.set(u.email.trim().toLowerCase(), u);
    }
  }

  for (const m of youthMembers) {
    const email = m.email?.trim().toLowerCase();
    if (m.data_protection_accepted && email && !byEmail.has(email)) {
      byEmail.set(email, {
        id: m.id,
        full_name: m.full_name,
        email,
        avatar_url: null,
        role: 'joven',
        is_active: true,
        email_notifications: true,
        created_at: m.created_at,
        updated_at: m.updated_at,
      });
    }
  }

  return Array.from(byEmail.values());
}

export async function sendActivityEmailNotification(
  activityId: string
): Promise<{ sentCount: number; subject: string }> {
  if (!isSupabaseConfigured || !supabase) {
    const subs = await fetchEmailSubscribers();
    return {
      sentCount: subs.length,
      subject: 'Notificación de actividad (Modo Demo Local)',
    };
  }

  const { data, error } = await supabase.functions.invoke('send-activity-notification', {
    body: { activityId },
  });

  if (error) {
    throw new Error(
      error.message ||
        'No se pudo ejecutar la Edge Function send-activity-notification. Verifica que esté desplegada con RESEND_API_KEY.'
    );
  }
  if (data?.error) {
    throw new Error(String(data.error));
  }
  return {
    sentCount: Number(data?.sentCount ?? 0),
    subject: String(data?.subject ?? ''),
  };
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
// YOUTH DATABASE (Base de Datos Juvenil interna de SIBA)
// -----------------------------------------------------------------------------
export async function fetchYouthMembers(): Promise<YouthMember[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('youth_members')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as YouthMember[];
  }
  return getLocalDb().youthMembers;
}

export async function fetchOwnYouthMember(userId: string): Promise<YouthMember | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('youth_members')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    return (data as YouthMember) ?? null;
  }
  return getLocalDb().youthMembers.find((m) => m.user_id === userId) ?? null;
}

export type YouthMemberInput = Omit<YouthMember, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export interface YouthSubmitResult {
  member: YouthMember;
  alreadyExisted: boolean;
}

/**
 * Public youth form submission with duplicate detection.
 * - On Supabase: calls secure server-side RPC `submit_youth_member` which checks
 *   normalized full_name, phone digits (>= 7), or authenticated user_id without leaking other records.
 * - Updates existing record in-place and returns `alreadyExisted: true` so the UI tells the youth
 *   "Tus datos ya estaban en la base de datos".
 */
export async function submitYouthMemberForm(input: YouthMemberInput): Promise<YouthSubmitResult> {
  if (!input.data_protection_accepted) {
    throw new Error('Debes aceptar la autorización de protección de datos personales.');
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('submit_youth_member', {
      p_full_name: input.full_name,
      p_birth_date: input.birth_date || null,
      p_phone: input.phone,
      p_alt_phone: input.alt_phone || null,
      p_address: input.address,
      p_neighborhood: input.neighborhood,
      p_is_baptized: input.is_baptized,
      p_is_promised: input.is_promised,
      p_data_protection_accepted: input.data_protection_accepted,
      p_data_protection_version: input.data_protection_version,
      p_email: input.email || null,
      p_marital_status: input.marital_status || null,
    });

    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    const now = new Date().toISOString();
    return {
      alreadyExisted: Boolean(row?.already_existed),
      member: {
        ...input,
        id: String(row?.member_id ?? generateId('ym')),
        created_at: now,
        updated_at: now,
      },
    };
  }

  // Local Demo Mode duplicate check (mirrors SQL RPC logic)
  const db = getLocalDb();
  const normName = input.full_name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  const phoneDigits = input.phone.replace(/\D/g, '');
  const now = new Date().toISOString();

  const existingIdx = db.youthMembers.findIndex((m) => {
    const mName = m.full_name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
    const mDigits = m.phone.replace(/\D/g, '');
    return (
      (normName && mName === normName) ||
      (phoneDigits.length >= 7 && mDigits === phoneDigits) ||
      (input.user_id && m.user_id === input.user_id)
    );
  });

  if (existingIdx !== -1) {
    db.youthMembers[existingIdx] = {
      ...db.youthMembers[existingIdx],
      ...input,
      id: db.youthMembers[existingIdx].id,
      updated_at: now,
    };
    saveLocalDb(db);
    return { member: db.youthMembers[existingIdx], alreadyExisted: true };
  }

  const created: YouthMember = {
    ...input,
    id: generateId('ym'),
    created_at: now,
    updated_at: now,
  };
  db.youthMembers.unshift(created);
  saveLocalDb(db);
  return { member: created, alreadyExisted: false };
}

export async function saveYouthMember(input: YouthMemberInput): Promise<YouthMember> {
  if (!input.data_protection_accepted) {
    throw new Error('Debes aceptar la autorización de protección de datos personales.');
  }

  if (isSupabaseConfigured && supabase) {
    const { id, ...payload } = input;

    if (id) {
      const { data, error } = await supabase
        .from('youth_members')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as YouthMember;
    }

    // For inserts with user_id = null (anonymous youth or admin manual entry),
    // avoid .select() after insert so anon RLS (which hides SELECT) never fails,
    // and let PostgreSQL generate the UUID cleanly via DEFAULT gen_random_uuid().
    if (!payload.user_id) {
      const now = new Date().toISOString();
      const { error } = await supabase.from('youth_members').insert(payload);
      if (error) throw new Error(error.message);
      return {
        ...payload,
        id: generateId('ym'),
        created_at: now,
        updated_at: now,
      };
    }

    const { data, error } = await supabase
      .from('youth_members')
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as YouthMember;
  }

  const db = getLocalDb();
  const now = new Date().toISOString();
  if (input.id) {
    const idx = db.youthMembers.findIndex((m) => m.id === input.id);
    if (idx !== -1) {
      db.youthMembers[idx] = { ...db.youthMembers[idx], ...input, updated_at: now };
      saveLocalDb(db);
      return db.youthMembers[idx];
    }
  }
  const created: YouthMember = {
    ...input,
    id: generateId('ym'),
    created_at: now,
    updated_at: now,
  };
  db.youthMembers.unshift(created);
  saveLocalDb(db);
  return created;
}

export async function deleteYouthMember(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('youth_members').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const db = getLocalDb();
  db.youthMembers = db.youthMembers.filter((m) => m.id !== id);
  saveLocalDb(db);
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
