import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CalendarDays,
  Clock,
  Edit3,
  ImagePlus,
  MapPin,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { NotifyActivityModal } from '../../components/NotifyActivityModal';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  deleteActivity,
  fetchActivities,
  uploadImageAsset,
  upsertActivity,
} from '../../services/husaiService';
import {
  ACTIVITY_CATEGORIES,
  type Activity,
  type ActivityCategory,
  type ActivityStatus,
} from '../../types';
import { formatDateLong, formatTimeInput, formatTimeShort, toLocalDateISO } from '../../utils/date';

interface AdminActivitiesPageProps {
  fixedCategory?: ActivityCategory;
  initialDate?: string;
}

interface ActivityFormState {
  id?: string;
  title: string;
  description: string;
  activity_date: string;
  start_time: string;
  end_time: string;
  location: string;
  cover_image_url: string;
  category: ActivityCategory;
  responsible_name: string;
  status: ActivityStatus;
  is_featured: boolean;
}

export const AdminActivitiesPage: React.FC<AdminActivitiesPageProps> = ({
  fixedCategory,
  initialDate,
}) => {
  const { refreshPublicData } = useAppData();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ActivityStatus | 'todas'>('todas');

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Activity | null>(null);
  const [notifyTarget, setNotifyTarget] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState(false);

  const emptyForm = (): ActivityFormState => ({
    title: '',
    description: '',
    activity_date: initialDate || toLocalDateISO(),
    start_time: '18:00',
    end_time: '20:00',
    location: '',
    cover_image_url: '',
    category: fixedCategory || 'Cultos juveniles',
    responsible_name: user?.full_name || '',
    status: 'publicada',
    is_featured: false,
  });

  const [form, setForm] = useState<ActivityFormState>(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchActivities(false);
      setActivities(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visibleActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (fixedCategory && a.category !== fixedCategory) return false;
      if (statusFilter !== 'todas' && a.status !== statusFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.location} ${a.responsible_name} ${a.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, fixedCategory, statusFilter, search]);

  const openCreate = () => {
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (act: Activity) => {
    setForm({
      id: act.id,
      title: act.title,
      description: act.description,
      activity_date: act.activity_date,
      start_time: formatTimeInput(act.start_time),
      end_time: formatTimeInput(act.end_time),
      location: act.location,
      cover_image_url: act.cover_image_url || '',
      category: act.category,
      responsible_name: act.responsible_name,
      status: act.status,
      is_featured: act.is_featured,
    });
    setShowForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageAsset('activities', file);
      setForm((prev) => ({ ...prev, cover_image_url: url }));
      showToast('Imagen cargada correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al subir imagen.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.end_time < form.start_time) {
      showToast('La hora de finalización debe ser igual o posterior a la hora de inicio.', 'error');
      return;
    }
    setSaving(true);
    try {
      await upsertActivity({
        id: form.id,
        title: form.title.trim(),
        description: form.description.trim(),
        activity_date: form.activity_date,
        start_time: form.start_time,
        end_time: form.end_time,
        location: form.location.trim(),
        cover_image_url: form.cover_image_url.trim() || null,
        category: fixedCategory || form.category,
        responsible_name: form.responsible_name.trim(),
        status: form.status,
        is_featured: form.is_featured,
        created_by: user?.id ?? null,
      });
      await Promise.all([load(), refreshPublicData()]);
      showToast(form.id ? 'Actividad actualizada correctamente.' : 'Actividad creada correctamente.');
      setShowForm(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar la actividad.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteActivity(deleteTarget.id);
      await Promise.all([load(), refreshPublicData()]);
      showToast('Actividad eliminada.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo eliminar.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const heading = fixedCategory === 'Integraciones' ? 'Gestión de Integraciones' : 'Gestión de Actividades';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
            Calendario y Eventos
          </span>
          <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">{heading}</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-royal-600 px-5 py-2.5 text-sm font-bold text-white shadow-glow transition hover:bg-royal-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {fixedCategory === 'Integraciones' ? 'Nueva integración' : 'Nueva actividad'}
        </button>
      </div>

      {/* Create / Edit Form Panel */}
      {showForm && (
        <section className="rounded-3xl border-2 border-royal-300 bg-white p-6 shadow-soft animate-fade-up">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-extrabold text-midnight-900">
              {form.id ? 'Editar actividad' : fixedCategory === 'Integraciones' ? 'Crear integración juvenil' : 'Crear nueva actividad'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Cerrar formulario"
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-midnight-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="husai-field sm:col-span-2">
              <label htmlFor="act-title" className="block text-sm font-bold text-midnight-900">
                Nombre de la actividad *
              </label>
              <input
                id="act-title"
                type="text"
                required
                minLength={3}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ej. Noche de Adoración Juvenil"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field sm:col-span-2">
              <label htmlFor="act-desc" className="block text-sm font-bold text-midnight-900">
                Descripción
              </label>
              <textarea
                id="act-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Detalles de la actividad, qué traer, a quién va dirigida..."
                className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="act-date" className="block text-sm font-bold text-midnight-900">
                Fecha *
              </label>
              <input
                id="act-date"
                type="date"
                required
                value={form.activity_date}
                onChange={(e) => setForm({ ...form, activity_date: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="husai-field">
                <label htmlFor="act-start" className="block text-sm font-bold text-midnight-900">
                  Hora inicio *
                </label>
                <input
                  id="act-start"
                  type="time"
                  required
                  value={form.start_time}
                  onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm focus:border-royal-500 focus:bg-white"
                />
              </div>
              <div className="husai-field">
                <label htmlFor="act-end" className="block text-sm font-bold text-midnight-900">
                  Hora fin *
                </label>
                <input
                  id="act-end"
                  type="time"
                  required
                  value={form.end_time}
                  onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm focus:border-royal-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="husai-field">
              <label htmlFor="act-location" className="block text-sm font-bold text-midnight-900">
                Lugar *
              </label>
              <input
                id="act-location"
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Ej. Auditorio Principal"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="act-responsible" className="block text-sm font-bold text-midnight-900">
                Responsable *
              </label>
              <input
                id="act-responsible"
                type="text"
                required
                value={form.responsible_name}
                onChange={(e) => setForm({ ...form, responsible_name: e.target.value })}
                placeholder="Ej. Líder Daniel Morales"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            {!fixedCategory && (
              <div className="husai-field">
                <label htmlFor="act-category" className="block text-sm font-bold text-midnight-900">
                  Categoría *
                </label>
                <select
                  id="act-category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as ActivityCategory })}
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
                >
                  {ACTIVITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="husai-field">
              <label htmlFor="act-status" className="block text-sm font-bold text-midnight-900">
                Estado de publicación *
              </label>
              <select
                id="act-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ActivityStatus })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              >
                <option value="publicada">Publicada (visible para jóvenes)</option>
                <option value="borrador">Borrador (solo administradores)</option>
                <option value="archivada">Archivada</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-midnight-900">
                Imagen de portada (opcional)
              </label>
              <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-royal-400 bg-royal-50 px-4 py-2 text-sm font-bold text-royal-800 hover:bg-royal-100">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  {uploading ? 'Subiendo...' : 'Subir imagen'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="visually-hidden"
                  />
                </label>
                <input
                  type="url"
                  value={form.cover_image_url}
                  onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
                  placeholder="O pega una URL de imagen (https://...)"
                  aria-label="URL de imagen de portada"
                  className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
                />
              </div>
              {form.cover_image_url && (
                <div className="mt-3 relative w-48 overflow-hidden rounded-2xl border border-slate-200">
                  <img
                    src={form.cover_image_url}
                    alt="Vista previa"
                    className="h-28 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, cover_image_url: '' })}
                    className="absolute right-2 top-2 rounded-full bg-midnight-950/75 p-1 text-white"
                    aria-label="Quitar imagen"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="sm:col-span-2 flex items-center gap-3">
              <input
                id="act-featured"
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                className="h-5 w-5 rounded accent-royal-600"
              />
              <label htmlFor="act-featured" className="text-sm font-semibold text-midnight-900">
                Destacar en la página de inicio como próxima actividad principal
              </label>
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[48px] rounded-2xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="min-h-[48px] rounded-2xl bg-midnight-900 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-royal-700 disabled:opacity-60"
              >
                {saving ? 'Guardando...' : form.id ? 'Guardar cambios' : 'Crear actividad'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar actividad..."
            aria-label="Buscar actividad"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ActivityStatus | 'todas')}
          aria-label="Filtrar por estado"
          className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold"
        >
          <option value="todas">Todos los estados</option>
          <option value="publicada">Publicadas</option>
          <option value="borrador">Borradores</option>
          <option value="archivada">Archivadas</option>
        </select>
      </div>

      {/* Activities List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-3xl bg-slate-200/70" />
          ))}
        </div>
      ) : visibleActivities.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No hay registros que coincidan con tu búsqueda.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleActivities.map((act) => (
            <article
              key={act.id}
              className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4 min-w-0">
                {act.cover_image_url ? (
                  <img
                    src={act.cover_image_url}
                    alt={act.title}
                    className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-royal-100 text-royal-700">
                    <CalendarDays className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-royal-50 px-2.5 py-0.5 text-xs font-bold text-royal-800">
                      {act.category}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        act.status === 'publicada'
                          ? 'bg-emerald-50 text-emerald-700'
                          : act.status === 'borrador'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {act.status}
                    </span>
                    {act.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                        <Star className="h-3 w-3 fill-gold-500 text-gold-600" aria-hidden="true" />
                        Destacada
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-base font-extrabold text-midnight-900">{act.title}</h3>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>{formatDateLong(act.activity_date)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatTimeShort(act.start_time)} – {formatTimeShort(act.end_time)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {act.location}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {act.status === 'publicada' && (
                  <button
                    type="button"
                    onClick={() => setNotifyTarget(act)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-royal-200 bg-royal-50 px-3.5 py-2 text-xs font-bold text-royal-800 transition hover:bg-royal-100"
                  >
                    <BellRing className="h-4 w-4" aria-hidden="true" />
                    Notificar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(act)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-midnight-900 transition hover:bg-royal-50 hover:text-royal-800"
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(act)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar esta actividad?"
        description={`Se eliminará permanentemente "${deleteTarget?.title || ''}" del calendario juvenil.`}
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <NotifyActivityModal activity={notifyTarget} onClose={() => setNotifyTarget(null)} />
    </div>
  );
};
