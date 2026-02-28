import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { useToast } from '@hooks/use-toast';
import { ROUTES } from '@/shared/config/routes';
import { getRoleFromToken, getDashboardByRole } from '@/shared/utils/token.utils';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';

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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-10">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">🎉 Вітаємо в системі!</h1>
    </div>
  );
};

export default DashboardPage;
