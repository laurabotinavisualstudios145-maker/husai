import React from 'react';
import { ExternalLink, Info, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';

export const RegisterLinkPage: React.FC = () => {
  const { settings } = useAppData();
  const { isAdmin } = useAuth();
  const hasUrl = Boolean(
    settings.registration_form_url && settings.registration_form_url.trim().length > 0
  );

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6 sm:pt-12">
      <section className="relative overflow-hidden rounded-3xl border border-royal-200/80 bg-white p-7 text-center shadow-soft sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-royal-600 to-midnight-900 text-gold-300 shadow-glow">
          <UserPlus className="h-8 w-8" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-midnight-900 sm:text-3xl">
          Registro Juvenil – {settings.platform_name}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Completa el formulario de registro oficial de nuestra congregación para conectarte con el
          ministerio juvenil, recibir invitaciones a integraciones y mantenernos en contacto.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3">
          {hasUrl ? (
            <a
              href={settings.registration_form_url!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-royal-600 to-midnight-900 px-8 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-glow transition hover:brightness-110"
            >
              IR AL FORMULARIO DE REGISTRO
              <ExternalLink className="h-4 w-4 text-gold-300" aria-hidden="true" />
            </a>
          ) : (
            <div className="max-w-md rounded-2xl border border-gold-400/60 bg-gold-100/35 p-5 text-left text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-gold-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold text-midnight-900">
                    Enlace de Google Form aún no asignado
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    El administrador de la congregación aún no ha configurado el enlace del
                    formulario de registro.
                  </p>
                  <Link
                    to={isAdmin ? '/admin/actualizacion-datos' : '/admin/ingresar'}
                    className="mt-3 inline-flex text-xs font-extrabold text-royal-700 underline hover:text-royal-900"
                  >
                    {isAdmin
                      ? 'Asignar enlace de Google Form ahora →'
                      : '¿Eres administrador? Configúralo en el panel →'}
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
