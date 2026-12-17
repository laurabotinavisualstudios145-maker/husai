import React, { useMemo, useState } from 'react';
import { CalendarDays, Clock, MapPin, Sparkles, User } from 'lucide-react';
import { ActivityDetailModal } from '../components/ActivityDetailModal';
import { useAppData } from '../context/AppDataContext';
import type { Activity } from '../types';
import { formatDateLong, formatTimeShort, isUpcomingActivity } from '../utils/date';

export const IntegrationsPage: React.FC = () => {
  const { publishedActivities, loading } = useAppData();
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);

  const integrations = useMemo(
    () => publishedActivities.filter((a) => a.category === 'Integraciones'),
    [publishedActivities]
  );

  const upcoming = integrations.filter((a) => isUpcomingActivity(a.activity_date));
  const past = integrations.filter((a) => !isUpcomingActivity(a.activity_date)).reverse();

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pt-6 sm:px-6 sm:pt-8">
      <section className="rounded-3xl bg-husai-hero p-7 text-white shadow-soft sm:p-9">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-gold-300">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Comunión y Amistad
        </span>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-4xl">Integraciones Juveniles</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
          Espacios preparados para compartir, reír, hacer nuevos amigos y crecer juntos como familia
          juvenil.
        </p>
      </section>

      <section aria-labelledby="upcoming-int-heading">
        <h2 id="upcoming-int-heading" className="mb-4 text-xl font-extrabold text-midnight-900">
          Próximas integraciones ({upcoming.length})
        </h2>
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="h-56 animate-pulse rounded-3xl bg-slate-200" />
            <div className="h-56 animate-pulse rounded-3xl bg-slate-200" />
          </div>
        ) : upcoming.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            Pronto anunciaremos nuestra próxima integración juvenil. ¡Mantente atento!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {upcoming.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lg flex flex-col justify-between"
              >
                {item.cover_image_url && (
                  <img
                    src={item.cover_image_url}
                    alt={item.title}
                    className="h-44 w-full object-cover"
                  />
                )}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="inline-flex rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-amber-900">
                      Próxima integración
                    </span>
                    <h3 className="mt-3 text-xl font-extrabold text-midnight-900">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                    <div className="mt-4 space-y-1.5 text-xs font-medium text-slate-700">
                      <p className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4 text-royal-600" aria-hidden="true" />
                        {formatDateLong(item.activity_date)}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-royal-600" aria-hidden="true" />
                        {formatTimeShort(item.start_time)} – {formatTimeShort(item.end_time)}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-royal-600" aria-hidden="true" />
                        {item.location}
                      </p>
                      <p className="flex items-center gap-2">
                        <User className="h-4 w-4 text-royal-600" aria-hidden="true" />
                        Responsable: {item.responsible_name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedActivity(item)}
                    className="mt-5 min-h-[48px] w-full rounded-2xl bg-midnight-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-royal-700"
                  >
                    Ver todos los detalles
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past-int-heading">
          <h2 id="past-int-heading" className="mb-4 text-lg font-extrabold text-slate-700">
            Integraciones anteriores
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {past.map((item) => (
              <article
                key={item.id}
                className="rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    Realizada · {formatDateLong(item.activity_date)}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-midnight-900">{item.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 line-clamp-2">{item.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedActivity(item)}
                  className="mt-4 inline-flex text-sm font-bold text-royal-700 hover:underline"
                >
                  Ver detalles →
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      <ActivityDetailModal activity={selectedActivity} onClose={() => setSelectedActivity(null)} />
    </div>
  );
};
