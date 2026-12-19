import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  HeartHandshake,
  ImagePlus,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import {
  deleteContact911,
  fetchContacts911,
  uploadImageAsset,
  upsertContact911,
} from '../../services/husaiService';
import type { ContactGender, ContactStatus, SupportContact911 } from '../../types';
import { getContactFullName, getInitials } from '../../utils/communication';

interface ContactFormState {
  id?: string;
  first_name: string;
  last_name: string;
  role_title: string;
  category: string;
  short_description: string;
  welcome_message: string;
  phone: string;
  whatsapp_url: string;
  gender: ContactGender;
  photo_url: string;
  priority: number;
  status: ContactStatus;
  is_available: boolean;
  allow_whatsapp: boolean;
  allow_call: boolean;
  allow_sms: boolean;
  voluntary_consent_verified: boolean;
}

const emptyContactForm = (): ContactFormState => ({
  first_name: '',
  last_name: '',
  role_title: '',
  category: 'Acompañamiento Cercano',
  short_description: '',
  welcome_message:
    'Estoy aquí para escucharte y acompañarte con respeto, cercanía y confidencialidad.',
  phone: '',
  whatsapp_url: '',
  gender: 'hombre',
  photo_url: '',
  priority: 10,
  status: 'activo',
  is_available: true,
  allow_whatsapp: true,
  allow_call: true,
  allow_sms: true,
  voluntary_consent_verified: false,
});

export const AdminContacts911Page: React.FC = () => {
  const { showToast } = useToast();
  const [contacts, setContacts] = useState<SupportContact911[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ContactFormState>(emptyContactForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SupportContact911 | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await fetchContacts911(false);
      setContacts(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setFormError(null);
    setForm(emptyContactForm());
    setShowForm(true);
  };

  const openEdit = (c: SupportContact911) => {
    setFormError(null);
    setForm({
      id: c.id,
      first_name: c.first_name,
      last_name: c.last_name,
      role_title: c.role_title,
      category: c.category,
      short_description: c.short_description,
      welcome_message: c.welcome_message,
      phone: c.phone,
      whatsapp_url: c.whatsapp_url || '',
      gender: c.gender,
      photo_url: c.photo_url || '',
      priority: c.priority,
      status: c.status,
      is_available: c.is_available,
      allow_whatsapp: c.allow_whatsapp,
      allow_call: c.allow_call,
      allow_sms: c.allow_sms,
      voluntary_consent_verified: c.voluntary_consent_verified,
    });
    setShowForm(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageAsset('contacts', file);
      setForm((prev) => ({ ...prev, photo_url: url }));
      showToast('Fotografía cargada correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al subir fotografía.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.first_name.trim() || !form.last_name.trim()) {
      const msg = 'Por favor ingresa nombres y apellidos del contacto.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.role_title.trim()) {
      const msg = 'Por favor ingresa el cargo o función en la congregación.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.phone.trim()) {
      const msg = 'Por favor ingresa el número de teléfono.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.welcome_message.trim()) {
      const msg = 'Por favor ingresa el mensaje de bienvenida.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.voluntary_consent_verified) {
      const msg =
        'Debes marcar la casilla confirmando que esta persona aceptó voluntariamente formar parte del equipo 911.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.allow_whatsapp && !form.allow_call && !form.allow_sms) {
      const msg = 'Habilita al menos un canal de comunicación (WhatsApp, Llamada o SMS).';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }

    let normalizedWhatsapp = form.whatsapp_url.trim();
    if (normalizedWhatsapp && !/^https?:\/\//i.test(normalizedWhatsapp)) {
      normalizedWhatsapp = `https://${normalizedWhatsapp}`;
    }

    setSaving(true);
    try {
      await upsertContact911({
        id: form.id,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        role_title: form.role_title.trim(),
        category: form.category.trim() || 'Liderazgo Juvenil',
        short_description: form.short_description.trim(),
        welcome_message: form.welcome_message.trim(),
        phone: form.phone.trim(),
        whatsapp_url: normalizedWhatsapp || null,
        gender: form.gender,
        photo_url: form.photo_url.trim() || null,
        priority: Number(form.priority) || 10,
        status: form.status,
        is_available: form.status === 'activo' ? form.is_available : false,
        allow_whatsapp: form.allow_whatsapp,
        allow_call: form.allow_call,
        allow_sms: form.allow_sms,
        voluntary_consent_verified: form.voluntary_consent_verified,
      });
      await load();
      showToast(form.id ? 'Contacto 911 actualizado.' : 'Contacto 911 registrado.');
      setShowForm(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar el contacto.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const quickToggleAvailability = async (contact: SupportContact911) => {
    try {
      const nextAvailable = !contact.is_available;
      await upsertContact911({
        ...contact,
        status: nextAvailable ? 'activo' : 'no_disponible',
        is_available: nextAvailable,
      });
      await load();
      showToast(
        nextAvailable
          ? `${contact.first_name} ahora está disponible para asignación aleatoria.`
          : `${contact.first_name} marcado como no disponible.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar el estado.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteContact911(deleteTarget.id);
      await load();
      showToast('Contacto eliminado del equipo 911.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
            Módulo 911 – Estamos Contigo
          </span>
          <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">
            Gestión de Contactos 911
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Solo los contactos con estado <strong>Activo</strong> y <strong>Disponible</strong>{' '}
            participan en la asignación aleatoria.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-royal-600 px-5 py-2.5 text-sm font-bold text-white shadow-glow transition hover:bg-royal-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo contacto 911
        </button>
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <section className="rounded-3xl border-2 border-royal-300 bg-white p-6 shadow-soft animate-fade-up">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-extrabold text-midnight-900">
              {form.id ? 'Editar contacto de acompañamiento' : 'Registrar nuevo contacto 911'}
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

          <form noValidate onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {formError && (
              <div
                role="alert"
                className="sm:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
              >
                {formError}
              </div>
            )}
            <div className="husai-field">
              <label htmlFor="c911-fname" className="block text-sm font-bold text-midnight-900">
                Nombres *
              </label>
              <input
                id="c911-fname"
                type="text"
                required
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="c911-lname" className="block text-sm font-bold text-midnight-900">
                Apellidos *
              </label>
              <input
                id="c911-lname"
                type="text"
                required
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="c911-role" className="block text-sm font-bold text-midnight-900">
                Cargo o función en la congregación *
              </label>
              <input
                id="c911-role"
                type="text"
                required
                value={form.role_title}
                onChange={(e) => setForm({ ...form, role_title: e.target.value })}
                placeholder="Ej. Consejera Juvenil / Pastor de Jóvenes"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="c911-category" className="block text-sm font-bold text-midnight-900">
                Categoría *
              </label>
              <input
                id="c911-category"
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Ej. Consejería Pastoral, Mentoría y Oración..."
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="c911-phone" className="block text-sm font-bold text-midnight-900">
                Teléfono (con indicativo de país) *
              </label>
              <input
                id="c911-phone"
                type="tel"
                required
                inputMode="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+573001234567"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="c911-wa" className="block text-sm font-bold text-midnight-900">
                Enlace de WhatsApp (opcional)
              </label>
              <input
                id="c911-wa"
                type="text"
                value={form.whatsapp_url}
                onChange={(e) => setForm({ ...form, whatsapp_url: e.target.value })}
                placeholder="Se genera automáticamente desde el teléfono si se deja vacío"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="c911-gender" className="block text-sm font-bold text-midnight-900">
                Género (para asignación aleatoria) *
              </label>
              <select
                id="c911-gender"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as ContactGender })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              >
                <option value="hombre">Hombre</option>
                <option value="mujer">Mujer</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="husai-field">
                <label htmlFor="c911-status" className="block text-sm font-bold text-midnight-900">
                  Estado *
                </label>
                <select
                  id="c911-status"
                  value={form.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as ContactStatus;
                    setForm({
                      ...form,
                      status: nextStatus,
                      is_available: nextStatus === 'activo' ? form.is_available : false,
                    });
                  }}
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm focus:border-royal-500 focus:bg-white"
                >
                  <option value="activo">Activo</option>
                  <option value="no_disponible">No disponible</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>

              <div className="husai-field">
                <label htmlFor="c911-priority" className="block text-sm font-bold text-midnight-900">
                  Prioridad (orden)
                </label>
                <input
                  id="c911-priority"
                  type="number"
                  min={1}
                  max={999}
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm focus:border-royal-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="husai-field sm:col-span-2">
              <label htmlFor="c911-desc" className="block text-sm font-bold text-midnight-900">
                Descripción breve (directorio)
              </label>
              <input
                id="c911-desc"
                type="text"
                value={form.short_description}
                onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                placeholder="Área de apoyo y cómo puede ayudar a los jóvenes"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            <div className="husai-field sm:col-span-2">
              <label htmlFor="c911-welcome" className="block text-sm font-bold text-midnight-900">
                Mensaje de bienvenida (tarjeta de persona asignada) *
              </label>
              <textarea
                id="c911-welcome"
                rows={2}
                required
                value={form.welcome_message}
                onChange={(e) => setForm({ ...form, welcome_message: e.target.value })}
                className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-sm focus:border-royal-500 focus:bg-white"
              />
            </div>

            {/* Photo Upload */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-midnight-900">Fotografía (opcional)</label>
              <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-royal-400 bg-royal-50 px-4 py-2 text-sm font-bold text-royal-800 hover:bg-royal-100">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  {uploading ? 'Subiendo...' : 'Subir fotografía'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="visually-hidden"
                  />
                </label>
                <input
                  type="url"
                  value={form.photo_url}
                  onChange={(e) => setForm({ ...form, photo_url: e.target.value })}
                  placeholder="O pega URL de fotografía (https://...)"
                  aria-label="URL de fotografía"
                  className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm focus:border-royal-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Channels & Availability */}
            <fieldset className="sm:col-span-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <legend className="px-2 text-xs font-extrabold uppercase tracking-wider text-royal-700">
                Disponibilidad y canales habilitados
              </legend>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
                <label className="flex items-center gap-2.5 text-sm font-semibold text-midnight-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    disabled={form.status !== 'activo'}
                    onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                    className="h-5 w-5 accent-royal-600"
                  />
                  Disponible aleatorio
                </label>
                <label className="flex items-center gap-2.5 text-sm font-semibold text-midnight-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allow_whatsapp}
                    onChange={(e) => setForm({ ...form, allow_whatsapp: e.target.checked })}
                    className="h-5 w-5 accent-emerald-600"
                  />
                  WhatsApp
                </label>
                <label className="flex items-center gap-2.5 text-sm font-semibold text-midnight-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allow_call}
                    onChange={(e) => setForm({ ...form, allow_call: e.target.checked })}
                    className="h-5 w-5 accent-midnight-900"
                  />
                  Llamada telefónica
                </label>
                <label className="flex items-center gap-2.5 text-sm font-semibold text-midnight-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allow_sms}
                    onChange={(e) => setForm({ ...form, allow_sms: e.target.checked })}
                    className="h-5 w-5 accent-royal-600"
                  />
                  Mensaje SMS
                </label>
              </div>
            </fieldset>

            {/* Mandatory Voluntary Consent Check */}
            <div className="sm:col-span-2 rounded-2xl border border-gold-300 bg-gold-100/40 p-4">
              <label className="flex items-start gap-3 text-sm font-semibold text-midnight-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.voluntary_consent_verified}
                  onChange={(e) =>
                    setForm({ ...form, voluntary_consent_verified: e.target.checked })
                  }
                  className="mt-0.5 h-5 w-5 shrink-0 accent-royal-600"
                />
                <span>
                  Confirmo que esta persona ha aceptado voluntariamente formar parte del equipo de
                  acompañamiento 911 de SIBA y autorizó publicar su número para atender a los
                  jóvenes.
                </span>
              </label>
            </div>

            {formError && (
              <div
                role="alert"
                className="sm:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
              >
                {formError}
              </div>
            )}

            <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[48px] rounded-2xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="min-h-[48px] rounded-2xl bg-midnight-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-royal-700 disabled:opacity-60"
              >
                {saving ? 'Guardando...' : form.id ? 'Guardar cambios' : 'Registrar contacto'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Contacts List */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-3xl bg-slate-200/70" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {contacts.map((contact) => {
            const fullName = getContactFullName(contact);
            const eligibleForRandom =
              contact.status === 'activo' &&
              contact.is_available &&
              contact.voluntary_consent_verified;
            return (
              <article
                key={contact.id}
                className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      {contact.photo_url ? (
                        <img
                          src={contact.photo_url}
                          alt={fullName}
                          className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-midnight-900 font-display text-lg font-extrabold text-gold-300">
                          {getInitials(fullName)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            Prioridad #{contact.priority}
                          </span>
                          <span className="rounded-full bg-royal-50 px-2 py-0.5 text-[10px] font-bold text-royal-800 capitalize">
                            {contact.gender}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              contact.status === 'activo'
                                ? 'bg-emerald-50 text-emerald-700'
                                : contact.status === 'no_disponible'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {contact.status === 'no_disponible' ? 'No disponible' : contact.status}
                          </span>
                        </div>
                        <h3 className="mt-1 text-base font-extrabold text-midnight-900 truncate">
                          {fullName}
                        </h3>
                        <p className="text-xs font-semibold text-royal-700">
                          {contact.role_title} · {contact.category}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-600 line-clamp-2">
                    {contact.short_description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-midnight-900">{contact.phone}</span>
                    <div className="flex items-center gap-1.5">
                      {contact.allow_whatsapp && (
                        <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700" title="WhatsApp habilitado">
                          <MessageCircle className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {contact.allow_call && (
                        <span className="rounded-lg bg-slate-100 p-1.5 text-midnight-900" title="Llamada habilitada">
                          <Phone className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {contact.allow_sms && (
                        <span className="rounded-lg bg-royal-50 p-1.5 text-royal-700" title="SMS habilitado">
                          <MessageSquare className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold">
                    {eligibleForRandom ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Elegible para asignación aleatoria
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                        Excluido temporalmente de asignación aleatoria
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => quickToggleAvailability(contact)}
                    className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      contact.is_available && contact.status === 'activo'
                        ? 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {contact.is_available && contact.status === 'activo'
                      ? 'Pausar disponibilidad'
                      : 'Marcar disponible'}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(contact)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-midnight-900 hover:bg-royal-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(contact)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-royal-100 bg-royal-50/70 p-4 text-xs text-slate-700">
        <ShieldCheck className="h-5 w-5 text-royal-700 shrink-0" aria-hidden="true" />
        <p>
          Recuerda verificar que todas las personas registradas hayan aceptado voluntariamente
          formar parte del equipo de acompañamiento juvenil.
        </p>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar contacto del equipo 911?"
        description={`Se eliminará a ${deleteTarget ? getContactFullName(deleteTarget) : ''} del directorio y de la asignación aleatoria.`}
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
