import { useAuthStore } from './auth.store';

export const useAccessToken = () => useAuthStore(state => state.accessToken);
export const useSetAccessToken = () => useAuthStore(state => state.setAccessToken);
export const useUser = () => useAuthStore(state => state.user);
export const useSetUser = () => useAuthStore(state => state.setUser);
export const useRole = () => useAuthStore(state => state.user?.role ?? null);
export const useClearAuth = () => useAuthStore(state => state.clear);
