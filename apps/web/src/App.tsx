import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@components/ui/toaster';
// import { useEffect, useState } from 'react';
import LoginPage from './modules/auth/pages/LoginPage';
import DashboardPage from './modules/dashboard/pages/DashboardPage';
import ManagerDashboardPage from './modules/manager/pages/ManagerDashboardPage';
import RequiredAuthLayout from '@/shared/layouts/RequiredAuthLayout';
import GuestLayout from '@/shared/layouts/GuestLayout';
import ManagerLayout from '@/shared/layouts/ManagerLayout';
import { ROUTES } from '@/shared/config/routes';
import { useInitAuth } from '@/shared/hooks/useInitAuth';

export function App() {
  const { isLoading } = useInitAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={ROUTES.LOGIN} replace />} />

        <Route element={<GuestLayout />}>
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        </Route>

        <Route element={<RequiredAuthLayout />}>
          <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />

          <Route element={<ManagerLayout />}>
            <Route path={ROUTES.MANAGER.DASHBOARD} element={<ManagerDashboardPage />} />
          </Route>
        </Route>
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}

export default App;
