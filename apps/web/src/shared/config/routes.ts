export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  MANAGER: {
    DASHBOARD: '/manager/dashboard',
    AI_ASSISTANT: '/ai-assistant',
    TIME_TRACKING: '/manager/time-tracking',
  },
  PROJECTS: '/projects',
  PROJECT_DETAILS: '/projects/:id',
  TRACKER: '/tracker',
} as const;
