import { create } from 'zustand';
import type { AuthStore } from './auth.types';

export const useAuthStore = create<AuthStore>(set => ({
  accessToken: null,
  role: null,
  setAccessToken: token => set({ accessToken: token }),
  setRole: role => set({ role }),
  clear: () => set({ accessToken: null, role: null }),
}));
