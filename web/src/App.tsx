import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppDataProvider } from './context/AppDataContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { CalendarPage } from './pages/CalendarPage';
import { DataUpdatePage } from './pages/DataUpdatePage';
import { HomePage } from './pages/HomePage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterLinkPage } from './pages/RegisterLinkPage';
import { Support911Page } from './pages/Support911Page';
import { AdminActivitiesPage } from './pages/admin/AdminActivitiesPage';
import { AdminCalendarPage } from './pages/admin/AdminCalendarPage';
import { AdminContacts911Page } from './pages/admin/AdminContacts911Page';
import { AdminDataUpdatePage } from './pages/admin/AdminDataUpdatePage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminVersesPage } from './pages/admin/AdminVersesPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppDataProvider>
            <Routes>
              {/* Youth / Public Experience */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/calendario" element={<CalendarPage />} />
                <Route path="/integraciones" element={<IntegrationsPage />} />
                <Route path="/911" element={<Support911Page />} />
                <Route path="/actualizar-datos" element={<DataUpdatePage />} />
                <Route path="/registro" element={<RegisterLinkPage />} />
                <Route path="/admin/ingresar" element={<LoginPage />} />
                <Route path="/ingresar" element={<Navigate to="/admin/ingresar" replace />} />
              </Route>

              {/* Private Admin Dashboard */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="calendario" element={<AdminCalendarPage />} />
                <Route path="actividades" element={<AdminActivitiesPage />} />
                <Route
                  path="integraciones"
                  element={<AdminActivitiesPage fixedCategory="Integraciones" />}
                />
                <Route path="contactos-911" element={<AdminContacts911Page />} />
                <Route path="versiculos" element={<AdminVersesPage />} />
                <Route path="actualizacion-datos" element={<AdminDataUpdatePage />} />
                <Route path="usuarios" element={<AdminUsersPage />} />
                <Route path="configuracion" element={<AdminSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppDataProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
