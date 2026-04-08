import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthStore } from './auth.types';

export const useAuthStore = create<AuthStore>()(
  persist(
    set => ({
      accessToken: null,
      user: null,
      setAccessToken: token => set({ accessToken: token }),
      setUser: user => set({ user }),
      clear: () => set({ accessToken: null, user: null }),
    }),
    {
      name: 'auth-storage',
    }
  )
);
