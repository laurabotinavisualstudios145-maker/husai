import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Home,
  List,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import {
  deleteYouthMember,
  fetchYouthMembers,
  saveYouthMember,
} from '../../services/husaiService';
import type { YouthMember } from '../../types';
import { normalizePhoneForTel, normalizePhoneForWhatsApp } from '../../utils/communication';
import { toLocalDateISO } from '../../utils/date';
import {
  calculateAge,
  DATA_PROTECTION_VERSION,
  exportYouthMembersToCsv,
  findMatchingAddressGroups,
  groupYouthByNeighborhood,
  normalizeTextKey,
} from '../../utils/youthData';

type TabView = 'barrios' | 'direcciones' | 'listado';

interface MemberFormState {
  id?: string;
  full_name: string;
  birth_date: string;
  phone: string;
  alt_phone: string;
  address: string;
  neighborhood: string;
  is_baptized: boolean;
  is_promised: boolean;
  email: string;
  data_protection_accepted: boolean;
}

const emptyMember = (): MemberFormState => ({
  full_name: '',
  birth_date: '',
  phone: '',
  alt_phone: '',
  address: '',
  neighborhood: '',
  is_baptized: false,
  is_promised: false,
  email: '',
  data_protection_accepted: true,
});

export const AdminYouthDatabasePage: React.FC = () => {
  const { showToast } = useToast();

  const [members, setMembers] = useState<YouthMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<TabView>('barrios');
  const [search, setSearch] = useState('');
  const [barrioFilter, setBarrioFilter] = useState<string>('Todos');
  const [baptizedFilter, setBaptizedFilter] = useState<'todos' | 'si' | 'no'>('todos');
  const [promisedFilter, setPromisedFilter] = useState<'todos' | 'si' | 'no'>('todos');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<MemberFormState>(emptyMember);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<YouthMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setMembers(await fetchYouthMembers());
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo cargar la base de datos juvenil.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const allBarrioGroups = useMemo(() => groupYouthByNeighborhood(members), [members]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (barrioFilter !== 'Todos' && normalizeTextKey(m.neighborhood) !== barrioFilter) {
        return false;
      }
      if (baptizedFilter === 'si' && !m.is_baptized) return false;
      if (baptizedFilter === 'no' && m.is_baptized) return false;
      if (promisedFilter === 'si' && !m.is_promised) return false;
      if (promisedFilter === 'no' && m.is_promised) return false;
      if (q) {
        const hay = `${m.full_name} ${m.neighborhood} ${m.address} ${m.phone} ${m.alt_phone ?? ''} ${m.email ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [members, barrioFilter, baptizedFilter, promisedFilter, search]);

  const filteredBarrioGroups = useMemo(
    () => groupYouthByNeighborhood(filteredMembers),
    [filteredMembers]
  );

  const addressMatchGroups = useMemo(
    () => findMatchingAddressGroups(filteredMembers),
    [filteredMembers]
  );

  const baptizedCount = members.filter((m) => m.is_baptized).length;
  const promisedCount = members.filter((m) => m.is_promised).length;

  const openCreate = () => {
    setForm(emptyMember());
    setShowForm(true);
  };

  const openEdit = (m: YouthMember) => {
    setForm({
      id: m.id,
      full_name: m.full_name,
      birth_date: m.birth_date || '',
      phone: m.phone,
      alt_phone: m.alt_phone || '',
      address: m.address,
      neighborhood: m.neighborhood,
      is_baptized: m.is_baptized,
      is_promised: m.is_promised,
      email: m.email || '',
      data_protection_accepted: m.data_protection_accepted,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (form.full_name.trim().length < 2) {
      const msg = 'Ingresa el nombre completo del joven.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (form.birth_date && calculateAge(form.birth_date) === null) {
      const msg = 'Ingresa una fecha de nacimiento válida.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.phone.trim()) {
      const msg = 'Ingresa el teléfono de contacto.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.neighborhood.trim() || !form.address.trim()) {
      const msg = 'Ingresa tanto el barrio como la dirección.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!form.data_protection_accepted) {
      const msg = 'Se requiere confirmación de autorización de protección de datos.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    setSaving(true);
    try {
      await saveYouthMember({
        id: form.id,
        user_id: null,
        full_name: form.full_name.trim(),
        birth_date: form.birth_date || null,
        phone: form.phone.trim(),
        alt_phone: form.alt_phone.trim() || null,
        address: form.address.trim(),
        neighborhood: form.neighborhood.trim(),
        is_baptized: form.is_baptized,
        is_promised: form.is_promised,
        email: form.email.trim().toLowerCase() || null,
        data_protection_accepted: true,
        data_protection_accepted_at: new Date().toISOString(),
        data_protection_version: DATA_PROTECTION_VERSION,
      });
      await load();
      showToast(form.id ? 'Registro juvenil actualizado.' : 'Joven registrado en la base de datos.');
      setShowForm(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteYouthMember(deleteTarget.id);
      await load();
      showToast('Registro eliminado.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const csv = exportYouthMembersToCsv(filteredMembers);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `siba-base-datos-juvenil-${toLocalDateISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exportados ${filteredMembers.length} registro(s) a CSV.`);
  };

  const renderMemberRow = (m: YouthMember) => {
    const age = calculateAge(m.birth_date);
    return (
      <div
        key={m.id}
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-extrabold text-midnight-900">{m.full_name}</h3>
            {age !== null && (
              <span className="rounded-full bg-royal-100 px-2.5 py-0.5 text-[11px] font-bold text-royal-800">
                {age} años
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                m.is_baptized ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200/70 text-slate-600'
              }`}
            >
              Bautizado: {m.is_baptized ? 'Sí' : 'No'}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                m.is_promised ? 'bg-gold-100 text-amber-900' : 'bg-slate-200/70 text-slate-600'
              }`}
            >
              Promesado: {m.is_promised ? 'Sí' : 'No'}
            </span>
            {m.marital_status && m.marital_status !== 'No especifica' && (
              <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                {m.marital_status}
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
              <strong>{m.neighborhood}</strong> · {m.address}
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
              {m.phone}
              {m.alt_phone ? ` / Alt: ${m.alt_phone}` : ''}
            </span>
            {m.email && (
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
                {m.email}
              </span>
            )}
          </p>

          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Protección de datos aceptada ({m.data_protection_version}) · Nac.:{' '}
            {m.birth_date || 'Sin fecha'}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {normalizePhoneForWhatsApp(m.phone).length >= 7 && (
            <>
              <a
                href={`https://wa.me/${normalizePhoneForWhatsApp(m.phone)}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Escribir por WhatsApp"
                aria-label={`Escribir por WhatsApp a ${m.full_name}`}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 hover:bg-emerald-600 hover:text-white transition"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href={`tel:${normalizePhoneForTel(m.phone)}`}
                title="Llamar"
                aria-label={`Llamar a ${m.full_name}`}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200/80 text-midnight-900 hover:bg-midnight-900 hover:text-white transition"
              >
                <Phone className="h-4 w-4" />
              </a>
            </>
          )}
          <button
            type="button"
            onClick={() => openEdit(m)}
            aria-label={`Editar ${m.full_name}`}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-midnight-900 hover:bg-royal-50"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(m)}
            aria-label={`Eliminar ${m.full_name}`}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
            Base de Datos Interna · SIBA
          </span>
          <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">
            Jóvenes por Barrios y Direcciones
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Consulta los jóvenes registrados, agrúpalos por barrio e identifica coincidencias de
            dirección o cuadra.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredMembers.length === 0}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-midnight-900 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-royal-600" aria-hidden="true" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-royal-600 px-4 py-2 text-sm font-bold text-white shadow-glow hover:bg-royal-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Registrar joven
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: 'Total jóvenes', value: members.length, tone: 'text-midnight-900' },
          { label: 'Barrios', value: allBarrioGroups.length, tone: 'text-royal-700' },
          {
            label: 'Coincidencias dir.',
            value: findMatchingAddressGroups(members).length,
            tone: 'text-amber-700',
          },
          { label: 'Bautizados (Sí)', value: baptizedCount, tone: 'text-emerald-700' },
          { label: 'Promesados (Sí)', value: promisedCount, tone: 'text-royal-700' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {kpi.label}
            </p>
            <p className={`mt-1 font-display text-2xl font-extrabold ${kpi.tone}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Add / Edit Member Form */}
      {showForm && (
        <section className="rounded-3xl border-2 border-royal-300 bg-white p-6 shadow-soft animate-fade-up">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-extrabold text-midnight-900">
              {form.id ? 'Editar registro juvenil' : 'Registrar joven manualmente'}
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

          <form noValidate onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {formError && (
              <div
                role="alert"
                className="sm:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
              >
                {formError}
              </div>
            )}
            <div className="husai-field sm:col-span-2">
              <label htmlFor="adm-ym-name" className="block text-sm font-bold text-midnight-900">
                Nombre completo *
              </label>
              <input
                id="adm-ym-name"
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="adm-ym-birth" className="block text-sm font-bold text-midnight-900">
                Fecha de nacimiento *{' '}
                {calculateAge(form.birth_date) !== null && (
                  <span className="text-royal-700">({calculateAge(form.birth_date)} años)</span>
                )}
              </label>
              <input
                id="adm-ym-birth"
                type="date"
                required
                max={toLocalDateISO()}
                value={form.birth_date}
                onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="adm-ym-phone" className="block text-sm font-bold text-midnight-900">
                Teléfono *
              </label>
              <input
                id="adm-ym-phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="adm-ym-alt" className="block text-sm font-bold text-midnight-900">
                Otra opción de número de teléfono
              </label>
              <input
                id="adm-ym-alt"
                type="tel"
                value={form.alt_phone}
                onChange={(e) => setForm({ ...form, alt_phone: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm"
              />
            </div>

            <div className="husai-field">
              <label htmlFor="adm-ym-barrio" className="block text-sm font-bold text-midnight-900">
                Barrio *
              </label>
              <input
                id="adm-ym-barrio"
                type="text"
                required
                value={form.neighborhood}
                onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm"
              />
            </div>

            <div className="husai-field sm:col-span-2">
              <label htmlFor="adm-ym-email" className="block text-sm font-bold text-midnight-900">
                Correo de contacto (para noticias de eventos)
              </label>
              <input
                id="adm-ym-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="correo@ejemplo.com"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm"
              />
            </div>

            <div className="husai-field sm:col-span-2">
              <label htmlFor="adm-ym-addr" className="block text-sm font-bold text-midnight-900">
                Dirección *
              </label>
              <input
                id="adm-ym-addr"
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm"
              />
            </div>

            <div className="flex items-center gap-6 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm font-bold text-midnight-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_baptized}
                  onChange={(e) => setForm({ ...form, is_baptized: e.target.checked })}
                  className="h-5 w-5 accent-royal-600"
                />
                Bautizado (Sí)
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-midnight-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_promised}
                  onChange={(e) => setForm({ ...form, is_promised: e.target.checked })}
                  className="h-5 w-5 accent-royal-600"
                />
                Promesado (Sí)
              </label>
            </div>

            <div className="sm:col-span-2 flex items-center gap-2.5 rounded-2xl bg-royal-50 p-3.5 text-xs font-semibold text-midnight-900">
              <input
                id="adm-ym-auth"
                type="checkbox"
                checked={form.data_protection_accepted}
                onChange={(e) => setForm({ ...form, data_protection_accepted: e.target.checked })}
                className="h-5 w-5 accent-royal-600"
              />
              <label htmlFor="adm-ym-auth">
                Cuenta con autorización de protección de datos personales ({DATA_PROTECTION_VERSION})
              </label>
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[46px] rounded-2xl border border-slate-300 px-5 text-sm font-bold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] rounded-2xl bg-midnight-900 px-6 text-sm font-bold text-white hover:bg-royal-700 disabled:opacity-60"
              >
                {saving ? 'Guardando...' : 'Guardar registro'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* View Tabs & Filters */}
      <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Modo de visualización" className="inline-flex rounded-2xl bg-slate-100 p-1">
            {[
              { id: 'barrios' as const, label: 'Por Barrios', icon: MapPin },
              { id: 'direcciones' as const, label: 'Direcciones Coincidentes', icon: Home },
              { id: 'listado' as const, label: 'Listado Completo', icon: List },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={view === t.id}
                onClick={() => setView(t.id)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition ${
                  view === t.id
                    ? 'bg-midnight-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-midnight-900'
                }`}
              >
                <t.icon className="h-3.5 w-3.5" aria-hidden="true" />
                {t.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-bold text-slate-500">
            Mostrando {filteredMembers.length} de {members.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, barrio, dirección o teléfono..."
              aria-label="Buscar jóvenes"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm"
            />
          </div>

          <select
            value={barrioFilter}
            onChange={(e) => setBarrioFilter(e.target.value)}
            aria-label="Filtrar por barrio"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold sm:col-span-3"
          >
            <option value="Todos">Todos los barrios</option>
            {allBarrioGroups.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label} ({g.members.length})
              </option>
            ))}
          </select>

          <select
            value={baptizedFilter}
            onChange={(e) => setBaptizedFilter(e.target.value as 'todos' | 'si' | 'no')}
            aria-label="Filtrar bautizados"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold sm:col-span-2"
          >
            <option value="todos">Bautizado: Todos</option>
            <option value="si">Bautizado: Sí</option>
            <option value="no">Bautizado: No</option>
          </select>

          <select
            value={promisedFilter}
            onChange={(e) => setPromisedFilter(e.target.value as 'todos' | 'si' | 'no')}
            aria-label="Filtrar promesados"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold sm:col-span-2"
          >
            <option value="todos">Promesado: Todos</option>
            <option value="si">Promesado: Sí</option>
            <option value="no">Promesado: No</option>
          </select>
        </div>
      </div>

      {/* Main Content by Selected View */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-3xl bg-slate-200/70" />
          ))}
        </div>
      ) : view === 'barrios' ? (
        filteredBarrioGroups.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            No hay jóvenes registrados con esos filtros.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBarrioGroups.map((group) => (
              <section
                key={group.key}
                className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-soft space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-royal-100 text-royal-700">
                      <MapPin className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-midnight-900">{group.label}</h2>
                      <p className="text-xs text-slate-500">
                        {group.members.length} joven{group.members.length === 1 ? '' : 'es'}
                        {group.avgAge !== null ? ` · Edad promedio: ${group.avgAge} años` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {group.members.length}
                  </span>
                </div>

                <div className="space-y-2.5">{group.members.map(renderMemberRow)}</div>
              </section>
            ))}
          </div>
        )
      ) : view === 'direcciones' ? (
        addressMatchGroups.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            Aún no se detectan direcciones o calles coincidentes entre los jóvenes filtrados.
          </div>
        ) : (
          <div className="space-y-4">
            {addressMatchGroups.map((group) => (
              <section
                key={group.key}
                className={`rounded-3xl border-2 bg-white p-5 shadow-soft space-y-3 ${
                  group.matchType === 'exacta' ? 'border-gold-400/80' : 'border-royal-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        group.matchType === 'exacta'
                          ? 'bg-gold-100 text-amber-900'
                          : 'bg-royal-100 text-royal-700'
                      }`}
                    >
                      <Home className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                            group.matchType === 'exacta'
                              ? 'bg-gold-100 text-amber-900'
                              : 'bg-royal-100 text-royal-800'
                          }`}
                        >
                          {group.matchType === 'exacta'
                            ? 'Misma dirección exacta'
                            : 'Misma calle / sector'}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          Barrio {group.neighborhoodLabel}
                        </span>
                      </div>
                      <h2 className="mt-1 text-base font-extrabold text-midnight-900">
                        {group.displayLabel}
                      </h2>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {group.members.length} coinciden
                  </span>
                </div>

                <div className="space-y-2.5">{group.members.map(renderMemberRow)}</div>
              </section>
            ))}
          </div>
        )
      ) : filteredMembers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No hay registros que coincidan con tu búsqueda.
        </div>
      ) : (
        <div className="space-y-2.5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-soft">
          {filteredMembers.map(renderMemberRow)}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar este registro juvenil?"
        description={`Se eliminará permanentemente a "${deleteTarget?.full_name || ''}" de la base de datos de SIBA.`}
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
