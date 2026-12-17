import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { DataUpdateCard } from '../components/DataUpdateCard';

export const DataUpdatePage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pt-6 sm:px-6 sm:pt-10">
      <DataUpdateCard />

      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-6 w-6 text-royal-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-midnight-900">
              ¿Por qué te pedimos actualizar tus datos?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Mantener nuestra base de datos al día nos permite compartirte invitaciones a
              integraciones, campamentos, grupos de amistad y brindarte un acompañamiento cercano
              cuando lo necesites. Tu información es manejada únicamente por el liderazgo de la
              congregación.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
