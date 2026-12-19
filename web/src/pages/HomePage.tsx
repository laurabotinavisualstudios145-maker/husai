import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { ActivityDetailModal } from '../components/ActivityDetailModal';
import { DataUpdateCard } from '../components/DataUpdateCard';
import { VerseSlider } from '../components/VerseSlider';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { recordAnonymousMetric } from '../services/husaiService';
import type { Activity } from '../types';
import {
  daysUntil,
  formatDateBadge,
  formatDateLong,
  formatTimeShort,
  isUpcomingActivity,
} from '../utils/date';

export const HomePage: React.FC = () => {
  const { settings, activeVerses, publishedActivities, loading } = useAppData();
  const { user } = useAuth();
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);

  useEffect(() => {
    recordAnonymousMetric('page_view');
  }, []);

  const upcomingActivities = useMemo(
    () => publishedActivities.filter((a) => isUpcomingActivity(a.activity_date)),
    [publishedActivities]
  );

  const featuredActivity = useMemo(() => {
    const explicitlyFeatured = upcomingActivities.find((a) => a.is_featured);
    return explicitlyFeatured ?? upcomingActivities[0] ?? null;
  }, [upcomingActivities]);

  const nextThreeActivities = useMemo(() => {
    if (!featuredActivity) return upcomingActivities.slice(0, 3);
    const others = upcomingActivities.filter((a) => a.id !== featuredActivity.id);
    return others.length >= 3 ? others.slice(0, 3) : upcomingActivities.slice(0, 3);
  }, [featuredActivity, upcomingActivities]);

  const featuredDaysLeft = featuredActivity ? daysUntil(featuredActivity.activity_date) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pt-6 sm:px-6 sm:pt-8">
      {/* Bible Verse Hero Slider */}
      <VerseSlider verses={activeVerses} />

      {/* Welcome & Quick Actions Strip */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft sm:p-8 lg:col-span-7 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-royal-50 px-3 py-1 text-xs font-bold text-royal-700 ring-1 ring-royal-200">
              <Sparkles className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
              {user ? `¡Hola, ${user.full_name.split(' ')[0]}!` : settings.platform_subtitle}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-midnight-900 sm:text-3xl">
              {settings.welcome_title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {settings.welcome_message}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/calendario"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-midnight-900 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-royal-700"
            >
              <CalendarDays className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Ver calendario completo
            </Link>
            <Link
              to="/integraciones"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-royal-200 bg-royal-50 px-5 py-3 text-sm font-bold text-royal-800 transition hover:bg-royal-100"
            >
              Próximas integraciones
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Highlighted 911 – Estamos Contigo Card */}
        <div className="relative overflow-hidden rounded-3xl bg-husai-card-dark p-6 text-white shadow-glow sm:p-8 lg:col-span-5 flex flex-col justify-between">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 rounded-full bg-gold-400/20 blur-3xl"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold tracking-wide text-gold-300 ring-1 ring-gold-400/35">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              911 – ESTAMOS CONTIGO
            </span>
            <h2 className="mt-4 text-2xl font-extrabold leading-tight">
              No estás solo, estamos para ayudarte
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
              Si necesitas hablar, desahogarte u orientación cercana, puedes elegir con quién
              comunicarte o dejar que {settings.platform_name} te conecte con alguien de nuestro equipo.
            </p>
          </div>

          <div className="relative mt-6 space-y-3">
            <Link
              to="/911"
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-400 to-gold-500 px-5 py-3 text-sm font-extrabold text-midnight-950 shadow-gold transition hover:brightness-105"
            >
              Ingresar a 911 – Estamos Contigo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-gold-300 shrink-0" aria-hidden="true" />
              Espacio confidencial, cálido y respetuoso
            </p>
          </div>
        </div>
      </section>

      {/* Featured Next Activity */}
      {featuredActivity && (
        <section aria-labelledby="featured-activity-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="featured-activity-heading" className="text-xl font-extrabold text-midnight-900 sm:text-2xl">
              Próxima actividad destacada
            </h2>
            <Link
              to="/calendario"
              className="text-sm font-bold text-royal-700 hover:text-royal-900 inline-flex items-center gap-1"
            >
              Ir al calendario
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <article className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft transition hover:shadow-lg">
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="relative min-h-[210px] md:col-span-5">
                {featuredActivity.cover_image_url ? (
                  <img
                    src={featuredActivity.cover_image_url}
                    alt={featuredActivity.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col justify-between bg-husai-hero p-6 text-white">
                    <span className="inline-flex w-fit items-center rounded-full bg-gold-400 px-3 py-1 text-xs font-extrabold text-midnight-950">
                      {featuredActivity.category}
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-gold-300">
                        {featuredDaysLeft === 0
                          ? '¡Es hoy!'
                          : featuredDaysLeft === 1
                          ? '¡Es mañana!'
                          : `Faltan ${featuredDaysLeft} días`}
                      </p>
                      <p className="mt-1 font-display text-3xl font-extrabold">
                        {formatDateBadge(featuredActivity.activity_date).day}{' '}
                        <span className="text-lg font-semibold text-gold-200">
                          {formatDateBadge(featuredActivity.activity_date).monthShort}
                        </span>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-royal-100 px-3 py-1 text-xs font-bold text-royal-800">
                      {featuredActivity.category}
                    </span>
                    {featuredDaysLeft !== null && featuredDaysLeft >= 0 && (
                      <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-amber-900">
                        {featuredDaysLeft === 0
                          ? 'Hoy'
                          : featuredDaysLeft === 1
                          ? 'Mañana'
                          : `En ${featuredDaysLeft} días`}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-2xl font-extrabold text-midnight-900">
                    {featuredActivity.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {featuredActivity.description}
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-2.5 text-sm text-slate-700 sm:grid-cols-2">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-royal-600 shrink-0" aria-hidden="true" />
                      {formatDateLong(featuredActivity.activity_date)}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Clock className="h-4 w-4 text-royal-600 shrink-0" aria-hidden="true" />
                      {formatTimeShort(featuredActivity.start_time)} –{' '}
                      {formatTimeShort(featuredActivity.end_time)}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-royal-600 shrink-0" aria-hidden="true" />
                      {featuredActivity.location}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <User className="h-4 w-4 text-royal-600 shrink-0" aria-hidden="true" />
                      {featuredActivity.responsible_name}
                    </span>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => setSelectedActivity(featuredActivity)}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-royal-600 px-5 py-2.5 text-sm font-bold text-white shadow-glow transition hover:bg-royal-700"
                  >
                    Ver detalles de la actividad
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        </section>
      )}

      {/* Next 3 Upcoming Activities */}
      <section aria-labelledby="upcoming-three-heading">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 id="upcoming-three-heading" className="text-xl font-extrabold text-midnight-900 sm:text-2xl">
              Próximas actividades
            </h2>
            <p className="text-sm text-slate-500">Agéndate y comparte con los jóvenes de la congregación.</p>
          </div>
          <Link
            to="/calendario"
            className="text-sm font-bold text-royal-700 hover:text-royal-900 inline-flex items-center gap-1"
          >
            Ver todas
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 animate-pulse rounded-3xl bg-slate-200/70" />
            ))}
          </div>
        ) : nextThreeActivities.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            Aún no hay próximas actividades publicadas. Vuelve pronto para ver las novedades.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {nextThreeActivities.map((act) => {
              const badge = formatDateBadge(act.activity_date);
              return (
                <article
                  key={act.id}
                  className="group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-soft transition hover:-translate-y-1 hover:border-royal-300 hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-midnight-900 text-white shadow-sm">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gold-300">
                          {badge.monthShort}
                        </span>
                        <span className="font-display text-xl font-extrabold leading-none">
                          {badge.day}
                        </span>
                      </div>
                      <span className="rounded-full bg-royal-50 px-3 py-1 text-xs font-bold text-royal-800 ring-1 ring-royal-200/70">
                        {act.category}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-extrabold text-midnight-900 group-hover:text-royal-700 transition-colors">
                      {act.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{act.description}</p>

                    <div className="mt-4 space-y-1.5 text-xs font-medium text-slate-600">
                      <p className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-royal-600 shrink-0" aria-hidden="true" />
                        {badge.weekday} · {formatTimeShort(act.start_time)} –{' '}
                        {formatTimeShort(act.end_time)}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-royal-600 shrink-0" aria-hidden="true" />
                        <span className="truncate">{act.location}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedActivity(act)}
                    className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-midnight-900 transition hover:bg-royal-600 hover:text-white"
                  >
                    Ver detalles
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Data Update Section */}
      <DataUpdateCard compact />

      <ActivityDetailModal activity={selectedActivity} onClose={() => setSelectedActivity(null)} />
    </div>
  );
};
