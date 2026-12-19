import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const RegisterLinkPage: React.FC = () => {
  const { settings } = useAppData();
  const { user, loading, signIn, signUp, setEmailNotifications, signOut } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmNotice, setConfirmNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setConfirmNotice(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await signUp(fullName, email, password);
        if (res.needsEmailConfirmation) {
          setConfirmNotice(
            '¡Listo! Revisa tu correo electrónico para confirmar tu cuenta y activar tus alertas.'
          );
          setMode('login');
        } else {
          showToast('¡Cuenta creada! Ya estás suscrito a las notificaciones de actividades.');
        }
      } else {
        await signIn(email, password);
        showToast(`¡Bienvenido de nuevo a ${settings.platform_name}!`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la operación.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleNotifications = async () => {
    if (!user) return;
    setToggling(true);
    try {
      const next = !user.email_notifications;
      await setEmailNotifications(next);
      showToast(
        next
          ? 'Notificaciones por correo activadas. ¡Te avisaremos de las próximas actividades!'
          : 'Notificaciones por correo pausadas.',
        next ? 'success' : 'info'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo actualizar tu preferencia.',
        'error'
      );
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 sm:px-6 sm:pt-10">
      <section className="overflow-hidden rounded-3xl border border-royal-200/80 bg-white shadow-soft">
        <div className="bg-husai-hero px-6 py-8 text-center text-white sm:px-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-gold-300 ring-1 ring-gold-400/35">
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            Alertas de Actividades
          </span>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            Recibe avisos de las próximas actividades de {settings.platform_name}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-200">
            Crea tu cuenta o inicia sesión con tu correo y contraseña para recibir recordatorios de
            cultos juveniles, integraciones, ensayos y campamentos.
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-royal-200 border-t-royal-600" />
            </div>
          ) : user ? (
            <div className="space-y-6">
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center sm:flex-row sm:text-left">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    Sesión iniciada
                  </span>
                  <h2 className="mt-1 text-xl font-extrabold text-midnight-900 truncate">
                    {user.full_name}
                  </h2>
                  <p className="flex items-center justify-center sm:justify-start gap-1.5 text-sm text-slate-600">
                    <Mail className="h-4 w-4 text-royal-600 shrink-0" aria-hidden="true" />
                    <span className="truncate">{user.email}</span>
                  </p>
                </div>
              </div>

              {/* Email Notification Toggle */}
              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      user.email_notifications
                        ? 'bg-royal-100 text-royal-700'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {user.email_notifications ? (
                      <Bell className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <BellOff className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-midnight-900">
                      Notificaciones por correo:{' '}
                      <span
                        className={
                          user.email_notifications ? 'text-emerald-700' : 'text-slate-500'
                        }
                      >
                        {user.email_notifications ? 'Activadas' : 'Pausadas'}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {user.email_notifications
                        ? `Te enviaremos avisos a ${user.email} cuando anunciemos próximas actividades.`
                        : 'No recibirás correos hasta que vuelvas a activar esta opción.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={toggling}
                  onClick={handleToggleNotifications}
                  className={`min-h-[46px] shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold transition disabled:opacity-60 ${
                    user.email_notifications
                      ? 'border border-slate-300 bg-white text-midnight-900 hover:bg-slate-100'
                      : 'bg-royal-600 text-white shadow-glow hover:bg-royal-700'
                  }`}
                >
                  {toggling
                    ? 'Guardando...'
                    : user.email_notifications
                    ? 'Pausar avisos'
                    : 'Activar avisos'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  to="/calendario"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-midnight-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-royal-700"
                >
                  <CalendarDays className="h-4 w-4 text-gold-300" aria-hidden="true" />
                  Ver calendario de actividades
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    showToast('Sesión cerrada.', 'info');
                  }}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-md space-y-5">
              <div className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`min-h-[42px] rounded-xl text-sm font-bold transition ${
                    mode === 'register' ? 'bg-white text-midnight-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Registrarme
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`min-h-[42px] rounded-xl text-sm font-bold transition ${
                    mode === 'login' ? 'bg-white text-midnight-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Ya tengo cuenta
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                >
                  {error}
                </div>
              )}

              {confirmNotice && (
                <div
                  role="status"
                  className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                >
                  {confirmNotice}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div className="husai-field">
                    <label htmlFor="reg-fullname" className="block text-sm font-bold text-midnight-900">
                      Nombre completo <span aria-hidden="true" className="text-red-600">*</span>
                    </label>
                    <div className="relative mt-1.5">
                      <User
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-fullname"
                        name="full_name"
                        type="text"
                        required
                        minLength={2}
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Tu nombre y apellido"
                        className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                <div className="husai-field">
                  <label htmlFor="reg-email" className="block text-sm font-bold text-midnight-900">
                    Correo electrónico <span aria-hidden="true" className="text-red-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="husai-field">
                  <label htmlFor="reg-password" className="block text-sm font-bold text-midnight-900">
                    Contraseña <span aria-hidden="true" className="text-red-600">*</span>
                  </label>
                  <p id="reg-pw-hint" className="mt-0.5 text-xs text-slate-500">
                    Mínimo 6 caracteres.
                  </p>
                  <div className="relative mt-1.5">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="reg-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      aria-describedby="reg-pw-hint"
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-12 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 hover:text-midnight-900"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[52px] w-full rounded-2xl bg-royal-600 px-5 py-3 text-sm font-extrabold text-white shadow-glow transition hover:bg-royal-700 disabled:opacity-60"
                >
                  {busy
                    ? 'Procesando...'
                    : mode === 'register'
                    ? 'Registrarme y activar avisos'
                    : 'Iniciar sesión'}
                </button>
              </form>

              <div className="flex items-start gap-2.5 rounded-2xl bg-royal-50/70 p-4 text-left text-xs text-slate-700 border border-royal-100">
                <ShieldCheck className="h-5 w-5 text-royal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  Usaremos tu correo únicamente para avisarte de las próximas actividades e
                  integraciones de {settings.platform_name}. Puedes pausar los avisos en cualquier
                  momento.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Direct link to SIBA's internal Youth Database Form */}
      <section className="rounded-3xl border border-gold-300/70 bg-gradient-to-br from-white via-royal-50/40 to-gold-100/35 p-6 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-midnight-900">
            Completa tu ficha en la Base de Datos de {settings.platform_name}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Registra tu fecha de nacimiento, teléfonos, dirección, barrio y estado en nuestra
            congregación.
          </p>
        </div>
        <Link
          to="/actualizar-datos"
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-midnight-900 px-5 py-3 text-sm font-extrabold text-gold-200 hover:bg-royal-700 hover:text-white"
        >
          Actualizar mis datos
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
};
