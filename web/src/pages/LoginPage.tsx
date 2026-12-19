import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Shield, User } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const LoginPage: React.FC = () => {
  const { settings } = useAppData();
  const { signIn, signUp, signInDemoQuick, isDemoMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from ||
    (location.pathname.startsWith('/admin') ? '/admin' : '/');

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await signIn(email, password);
        showToast(`¡Bienvenido a ${settings.platform_name}!`);
        navigate(redirectTo, { replace: true });
      } else {
        const res = await signUp(fullName, email, password);
        if (res.needsEmailConfirmation) {
          setInfoMessage(
            '¡Cuenta creada! Revisa tu correo electrónico para confirmar tu cuenta y luego inicia sesión.'
          );
          setTab('login');
        } else {
          showToast(`¡Cuenta creada! Bienvenido a ${settings.platform_name}.`);
          navigate(redirectTo, { replace: true });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error al autenticar.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAdmin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInDemoQuick('admin');
      showToast('Sesión iniciada como Administrador (Demo).');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md flex-col justify-center px-4 py-8">
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
        <div className="bg-husai-hero px-6 py-7 text-center text-white">
          <div className="flex justify-center">
            <BrandMark
              name={settings.platform_name}
              subtitle={settings.platform_subtitle}
              logoUrl={settings.logo_url}
              dark
            />
          </div>
          <h1 className="mt-4 text-xl font-extrabold">
            {tab === 'login' ? 'Iniciar sesión' : 'Crear cuenta en ' + settings.platform_name}
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Ingresa con tu correo y contraseña para recibir avisos de actividades o acceder al panel
            administrativo.
          </p>
        </div>

        <div className="p-6 sm:p-7">
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`min-h-[42px] rounded-xl text-sm font-bold transition ${
                tab === 'login' ? 'bg-white text-midnight-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Ingresar
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`min-h-[42px] rounded-xl text-sm font-bold transition ${
                tab === 'register' ? 'bg-white text-midnight-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
            >
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div className="husai-field">
                <label htmlFor="auth-fullname" className="block text-sm font-bold text-midnight-900">
                  Nombre completo <span aria-hidden="true" className="text-red-600">*</span>
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-fullname"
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
              <label htmlFor="auth-email" className="block text-sm font-bold text-midnight-900">
                Correo electrónico <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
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
              <label htmlFor="auth-password" className="block text-sm font-bold text-midnight-900">
                Contraseña <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <p id="auth-pw-hint" className="mt-0.5 text-xs text-slate-500">
                Mínimo 6 caracteres.
              </p>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  aria-describedby="auth-pw-hint"
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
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
              disabled={submitting}
              className="mt-2 min-h-[52px] w-full rounded-2xl bg-royal-600 px-5 py-3 text-sm font-extrabold text-white shadow-glow transition hover:bg-royal-700 disabled:opacity-60"
            >
              {submitting
                ? 'Procesando...'
                : tab === 'login'
                ? 'Iniciar sesión'
                : 'Registrarme y activar avisos'}
            </button>
          </form>

          {isDemoMode && (
            <div className="mt-6 border-t border-slate-200 pt-5">
              <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                Modo Demo Local
              </p>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDemoAdmin}
                className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-midnight-900 px-4 py-2.5 text-xs font-extrabold text-gold-300 transition hover:bg-midnight-800"
              >
                <Shield className="h-4 w-4" aria-hidden="true" />
                Entrar como Administrador (Demo)
              </button>
            </div>
          )}

          <div className="mt-5 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-royal-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Volver a {settings.platform_name}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
