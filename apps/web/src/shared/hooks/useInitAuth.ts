import { useEffect, useState, useRef } from 'react';
import { api } from '@/shared/api/axios';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { getRoleFromToken } from '@/shared/utils/token.utils';
import { API_ROUTES } from '@/shared/config/api-routes';

export const useInitAuth = () => {
  const [isLoading, setIsLoading] = useState(true);
  const initializedRef = useRef(false);

  const setAccessToken = useAuthStore(s => s.setAccessToken);
  const setRole = useAuthStore(s => s.setRole);
  const clear = useAuthStore(s => s.clear);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const initAuth = async () => {
      try {
        const { data } = await api.post(API_ROUTES.AUTH.REFRESH);
        const role = getRoleFromToken(data.accessToken);

        setAccessToken(data.accessToken);
        setRole(role);
      } catch {
        clear();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [setAccessToken, setRole, clear]);

  return { isLoading };
};
