import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchActivities } from '../../services/husaiService';
import type { Activity } from '../../types';
import { formatMonthYear, formatTimeShort, getMonthGridDays, toLocalDateISO } from '../../utils/date';

export const AdminCalendarPage: React.FC = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [cursor, setCursor] = useState(() => new Date());

  useEffect(() => {
    fetchActivities(false).then(setActivities);
  }, []);

  const cells = useMemo(
    () => getMonthGridDays(cursor.getFullYear(), cursor.getMonth()),
    [cursor]
  );

  const byDate = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const act of activities) {
      const list = map.get(act.activity_date) ?? [];
      list.push(act);
      map.set(act.activity_date, list);
    }
    return map;
  }, [activities]);

  const todayISO = toLocalDateISO();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
            Planeación mensual
          </span>
          <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">
            Calendario Administrativo
          </h1>
        </div>
        <Link
          to="/admin/actividades"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-royal-600 px-5 py-2.5 text-sm font-bold text-white shadow-glow hover:bg-royal-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Crear / editar actividades
        </Link>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
            aria-label="Mes anterior"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 hover:bg-royal-50"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date())}
            className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-bold hover:bg-royal-50"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
            aria-label="Mes siguiente"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 hover:bg-royal-50"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <h2 className="font-display text-lg font-extrabold text-midnight-900">
          {formatMonthYear(cursor.getFullYear(), cursor.getMonth())}
        </h2>
        <span className="text-xs font-semibold text-slate-500">
          Incluye borradores y publicadas
        </span>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
        <div className="grid grid-cols-7 bg-midnight-900 text-center text-xs font-bold uppercase text-gold-200">
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((d) => (
            <div key={d} className="py-3">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {cells.map((cell) => {
            const list = byDate.get(cell.dateISO) ?? [];
            const isToday = cell.dateISO === todayISO;
            return (
              <div
                key={cell.dateISO}
                className={`min-h-[108px] p-2 ${cell.inMonth ? 'bg-white' : 'bg-slate-50/70 text-slate-400'}`}
              >
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    isToday ? 'bg-royal-600 text-white' : ''
                  }`}
                >
                  {cell.dayNum}
                </span>
                <div className="mt-1 space-y-1">
                  {list.map((act) => (
                    <Link
                      key={act.id}
                      to="/admin/actividades"
                      className={`block truncate rounded-lg px-1.5 py-1 text-[11px] font-semibold ${
                        act.status === 'publicada'
                          ? 'bg-royal-50 text-royal-900 ring-1 ring-royal-200'
                          : 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
                      }`}
                      title={`${act.title} (${act.status}) · ${formatTimeShort(act.start_time)}`}
                    >
                      {act.status !== 'publicada' ? '• ' : ''}
                      {act.title}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
