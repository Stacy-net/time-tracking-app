// import { useEffect, useRef, useState } from 'react';
// import { api } from '@/shared/api/axios';
// import { useAuthStore } from '@/shared/store/auth/auth.store';
// import { getRoleFromToken } from '@/shared/utils/token.utils';

// export const useInitAuth = () => {
//   const [isLoading, setIsLoading] = useState(true);
//   const initializedRef = useRef(false);

//   const setAccessToken = useAuthStore(s => s.setAccessToken);
//   const setRole = useAuthStore(s => s.setRole);
//   const clear = useAuthStore(s => s.clear);

//   useEffect(() => {
//     if (initializedRef.current) return;
//     initializedRef.current = true;

//     const initAuth = async () => {
//       try {
//         const { data } = await api.post('/auth/refresh');
//         setAccessToken(data.accessToken);
//         setRole(getRoleFromToken(data.accessToken));
//       } catch {
//         clear();
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     initAuth();
//   }, [setAccessToken, setRole, clear]);

//   return { isLoading };
// };

import { useEffect, useState, useRef } from 'react';
import { api } from '@/shared/api/axios';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { getRoleFromToken } from '@/shared/utils/token.utils';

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
        // Викликаємо refresh тільки один раз на старті
        const { data } = await api.post('/auth/refresh');
        const role = getRoleFromToken(data.accessToken);

        setAccessToken(data.accessToken);
        setRole(role);
      } catch {
        // Неавторизований — просто очищаємо стан
        clear();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [setAccessToken, setRole, clear]);

  return { isLoading };
};
