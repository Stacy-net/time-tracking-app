import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { api } from '@/shared/api/axios';
import { ROUTES } from '@/shared/config/routes';
import { API_ROUTES } from '@/shared/config/api-routes';

const DashboardPage = () => {
  const navigate = useNavigate();
  const setAccessToken = useAuthStore(state => state.setAccessToken);
  const clear = useAuthStore(state => state.clear);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('accessToken');

    if (token) {
      setAccessToken(token);
      window.history.replaceState({}, document.title, ROUTES.DASHBOARD);
    }
  }, [setAccessToken]);

  const handleLogout = useCallback(async () => {
    await api.post(API_ROUTES.AUTH.LOGOUT);
    clear();
    navigate(ROUTES.LOGIN);
  }, [clear, navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-10">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">🎉 Вітаємо в системі!</h1>
      <button
        onClick={handleLogout}
        className="px-6 py-3 bg-red-500 text-white font-semibold rounded-md shadow hover:bg-red-600 transition-colors"
      >
        Logout
      </button>
    </div>
  );
};

export default DashboardPage;
