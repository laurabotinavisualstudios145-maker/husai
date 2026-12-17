import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { fetchUsers, upsertLocalUser } from '../services/husaiService';
import type { UserProfile } from '../types';

const DEMO_SESSION_KEY = 'husai_demo_session_v1';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<void>;
  signInDemoQuick: (role: 'joven' | 'admin') => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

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
    return data as UserProfile;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData.session?.user;
      if (authUser) {
        const profile = await loadSupabaseProfile(authUser.id);
        setUser(profile);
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
          if (active) setUser(profile);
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
        if (error) throw new Error(error.message);
        if (data.user) {
          const profile = await loadSupabaseProfile(data.user.id);
          if (profile && !profile.is_active) {
            await supabase.auth.signOut();
            throw new Error('Tu cuenta se encuentra desactivada. Contacta al liderazgo.');
          }
          setUser(profile);
        }
        return;
      }

      // Local demo auth
      if (password.length < 6) {
        throw new Error('La contraseña debe tener al menos 6 caracteres.');
      }
      const users = await fetchUsers();
      const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!found) {
        throw new Error(
          'No encontramos esa cuenta. En modo demo puedes usar admin@husai.app o joven@husai.app, o registrarte.'
        );
      }
      if (!found.is_active) {
        throw new Error('Tu cuenta está inactiva. Comunícate con un administrador.');
      }
      localStorage.setItem(DEMO_SESSION_KEY, found.id);
      setUser(found);
    },
    [loadSupabaseProfile]
  );

  const signUp = useCallback(async (fullName: string, email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    if (!cleanName || cleanName.length < 2) {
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
      if (error) throw new Error(error.message);
      if (data.user && data.session) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();
        if (profile) setUser(profile as UserProfile);
      }
      return;
    }

    // Local demo registration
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
      created_at: now,
      updated_at: now,
    };
    const saved = upsertLocalUser(newUser);
    localStorage.setItem(DEMO_SESSION_KEY, saved.id);
    setUser(saved);
  }, []);

  const signInDemoQuick = useCallback(async (role: 'joven' | 'admin') => {
    if (isSupabaseConfigured) return;
    const targetEmail = role === 'admin' ? 'admin@husai.app' : 'joven@husai.app';
    const users = await fetchUsers();
    const found = users.find((u) => u.email.toLowerCase() === targetEmail) ?? users.find((u) => u.role === role);
    if (!found) throw new Error('Usuario demo no disponible.');
    localStorage.setItem(DEMO_SESSION_KEY, found.id);
    setUser(found);
  }, []);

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
