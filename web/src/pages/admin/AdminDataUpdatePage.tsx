import React, { useEffect, useState } from 'react';
import { ExternalLink, Link2, Save, Trash2, UserPlus } from 'lucide-react';
import { DataUpdateCard } from '../../components/DataUpdateCard';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { updateSettings } from '../../services/husaiService';

export const AdminDataUpdatePage: React.FC = () => {
  const { settings, refreshPublicData } = useAppData();
  const { showToast } = useToast();

  const [registerUrl, setRegisterUrl] = useState(settings.registration_form_url || '');
  const [url, setUrl] = useState(settings.data_update_url || '');
  const [message, setMessage] = useState(settings.data_update_message);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setRegisterUrl(settings.registration_form_url || '');
    setUrl(settings.data_update_url || '');
    setMessage(settings.data_update_message);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRegister = registerUrl.trim();
    const cleanUrl = url.trim();

    if (cleanRegister && !/^https?:\/\/.+/i.test(cleanRegister)) {
      showToast('El enlace de Google Form para Registrarme debe comenzar con https://', 'error');
      return;
    }
    if (cleanUrl && !/^https?:\/\/.+/i.test(cleanUrl)) {
      showToast('El enlace de actualización de datos debe comenzar con https://', 'error');
      return;
    }

    setSaving(true);
    try {
      await updateSettings({
        registration_form_url: cleanRegister || null,
        data_update_url: cleanUrl || null,
        data_update_message: message.trim(),
      });
      await refreshPublicData();
      showToast('Enlaces de formularios guardados correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
          Formularios Externos de la Congregación
        </span>
        <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">
          Registro y Actualización de Datos
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Asigna aquí tus enlaces de <strong>Google Forms</strong> tanto para el botón{' '}
          <strong>Registrarme</strong> del menú principal como para la sección de{' '}
          <strong>Actualización de datos</strong>.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft space-y-6"
      >
        {/* Google Form for Registrarme */}
        <div className="husai-field rounded-2xl border border-gold-300/70 bg-gold-100/20 p-5">
          <label
            htmlFor="reg-url"
            className="flex items-center gap-2 text-sm font-extrabold text-midnight-900"
          >
            <UserPlus className="h-4 w-4 text-royal-600" aria-hidden="true" />
            Enlace de Google Form para el botón “Registrarme”
          </label>
          <p id="reg-url-hint" className="mt-1 text-xs text-slate-600">
            Cuando un joven haga clic en <strong>Registrarme</strong> en la barra superior o menú
            móvil, se abrirá directamente este enlace.
          </p>
          <div className="relative mt-2.5 flex gap-2">
            <div className="relative flex-1">
              <Link2
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="reg-url"
                type="url"
                aria-describedby="reg-url-hint"
                value={registerUrl}
                onChange={(e) => setRegisterUrl(e.target.value)}
                placeholder="https://docs.google.com/forms/d/e/..."
                className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-white pl-10 pr-4 text-sm focus:border-royal-500"
              />
            </div>
            {registerUrl && (
              <button
                type="button"
                onClick={() => setRegisterUrl('')}
                title="Quitar enlace de registro"
                aria-label="Quitar enlace de registro"
                className="flex min-h-[48px] items-center justify-center rounded-2xl border border-slate-300 bg-white px-3.5 text-slate-600 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          {registerUrl && /^https?:\/\//i.test(registerUrl) && (
            <a
              href={registerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-royal-700 hover:underline"
            >
              Probar formulario de registro
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* Google Form for Actualización de datos */}
        <div className="husai-field">
          <label htmlFor="du-url" className="block text-sm font-bold text-midnight-900">
            Enlace externo para “Actualizar mis datos”
          </label>
          <p id="du-url-hint" className="mt-0.5 text-xs text-slate-500">
            Deja este campo vacío si aún no deseas habilitar el botón de actualización de datos.
          </p>
          <div className="relative mt-1.5 flex gap-2">
            <div className="relative flex-1">
              <Link2
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="du-url"
                type="url"
                aria-describedby="du-url-hint"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://docs.google.com/forms/d/e/..."
                className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>
            {url && (
              <button
                type="button"
                onClick={() => setUrl('')}
                title="Quitar enlace"
                aria-label="Quitar enlace"
                className="flex min-h-[48px] items-center justify-center rounded-2xl border border-slate-300 px-3.5 text-slate-600 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="husai-field">
          <label htmlFor="du-msg" className="block text-sm font-bold text-midnight-900">
            Mensaje de invitación (Actualización de datos) *
          </label>
          <textarea
            id="du-msg"
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-sm focus:border-royal-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {url && /^https?:\/\//i.test(url) ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-royal-700 hover:underline"
            >
              Probar enlace de actualización
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-xs text-slate-500">
              Sin enlace de actualización configurado actualmente.
            </span>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-royal-600 px-6 py-2.5 text-sm font-bold text-white shadow-glow hover:bg-royal-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Guardando...' : 'Guardar enlaces'}
          </button>
        </div>
      </form>

      <div>
        <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-slate-500">
          Vista previa de actualización de datos
        </h2>
        <DataUpdateCard compact />
      </div>
    </div>
  );
};
