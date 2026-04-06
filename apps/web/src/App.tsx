import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@components/ui/toaster';
import { Spinner } from '@components/ui/spinner';
import LoginPage from './modules/auth/pages/LoginPage';
import DashboardPage from './modules/dashboard/pages/DashboardPage';
import ManagerDashboardPage from './modules/dashboard/pages/ManagerDashboardPage';
import RequiredAuthLayout from '@/shared/layouts/RequiredAuthLayout';
import GuestLayout from '@/shared/layouts/GuestLayout';
import ManagerLayout from '@/shared/layouts/ManagerLayout';
import { ROUTES } from '@/shared/config/routes';
import { useInitAuth } from '@/shared/hooks/useInitAuth';
import MyProjectsPage from './modules/projects/pages/MyProjectsPage';
import AppLayout from './shared/layouts/AppLayout';
import ProjectDetailsPage from './modules/projects/pages/ProjectDetailsPage';
import { AiAssistantPage } from './modules/chat/pages/AiAssistantPage';
import TrackerPage from './modules/tracker/pages/TrackerPage';
import { TimeTrackingPage } from './modules/manager/pages/TimeTrackingPage';

export function App() {
  const { isLoading } = useInitAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="size-5" />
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
          <Route element={<AppLayout />}>
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
            <Route path={ROUTES.PROJECTS} element={<MyProjectsPage />} />
            <Route path={ROUTES.PROJECT_DETAILS} element={<ProjectDetailsPage />} />
            <Route path={ROUTES.TRACKER} element={<TrackerPage />} />

            <Route element={<ManagerLayout />}>
              <Route path={ROUTES.MANAGER.DASHBOARD} element={<ManagerDashboardPage />} />
              <Route path={ROUTES.MANAGER.AI_ASSISTANT} element={<AiAssistantPage />} />
              <Route path={ROUTES.MANAGER.TIME_TRACKING} element={<TimeTrackingPage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}

export default App;
