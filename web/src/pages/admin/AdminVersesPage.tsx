import React, { useEffect, useState } from 'react';
import { BookOpen, Edit3, Eye, EyeOff, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import {
  deleteBibleVerse,
  fetchBibleVerses,
  uploadImageAsset,
  upsertBibleVerse,
} from '../../services/husaiService';
import {
  VERSE_GRADIENT_PRESETS,
  type BibleVerse,
  type VerseGradientPreset,
} from '../../types';

interface VerseFormState {
  id?: string;
  verse_text: string;
  reference: string;
  image_url: string;
  gradient_preset: VerseGradientPreset;
  is_active: boolean;
  display_order: number;
}

const emptyVerse = (nextOrder: number): VerseFormState => ({
  verse_text: '',
  reference: '',
  image_url: '',
  gradient_preset: 'midnight-purple',
  is_active: true,
  display_order: nextOrder,
});

export const AdminVersesPage: React.FC = () => {
  const { refreshPublicData } = useAppData();
  const { showToast } = useToast();

  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<VerseFormState>(() => emptyVerse(1));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BibleVerse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setVerses(await fetchBibleVerses(false));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm(emptyVerse(verses.length + 1));
    setShowForm(true);
  };

  const openEdit = (v: BibleVerse) => {
    setForm({
      id: v.id,
      verse_text: v.verse_text,
      reference: v.reference,
      image_url: v.image_url || '',
      gradient_preset: v.gradient_preset,
      is_active: v.is_active,
      display_order: v.display_order,
    });
    setShowForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageAsset('verses', file);
      setForm((prev) => ({ ...prev, image_url: url }));
      showToast('Imagen de fondo subida.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al subir imagen.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertBibleVerse({
        id: form.id,
        verse_text: form.verse_text.trim(),
        reference: form.reference.trim(),
        image_url: form.image_url.trim() || null,
        gradient_preset: form.gradient_preset,
        is_active: form.is_active,
        display_order: Number(form.display_order) || 0,
      });
      await Promise.all([load(), refreshPublicData()]);
      showToast(form.id ? 'Versículo actualizado.' : 'Versículo agregado al slider.');
      setShowForm(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar versículo.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (v: BibleVerse) => {
    try {
      await upsertBibleVerse({ ...v, is_active: !v.is_active });
      await Promise.all([load(), refreshPublicData()]);
      showToast(v.is_active ? 'Versículo ocultado del slider.' : 'Versículo activado en el slider.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBibleVerse(deleteTarget.id);
      await Promise.all([load(), refreshPublicData()]);
      showToast('Versículo eliminado.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const activeGradient =
    VERSE_GRADIENT_PRESETS.find((g) => g.value === form.gradient_preset)?.className ||
    'gradient-midnight-purple';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
            Slider de Inicio
          </span>
          <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">
            Versículos Bíblicos
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-royal-600 px-5 py-2.5 text-sm font-bold text-white shadow-glow hover:bg-royal-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo versículo
        </button>
      </div>

      {showForm && (
        <section className="rounded-3xl border-2 border-royal-300 bg-white p-6 shadow-soft space-y-5 animate-fade-up">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-extrabold text-midnight-900">
              {form.id ? 'Editar versículo' : 'Agregar diapositiva bíblica'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Cerrar formulario"
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Live Slide Preview */}
          <div
            className={`relative overflow-hidden rounded-2xl px-6 py-8 text-center text-white ${
              form.image_url ? 'bg-midnight-950' : activeGradient
            }`}
          >
            {form.image_url && (
              <img
                src={form.image_url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-br from-midnight-950/75 via-royal-900/55 to-midnight-950/80" />
            <div className="relative z-10 max-w-xl mx-auto">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gold-300">
                Vista previa en el slider
              </span>
              <p className="mt-2 font-display text-lg font-semibold leading-snug">
                “{form.verse_text || 'Escribe aquí el texto del versículo bíblico...'}”
              </p>
              <p className="mt-2 text-xs font-bold text-gold-300">
                — {form.reference || 'Referencia bíblica'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="husai-field sm:col-span-2">
              <label htmlFor="v-text" className="block text-sm font-bold text-midnight-900">
                Texto del versículo *
              </label>
              <textarea
                id="v-text"
                rows={3}
                required
                minLength={5}
                value={form.verse_text}
                onChange={(e) => setForm({ ...form, verse_text: e.target.value })}
                className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="v-ref" className="block text-sm font-bold text-midnight-900">
                Referencia bíblica *
              </label>
              <input
                id="v-ref"
                type="text"
                required
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
                placeholder="Ej. Filipenses 4:13"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="v-order" className="block text-sm font-bold text-midnight-900">
                Orden en el slider
              </label>
              <input
                id="v-order"
                type="number"
                min={0}
                value={form.display_order}
                onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <span className="block text-sm font-bold text-midnight-900">
                Fondo degradado (si no subes imagen)
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {VERSE_GRADIENT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setForm({ ...form, gradient_preset: preset.value })}
                    className={`rounded-2xl p-3 text-left text-xs font-bold text-white transition ${preset.className} ${
                      form.gradient_preset === preset.value
                        ? 'ring-4 ring-gold-400 scale-[1.02]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-midnight-900">
                Imagen de fondo personalizada (opcional)
              </label>
              <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-royal-400 bg-royal-50 px-4 py-2 text-sm font-bold text-royal-800 hover:bg-royal-100">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  {uploading ? 'Subiendo...' : 'Subir fondo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="visually-hidden"
                  />
                </label>
                <input
                  type="url"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="O pega URL de imagen (https://...)"
                  aria-label="URL de imagen de fondo"
                  className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
                />
                {form.image_url && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, image_url: '' })}
                    className="min-h-[48px] rounded-2xl border border-slate-300 px-3 text-xs font-bold text-slate-600"
                  >
                    Usar degradado
                  </button>
                )}
              </div>
            </div>

            <div className="sm:col-span-2 flex items-center gap-3">
              <input
                id="v-active"
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="h-5 w-5 accent-royal-600"
              />
              <label htmlFor="v-active" className="text-sm font-semibold text-midnight-900">
                Activo (mostrar en el slider de la página de inicio)
              </label>
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[48px] rounded-2xl border border-slate-300 px-5 text-sm font-bold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="min-h-[48px] rounded-2xl bg-midnight-900 px-6 text-sm font-bold text-white hover:bg-royal-700 disabled:opacity-60"
              >
                {saving ? 'Guardando...' : 'Guardar versículo'}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-3xl bg-slate-200/70" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {verses.map((v) => {
            const presetClass =
              VERSE_GRADIENT_PRESETS.find((g) => g.value === v.gradient_preset)?.className ||
              'gradient-midnight-purple';
            return (
              <article
                key={v.id}
                className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-2xl ${presetClass} flex items-center justify-center text-gold-300`}
                  >
                    {v.image_url ? (
                      <img src={v.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <BookOpen className="h-6 w-6" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                        Orden #{v.display_order}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          v.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {v.is_active ? 'Visible en slider' : 'Desactivado'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-midnight-900 line-clamp-2">
                      “{v.verse_text}”
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-royal-700">— {v.reference}</p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleActive(v)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-midnight-900 hover:bg-royal-50"
                  >
                    {v.is_active ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Desactivar
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Activar
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(v)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-midnight-900 hover:bg-royal-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(v)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Eliminar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar este versículo?"
        description={`Se eliminará "${deleteTarget?.reference || ''}" del slider de inicio.`}
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
