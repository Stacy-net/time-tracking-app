import { useAuthStore } from './auth.store';

export const useAccessToken = () => useAuthStore(state => state.accessToken);
export const useSetAccessToken = () => useAuthStore(state => state.setAccessToken);
export const useRole = () => useAuthStore(state => state.role);
export const useSetRole = () => useAuthStore(state => state.setRole);
export const useClearAuth = () => useAuthStore(state => state.clear);
