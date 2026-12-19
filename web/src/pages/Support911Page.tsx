import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  HeartHandshake,
  Info,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import {
  assignRandom911Contact,
  fetchContacts911,
  recordAnonymousMetric,
} from '../services/husaiService';
import type { GenderPreference, SupportContact911 } from '../types';
import {
  buildCallLink,
  buildSmsLink,
  buildWhatsAppLink,
  getContactFullName,
  getInitials,
  SMS_PREFILLED_MESSAGE,
} from '../utils/communication';

type Mode911 =
  | 'welcome'
  | 'directory'
  | 'directory_selected'
  | 'random_preference'
  | 'random_assigned'
  | 'random_unavailable';

const PREFERENCE_OPTIONS: {
  value: GenderPreference;
  label: string;
  helper: string;
}[] = [
  {
    value: 'sin_preferencia',
    label: 'Todos (No tengo preferencia, quiero hablar con alguien)',
    helper: 'Te conectaremos con cualquier persona disponible del equipo de acompañamiento.',
  },
  {
    value: 'hombre',
    label: 'Prefiero hablar con un hombre',
    helper: 'Te conectaremos con un acompañante varón disponible del equipo.',
  },
  {
    value: 'mujer',
    label: 'Prefiero hablar con una mujer',
    helper: 'Te conectaremos con una acompañante mujer disponible del equipo.',
  },
];

export const Support911Page: React.FC = () => {
  const { settings } = useAppData();

  const [mode, setMode] = useState<Mode911>('welcome');
  const [directoryContacts, setDirectoryContacts] = useState<SupportContact911[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [selectedGenderFilter, setSelectedGenderFilter] = useState<'todos' | 'hombre' | 'mujer'>(
    'todos'
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Directory selected contact
  const [selectedDirectoryContact, setSelectedDirectoryContact] =
    useState<SupportContact911 | null>(null);

  // Ephemeral random assignment state (NEVER persisted to DB or localStorage)
  const [preference, setPreference] = useState<GenderPreference | null>(null);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [assignedContact, setAssignedContact] = useState<SupportContact911 | null>(null);
  const [remainingAlternatives, setRemainingAlternatives] = useState<number>(0);
  const [assigning, setAssigning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    recordAnonymousMetric('support_911_open');
  }, []);

  // Load active contacts for directory when needed (no login required)
  useEffect(() => {
    if (mode !== 'directory') return;

    let mounted = true;
    setDirectoryLoading(true);
    fetchContacts911(true)
      .then((list) => {
        if (mounted) setDirectoryContacts(list);
      })
      .catch((err) => {
        if (mounted)
          setErrorMsg(err instanceof Error ? err.message : 'Error al cargar el directorio.');
      })
      .finally(() => {
        if (mounted) setDirectoryLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [mode]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(directoryContacts.map((c) => c.category)));
    return ['Todos', ...unique];
  }, [directoryContacts]);

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directoryContacts.filter((c) => {
      if (selectedCategory !== 'Todos' && c.category !== selectedCategory) return false;
      if (selectedGenderFilter !== 'todos' && c.gender !== selectedGenderFilter) return false;
      if (q) {
        const hay = `${c.first_name} ${c.last_name} ${c.role_title} ${c.category} ${c.short_description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [directoryContacts, selectedCategory, selectedGenderFilter, searchQuery]);

  const runRandomAssignment = async (
    chosenPreference: GenderPreference,
    excludeList: string[]
  ) => {
    setAssigning(true);
    setErrorMsg(null);
    try {
      const result = await assignRandom911Contact(chosenPreference, excludeList);
      if (!result.contact) {
        setAssignedContact(null);
        setRemainingAlternatives(0);
        setMode('random_unavailable');
      } else {
        setAssignedContact(result.contact);
        setRemainingAlternatives(result.remainingAlternatives);
        setExcludedIds([...excludeList, result.contact.id]);
        setMode('random_assigned');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al buscar una persona disponible.'
      );
    } finally {
      setAssigning(false);
    }
  };

  const handleChoosePreference = (chosen: GenderPreference) => {
    setPreference(chosen);
    setExcludedIds([]);
    runRandomAssignment(chosen, []);
  };

  const handleFindAnotherPerson = () => {
    if (!preference) return;
    runRandomAssignment(preference, excludedIds);
  };

  const resetToWelcome = () => {
    setMode('welcome');
    setSelectedDirectoryContact(null);
    setPreference(null);
    setExcludedIds([]);
    setAssignedContact(null);
    setErrorMsg(null);
  };

  const renderContactActionButtons = (contact: SupportContact911) => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {contact.allow_whatsapp && (
        <a
          href={buildWhatsAppLink(contact)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 hover:-translate-y-0.5"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          WHATSAPP
        </a>
      )}
      {contact.allow_call && (
        <a
          href={buildCallLink(contact.phone)}
          className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-midnight-900 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-midnight-800 hover:-translate-y-0.5"
        >
          <Phone className="h-5 w-5 text-gold-300" aria-hidden="true" />
          LLAMAR
        </a>
      )}
      {contact.allow_sms && (
        <a
          href={buildSmsLink(contact.phone)}
          className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-royal-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-glow transition hover:bg-royal-700 hover:-translate-y-0.5"
        >
          <MessageSquare className="h-5 w-5" aria-hidden="true" />
          ENVIAR SMS
        </a>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pt-6 sm:px-6 sm:pt-8">
      {/* Warm, Calm Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-husai-card-dark p-7 text-white shadow-glow sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-gold-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-royal-500/25 blur-3xl"
        />

        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-gold-300 ring-1 ring-gold-400/35">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              911 – ESTAMOS CONTIGO
            </span>

            {mode !== 'welcome' && (
              <button
                type="button"
                onClick={resetToWelcome}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white/90 transition hover:bg-white/20"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Inicio 911
              </button>
            )}
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
            911 – No estás solo, estamos para ayudarte
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Hay momentos en los que simplemente necesitamos hablar con alguien. En {settings.platform_name} queremos
            recordarte que no estás solo. Estamos aquí para escucharte y acompañarte.
          </p>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* ============================================================== */}
      {/* VIEW 1: MAIN 911 TWO-OPTION ENTRY                              */}
      {/* ============================================================== */}
      {mode === 'welcome' && (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 animate-fade-up">
          {/* OPTION 1: CHOOSE WHO TO CONTACT */}
          <button
            type="button"
            onClick={() => setMode('directory')}
            className="group flex flex-col justify-between rounded-3xl border-2 border-slate-200/90 bg-white p-7 text-left shadow-soft transition hover:-translate-y-1 hover:border-royal-500 hover:shadow-lg"
          >
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-100 text-royal-700 transition group-hover:bg-royal-600 group-hover:text-white">
                <Users className="h-7 w-7" aria-hidden="true" />
              </div>
              <span className="mt-5 inline-block text-xs font-extrabold uppercase tracking-wider text-royal-700">
                Opción 1
              </span>
              <h2 className="mt-1 text-xl font-extrabold text-midnight-900 sm:text-2xl">
                ELEGIR A QUIÉN CONTACTAR
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Consulta el directorio de personas de apoyo de nuestra congregación y elige
                directamente con quién deseas comunicarte por WhatsApp, llamada o SMS.
              </p>
            </div>

            <span className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-midnight-900 px-5 py-3 text-sm font-bold text-white transition group-hover:bg-royal-700">
              Ver directorio de acompañamiento
            </span>
          </button>

          {/* OPTION 2: LET HUSAI CHOOSE FOR ME */}
          <button
            type="button"
            onClick={() => {
              setPreference(null);
              setExcludedIds([]);
              setAssignedContact(null);
              setMode('random_preference');
            }}
            className="group relative overflow-hidden flex flex-col justify-between rounded-3xl border-2 border-gold-400/70 bg-gradient-to-br from-white via-royal-50/50 to-gold-100/35 p-7 text-left shadow-soft transition hover:-translate-y-1 hover:border-gold-500 hover:shadow-lg"
          >
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-royal-600 to-midnight-900 text-gold-300 shadow-glow">
                <Sparkles className="h-7 w-7" aria-hidden="true" />
              </div>
              <span className="mt-5 inline-block text-xs font-extrabold uppercase tracking-wider text-amber-800">
                Opción 2
              </span>
              <h2 className="mt-1 text-xl font-extrabold text-midnight-900 sm:text-2xl">
                QUIERO QUE {settings.platform_name} ELIJA POR MÍ
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Si no sabes a quién escribirle, te ayudamos conectándote de forma aleatoria con una
                persona disponible del equipo según con quién te sientas más cómodo.
              </p>
            </div>

            <span className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-gradient-to-r from-royal-600 to-royal-700 px-5 py-3 text-sm font-extrabold text-white shadow-glow transition group-hover:brightness-110">
              Que {settings.platform_name} me conecte ahora
            </span>
          </button>
        </section>
      )}

      {/* ============================================================== */}
      {/* VIEW 2: DIRECTORY (OPCIÓN 1) WITH "TODOS" FILTER & SEARCH      */}
      {/* ============================================================== */}
      {mode === 'directory' && (
        <section className="space-y-5 animate-fade-up">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-midnight-900">
                Directorio de Personas de Apoyo
              </h2>
              <p className="text-sm text-slate-600">
                Organizados por prioridad y área de acompañamiento. Elige a quien prefieras.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMode('random_preference')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-royal-300 bg-royal-50 px-4 py-2 text-xs font-bold text-royal-800 transition hover:bg-royal-100"
            >
              <Sparkles className="h-4 w-4 text-gold-600" aria-hidden="true" />
              Prefiero que {settings.platform_name} elija por mí
            </button>
          </div>

          {/* Search & Filters (always showing "Todos") */}
          <search>
            <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <label htmlFor="contacts-911-search" className="visually-hidden">
                    Buscar contactos de apoyo
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="contacts-911-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por nombre, cargo o área..."
                    className="min-h-[46px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                  />
                </div>

                {/* Gender filter with explicit "Todos" */}
                <div
                  role="group"
                  aria-label="Filtrar contactos por grupo"
                  className="inline-flex rounded-2xl bg-slate-100 p-1 shrink-0"
                >
                  {[
                    { id: 'todos' as const, label: 'Todos' },
                    { id: 'hombre' as const, label: 'Hombres' },
                    { id: 'mujer' as const, label: 'Mujeres' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGenderFilter(g.id)}
                      aria-pressed={selectedGenderFilter === g.id}
                      className={`min-h-[38px] rounded-xl px-3.5 text-xs font-bold transition ${
                        selectedGenderFilter === g.id
                          ? 'bg-midnight-900 text-white shadow-sm'
                          : 'text-slate-600 hover:text-midnight-900'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category filter pills — always starts with "Todos" */}
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por categoría">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    aria-pressed={selectedCategory === cat}
                    className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      selectedCategory === cat
                        ? 'bg-royal-600 text-white shadow-sm'
                        : 'bg-slate-50 text-slate-600 border border-slate-200 hover:border-royal-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </search>

          {directoryLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-56 animate-pulse rounded-3xl bg-slate-200/70" />
              ))}
            </div>
          ) : filteredDirectory.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600 space-y-3">
              <p>No encontramos contactos con los filtros aplicados.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Todos');
                  setSelectedGenderFilter('todos');
                  setSearchQuery('');
                }}
                className="min-h-[42px] rounded-xl bg-midnight-900 px-4 text-xs font-bold text-white hover:bg-royal-700"
              >
                Mostrar todos los contactos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {filteredDirectory.map((contact) => {
                const fullName = getContactFullName(contact);
                return (
                  <article
                    key={contact.id}
                    className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft transition hover:border-royal-300"
                  >
                    <div>
                      <div className="flex items-start gap-4">
                        {contact.photo_url ? (
                          <img
                            src={contact.photo_url}
                            alt={fullName}
                            className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-2 ring-gold-400/50"
                          />
                        ) : (
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-royal-600 to-midnight-900 font-display text-xl font-extrabold text-gold-300">
                            {getInitials(fullName)}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-royal-50 px-2.5 py-0.5 text-[11px] font-bold text-royal-800">
                              {contact.category}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                contact.is_available
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {contact.is_available ? 'Disponible' : 'Ocupado'}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-lg font-extrabold text-midnight-900">
                            {fullName}
                          </h3>
                          <p className="text-xs font-semibold text-royal-700">
                            {contact.role_title}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        {contact.short_description}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-slate-500">
                        Tel: <span className="text-midnight-900">{contact.phone}</span>
                      </p>
                    </div>

                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDirectoryContact(contact);
                          setMode('directory_selected');
                        }}
                        className="min-h-[48px] w-full rounded-2xl bg-midnight-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-royal-700"
                      >
                        Comunicarme con {contact.first_name}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ============================================================== */}
      {/* VIEW 2B: SELECTED DIRECTORY CONTACT + ALTERNATIVE IF NO ANSWER */}
      {/* ============================================================== */}
      {mode === 'directory_selected' && selectedDirectoryContact && (
        <section className="space-y-5 animate-fade-up">
          <div className="rounded-3xl border border-royal-200/80 bg-white p-6 shadow-soft sm:p-8">
            <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left gap-5">
              {selectedDirectoryContact.photo_url ? (
                <img
                  src={selectedDirectoryContact.photo_url}
                  alt={getContactFullName(selectedDirectoryContact)}
                  className="h-24 w-24 shrink-0 rounded-3xl object-cover ring-4 ring-gold-300/60 shadow-md"
                />
              ) : (
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-royal-600 to-midnight-900 font-display text-3xl font-extrabold text-gold-300 shadow-glow">
                  {getInitials(getContactFullName(selectedDirectoryContact))}
                </div>
              )}

              <div className="flex-1">
                <span className="inline-flex rounded-full bg-royal-100 px-3 py-1 text-xs font-bold text-royal-800">
                  {selectedDirectoryContact.category}
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-midnight-900">
                  {getContactFullName(selectedDirectoryContact)}
                </h2>
                <p className="text-sm font-bold text-royal-700">
                  {selectedDirectoryContact.role_title}
                </p>
                <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm italic leading-relaxed text-slate-700 border border-slate-200/70">
                  “{selectedDirectoryContact.welcome_message || selectedDirectoryContact.short_description}”
                </p>
                <p className="mt-3 text-sm font-semibold text-slate-600">
                  Número de contacto:{' '}
                  <span className="font-bold text-midnight-900">
                    {selectedDirectoryContact.phone}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-6">
              {renderContactActionButtons(selectedDirectoryContact)}
              {selectedDirectoryContact.allow_sms && (
                <p className="mt-3 text-center text-xs text-slate-500">
                  El botón <strong>ENVIAR SMS</strong> abrirá tu app de mensajes con el texto
                  preparado: <em>“{SMS_PREFILLED_MESSAGE}”</em> para que confirmes el envío.
                </p>
              )}
            </div>
          </div>

          {/* Fallback when they don't answer */}
          <div className="rounded-3xl border border-gold-300/70 bg-gradient-to-r from-royal-50 via-white to-gold-100/40 p-6 text-center shadow-sm">
            <p className="text-sm font-semibold text-midnight-900 sm:text-base">
              ¿No lograste comunicarte? No te preocupes, puedes intentar con otra persona.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedDirectoryContact(null);
                  setMode('directory');
                }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-midnight-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-royal-700"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Regresar al directorio y elegir otro contacto
              </button>
              <button
                type="button"
                onClick={() => setMode('random_preference')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-royal-300 bg-white px-5 py-2.5 text-sm font-bold text-royal-800 transition hover:bg-royal-50"
              >
                <Sparkles className="h-4 w-4 text-gold-600" aria-hidden="true" />
                Que {settings.platform_name} elija por mí
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* VIEW 3: RANDOM ASSIGNMENT — GENDER PREFERENCE                  */}
      {/* ============================================================== */}
      {mode === 'random_preference' && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft sm:p-8 animate-fade-up">
          <div className="text-center max-w-xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-royal-100 px-3.5 py-1 text-xs font-bold text-royal-800">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              Asignación cercana y confidencial
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-midnight-900 sm:text-3xl">
              ¿Con quién te sentirías más cómodo hablando?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Esta elección es completamente voluntaria y no necesitas justificarla.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {PREFERENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={assigning}
                onClick={() => handleChoosePreference(opt.value)}
                className="group flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-5 text-left transition hover:-translate-y-0.5 hover:border-royal-500 hover:bg-royal-50/50 disabled:opacity-60"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-royal-700 shadow-sm ring-1 ring-slate-200 group-hover:bg-royal-600 group-hover:text-white transition">
                    {opt.value === 'sin_preferencia' ? (
                      <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <UserCheck className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-midnight-900">{opt.label}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{opt.helper}</p>
                </div>
                <span className="mt-4 inline-flex text-xs font-bold text-royal-700 group-hover:underline">
                  {assigning ? 'Buscando...' : 'Seleccionar →'}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-royal-50/70 p-4 border border-royal-100 text-xs text-slate-700">
            <ShieldCheck className="h-5 w-5 text-royal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>Tu privacidad está protegida:</strong> esta preferencia se usa únicamente en
              este instante para conectarte con alguien disponible. No se guarda en tu perfil ni se
              utiliza para análisis personales.
            </p>
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* VIEW 4: ASSIGNED CONTACT CARD + FIND ANOTHER PERSON            */}
      {/* ============================================================== */}
      {mode === 'random_assigned' && assignedContact && (
        <section className="space-y-5 animate-fade-up">
          <div className="rounded-3xl border-2 border-gold-400/70 bg-white p-6 shadow-soft sm:p-8">
            <div className="mb-6 rounded-2xl bg-gradient-to-r from-royal-600 to-midnight-900 px-5 py-4 text-center text-white">
              <p className="text-sm font-bold sm:text-base">
                ¡Ya encontramos a alguien que puede escucharte! Puedes comunicarte con esta persona
                por el medio que prefieras.
              </p>
            </div>

            <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left gap-6">
              {assignedContact.photo_url ? (
                <img
                  src={assignedContact.photo_url}
                  alt={getContactFullName(assignedContact)}
                  className="h-28 w-28 shrink-0 rounded-3xl object-cover ring-4 ring-gold-300/70 shadow-md"
                />
              ) : (
                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-royal-600 via-royal-700 to-midnight-900 font-display text-3xl font-extrabold text-gold-300 shadow-glow">
                  {getInitials(getContactFullName(assignedContact))}
                </div>
              )}

              <div className="flex-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  Disponible para escucharte
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-midnight-900 sm:text-3xl">
                  {getContactFullName(assignedContact)}
                </h2>
                <p className="text-sm font-bold text-royal-700">
                  {assignedContact.role_title} · {assignedContact.category}
                </p>

                <div className="mt-4 rounded-2xl bg-royal-50/70 p-4 border border-royal-100">
                  <p className="text-sm leading-relaxed text-midnight-900">
                    “{assignedContact.welcome_message}”
                  </p>
                </div>

                <p className="mt-3 text-sm font-semibold text-slate-600">
                  Número de contacto:{' '}
                  <span className="font-bold text-midnight-900">{assignedContact.phone}</span>
                </p>
              </div>
            </div>

            <div className="mt-7">
              {renderContactActionButtons(assignedContact)}
              {assignedContact.allow_sms && (
                <p className="mt-3 text-center text-xs text-slate-500">
                  Al pulsar <strong>ENVIAR SMS</strong> se abrirá tu app de mensajes con el texto
                  listo para que confirmes el envío: <em>“{SMS_PREFILLED_MESSAGE}”</em>.
                </p>
              )}
            </div>
          </div>

          {/* If they don't answer: Find another person */}
          <div className="rounded-3xl border border-royal-200 bg-gradient-to-br from-royal-50 via-white to-gold-100/35 p-6 text-center shadow-sm sm:p-7">
            <p className="text-sm font-semibold text-midnight-900 sm:text-base">
              ¿No lograste comunicarte? No te preocupes, puedes intentar con otra persona de nuestro
              equipo.
            </p>

            <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                disabled={assigning}
                onClick={handleFindAnotherPerson}
                className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-royal-600 to-midnight-900 px-6 py-3 text-sm font-extrabold tracking-wide text-white shadow-glow transition hover:brightness-110 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 text-gold-300 ${assigning ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {assigning ? 'BUSCANDO OTRA PERSONA...' : 'BUSCAR OTRA PERSONA'}
              </button>
            </div>

            <p className="mt-2.5 text-xs text-slate-500">
              {remainingAlternatives > 0
                ? `Aún hay ${remainingAlternatives} persona${
                    remainingAlternatives === 1 ? '' : 's'
                  } más disponible${remainingAlternatives === 1 ? '' : 's'} con tu misma preferencia.`
                : 'Si deseas, puedes consultar el directorio completo o cambiar tu preferencia voluntariamente.'}
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setMode('directory')}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-midnight-900 transition hover:bg-slate-50"
              >
                Ir al directorio completo
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreference(null);
                  setExcludedIds([]);
                  setMode('random_preference');
                }}
                className="min-h-[44px] rounded-xl border border-royal-200 bg-white px-4 py-2 text-xs font-bold text-royal-800 transition hover:bg-royal-50"
              >
                Cambiar preferencia voluntariamente
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ============================================================== */}
      {/* VIEW 5: NO AVAILABLE CONTACT FOR SELECTED PREFERENCE           */}
      {/* ============================================================== */}
      {mode === 'random_unavailable' && (
        <section className="rounded-3xl border border-gold-300/80 bg-white p-7 text-center shadow-soft sm:p-9 animate-fade-up">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-100 text-royal-700">
            <Info className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-midnight-900 sm:text-2xl">
            Sin más personas disponibles en esta preferencia
          </h2>
          <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
            En este momento no encontramos una persona disponible con esa preferencia. Puedes
            intentar con otra opción o consultar nuestro directorio de acompañamiento.
          </p>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setExcludedIds([]);
                setMode('random_preference');
              }}
              className="min-h-[50px] rounded-2xl bg-royal-600 px-6 py-3 text-sm font-extrabold text-white shadow-glow transition hover:bg-royal-700"
            >
              Intentar con otra opción
            </button>
            <button
              type="button"
              onClick={() => setMode('directory')}
              className="min-h-[50px] rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-midnight-900 transition hover:bg-slate-50"
            >
              Consultar directorio de acompañamiento
            </button>
          </div>
        </section>
      )}

      {/* Discreet, always-visible Emergency Disclaimer Note */}
      <aside
        aria-label="Nota sobre emergencias"
        className="flex items-start gap-3 rounded-2xl border border-slate-200/90 bg-white/90 px-5 py-4 text-xs leading-relaxed text-slate-600 shadow-sm"
      >
        <ShieldCheck className="h-5 w-5 text-royal-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p>{settings.emergency_note}</p>
      </aside>
    </div>
  );
};
