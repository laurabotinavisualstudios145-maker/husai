import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Save, Shield, UserCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateUserRoleAndStatus } from '../services/husaiService';

export const ProfilePage: React.FC = () => {
  const { user, isAdmin, signOut, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    try {
      await updateUserRoleAndStatus(user.id, { full_name: fullName.trim() });
      await refreshProfile();
      showToast('Perfil actualizado correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar tu perfil.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast('Has cerrado sesión correctamente.', 'info');
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pt-6 sm:px-6 sm:pt-10">
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
        <div className="bg-husai-hero p-7 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-gold-300 ring-1 ring-gold-400/40">
              <UserCircle2 className="h-9 w-9" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold">{user.full_name}</h1>
              <p className="text-sm text-slate-300">{user.email}</p>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold-400/20 px-3 py-0.5 text-xs font-bold text-gold-200 ring-1 ring-gold-400/40">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                Rol: {isAdmin ? 'Administrador' : 'Joven'}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5 p-6 sm:p-8">
          <div className="husai-field">
            <label htmlFor="profile-name" className="block text-sm font-bold text-midnight-900">
              Nombre completo
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm text-midnight-900 focus:border-royal-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-royal-600 px-5 py-2.5 text-sm font-bold text-white shadow-glow transition hover:bg-royal-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Cerrar sesión
            </button>
          </div>
        </form>
      </section>

      {isAdmin && (
        <section className="rounded-3xl border border-gold-300/70 bg-gradient-to-r from-midnight-900 to-royal-900 p-6 text-white shadow-soft flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-gold-300">Panel Administrativo de HUSAI</h2>
            <p className="mt-1 text-sm text-slate-200">
              Gestiona actividades, integraciones, contactos 911, versículos, usuarios y
              configuración.
            </p>
          </div>
          <Link
            to="/admin"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-gold-400 px-5 py-2.5 text-sm font-extrabold text-midnight-950 transition hover:bg-gold-300"
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            Abrir Panel Admin
          </Link>
        </section>
      )}
    </div>
  );
};
