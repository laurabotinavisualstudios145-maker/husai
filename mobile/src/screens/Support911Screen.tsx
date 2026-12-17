import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  assignRandom911Mobile,
  loadMobileContacts911,
  openPhoneCall,
  openPrefilledSms,
  openWhatsApp,
} from '../services/mobileService';
import { COLORS, SMS_PREFILLED_MESSAGE } from '../theme';
import type { GenderPreference, MobileContact911 } from '../types';

type Mode =
  | 'welcome'
  | 'directory'
  | 'directory_selected'
  | 'random_preference'
  | 'random_assigned'
  | 'random_unavailable';

interface Support911ScreenProps {
  emergencyNote: string;
}

export const Support911Screen: React.FC<Support911ScreenProps> = ({ emergencyNote }) => {
  const [mode, setMode] = useState<Mode>('welcome');
  const [contacts, setContacts] = useState<MobileContact911[]>([]);
  const [groupFilter, setGroupFilter] = useState<'todos' | 'hombre' | 'mujer'>('todos');
  const [loading, setLoading] = useState(false);
  const [selectedContact, setSelectedContact] = useState<MobileContact911 | null>(null);

  // Ephemeral random assignment state (never stored persistently)
  const [preference, setPreference] = useState<GenderPreference | null>(null);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [assigned, setAssigned] = useState<MobileContact911 | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'directory') return;
    setLoading(true);
    loadMobileContacts911()
      .then(setContacts)
      .catch((e) => setError(e instanceof Error ? e.message : 'Error cargando directorio'))
      .finally(() => setLoading(false));
  }, [mode]);

  const runRandom = async (pref: GenderPreference, exclude: string[]) => {
    setLoading(true);
    setError(null);
    try {
      const res = await assignRandom911Mobile(pref, exclude);
      if (!res.contact) {
        setAssigned(null);
        setRemaining(0);
        setMode('random_unavailable');
      } else {
        setAssigned(res.contact);
        setRemaining(res.remainingAlternatives);
        setExcludedIds([...exclude, res.contact.id]);
        setMode('random_assigned');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar la asignación.');
    } finally {
      setLoading(false);
    }
  };

  const renderActionButtons = (contact: MobileContact911) => (
    <View style={styles.actionGroup}>
      {contact.allow_whatsapp && (
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: COLORS.emerald }]}
          onPress={() => openWhatsApp(contact)}
        >
          <Text style={styles.actionBtnText}>WHATSAPP</Text>
        </TouchableOpacity>
      )}
      {contact.allow_call && (
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: COLORS.midnight900 }]}
          onPress={() => openPhoneCall(contact.phone)}
        >
          <Text style={styles.actionBtnText}>LLAMAR</Text>
        </TouchableOpacity>
      )}
      {contact.allow_sms && (
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: COLORS.royal600 }]}
          onPress={() => openPrefilledSms(contact.phone)}
        >
          <Text style={styles.actionBtnText}>ENVIAR SMS</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Hero Banner */}
      <View style={styles.hero}>
        <View style={styles.heroTopRow}>
          <Text style={styles.heroBadge}>911 – ESTAMOS CONTIGO</Text>
          {mode !== 'welcome' && (
            <TouchableOpacity
              onPress={() => {
                setMode('welcome');
                setPreference(null);
                setExcludedIds([]);
                setAssigned(null);
                setSelectedContact(null);
              }}
              style={styles.backChip}
            >
              <Text style={styles.backChipText}>Inicio 911</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.heroTitle}>No estás solo, estamos para ayudarte</Text>
        <Text style={styles.heroBody}>
          Hay momentos en los que simplemente necesitamos hablar con alguien. En HUSAI queremos
          recordarte que no estás solo. Estamos aquí para escucharte y acompañarte.
        </Text>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* MAIN TWO OPTIONS */}
      {mode === 'welcome' && (
        <View style={styles.stack}>
          <TouchableOpacity style={styles.optionCard} onPress={() => setMode('directory')}>
            <Text style={styles.optionTag}>OPCIÓN 1</Text>
            <Text style={styles.optionTitle}>ELEGIR A QUIÉN CONTACTAR</Text>
            <Text style={styles.optionDesc}>
              Consulta el directorio de personas de apoyo y elige directamente con quién deseas
              comunicarte.
            </Text>
            <View style={styles.primaryCtaDark}>
              <Text style={styles.primaryCtaText}>Ver directorio</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionCard, styles.optionCardGold]}
            onPress={() => {
              setPreference(null);
              setExcludedIds([]);
              setMode('random_preference');
            }}
          >
            <Text style={[styles.optionTag, { color: '#926718' }]}>OPCIÓN 2</Text>
            <Text style={styles.optionTitle}>QUIERO QUE HUSAI ELIJA POR MÍ</Text>
            <Text style={styles.optionDesc}>
              Te conectaremos aleatoriamente con una persona disponible del equipo según con quién
              te sientas más cómodo.
            </Text>
            <View style={styles.primaryCtaRoyal}>
              <Text style={styles.primaryCtaText}>Que HUSAI elija por mí</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* DIRECTORY */}
      {mode === 'directory' && (
        <View style={styles.stack}>
          <Text style={styles.sectionTitle}>Directorio de acompañamiento</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              { id: 'todos' as const, label: 'Todos' },
              { id: 'hombre' as const, label: 'Hombres' },
              { id: 'mujer' as const, label: 'Mujeres' },
            ].map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => setGroupFilter(item.id)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 12,
                  alignItems: 'center',
                  backgroundColor: groupFilter === item.id ? COLORS.midnight900 : COLORS.white,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: groupFilter === item.id ? COLORS.white : COLORS.midnight900,
                  }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {loading ? (
            <ActivityIndicator color={COLORS.royal600} size="large" />
          ) : (
            contacts
              .filter((c) => (groupFilter === 'todos' ? true : c.gender === groupFilter))
              .map((c) => (
              <View key={c.id} style={styles.card}>
                <Text style={styles.pill}>{c.category}</Text>
                <Text style={styles.cardName}>
                  {c.first_name} {c.last_name}
                </Text>
                <Text style={styles.cardRole}>{c.role_title}</Text>
                <Text style={styles.cardDesc}>{c.short_description}</Text>
                <Text style={styles.cardPhone}>Tel: {c.phone}</Text>
                <TouchableOpacity
                  style={[styles.primaryCtaDark, { marginTop: 12 }]}
                  onPress={() => {
                    setSelectedContact(c);
                    setMode('directory_selected');
                  }}
                >
                  <Text style={styles.primaryCtaText}>Comunicarme con {c.first_name}</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {/* DIRECTORY SELECTED */}
      {mode === 'directory_selected' && selectedContact && (
        <View style={styles.stack}>
          <View style={styles.card}>
            <Text style={styles.pill}>{selectedContact.category}</Text>
            <Text style={styles.cardName}>
              {selectedContact.first_name} {selectedContact.last_name}
            </Text>
            <Text style={styles.cardRole}>{selectedContact.role_title}</Text>
            <Text style={styles.quote}>“{selectedContact.welcome_message}”</Text>
            <Text style={styles.cardPhone}>Teléfono: {selectedContact.phone}</Text>
            {renderActionButtons(selectedContact)}
            <Text style={styles.smsHint}>SMS preconfigurado: “{SMS_PREFILLED_MESSAGE}”</Text>
          </View>

          <View style={styles.fallbackCard}>
            <Text style={styles.fallbackText}>
              ¿No lograste comunicarte? No te preocupes, puedes intentar con otra persona.
            </Text>
            <TouchableOpacity
              style={styles.primaryCtaDark}
              onPress={() => {
                setSelectedContact(null);
                setMode('directory');
              }}
            >
              <Text style={styles.primaryCtaText}>Regresar al directorio</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* GENDER PREFERENCE */}
      {mode === 'random_preference' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>¿Con quién te sentirías más cómodo hablando?</Text>
          <Text style={styles.cardDesc}>
            Esta elección es completamente voluntaria y no necesitas justificarla. No se guarda en
            tu perfil ni se usa para análisis.
          </Text>

          {[
            {
              value: 'sin_preferencia' as const,
              label: 'Todos (No tengo preferencia, quiero hablar con alguien)',
            },
            { value: 'hombre' as const, label: 'Prefiero hablar con un hombre' },
            { value: 'mujer' as const, label: 'Prefiero hablar con una mujer' },
          ].map((opt) => (
            <TouchableOpacity
              key={opt.value}
              disabled={loading}
              style={styles.prefBtn}
              onPress={() => {
                setPreference(opt.value);
                setExcludedIds([]);
                runRandom(opt.value, []);
              }}
            >
              <Text style={styles.prefBtnText}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* RANDOM ASSIGNED */}
      {mode === 'random_assigned' && assigned && (
        <View style={styles.stack}>
          <View style={styles.assignedBanner}>
            <Text style={styles.assignedBannerText}>
              ¡Ya encontramos a alguien que puede escucharte! Puedes comunicarte con esta persona
              por el medio que prefieras.
            </Text>
          </View>

          <View style={[styles.card, { borderColor: COLORS.gold500, borderWidth: 2 }]}>
            <Text style={styles.cardName}>
              {assigned.first_name} {assigned.last_name}
            </Text>
            <Text style={styles.cardRole}>
              {assigned.role_title} · {assigned.category}
            </Text>
            <Text style={styles.quote}>“{assigned.welcome_message}”</Text>
            <Text style={styles.cardPhone}>Teléfono: {assigned.phone}</Text>
            {renderActionButtons(assigned)}
            <Text style={styles.smsHint}>
              Al pulsar ENVIAR SMS confirmarás el texto: “{SMS_PREFILLED_MESSAGE}”.
            </Text>
          </View>

          <View style={styles.fallbackCard}>
            <Text style={styles.fallbackText}>
              ¿No lograste comunicarte? No te preocupes, puedes intentar con otra persona de nuestro
              equipo.
            </Text>
            <TouchableOpacity
              disabled={loading}
              style={styles.primaryCtaRoyal}
              onPress={() => preference && runRandom(preference, excludedIds)}
            >
              <Text style={styles.primaryCtaText}>
                {loading ? 'BUSCANDO...' : 'BUSCAR OTRA PERSONA'}
              </Text>
            </TouchableOpacity>
            {remaining > 0 && (
              <Text style={styles.remainingHint}>
                Quedan {remaining} alternativa(s) más con tu misma preferencia.
              </Text>
            )}
            <TouchableOpacity
              style={styles.secondaryLink}
              onPress={() => setMode('directory')}
            >
              <Text style={styles.secondaryLinkText}>Ver directorio completo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryLink}
              onPress={() => {
                setPreference(null);
                setExcludedIds([]);
                setMode('random_preference');
              }}
            >
              <Text style={styles.secondaryLinkText}>Cambiar preferencia voluntariamente</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* UNAVAILABLE */}
      {mode === 'random_unavailable' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Sin personas disponibles en esta preferencia</Text>
          <Text style={styles.cardDesc}>
            En este momento no encontramos una persona disponible con esa preferencia. Puedes
            intentar con otra opción o consultar nuestro directorio de acompañamiento.
          </Text>
          <TouchableOpacity
            style={[styles.primaryCtaRoyal, { marginTop: 14 }]}
            onPress={() => {
              setExcludedIds([]);
              setMode('random_preference');
            }}
          >
            <Text style={styles.primaryCtaText}>Intentar con otra opción</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryCtaDark, { marginTop: 10 }]}
            onPress={() => setMode('directory')}
          >
            <Text style={styles.primaryCtaText}>Consultar directorio</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Emergency Note */}
      <View style={styles.emergencyBox}>
        <Text style={styles.emergencyText}>{emergencyNote}</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32, gap: 16 },
  hero: {
    backgroundColor: COLORS.midnight900,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroBadge: {
    color: COLORS.gold400,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  backChip: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  backChipText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  heroTitle: { color: COLORS.white, fontSize: 22, fontWeight: '800', marginTop: 10 },
  heroBody: { color: '#E2E8F0', fontSize: 14, lineHeight: 21, marginTop: 8 },
  stack: { gap: 14 },
  optionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  optionCardGold: {
    borderColor: COLORS.gold500,
    backgroundColor: '#FCF9FF',
  },
  optionTag: { color: COLORS.royal700, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  optionTitle: { color: COLORS.midnight900, fontSize: 18, fontWeight: '800', marginTop: 4 },
  optionDesc: { color: COLORS.muted, fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 14 },
  primaryCtaDark: {
    backgroundColor: COLORS.midnight900,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryCtaRoyal: {
    backgroundColor: COLORS.royal600,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryCtaText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  sectionTitle: { color: COLORS.midnight900, fontSize: 18, fontWeight: '800', marginBottom: 6 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pill: {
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
  cardName: { color: COLORS.midnight900, fontSize: 19, fontWeight: '800' },
  cardRole: { color: COLORS.royal700, fontSize: 13, fontWeight: '700', marginTop: 2 },
  cardDesc: { color: COLORS.muted, fontSize: 14, lineHeight: 20, marginTop: 8 },
  cardPhone: { color: COLORS.midnight900, fontSize: 13, fontWeight: '700', marginTop: 8 },
  quote: {
    backgroundColor: COLORS.royal50,
    borderRadius: 14,
    padding: 12,
    color: COLORS.midnight900,
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 10,
  },
  actionGroup: { gap: 10, marginTop: 14 },
  actionBtn: { borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  actionBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },
  smsHint: { color: COLORS.muted, fontSize: 11, textAlign: 'center', marginTop: 10 },
  prefBtn: {
    backgroundColor: COLORS.royal50,
    borderColor: COLORS.royal100,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  prefBtnText: { color: COLORS.midnight900, fontSize: 15, fontWeight: '700' },
  assignedBanner: {
    backgroundColor: COLORS.royal700,
    borderRadius: 18,
    padding: 16,
  },
  assignedBannerText: { color: COLORS.white, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  fallbackCard: {
    backgroundColor: COLORS.royal50,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.royal100,
    gap: 10,
  },
  fallbackText: {
    color: COLORS.midnight900,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  remainingHint: { color: COLORS.muted, fontSize: 12, textAlign: 'center' },
  secondaryLink: { paddingVertical: 8, alignItems: 'center' },
  secondaryLinkText: { color: COLORS.royal700, fontSize: 13, fontWeight: '700' },
  emergencyBox: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emergencyText: { color: COLORS.muted, fontSize: 12, lineHeight: 18 },
  errorBox: { backgroundColor: '#FEF2F2', borderRadius: 14, padding: 12 },
  errorText: { color: '#991B1B', fontSize: 13, fontWeight: '600' },
});
