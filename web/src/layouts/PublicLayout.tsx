import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  CalendarDays,
  ClipboardCheck,
  ExternalLink,
  HeartHandshake,
  Home,
  LayoutDashboard,
  Lock,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';

export const PublicLayout: React.FC = () => {
  const { settings } = useAppData();
  const { isAdmin, isDemoMode } = useAuth();

  const hasRegisterForm = Boolean(
    settings.registration_form_url && settings.registration_form_url.trim().length > 0
  );

  const navLinks = [
    { to: '/', label: 'Inicio', icon: Home, end: true },
    { to: '/calendario', label: 'Calendario', icon: CalendarDays },
    { to: '/integraciones', label: 'Integraciones', icon: Sparkles },
    { to: '/911', label: '911 Contigo', icon: HeartHandshake, accent: true },
    { to: '/actualizar-datos', label: 'Mis Datos', icon: ClipboardCheck },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6FB]">
      {/* Top sticky header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-midnight-950/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="shrink-0 focus-visible:rounded-xl">
            <BrandMark
              name={settings.platform_name}
              subtitle={settings.platform_subtitle}
              logoUrl={settings.logo_url}
              dark
            />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    item.accent
                      ? isActive
                        ? 'bg-gradient-to-r from-royal-600 to-royal-500 text-white shadow-glow ring-1 ring-gold-300/60'
                        : 'bg-royal-700/40 text-gold-200 ring-1 ring-gold-400/30 hover:bg-royal-600/70 hover:text-white'
                      : isActive
                      ? 'bg-white/15 text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right actions: Registrarme (Google Form) + Admin access */}
          <div className="flex items-center gap-2">
            {hasRegisterForm ? (
              <a
                href={settings.registration_form_url!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 px-3.5 py-2 text-xs font-extrabold text-midnight-950 shadow-gold transition hover:brightness-105 sm:text-sm"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Registrarme</span>
                <ExternalLink className="h-3.5 w-3.5 hidden sm:inline" aria-hidden="true" />
              </a>
            ) : (
              <Link
                to="/registro"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 px-3.5 py-2 text-xs font-extrabold text-midnight-950 shadow-gold transition hover:brightness-105 sm:text-sm"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Registrarme</span>
              </Link>
            )}

            {isAdmin ? (
              <Link
                to="/admin"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20 sm:text-sm"
              >
                <LayoutDashboard className="h-4 w-4 text-gold-300" aria-hidden="true" />
                <span className="hidden sm:inline">Panel Admin</span>
              </Link>
            ) : (
              <Link
                to="/admin/ingresar"
                title="Acceso administrativo"
                aria-label="Acceso administrativo"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-gold-300"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Subtle Demo Mode ribbon when Supabase env is not yet set */}
      {isDemoMode && (
        <div className="bg-royal-900 text-royal-100 text-xs px-4 py-1.5 text-center border-b border-royal-700/60">
          Modo Demo Local activo (cambios guardados en tu navegador). Configura{' '}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-gold-200">VITE_SUPABASE_URL</code>{' '}
          para conectar tu base de datos Supabase.
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-12">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="hidden md:block border-t border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-base font-bold text-midnight-900">
              {settings.platform_name} — {settings.platform_subtitle}
            </p>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
              {settings.emergency_note}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <Link to="/calendario" className="hover:text-royal-700">
              Calendario
            </Link>
            <Link to="/911" className="hover:text-royal-700">
              911 – Estamos Contigo
            </Link>
            <Link to="/actualizar-datos" className="hover:text-royal-700">
              Actualizar datos
            </Link>
            <Link
              to={isAdmin ? '/admin' : '/admin/ingresar'}
              className="text-slate-400 hover:text-royal-700"
            >
              Admin
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegación móvil"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 py-1.5">
          {[
            { to: '/', label: 'Inicio', icon: Home, end: true },
            { to: '/calendario', label: 'Agenda', icon: CalendarDays },
            { to: '/911', label: '911', icon: HeartHandshake, accent: true },
            { to: '/integraciones', label: 'Integrac.', icon: Sparkles },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  item.accent
                    ? isActive
                      ? 'bg-royal-600 text-white shadow-sm'
                      : 'text-royal-700 bg-royal-50'
                    : isActive
                    ? 'text-royal-700'
                    : 'text-slate-500 hover:text-midnight-900'
                }`
              }
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          ))}

          {hasRegisterForm ? (
            <a
              href={settings.registration_form_url!}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold text-amber-800 hover:text-midnight-900"
            >
              <UserPlus className="h-5 w-5 text-gold-600" aria-hidden="true" />
              <span>Registro</span>
            </a>
          ) : (
            <NavLink
              to="/registro"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  isActive ? 'text-royal-700' : 'text-slate-500 hover:text-midnight-900'
                }`
              }
            >
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              <span>Registro</span>
            </NavLink>
          )}
        </div>
      </nav>
    </div>
  );
};
