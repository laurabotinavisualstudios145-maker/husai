import React from 'react';
import { ClipboardCheck, ExternalLink, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';

interface DataUpdateCardProps {
  compact?: boolean;
}

export const DataUpdateCard: React.FC<DataUpdateCardProps> = ({ compact = false }) => {
  const { settings } = useAppData();
  const { isAdmin } = useAuth();
  const hasUrl = Boolean(settings.data_update_url && settings.data_update_url.trim().length > 0);

  return (
    <section
      aria-label="Actualización de datos"
      className={`relative overflow-hidden rounded-3xl border border-royal-200/70 bg-gradient-to-br from-white via-royal-50/50 to-gold-100/40 shadow-soft ${
        compact ? 'p-6 sm:p-7' : 'p-7 sm:p-10'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-royal-500/10 blur-3xl"
      />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-royal-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-royal-800">
            <ClipboardCheck className="h-4 w-4 text-royal-600" aria-hidden="true" />
            Actualización de datos
          </div>
          <h2 className="mt-3 text-xl font-extrabold text-midnight-900 sm:text-2xl">
            Mantengámonos conectados
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 sm:text-base">
            {settings.data_update_message}
          </p>
        </div>

        <div className="flex flex-col items-stretch sm:items-start md:items-end gap-2 shrink-0">
          {hasUrl ? (
            <a
              href={settings.data_update_url!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-midnight-900 px-6 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-glow transition hover:bg-royal-700 hover:-translate-y-0.5"
            >
              ACTUALIZAR MIS DATOS
              <ExternalLink className="h-4 w-4 text-gold-300" aria-hidden="true" />
            </a>
          ) : (
            <div className="rounded-2xl border border-gold-400/50 bg-white/90 px-4 py-3 text-xs text-slate-700 max-w-xs">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-gold-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-midnight-900">
                    Enlace en preparación por la congregación
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    El formulario oficial aún no ha sido vinculado.
                  </p>
                  {isAdmin && (
                    <Link
                      to="/admin/actualizacion-datos"
                      className="mt-2 inline-flex font-bold text-royal-700 underline hover:text-royal-900"
                    >
                      Configurar enlace ahora →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
