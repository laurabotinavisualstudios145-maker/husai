import React, { useEffect, useState } from 'react';
import { ImagePlus, Save, X } from 'lucide-react';
import { BrandMark } from '../../components/BrandMark';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { updateSettings, uploadImageAsset } from '../../services/husaiService';

export const AdminSettingsPage: React.FC = () => {
  const { settings, refreshPublicData } = useAppData();
  const { showToast } = useToast();

  const [platformName, setPlatformName] = useState(settings.platform_name);
  const [subtitle, setSubtitle] = useState(settings.platform_subtitle);
  const [logoUrl, setLogoUrl] = useState(settings.logo_url || '');
  const [welcomeTitle, setWelcomeTitle] = useState(settings.welcome_title);
  const [welcomeMessage, setWelcomeMessage] = useState(settings.welcome_message);
  const [emergencyNote, setEmergencyNote] = useState(settings.emergency_note);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPlatformName(settings.platform_name);
    setSubtitle(settings.platform_subtitle);
    setLogoUrl(settings.logo_url || '');
    setWelcomeTitle(settings.welcome_title);
    setWelcomeMessage(settings.welcome_message);
    setEmergencyNote(settings.emergency_note);
  }, [settings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageAsset('branding', file);
      setLogoUrl(url);
      showToast('Logo cargado correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al subir logo.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings({
        platform_name: platformName.trim() || 'HUSAI',
        platform_subtitle: subtitle.trim() || 'Asistente Digital Juvenil',
        logo_url: logoUrl.trim() || null,
        welcome_title: welcomeTitle.trim(),
        welcome_message: welcomeMessage.trim(),
        emergency_note: emergencyNote.trim(),
      });
      await refreshPublicData();
      showToast('Configuración general guardada.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo guardar.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
          Identidad y Textos
        </span>
        <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">
          Configuración General
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft space-y-5"
      >
        <div className="rounded-2xl bg-midnight-950 p-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Vista previa del encabezado
          </p>
          <BrandMark name={platformName || 'HUSAI'} subtitle={subtitle} logoUrl={logoUrl || null} dark />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="husai-field">
            <label htmlFor="cfg-name" className="block text-sm font-bold text-midnight-900">
              Nombre de la plataforma *
            </label>
            <input
              id="cfg-name"
              type="text"
              required
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
            />
          </div>

          <div className="husai-field">
            <label htmlFor="cfg-sub" className="block text-sm font-bold text-midnight-900">
              Subtítulo
            </label>
            <input
              id="cfg-sub"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-midnight-900">Logo configurable</label>
          <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-royal-400 bg-royal-50 px-4 py-2 text-sm font-bold text-royal-800 hover:bg-royal-100">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              {uploading ? 'Subiendo...' : 'Subir logo'}
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="visually-hidden"
              />
            </label>
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="O pega URL del logo (https://...)"
              aria-label="URL del logo"
              className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
            />
            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl('')}
                className="inline-flex min-h-[48px] items-center gap-1 rounded-2xl border border-slate-300 px-3 text-xs font-bold text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
                Quitar
              </button>
            )}
          </div>
        </div>

        <div className="husai-field">
          <label htmlFor="cfg-wtitle" className="block text-sm font-bold text-midnight-900">
            Título de bienvenida (Inicio) *
          </label>
          <input
            id="cfg-wtitle"
            type="text"
            required
            value={welcomeTitle}
            onChange={(e) => setWelcomeTitle(e.target.value)}
            className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
          />
        </div>

        <div className="husai-field">
          <label htmlFor="cfg-wmsg" className="block text-sm font-bold text-midnight-900">
            Mensaje de bienvenida *
          </label>
          <textarea
            id="cfg-wmsg"
            rows={2}
            required
            value={welcomeMessage}
            onChange={(e) => setWelcomeMessage(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-sm focus:border-royal-500 focus:bg-white"
          />
        </div>

        <div className="husai-field">
          <label htmlFor="cfg-emergency" className="block text-sm font-bold text-midnight-900">
            Nota de servicios oficiales de emergencia (Módulo 911) *
          </label>
          <textarea
            id="cfg-emergency"
            rows={2}
            required
            value={emergencyNote}
            onChange={(e) => setEmergencyNote(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-sm focus:border-royal-500 focus:bg-white"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-royal-600 px-6 py-2.5 text-sm font-bold text-white shadow-glow hover:bg-royal-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Guardando...' : 'Guardar configuración'}
          </button>
        </div>
      </form>
    </div>
  );
};
