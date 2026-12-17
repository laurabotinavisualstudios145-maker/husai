import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  ArrowRight,
  BookOpen,
  CalendarDays,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { fetchDashboardStats } from '../../services/husaiService';
import type { DailyUsageStat, DashboardStats } from '../../types';
import { formatDateBadge } from '../../utils/date';

export const AdminOverviewPage: React.FC = () => {
  const { settings } = useAppData();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [daily, setDaily] = useState<DailyUsageStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchDashboardStats()
      .then(({ summary, daily: rows }) => {
        if (active) {
          setStats(summary);
          setDaily(rows);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const maxViews = Math.max(1, ...daily.map((d) => d.page_views));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
            Panel Administrativo
          </span>
          <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">
            Resumen general de {settings.platform_name}
          </h1>
        </div>
        <Link
          to="/admin/actividades"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-royal-600 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:bg-royal-700"
        >
          Gestionar actividades
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* KPI Cards */}
      {loading || !stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-3xl bg-slate-200/70" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Próximas actividades',
                value: stats.upcomingActivities,
                sub: `${stats.totalActivities} registradas en total`,
                icon: CalendarDays,
                to: '/admin/actividades',
                tone: 'bg-royal-100 text-royal-700',
              },
              {
                label: 'Integraciones activas',
                value: stats.totalIntegrations,
                sub: 'Publicadas para jóvenes',
                icon: Sparkles,
                to: '/admin/integraciones',
                tone: 'bg-gold-100 text-amber-800',
              },
              {
                label: 'Contactos 911 disponibles',
                value: `${stats.available911Contacts} / ${stats.active911Contacts}`,
                sub: 'Elegibles para asignación',
                icon: HeartHandshake,
                to: '/admin/contactos-911',
                tone: 'bg-emerald-100 text-emerald-700',
              },
              {
                label: 'Versículos activos',
                value: stats.activeVerses,
                sub: `${stats.totalUsers} usuarios (${stats.totalAdmins} admins)`,
                icon: BookOpen,
                to: '/admin/versiculos',
                tone: 'bg-midnight-100 text-midnight-800',
              },
            ].map((card) => (
              <Link
                key={card.label}
                to={card.to}
                className="group rounded-3xl border border-slate-200/80 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-royal-300"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{card.label}</span>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.tone}`}>
                    <card.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <p className="mt-3 font-display text-3xl font-extrabold text-midnight-900">
                  {card.value}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">{card.sub}</p>
              </Link>
            ))}
          </div>

          {/* Anonymous Usage Metrics + Quick Health Checks */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-midnight-900 flex items-center gap-2">
                    <ActivityIcon className="h-5 w-5 text-royal-600" aria-hidden="true" />
                    Actividad semanal (anónima)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Conteos agregados de visitas — sin almacenar preferencias ni datos privados del 911.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-center">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Visitas Inicio</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-midnight-900">
                    {stats.weeklyPageViews}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Consultas Agenda</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-royal-700">
                    {stats.weeklyCalendarViews}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Ingresos 911</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-amber-700">
                    {stats.weekly911Opens}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex h-40 items-end justify-between gap-2 pt-2">
                {daily.map((row) => {
                  const pct = Math.max(8, Math.round((row.page_views / maxViews) * 100));
                  const badge = formatDateBadge(row.stat_date);
                  return (
                    <div key={row.stat_date} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-600">{row.page_views}</span>
                      <div className="flex w-full max-w-[38px] items-end h-24 rounded-xl bg-slate-100 p-1">
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full rounded-lg bg-gradient-to-t from-midnight-900 via-royal-600 to-gold-400 transition-all"
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {badge.day} {badge.monthShort}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-4 lg:col-span-5">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft">
                <h2 className="text-lg font-extrabold text-midnight-900">Accesos directos</h2>
                <div className="mt-4 space-y-2.5">
                  {[
                    {
                      to: '/admin/contactos-911',
                      label: 'Gestionar equipo 911 – Estamos Contigo',
                      icon: HeartHandshake,
                    },
                    {
                      to: '/admin/versiculos',
                      label: 'Editar slider de versículos bíblicos',
                      icon: BookOpen,
                    },
                    {
                      to: '/admin/actualizacion-datos',
                      label: settings.data_update_url
                        ? 'Actualizar enlace de base de datos'
                        : 'Configurar enlace de base de datos (pendiente)',
                      icon: Sparkles,
                    },
                    {
                      to: '/admin/usuarios',
                      label: 'Administrar usuarios y roles',
                      icon: Users,
                    },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-midnight-900 transition hover:border-royal-300 hover:bg-royal-50"
                    >
                      <span className="flex items-center gap-2.5">
                        <item.icon className="h-4 w-4 text-royal-600 shrink-0" aria-hidden="true" />
                        {item.label}
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-royal-200 bg-royal-50/70 p-5 text-xs text-slate-700">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-royal-700 shrink-0" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <strong>Privacidad 911 garantizada:</strong> las preferencias de género elegidas
                    por los jóvenes se procesan exclusivamente en el momento de la asignación y
                    nunca se registran en la base de datos.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
