import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ExternalLink,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/admin/calendario', label: 'Calendario', icon: CalendarRange },
  { to: '/admin/actividades', label: 'Actividades', icon: CalendarDays },
  { to: '/admin/integraciones', label: 'Integraciones', icon: Sparkles },
  { to: '/admin/contactos-911', label: 'Contactos 911', icon: HeartHandshake },
  { to: '/admin/versiculos', label: 'Versículos bíblicos', icon: BookOpen },
  { to: '/admin/actualizacion-datos', label: 'Base de Datos Juvenil', icon: ClipboardCheck },
  { to: '/admin/usuarios', label: 'Usuarios y roles', icon: Users },
  { to: '/admin/configuracion', label: 'Configuración', icon: Settings },
];

export const AdminLayout: React.FC = () => {
  const { settings } = useAppData();
  const { user, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    showToast('Sesión cerrada.', 'info');
    navigate('/');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-midnight-950 text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link to="/admin" onClick={() => setDrawerOpen(false)}>
          <BrandMark
            name={settings.platform_name}
            subtitle="Panel Administrativo"
            logoUrl={settings.logo_url}
            dark
          />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Cerrar menú lateral"
          className="rounded-xl p-2 text-slate-300 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Menú administrativo" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ADMIN_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-gradient-to-r from-royal-600 to-royal-700 text-white shadow-glow ring-1 ring-gold-400/35'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <item.icon className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-2.5">
        <Link
          to="/"
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/10"
        >
          <ExternalLink className="h-4 w-4 text-gold-300" aria-hidden="true" />
          Ver plataforma juvenil
        </Link>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white">{user?.full_name}</p>
            <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-red-500/20 hover:text-red-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6FB] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-midnight-950/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Admin Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menú administrativo"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-midnight-900"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-base font-extrabold text-midnight-900">
            {settings.platform_name} · Admin
          </span>
          <Link
            to="/"
            className="rounded-xl bg-royal-50 px-3 py-1.5 text-xs font-bold text-royal-800"
          >
            Ver app
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
