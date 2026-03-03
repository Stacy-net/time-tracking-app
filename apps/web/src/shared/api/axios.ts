import axios from 'axios';
import { useAuthStore } from '../store/auth/auth.store';
import { ROUTES } from '@/shared/config/routes';
import { API_ROUTES } from '@/shared/config/api-routes';

export const api = axios.create({
  baseURL: import.meta.env.VITE_PUBLIC_API_URL,
  withCredentials: true,
});

api.interceptors.request.use(config => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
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

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_PUBLIC_API_URL,
});
