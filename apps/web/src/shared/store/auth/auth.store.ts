import { create } from 'zustand';
import type { AuthStore } from './auth.types';

export const useAuthStore = create<AuthStore>(set => ({
  accessToken: null,
  user: null,
  setAccessToken: token => set({ accessToken: token }),
  setUser: user => set({ user }),
  clear: () => set({ accessToken: null, user: null }),
}));
