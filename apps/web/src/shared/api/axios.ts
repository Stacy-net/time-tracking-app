import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { useAuthStore } from '../store/auth/auth.store';
import { ROUTES } from '@/shared/config/routes';
import { API_ROUTES } from '@/shared/config/api-routes';

export const api = axios.create({
  baseURL: import.meta.env.VITE_PUBLIC_API_URL,
  withCredentials: true,
});

const isTokenExpiringSoon = (token: string): boolean => {
  try {
    const { exp } = jwtDecode<{ exp: number }>(token);
    const now = Date.now() / 1000;
    return exp - now < 30;
  } catch {
    return true;
  }
};

api.interceptors.request.use(async config => {
  const token = useAuthStore.getState().accessToken;

  if (config.url?.includes(API_ROUTES.AUTH.REFRESH)) {
    return config;
  }

  if (token && isTokenExpiringSoon(token)) {
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_PUBLIC_API_URL}${API_ROUTES.AUTH.REFRESH}`,
        {},
        { withCredentials: true }
      );
      useAuthStore.getState().setAccessToken(data.accessToken);
      config.headers.Authorization = `Bearer ${data.accessToken}`;
    } catch {
      useAuthStore.getState().clear();
      window.location.href = `${ROUTES.LOGIN}?error=session_expired`;
    }
  } else if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token!);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    if (originalRequest.url?.includes(API_ROUTES.AUTH.REFRESH)) {
      return Promise.reject(error);
    }

    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(token => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_PUBLIC_API_URL}${API_ROUTES.AUTH.REFRESH}`,
        {},
        { withCredentials: true }
      );

      const newToken = data.accessToken;
      useAuthStore.getState().setAccessToken(newToken);
      processQueue(null, newToken);

      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      useAuthStore.getState().clear();
      window.location.href = `${ROUTES.LOGIN}?error=session_expired`;
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);
