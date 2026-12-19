import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { fetchUsers, updateUserRoleAndStatus, upsertLocalUser } from '../services/husaiService';
import type { UserProfile } from '../types';

const DEMO_SESSION_KEY = 'husai_demo_session_v1';

interface SignUpResult {
  needsEmailConfirmation: boolean;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<SignUpResult>;
  signInDemoQuick: (role: 'joven' | 'admin') => Promise<void>;
  setEmailNotifications: (enabled: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function translateAuthError(message: string): string {
  if (/invalid login credentials/i.test(message)) {
    return 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.';
  }
  if (/email not confirmed/i.test(message)) {
    return 'Tu correo aún no está confirmado. Revisa tu bandeja de entrada o confirma el usuario en Supabase.';
  }
  if (/user already registered/i.test(message)) {
    return 'Ya existe una cuenta registrada con este correo. Intenta iniciar sesión.';
  }
  if (/password should be at least/i.test(message)) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  return message;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSupabaseProfile = useCallback(async (userId: string) => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error || !data) return null;
    return {
      ...(data as UserProfile),
      email_notifications: (data as Partial<UserProfile>).email_notifications ?? true,
    };
  }, []);

  const buildFallbackProfile = (authUser: {
    id: string;
    email?: string;
    created_at: string;
    user_metadata?: Record<string, unknown>;
  }): UserProfile => ({
    id: authUser.id,
    full_name:
      (authUser.user_metadata?.full_name as string) ||
      (authUser.user_metadata?.name as string) ||
      authUser.email?.split('@')[0] ||
      'Usuario',
    email: authUser.email || '',
    avatar_url:
      (authUser.user_metadata?.avatar_url as string) ||
      (authUser.user_metadata?.picture as string) ||
      null,
    role: 'joven',
    is_active: true,
    email_notifications: true,
    created_at: authUser.created_at,
    updated_at: authUser.created_at,
  });

  const refreshProfile = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData.session?.user;
      if (authUser) {
        const profile = await loadSupabaseProfile(authUser.id);
        setUser(profile ?? buildFallbackProfile(authUser));
      } else {
        setUser(null);
      }
      return;
    }

    try {
      const savedId = localStorage.getItem(DEMO_SESSION_KEY);
      if (savedId) {
        const users = await fetchUsers();
        const found = users.find((u) => u.id === savedId && u.is_active);
        setUser(found ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, [loadSupabaseProfile]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      await refreshProfile();
      if (active) setLoading(false);
    };
    init();

    if (isSupabaseConfigured && supabase) {
      const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          const profile = await loadSupabaseProfile(session.user.id);
          if (active) {
            setUser(profile ?? buildFallbackProfile(session.user));
          }
        } else {
          if (active) setUser(null);
        }
        if (active) setLoading(false);
      });
      return () => {
        active = false;
        subscription.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [loadSupabaseProfile, refreshProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw new Error(translateAuthError(error.message));
        if (data.user) {
          const profile = await loadSupabaseProfile(data.user.id);
          if (profile && !profile.is_active) {
            await supabase.auth.signOut();
            throw new Error('Tu cuenta se encuentra desactivada. Contacta al liderazgo.');
          }
          setUser(profile ?? buildFallbackProfile(data.user));
        }
        return;
      }

      if (password.length < 6) {
        throw new Error('La contraseña debe tener al menos 6 caracteres.');
      }
      const users = await fetchUsers();
      const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!found) {
        throw new Error('No encontramos esa cuenta. Puedes registrarte o usar acceso demo.');
      }
      if (!found.is_active) {
        throw new Error('Tu cuenta está inactiva.');
      }
      localStorage.setItem(DEMO_SESSION_KEY, found.id);
      setUser(found);
    },
    [loadSupabaseProfile]
  );

  const signUp = useCallback(
    async (fullName: string, email: string, password: string): Promise<SignUpResult> => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();
      if (cleanName.length < 2) {
        throw new Error('Ingresa tu nombre completo.');
      }
      if (password.length < 6) {
        throw new Error('La contraseña debe tener mínimo 6 caracteres.');
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: cleanName },
          },
        });
        if (error) throw new Error(translateAuthError(error.message));
        if (data.user && data.session) {
          const profile = await loadSupabaseProfile(data.user.id);
          setUser(profile ?? buildFallbackProfile(data.user));
          return { needsEmailConfirmation: false };
        }
        return { needsEmailConfirmation: true };
      }

      const users = await fetchUsers();
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        throw new Error('Ya existe una cuenta registrada con este correo.');
      }
      const now = new Date().toISOString();
      const newUser: UserProfile = {
        id: `user-${Date.now()}`,
        full_name: cleanName,
        email: cleanEmail,
        avatar_url: null,
        role: 'joven',
        is_active: true,
        email_notifications: true,
        created_at: now,
        updated_at: now,
      };
      const saved = upsertLocalUser(newUser);
      localStorage.setItem(DEMO_SESSION_KEY, saved.id);
      setUser(saved);
      return { needsEmailConfirmation: false };
    },
    [loadSupabaseProfile]
  );

  const signInDemoQuick = useCallback(async (role: 'joven' | 'admin') => {
    if (isSupabaseConfigured) return;
    const users = await fetchUsers();
    const found = users.find((u) => u.role === role);
    if (!found) throw new Error('Usuario demo no disponible.');
    localStorage.setItem(DEMO_SESSION_KEY, found.id);
    setUser(found);
  }, []);

  const setEmailNotifications = useCallback(
    async (enabled: boolean) => {
      if (!user) return;
      const updated = await updateUserRoleAndStatus(user.id, { email_notifications: enabled });
      setUser(updated);
    },
    [user]
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem(DEMO_SESSION_KEY);
    }
    setUser(null);
  }, []);

  const value: AuthContextValue = {
    user,
    loading,
    isAdmin: Boolean(user && user.role === 'admin' && user.is_active),
    isAuthenticated: Boolean(user),
    isDemoMode: !isSupabaseConfigured,
    signIn,
    signUp,
    signInDemoQuick,
    setEmailNotifications,
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  return ctx;
}
