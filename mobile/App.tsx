import React, { useEffect, useState } from 'react';
import {
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Support911Screen } from './src/screens/Support911Screen';
import { loadMobileHomeData } from './src/services/mobileService';
import { COLORS } from './src/theme';
import type { MobileActivity, MobileSettings, MobileVerse } from './src/types';

type TabKey = 'home' | 'calendar' | 'support911' | 'data';

export default function App() {
  const [tab, setTab] = useState<TabKey>('home');
  const [settings, setSettings] = useState<MobileSettings | null>(null);
  const [verses, setVerses] = useState<MobileVerse[]>([]);
  const [activities, setActivities] = useState<MobileActivity[]>([]);
  const [verseIdx, setVerseIdx] = useState(0);

  useEffect(() => {
    loadMobileHomeData().then(({ settings: s, verses: v, activities: a }) => {
      setSettings(s);
      setVerses(v);
      setActivities(a);
    });
  }, []);

  useEffect(() => {
    if (verses.length <= 1) return;
    const timer = setInterval(() => {
      setVerseIdx((prev) => (prev + 1) % verses.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [verses.length]);

  const currentVerse = verses[verseIdx];

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      {/* App Header */}
      <View style={styles.header}>
        <Text style={styles.brand}>{settings?.platform_name || 'HUSAI'}</Text>
        <Text style={styles.brandSub}>{settings?.platform_subtitle || 'Asistente Digital Juvenil'}</Text>
      </View>

      {/* Body */}
      <View style={styles.body}>
        {tab === 'home' && (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {currentVerse && (
              <View style={styles.verseCard}>
                <Text style={styles.verseTag}>PALABRA PARA HOY</Text>
                <Text style={styles.verseText}>“{currentVerse.verse_text}”</Text>
                <Text style={styles.verseRef}>— {currentVerse.reference}</Text>
              </View>
            )}

            <View style={styles.card}>
              <Text style={styles.title}>{settings?.welcome_title || '¡Bienvenido a HUSAI!'}</Text>
              <Text style={styles.bodyText}>{settings?.welcome_message}</Text>
            </View>

            <TouchableOpacity style={styles.cta911} onPress={() => setTab('support911')}>
              <Text style={styles.cta911Tag}>911 – ESTAMOS CONTIGO</Text>
              <Text style={styles.cta911Title}>No estás solo, estamos para ayudarte</Text>
              <Text style={styles.cta911Sub}>Toca aquí para elegir un acompañante o dejar que HUSAI elija por ti →</Text>
            </TouchableOpacity>

            <Text style={styles.sectionHeader}>Próximas actividades</Text>
            {activities.slice(0, 3).map((act) => (
              <View key={act.id} style={styles.card}>
                <Text style={styles.categoryPill}>{act.category}</Text>
                <Text style={styles.actTitle}>{act.title}</Text>
                <Text style={styles.meta}>
                  {act.activity_date} · {act.start_time.slice(0, 5)} – {act.end_time.slice(0, 5)}
                </Text>
                <Text style={styles.meta}>{act.location}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        {tab === 'calendar' && (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text style={styles.sectionHeader}>Calendario de Actividades</Text>
            {activities.map((act) => (
              <View key={act.id} style={styles.card}>
                <Text style={styles.categoryPill}>{act.category}</Text>
                <Text style={styles.actTitle}>{act.title}</Text>
                <Text style={styles.bodyText}>{act.description}</Text>
                <Text style={styles.meta}>
                  Fecha: {act.activity_date} ({act.start_time.slice(0, 5)} – {act.end_time.slice(0, 5)})
                </Text>
                <Text style={styles.meta}>Lugar: {act.location}</Text>
                <Text style={styles.meta}>Responsable: {act.responsible_name}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        {tab === 'support911' && (
          <Support911Screen
            emergencyNote={
              settings?.emergency_note ||
              'Este espacio ofrece acompañamiento y orientación. Si tú u otra persona están en peligro inmediato, comunícate con los servicios oficiales de emergencia.'
            }
          />
        )}

        {tab === 'data' && (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.card}>
              <Text style={styles.categoryPill}>ACTUALIZACIÓN DE DATOS</Text>
              <Text style={styles.title}>Mantengámonos conectados</Text>
              <Text style={styles.bodyText}>
                {settings?.data_update_message ||
                  '¡Queremos mantenernos conectados contigo! Necesitamos actualizar nuestra base de datos. Por favor, ingresa al siguiente enlace y completa tu información.'}
              </Text>
              {settings?.data_update_url ? (
                <TouchableOpacity
                  style={styles.dataBtn}
                  onPress={() => Linking.openURL(settings.data_update_url!)}
                >
                  <Text style={styles.dataBtnText}>ACTUALIZAR MIS DATOS</Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.meta, { marginTop: 12 }]}>
                  El enlace oficial de la congregación aún no ha sido configurado desde el panel administrativo.
                </Text>
              )}
            </View>
          </ScrollView>
        )}
      </View>

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
        {[
          { key: 'home' as const, label: 'Inicio' },
          { key: 'calendar' as const, label: 'Agenda' },
          { key: 'support911' as const, label: '911 Contigo' },
          { key: 'data' as const, label: 'Mis Datos' },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            onPress={() => setTab(item.key)}
            style={[styles.tabItem, tab === item.key && styles.tabItemActive]}
          >
            <Text style={[styles.tabLabel, tab === item.key && styles.tabLabelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.midnight950 },
  header: {
    backgroundColor: COLORS.midnight950,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  brand: { color: COLORS.white, fontSize: 20, fontWeight: '800' },
  brandSub: { color: COLORS.gold200, fontSize: 12, fontWeight: '600' },
  body: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 28 },
  verseCard: {
    backgroundColor: COLORS.royal900,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.4)',
  },
  verseTag: { color: COLORS.gold400, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  verseText: { color: COLORS.white, fontSize: 17, fontWeight: '700', lineHeight: 24, marginTop: 8 },
  verseRef: { color: COLORS.gold200, fontSize: 13, fontWeight: '700', marginTop: 10 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { color: COLORS.midnight900, fontSize: 20, fontWeight: '800' },
  bodyText: { color: COLORS.muted, fontSize: 14, lineHeight: 21, marginTop: 6 },
  cta911: {
    backgroundColor: COLORS.midnight900,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1.5,
    borderColor: COLORS.gold500,
  },
  cta911Tag: { color: COLORS.gold400, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  cta911Title: { color: COLORS.white, fontSize: 19, fontWeight: '800', marginTop: 6 },
  cta911Sub: { color: '#CBD5E1', fontSize: 13, marginTop: 6 },
  sectionHeader: { color: COLORS.midnight900, fontSize: 18, fontWeight: '800', marginTop: 4 },
  categoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.royal50,
    color: COLORS.royal700,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 8,
  },
  actTitle: { color: COLORS.midnight900, fontSize: 16, fontWeight: '800' },
  meta: { color: COLORS.muted, fontSize: 12, marginTop: 4 },
  dataBtn: {
    backgroundColor: COLORS.midnight900,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  dataBtnText: { color: COLORS.gold200, fontSize: 14, fontWeight: '800' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 8,
    paddingHorizontal: 8,
    gap: 6,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14 },
  tabItemActive: { backgroundColor: COLORS.royal600 },
  tabLabel: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  tabLabelActive: { color: COLORS.white },
});
