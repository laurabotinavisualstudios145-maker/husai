import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  requireAdmin?: boolean;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  requireAdmin = false,
  children,
}) => {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-royal-200 border-t-royal-600" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/ingresar" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-soft">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-100 text-royal-700">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-midnight-900">Acceso restringido</h1>
          <p className="mt-2 text-sm text-slate-600">
            Esta sección es exclusiva para administradores de HUSAI. Tu cuenta actual tiene el rol{' '}
            <strong className="text-midnight-900">Joven</strong>.
          </p>
          <a
            href="/"
            className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-midnight-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-royal-800"
          >
            Volver al inicio
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
