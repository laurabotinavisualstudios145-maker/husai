import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_SETTINGS } from '../data/seedData';
import {
  fetchActivities,
  fetchBibleVerses,
  fetchSettings,
} from '../services/husaiService';
import type { Activity, AppSettings, BibleVerse } from '../types';

interface AppDataContextValue {
  settings: AppSettings;
  activeVerses: BibleVerse[];
  publishedActivities: Activity[];
  loading: boolean;
  refreshPublicData: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [activeVerses, setActiveVerses] = useState<BibleVerse[]>([]);
  const [publishedActivities, setPublishedActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshPublicData = useCallback(async () => {
    try {
      const [s, v, a] = await Promise.all([
        fetchSettings(),
        fetchBibleVerses(true),
        fetchActivities(true),
      ]);
      setSettings(s);
      setActiveVerses(v);
      setPublishedActivities(a);
    } catch (err) {
      console.error('Error cargando datos públicos de HUSAI:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    if (settings.platform_name) {
      document.title = `${settings.platform_name} – ${settings.platform_subtitle}`;
    }
  }, [settings.platform_name, settings.platform_subtitle]);

  return (
    <AppDataContext.Provider
      value={{
        settings,
        activeVerses,
        publishedActivities,
        loading,
        refreshPublicData,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData debe utilizarse dentro de AppDataProvider');
  return ctx;
}
