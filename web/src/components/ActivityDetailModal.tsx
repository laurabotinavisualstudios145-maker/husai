import React, { useEffect, useId, useRef } from 'react';
import { Calendar, Clock, MapPin, Tag, User, X } from 'lucide-react';
import type { Activity } from '../types';
import { formatDateLong, formatTimeShort, isUpcomingActivity } from '../utils/date';

interface ActivityDetailModalProps {
  activity: Activity | null;
  onClose: () => void;
}

export const ActivityDetailModal: React.FC<ActivityDetailModalProps> = ({ activity, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activity && !dialog.open) {
      dialog.showModal();
    } else if (!activity && dialog.open) {
      dialog.close();
    }
  }, [activity]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onDialogClose = () => {
      dialog.returnValue = '';
      if (activity) onClose();
    };
    dialog.addEventListener('close', onDialogClose);
    return () => dialog.removeEventListener('close', onDialogClose);
  }, [activity, onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  if (!activity) {
    return <dialog ref={dialogRef} className="hidden" />;
  }

  const upcoming = isUpcomingActivity(activity.activity_date);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[min(94vw,620px)] max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 text-midnight-900 shadow-2xl"
    >
      <div className="relative">
        {activity.cover_image_url ? (
          <div className="relative h-56 w-full overflow-hidden">
            <img
              src={activity.cover_image_url}
              alt={activity.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/90 via-midnight-950/35 to-transparent" />
          </div>
        ) : (
          <div className="relative h-40 w-full bg-husai-card-dark">
            <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-gold-400/20 blur-2xl" />
          </div>
        )}

        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label="Cerrar detalle de actividad"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-midnight-950/65 text-white backdrop-blur-md transition hover:bg-midnight-950"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="absolute bottom-4 left-6 right-16 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-3 py-1 text-xs font-bold text-midnight-950 shadow-sm">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            {activity.category}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              upcoming
                ? 'bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-300/40'
                : 'bg-white/15 text-slate-100 ring-1 ring-white/25'
            }`}
          >
            {upcoming ? 'Próxima actividad' : 'Actividad anterior'}
          </span>
        </div>
      </div>

      <div className="p-6 sm:p-7">
        <h1 id={titleId} className="text-2xl font-extrabold text-midnight-900">
          {activity.title}
        </h1>

        <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200/70 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 text-royal-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Fecha</p>
              <p className="text-sm font-semibold text-midnight-900">
                {formatDateLong(activity.activity_date)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-royal-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Horario</p>
              <p className="text-sm font-semibold text-midnight-900">
                {formatTimeShort(activity.start_time)} – {formatTimeShort(activity.end_time)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-royal-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lugar</p>
              <p className="text-sm font-semibold text-midnight-900">{activity.location}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <User className="h-5 w-5 text-royal-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Responsable</p>
              <p className="text-sm font-semibold text-midnight-900">{activity.responsible_name}</p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-royal-700">
            Acerca de esta actividad
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {activity.description || 'Próximamente más detalles con el liderazgo juvenil.'}
          </p>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-xl bg-midnight-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-royal-800"
          >
            Entendido
          </button>
        </div>
      </div>
    </dialog>
  );
};
