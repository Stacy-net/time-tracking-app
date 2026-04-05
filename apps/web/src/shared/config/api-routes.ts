export const API_ROUTES = {
  AUTH: {
    GOOGLE: '/auth/google',
    GITHUB_REDIRECT: '/auth/github/redirect',
    GITHUB_CALLBACK: '/auth/github/callback',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
  },
  PROJECTS: {
    MY: '/projects/my',
  },
  TIMEFRAMES: {
    BASE: '/timeframes',
    BY_ID: (id: string) => `/timeframes/${id}`,
    MANAGER_ANALYTICS: '/timeframes/manager/analytics',
  },
  DASHBOARD: {
    MANAGER: '/dashboard/manager',
  },
} as const;
