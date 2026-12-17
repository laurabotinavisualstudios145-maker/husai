import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  Search,
  User,
} from 'lucide-react';
import { ActivityDetailModal } from '../components/ActivityDetailModal';
import { useAppData } from '../context/AppDataContext';
import { recordAnonymousMetric } from '../services/husaiService';
import { ACTIVITY_CATEGORIES, type Activity, type ActivityCategory } from '../types';
import {
  formatDateBadge,
  formatDateLong,
  formatMonthYear,
  formatTimeShort,
  getMonthGridDays,
  getWeekDays,
  isUpcomingActivity,
  toLocalDateISO,
} from '../utils/date';

type CalendarView = 'month' | 'week' | 'list';
type TimeFilter = 'all' | 'upcoming' | 'past';

export const CalendarPage: React.FC = () => {
  const { publishedActivities, loading } = useAppData();
  const [view, setView] = useState<CalendarView>('month');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<ActivityCategory | 'Todas'>('Todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);

  useEffect(() => {
    recordAnonymousMetric('calendar_view');
  }, []);

  const todayISO = toLocalDateISO();

  const filteredActivities = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return publishedActivities.filter((act) => {
      if (categoryFilter !== 'Todas' && act.category !== categoryFilter) return false;
      if (timeFilter === 'upcoming' && !isUpcomingActivity(act.activity_date)) return false;
      if (timeFilter === 'past' && isUpcomingActivity(act.activity_date)) return false;
      if (q) {
        const hay = `${act.title} ${act.description} ${act.location} ${act.responsible_name} ${act.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [publishedActivities, categoryFilter, timeFilter, searchTerm]);

  const activitiesByDate = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const act of filteredActivities) {
      const list = map.get(act.activity_date) ?? [];
      list.push(act);
      map.set(act.activity_date, list);
    }
    return map;
  }, [filteredActivities]);

  const monthCells = useMemo(
    () => getMonthGridDays(cursorDate.getFullYear(), cursorDate.getMonth()),
    [cursorDate]
  );

  const weekDays = useMemo(() => getWeekDays(cursorDate), [cursorDate]);

  const shiftPeriod = (delta: number) => {
    setCursorDate((prev) => {
      if (view === 'month') {
        return new Date(prev.getFullYear(), prev.getMonth() + delta, 1);
      }
      return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + delta * 7);
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6 sm:pt-8">
      {/* Header */}
      <section className="rounded-3xl bg-husai-hero p-6 text-white shadow-soft sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-300">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Agenda Juvenil
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">
              Calendario de Actividades
            </h1>
            <p className="mt-1 text-sm text-slate-200">
              Explora cultos juveniles, integraciones, ensayos, campamentos y actividades misioneras.
            </p>
          </div>

          {/* View Switcher */}
          <div
            role="tablist"
            aria-label="Cambiar vista del calendario"
            className="inline-flex rounded-2xl bg-white/10 p-1 backdrop-blur-md ring-1 ring-white/15"
          >
            {[
              { id: 'month' as const, label: 'Mensual', icon: LayoutGrid },
              { id: 'week' as const, label: 'Semanal', icon: CalendarDays },
              { id: 'list' as const, label: 'Lista', icon: List },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={view === tab.id}
                onClick={() => setView(tab.id)}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  view === tab.id
                    ? 'bg-gold-400 text-midnight-950 shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <tab.icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <search>
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <label htmlFor="calendar-search" className="visually-hidden">
                Buscar actividades
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="calendar-search"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, lugar o responsable..."
                className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-midnight-900 transition focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="relative md:col-span-4">
              <label htmlFor="calendar-category" className="visually-hidden">
                Filtrar por categoría
              </label>
              <Filter
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                id="calendar-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as ActivityCategory | 'Todas')}
                className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm font-medium text-midnight-900 transition focus:border-royal-500 focus:bg-white"
              >
                <option value="Todas">Todas las categorías</option>
                {ACTIVITY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 md:col-span-3">
              {[
                { id: 'all' as const, label: 'Todas' },
                { id: 'upcoming' as const, label: 'Próximas' },
                { id: 'past' as const, label: 'Anteriores' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeFilter(t.id)}
                  aria-pressed={timeFilter === t.id}
                  className={`min-h-[48px] flex-1 rounded-2xl px-2.5 text-xs font-bold transition ${
                    timeFilter === t.id
                      ? 'bg-midnight-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </search>

      {/* Period Navigation Bar for Month / Week */}
      {view !== 'list' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              aria-label={view === 'month' ? 'Mes anterior' : 'Semana anterior'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-midnight-900 transition hover:bg-royal-50 hover:text-royal-700"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(new Date())}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-midnight-900 transition hover:bg-royal-50"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              aria-label={view === 'month' ? 'Mes siguiente' : 'Semana siguiente'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-midnight-900 transition hover:bg-royal-50 hover:text-royal-700"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <h2 className="font-display text-lg font-extrabold text-midnight-900">
            {view === 'month'
              ? formatMonthYear(cursorDate.getFullYear(), cursorDate.getMonth())
              : `Semana del ${weekDays[0].dayNum} ${weekDays[0].monthShort} al ${weekDays[6].dayNum} ${weekDays[6].monthShort}`}
          </h2>
          <p className="text-xs font-semibold text-slate-500">
            {filteredActivities.length} actividad{filteredActivities.length === 1 ? '' : 'es'}
          </p>
        </div>
      )}

      {/* Calendar Body */}
      {loading ? (
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70" />
      ) : view === 'month' ? (
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-midnight-900 text-center text-xs font-bold uppercase tracking-wider text-gold-200">
            {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((d) => (
              <div key={d} className="py-3">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {monthCells.map((cell) => {
              const items = activitiesByDate.get(cell.dateISO) ?? [];
              const isToday = cell.dateISO === todayISO;
              return (
                <div
                  key={cell.dateISO}
                  className={`min-h-[92px] sm:min-h-[120px] p-1.5 sm:p-2.5 transition ${
                    cell.inMonth ? 'bg-white' : 'bg-slate-50/70 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                        isToday
                          ? 'bg-royal-600 text-white shadow-sm'
                          : cell.inMonth
                          ? 'text-midnight-900'
                          : 'text-slate-400'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {items.length > 0 && (
                      <span className="h-2 w-2 rounded-full bg-gold-500 sm:hidden" aria-hidden="true" />
                    )}
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {items.slice(0, 3).map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => setSelectedActivity(act)}
                        className="block w-full truncate rounded-lg bg-royal-50 px-1.5 py-1 text-left text-[11px] font-semibold text-royal-900 ring-1 ring-royal-200/70 transition hover:bg-royal-600 hover:text-white"
                        title={`${act.title} (${formatTimeShort(act.start_time)})`}
                      >
                        <span className="hidden sm:inline font-bold">
                          {act.start_time.slice(0, 5)}{' '}
                        </span>
                        {act.title}
                      </button>
                    ))}
                    {items.length > 3 && (
                      <p className="px-1 text-[10px] font-bold text-royal-700">
                        +{items.length - 3} más
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : view === 'week' ? (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {weekDays.map((day) => {
            const items = activitiesByDate.get(day.dateISO) ?? [];
            const isToday = day.dateISO === todayISO;
            return (
              <div
                key={day.dateISO}
                className={`flex flex-col rounded-3xl border p-4 shadow-sm ${
                  isToday
                    ? 'border-royal-400 bg-royal-50/40 ring-2 ring-royal-200'
                    : 'border-slate-200/80 bg-white'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {day.dayName}
                  </span>
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold ${
                      isToday ? 'bg-royal-600 text-white' : 'bg-slate-100 text-midnight-900'
                    }`}
                  >
                    {day.dayNum}
                  </span>
                </div>

                <div className="mt-3 flex-1 space-y-2.5">
                  {items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">Sin actividades</p>
                  ) : (
                    items.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => setSelectedActivity(act)}
                        className="w-full rounded-2xl border border-royal-100 bg-white p-3 text-left shadow-sm transition hover:border-royal-400 hover:shadow-md"
                      >
                        <span className="inline-block rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          {act.category}
                        </span>
                        <p className="mt-1.5 text-sm font-bold text-midnight-900 line-clamp-2">
                          {act.title}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-royal-700">
                          {formatTimeShort(act.start_time)}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">{act.location}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="space-y-3">
          {filteredActivities.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
              No se encontraron actividades con los filtros seleccionados.
            </div>
          ) : (
            filteredActivities.map((act) => {
              const badge = formatDateBadge(act.activity_date);
              const upcoming = isUpcomingActivity(act.activity_date);
              return (
                <article
                  key={act.id}
                  className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-soft transition hover:border-royal-300 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl text-white ${
                        upcoming ? 'bg-midnight-900' : 'bg-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase text-gold-300">
                        {badge.monthShort}
                      </span>
                      <span className="font-display text-2xl font-extrabold leading-none">
                        {badge.day}
                      </span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-royal-50 px-2.5 py-0.5 text-xs font-bold text-royal-800">
                          {act.category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            upcoming
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {upcoming ? 'Próxima' : 'Realizada'}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-lg font-extrabold text-midnight-900">
                        {act.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{act.description}</p>
                      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
                          {formatDateLong(act.activity_date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
                          {formatTimeShort(act.start_time)} – {formatTimeShort(act.end_time)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
                          {act.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
                          {act.responsible_name}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedActivity(act)}
                    className="min-h-[48px] shrink-0 rounded-2xl bg-midnight-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-royal-700"
                  >
                    Ver detalle
                  </button>
                </article>
              );
            })
          )}
        </section>
      )}

      <ActivityDetailModal activity={selectedActivity} onClose={() => setSelectedActivity(null)} />
    </div>
  );
};
