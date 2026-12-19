import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Home,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchOwnYouthMember, submitYouthMemberForm } from '../services/husaiService';
import type { YouthMember } from '../types';
import { toLocalDateISO } from '../utils/date';
import {
  calculateAge,
  DATA_PROTECTION_FULL_TEXT,
  DATA_PROTECTION_SUMMARY,
  DATA_PROTECTION_VERSION,
} from '../utils/youthData';

export const DataUpdatePage: React.FC = () => {
  const { settings } = useAppData();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [existingId, setExistingId] = useState<string | undefined>(undefined);
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [isBaptized, setIsBaptized] = useState<'si' | 'no' | ''>('');
  const [isPromised, setIsPromised] = useState<'si' | 'no' | ''>('');
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<YouthMember | null>(null);
  const [alreadyInDb, setAlreadyInDb] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  const policyDialogRef = useRef<HTMLDialogElement>(null);
  const policyTitleId = useId();

  // Pre-fill existing youth record when signed in with Google
  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchOwnYouthMember(user.id).then((record) => {
      if (!active) return;
      if (record) {
        setExistingId(record.id);
        setFullName(record.full_name);
        setBirthDate(record.birth_date || '');
        setPhone(record.phone);
        setAltPhone(record.alt_phone || '');
        setContactEmail(record.email || user.email || '');
        setAddress(record.address);
        setNeighborhood(record.neighborhood);
        setIsBaptized(record.is_baptized ? 'si' : 'no');
        setIsPromised(record.is_promised ? 'si' : 'no');
        setAcceptedPolicy(record.data_protection_accepted);
      } else {
        if (user.full_name && !fullName) setFullName(user.full_name);
        if (user.email && !contactEmail) setContactEmail(user.email);
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const dialog = policyDialogRef.current;
    if (!dialog) return;
    if (policyModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!policyModalOpen && dialog.open) {
      dialog.close();
    }
  }, [policyModalOpen]);

  useEffect(() => {
    const dialog = policyDialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      setPolicyModalOpen(false);
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, []);

  const computedAge = calculateAge(birthDate);
  const todayMax = toLocalDateISO();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 3) {
      const msg = 'Por favor ingresa tu nombre completo (mínimo 3 caracteres).';
      setFormError(msg);
      showToast(msg, 'error');
      document.getElementById('yd-fullname')?.focus();
      return;
    }
    if (!birthDate || computedAge === null) {
      const msg = 'Por favor selecciona una fecha de nacimiento válida.';
      setFormError(msg);
      showToast(msg, 'error');
      document.getElementById('yd-birth')?.focus();
      return;
    }
    if (phone.trim().length < 7) {
      const msg = 'Por favor ingresa un número de teléfono válido.';
      setFormError(msg);
      showToast(msg, 'error');
      document.getElementById('yd-phone')?.focus();
      return;
    }
    if (!contactEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      const msg = 'Por favor ingresa un correo de contacto válido (ej. nombre@correo.com).';
      setFormError(msg);
      showToast(msg, 'error');
      document.getElementById('yd-email')?.focus();
      return;
    }
    if (address.trim().length < 3) {
      const msg = 'Por favor ingresa tu dirección.';
      setFormError(msg);
      showToast(msg, 'error');
      document.getElementById('yd-address')?.focus();
      return;
    }
    if (neighborhood.trim().length < 2) {
      const msg = 'Por favor ingresa tu barrio.';
      setFormError(msg);
      showToast(msg, 'error');
      document.getElementById('yd-neighborhood')?.focus();
      return;
    }
    if (!isBaptized) {
      const msg = 'Por favor indica si eres bautizado (Sí o No).';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!isPromised) {
      const msg = 'Por favor indica si eres promesado (Sí o No).';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!acceptedPolicy) {
      const msg = 'Debes marcar la casilla de Autorización de Protección de Datos Personales.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { member: saved, alreadyExisted } = await submitYouthMemberForm({
        id: existingId,
        user_id: user?.id ?? null,
        full_name: fullName.trim(),
        birth_date: birthDate,
        phone: phone.trim(),
        alt_phone: altPhone.trim() || null,
        address: address.trim(),
        neighborhood: neighborhood.trim(),
        is_baptized: isBaptized === 'si',
        is_promised: isPromised === 'si',
        data_protection_accepted: true,
        data_protection_accepted_at: new Date().toISOString(),
        data_protection_version: DATA_PROTECTION_VERSION,
        email: contactEmail.trim().toLowerCase() || null,
      });
      setExistingId(saved.id);
      setSubmittedRecord(saved);
      setAlreadyInDb(alreadyExisted);
      setFormError(null);
      showToast(
        alreadyExisted
          ? 'Tus datos ya estaban en la base de datos. Actualizamos tu información.'
          : '¡Tus datos se guardaron correctamente en la base de datos de SIBA!',
        alreadyExisted ? 'info' : 'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ocurrió un error al guardar tus datos.';
      console.error('Error guardando formulario juvenil:', err);
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForNewPerson = () => {
    setSubmittedRecord(null);
    setAlreadyInDb(false);
    setExistingId(undefined);
    setFullName('');
    setBirthDate('');
    setPhone('');
    setAltPhone('');
    setContactEmail('');
    setAddress('');
    setNeighborhood('');
    setIsBaptized('');
    setIsPromised('');
    setAcceptedPolicy(false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 sm:px-6 sm:pt-8">
      {/* Header Banner */}
      <section className="rounded-3xl bg-husai-hero p-7 text-white shadow-soft sm:p-9">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-gold-300 ring-1 ring-gold-400/35">
          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Base de Datos Juvenil · {settings.platform_name}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Actualización de Datos</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-200 sm:text-base">
          {settings.data_update_message}
        </p>
      </section>

      {submittedRecord ? (
        <section
          className={`rounded-3xl border-2 bg-white p-7 shadow-soft sm:p-9 animate-fade-up ${
            alreadyInDb ? 'border-gold-400' : 'border-emerald-200'
          }`}
        >
          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl ${
                alreadyInDb
                  ? 'bg-gold-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </div>

            {alreadyInDb && (
              <span className="mt-4 inline-flex items-center rounded-full bg-gold-100 px-4 py-1 text-xs font-extrabold uppercase tracking-wide text-amber-900 ring-1 ring-gold-400/60">
                Tus datos ya estaban en la base de datos
              </span>
            )}

            <h2 className="mt-3 text-2xl font-extrabold text-midnight-900">
              {alreadyInDb
                ? '¡Tus datos ya estaban en la base de datos!'
                : `¡Gracias, ${submittedRecord.full_name}!`}
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-600">
              {alreadyInDb
                ? `Hola ${submittedRecord.full_name}, encontramos tu registro previo en ${settings.platform_name} y actualizamos tu información correctamente sin duplicarla.`
                : `Tu información quedó registrada de forma segura en la base de datos de ${settings.platform_name}.`}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl bg-slate-50 p-5 text-sm sm:grid-cols-2 border border-slate-200/80">
            <div>
              <span className="text-xs font-bold uppercase text-slate-500">Edad calculada</span>
              <p className="font-bold text-midnight-900">
                {calculateAge(submittedRecord.birth_date)} años ({submittedRecord.birth_date})
              </p>
            </div>
            <div>
              <span className="text-xs font-bold uppercase text-slate-500">Teléfono principal</span>
              <p className="font-bold text-midnight-900">{submittedRecord.phone}</p>
            </div>
            {submittedRecord.alt_phone && (
              <div>
                <span className="text-xs font-bold uppercase text-slate-500">Teléfono alternativo</span>
                <p className="font-bold text-midnight-900">{submittedRecord.alt_phone}</p>
              </div>
            )}
            {submittedRecord.email && (
              <div>
                <span className="text-xs font-bold uppercase text-slate-500">Correo para avisos</span>
                <p className="font-bold text-midnight-900 break-all">{submittedRecord.email}</p>
              </div>
            )}
            <div>
              <span className="text-xs font-bold uppercase text-slate-500">Barrio y Dirección</span>
              <p className="font-bold text-midnight-900">
                {submittedRecord.neighborhood} — {submittedRecord.address}
              </p>
            </div>
            <div>
              <span className="text-xs font-bold uppercase text-slate-500">Bautizado</span>
              <p className="font-bold text-midnight-900">
                {submittedRecord.is_baptized ? 'Sí' : 'No'}
              </p>
            </div>
            <div>
              <span className="text-xs font-bold uppercase text-slate-500">Promesado</span>
              <p className="font-bold text-midnight-900">
                {submittedRecord.is_promised ? 'Sí' : 'No'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setSubmittedRecord(null)}
              className="min-h-[48px] rounded-2xl bg-midnight-900 px-6 py-3 text-sm font-bold text-white hover:bg-royal-700"
            >
              Editar mis datos
            </button>
            <button
              type="button"
              onClick={resetForNewPerson}
              className="min-h-[48px] rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-midnight-900 hover:bg-slate-50"
            >
              Registrar a otro joven
            </button>
          </div>
        </section>
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft sm:p-8 space-y-6"
        >
          {existingId && (
            <div className="rounded-2xl border border-royal-200 bg-royal-50/70 px-4 py-3 text-xs font-semibold text-royal-900">
              Encontramos tus datos registrados previamente. Puedes actualizar cualquier campo y
              guardar los cambios.
            </div>
          )}

          {/* Nombre completo */}
          <div className="husai-field">
            <label htmlFor="yd-fullname" className="block text-sm font-bold text-midnight-900">
              Nombre completo <span aria-hidden="true" className="text-red-600">*</span>
            </label>
            <div className="relative mt-1.5">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="yd-fullname"
                name="full_name"
                type="text"
                required
                minLength={3}
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nombres y apellidos completos"
                className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Fecha de nacimiento + Edad calculada */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="husai-field sm:col-span-7">
              <label htmlFor="yd-birth" className="block text-sm font-bold text-midnight-900">
                Fecha de nacimiento <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <div className="relative mt-1.5">
                <Calendar
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="yd-birth"
                  name="birth_date"
                  type="date"
                  required
                  max={todayMax}
                  min="1940-01-01"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="sm:col-span-5">
              <span className="block text-sm font-bold text-midnight-900">Edad (automática)</span>
              <div
                aria-live="polite"
                className={`mt-1.5 flex min-h-[48px] items-center justify-center rounded-2xl border px-4 text-sm font-extrabold ${
                  computedAge !== null
                    ? 'border-royal-200 bg-royal-50 text-royal-800'
                    : 'border-slate-200 bg-slate-100 text-slate-400'
                }`}
              >
                {computedAge !== null ? `${computedAge} años` : 'Selecciona tu fecha'}
              </div>
            </div>
          </div>

          {/* Teléfono y Otra opción de teléfono */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="husai-field">
              <label htmlFor="yd-phone" className="block text-sm font-bold text-midnight-900">
                Teléfono <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <div className="relative mt-1.5">
                <Phone
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="yd-phone"
                  name="phone"
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej. 300 123 4567"
                  className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="husai-field">
              <label htmlFor="yd-alt-phone" className="block text-sm font-bold text-midnight-900">
                Otra opción de número de teléfono
              </label>
              <div className="relative mt-1.5">
                <Phone
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="yd-alt-phone"
                  name="alt_phone"
                  type="tel"
                  inputMode="tel"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  placeholder="Acudiente, familiar o celular alternativo"
                  className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Correo de contacto para noticias de próximos eventos */}
          <div className="husai-field">
            <label htmlFor="yd-email" className="block text-sm font-bold text-midnight-900">
              Correo de contacto <span aria-hidden="true" className="text-red-600">*</span>
            </label>
            <p id="yd-email-hint" className="mt-0.5 text-xs text-slate-500">
              A este correo te llegarán las noticias y recordatorios de los próximos eventos de{' '}
              {settings.platform_name}.
            </p>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="yd-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby="yd-email-hint"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="tucorreo@ejemplo.com"
                className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Dirección y Barrio */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="husai-field">
              <label htmlFor="yd-address" className="block text-sm font-bold text-midnight-900">
                Dirección <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <div className="relative mt-1.5">
                <Home
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="yd-address"
                  name="address"
                  type="text"
                  required
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ej. Calle 45 # 12-30"
                  className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="husai-field">
              <label htmlFor="yd-neighborhood" className="block text-sm font-bold text-midnight-900">
                Barrio <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <div className="relative mt-1.5">
                <MapPin
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="yd-neighborhood"
                  name="neighborhood"
                  type="text"
                  required
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ej. San José"
                  className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Bautizado & Promesado (Accessible Radio Groups) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <fieldset className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <legend className="px-1.5 text-sm font-bold text-midnight-900">
                ¿Eres bautizado? <span aria-hidden="true" className="text-red-600">*</span>
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {[
                  { value: 'si' as const, label: 'Sí' },
                  { value: 'no' as const, label: 'No' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-4 text-sm font-bold transition ${
                      isBaptized === opt.value
                        ? 'border-royal-600 bg-royal-50 text-royal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-royal-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="is_baptized"
                      value={opt.value}
                      required
                      checked={isBaptized === opt.value}
                      onChange={() => setIsBaptized(opt.value)}
                      className="h-4 w-4 accent-royal-600"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <legend className="px-1.5 text-sm font-bold text-midnight-900">
                ¿Eres promesado? <span aria-hidden="true" className="text-red-600">*</span>
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {[
                  { value: 'si' as const, label: 'Sí' },
                  { value: 'no' as const, label: 'No' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-4 text-sm font-bold transition ${
                      isPromised === opt.value
                        ? 'border-royal-600 bg-royal-50 text-royal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-royal-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="is_promised"
                      value={opt.value}
                      required
                      checked={isPromised === opt.value}
                      onChange={() => setIsPromised(opt.value)}
                      className="h-4 w-4 accent-royal-600"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          {/* Autorización de Protección de Datos Personales */}
          <div className="rounded-2xl border-2 border-royal-200/80 bg-royal-50/40 p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-royal-700 shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-midnight-900">
                  Autorización de Protección de Datos Personales
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPolicyModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-royal-700 ring-1 ring-royal-200 hover:bg-royal-50 shrink-0"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Leer texto completo
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-700">{DATA_PROTECTION_SUMMARY}</p>

            <label className="flex items-start gap-3 pt-1 cursor-pointer">
              <input
                type="checkbox"
                name="data_protection_accepted"
                required
                checked={acceptedPolicy}
                onChange={(e) => setAcceptedPolicy(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-royal-600"
              />
              <span className="text-xs font-bold leading-relaxed text-midnight-900">
                Sí, he leído y acepto la Autorización de Tratamiento y Protección de Datos
                Personales ({DATA_PROTECTION_VERSION}) de {settings.platform_name}.{' '}
                <span aria-hidden="true" className="text-red-600">
                  *
                </span>
              </span>
            </label>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
            >
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[54px] w-full rounded-2xl bg-gradient-to-r from-royal-600 to-midnight-900 px-6 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-glow transition hover:brightness-110 disabled:opacity-60"
          >
            {submitting
              ? 'GUARDANDO INFORMACIÓN...'
              : existingId
              ? 'ACTUALIZAR MIS DATOS'
              : 'ENVIAR Y GUARDAR MIS DATOS'}
          </button>
        </form>
      )}

      {/* Native <dialog> Modal for Full Legal Data Protection Authorization */}
      <dialog
        ref={policyDialogRef}
        aria-labelledby={policyTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        className="m-auto w-[min(94vw,620px)] max-h-[88vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 text-midnight-900 shadow-2xl"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h1 id={policyTitleId} className="text-base font-extrabold text-midnight-900">
            Autorización de Protección de Datos Personales
          </h1>
          <button
            type="button"
            autoFocus
            onClick={() => setPolicyModalOpen(false)}
            aria-label="Cerrar documento"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-midnight-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
            {DATA_PROTECTION_FULL_TEXT}
          </pre>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => setPolicyModalOpen(false)}
              className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-bold text-slate-700"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => {
                setAcceptedPolicy(true);
                setPolicyModalOpen(false);
              }}
              className="min-h-[46px] rounded-xl bg-royal-600 px-5 text-sm font-extrabold text-white hover:bg-royal-700"
            >
              Aceptar autorización
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
};
