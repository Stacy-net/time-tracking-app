import { useEffect, useState, useRef } from 'react';
import { api } from '@/shared/api/axios';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { API_ROUTES } from '@/shared/config/api-routes';

export const useInitAuth = () => {
  const [isLoading, setIsLoading] = useState(true);
  const initializedRef = useRef(false);

  const setAccessToken = useAuthStore(s => s.setAccessToken);
  const setUser = useAuthStore(s => s.setUser);
  const clear = useAuthStore(s => s.clear);
  const accessToken = useAuthStore(s => s.accessToken);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const initAuth = async () => {
      if (accessToken) {
        setIsLoading(false);
        return;
      }

      try {
        const { data } = await api.post(API_ROUTES.AUTH.REFRESH);

        setAccessToken(data.accessToken);
        setUser(data.user);
      } catch {
        clear();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [setAccessToken, setUser, clear, accessToken]);

  return { isLoading };
};
