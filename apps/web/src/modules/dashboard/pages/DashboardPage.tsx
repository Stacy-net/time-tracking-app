import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { useToast } from '@/shared/hooks/use-toast';
import { ROUTES } from '@/shared/config/routes';
import { getRoleFromToken, getDashboardByRole } from '@/shared/utils/token.utils';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';
import { useEmployeeDashboard } from '../hooks/useEmployeeDashboard';
import { MyWorkloadCard } from '../components/MyWorkloadCard';
import { MyProjectsCard } from '../components/MyProjectsCard';
import { ActivityHeatmap } from '../components/ActivityHeatmap';

const DashboardPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const setAccessToken = useAuthStore(state => state.setAccessToken);
  const setUser = useAuthStore(state => state.setUser);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('accessToken');
    const error = params.get('error');

    if (token) {
      setAccessToken(token);
      const role = getRoleFromToken(token);
      window.history.replaceState({}, document.title, ROUTES.DASHBOARD);
      const dashboard = getDashboardByRole(role);
      if (dashboard !== ROUTES.DASHBOARD) {
        navigate(dashboard, { replace: true });
      }
    }

    if (error === 'access_denied') {
      setTimeout(() => {
        toast({
          variant: 'destructive',
          ...TOAST_MESSAGES.AUTH.ACCESS_DENIED,
        });
      }, 100);
      window.history.replaceState({}, document.title, ROUTES.DASHBOARD);
    }
  }, [setAccessToken, setUser, navigate, toast]);

  const { data, isLoading } = useEmployeeDashboard();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoaderCircle className="animate-spin size-8 text-muted-foreground" />
      </div>
    );
  }

  if (!data) {
    return <div className="p-6 text-center text-muted-foreground">Failed to load dashboard.</div>;
  }

  return (
    <div className="p-4 pt-12 sm:p-6 sm:pt-12 space-y-6 mx-auto max-w-[1250px] w-full">
      <h1 className="text-xl sm:text-2xl font-semibold">My Dashboard</h1>

      <MyWorkloadCard workload={data.workload} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MyProjectsCard projects={data.projects} />
        <ActivityHeatmap days={data.recentDays} />
      </div>
    </div>
  );
};

export default DashboardPage;
