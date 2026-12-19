import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Shield, UserCheck, UserX } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchUsers, updateUserRoleAndStatus } from '../../services/husaiService';
import type { UserProfile, UserRole } from '../../types';

export const AdminUsersPage: React.FC = () => {
  const { user: currentUser, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    target: UserProfile;
    nextRole: UserRole;
  } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setUsers(await fetchUsers());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const applyRoleChange = async (target: UserProfile, nextRole: UserRole) => {
    try {
      await updateUserRoleAndStatus(target.id, { role: nextRole });
      await load();
      if (target.id === currentUser?.id) {
        await refreshProfile();
      }
      showToast(`Rol de ${target.full_name} actualizado a ${nextRole === 'admin' ? 'Administrador' : 'Joven'}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al cambiar el rol.', 'error');
    } finally {
      setPendingRoleChange(null);
    }
  };

  const toggleActive = async (target: UserProfile) => {
    if (target.id === currentUser?.id) {
      showToast('No puedes desactivar tu propia cuenta mientras estás conectado.', 'error');
      return;
    }
    try {
      await updateUserRoleAndStatus(target.id, { is_active: !target.is_active });
      await load();
      showToast(
        target.is_active
          ? `Cuenta de ${target.full_name} desactivada.`
          : `Cuenta de ${target.full_name} activada.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar el usuario.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold uppercase tracking-wider text-royal-700">
          Control de Acceso
        </span>
        <h1 className="text-2xl font-extrabold text-midnight-900 sm:text-3xl">
          Usuarios y Roles
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Usuarios registrados con Google. Asigna permisos de <strong>Administrador</strong>{' '}
          únicamente al liderazgo autorizado ({users.filter((u) => u.is_active && u.email_notifications !== false).length}{' '}
          suscritos a avisos por correo).
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 animate-pulse rounded-3xl bg-slate-200/70" />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
          <div className="divide-y divide-slate-100">
            {users.map((u) => {
              const isSelf = u.id === currentUser?.id;
              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-midnight-900">{u.full_name}</h2>
                      {isSelf && (
                        <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                          Tú
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {u.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          u.email_notifications !== false
                            ? 'bg-royal-50 text-royal-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {u.email_notifications !== false ? (
                          <>
                            <Bell className="h-3 w-3" aria-hidden="true" />
                            Avisos activos
                          </>
                        ) : (
                          <>
                            <BellOff className="h-3 w-3" aria-hidden="true" />
                            Sin avisos
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-1.5">
                      <Shield className="h-4 w-4 text-royal-600" aria-hidden="true" />
                      <label htmlFor={`role-${u.id}`} className="visually-hidden">
                        Rol de {u.full_name}
                      </label>
                      <select
                        id={`role-${u.id}`}
                        value={u.role}
                        onChange={(e) => {
                          const nextRole = e.target.value as UserRole;
                          if (isSelf && nextRole !== 'admin') {
                            setPendingRoleChange({ target: u, nextRole });
                          } else {
                            applyRoleChange(u, nextRole);
                          }
                        }}
                        className="min-h-[42px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-midnight-900"
                      >
                        <option value="joven">Rol: Joven</option>
                        <option value="admin">Rol: Administrador</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => toggleActive(u)}
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition disabled:opacity-40 ${
                        u.is_active
                          ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                          : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {u.is_active ? (
                        <>
                          <UserX className="h-4 w-4" aria-hidden="true" />
                          Desactivar
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-4 w-4" aria-hidden="true" />
                          Activar
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingRoleChange)}
        title="¿Quitar tus propios permisos de Administrador?"
        description="Si cambias tu cuenta al rol Joven perderás acceso inmediato al Panel Administrativo."
        confirmLabel="Sí, cambiar a Joven"
        onConfirm={() => {
          if (pendingRoleChange) {
            applyRoleChange(pendingRoleChange.target, pendingRoleChange.nextRole);
          }
        }}
        onCancel={() => setPendingRoleChange(null)}
      />
    </div>
  );
};
