import { useEffect } from 'react';
import axios from 'axios';
import { useGoogleLogin } from '@react-oauth/google';
import { useNavigate, useLocation } from 'react-router-dom';
import { useToast } from '@hooks/use-toast';
import { api } from '@/shared/api/axios';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { ROUTES } from '@/shared/config/routes';
import { API_ROUTES } from '@/shared/config/api-routes';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';
import { getDashboardByRole } from '@/shared/utils/token.utils';
import type { AuthUser } from '@/shared/store/auth/auth.types';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const setAccessToken = useAuthStore(state => state.setAccessToken);
  const setUser = useAuthStore(state => state.setUser);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');

    if (!error) return;

    const timer = setTimeout(() => {
      if (error === 'access_denied') {
        toast({ variant: 'destructive', ...TOAST_MESSAGES.AUTH.ACCESS_DENIED });
      } else if (error === 'oauth_cancelled') {
        toast({ variant: 'destructive', ...TOAST_MESSAGES.AUTH.OAUTH_CANCELLED });
      } else if (error === 'session_expired') {
        toast({ variant: 'destructive', ...TOAST_MESSAGES.AUTH.SESSION_EXPIRED });
      } else if (error === 'moderation_pending') {
        toast({ ...TOAST_MESSAGES.AUTH.MODERATION_PENDING });
      }

      window.history.replaceState({}, document.title, ROUTES.LOGIN);
    }, 100);

    return () => clearTimeout(timer);
  }, [toast]);

  const handleAuthSuccess = (accessToken: string, user: AuthUser) => {
    setAccessToken(accessToken);
    setUser(user);

    const intendedUrl = location.state?.from;
    navigate(intendedUrl || getDashboardByRole(user.role), { replace: true });

    toast(TOAST_MESSAGES.AUTH.WELCOME);
  };

  const loginGoogle = useGoogleLogin({
    onSuccess: async res => {
      try {
        const { data } = await api.post(API_ROUTES.AUTH.GOOGLE, { token: res.access_token });
        handleAuthSuccess(data.accessToken, data.user);
      } catch (error) {
        if (axios.isAxiosError(error)) {
          const status = error.response?.status;

          if (status === 403 || status === 423) {
            toast({ ...TOAST_MESSAGES.AUTH.MODERATION_PENDING });
            return;
          }
        }

        toast({
          variant: 'destructive',
          ...TOAST_MESSAGES.AUTH.SIGN_IN_FAILED,
        });
      }
    },
    onError: () =>
      toast({
        variant: 'destructive',
        ...TOAST_MESSAGES.AUTH.OAUTH_CANCELLED,
      }),
    onNonOAuthError: () =>
      toast({
        variant: 'destructive',
        ...TOAST_MESSAGES.AUTH.OAUTH_CANCELLED,
      }),
  });

  const loginGitHub = () => {
    window.location.href = `${import.meta.env.VITE_PUBLIC_API_URL}${API_ROUTES.AUTH.GITHUB_REDIRECT}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-10 bg-white rounded-lg shadow-sm">
        <div className="text-center">
          <h1
            className="text-3xl font-extrabold  mb-2"
            style={{ color: '#4E916B', fontFamily: "'Inter', sans-serif" }}
          >
            Time Tracking System
          </h1>
          <p className="text-sm text-gray-600">Sign in to continue</p>
        </div>

        <div className="flex flex-col items-center justify-center mt-8 gap-3">
          <button
            onClick={() => loginGoogle()}
            className="flex items-center justify-center  gap-3 w-64 m-auto px-6 py-3 bg-white border border-gray-300 rounded-sm shadow-xs hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span className="text-sm font-medium text-gray-700">Sign in with Google</span>
          </button>
          <button
            onClick={loginGitHub}
            className="flex items-center justify-center  gap-3 w-64 m-auto px-6 py-3 bg-white  border border-gray-300 rounded-sm shadow-xs hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.387.6.113.82-.263.82-.583 0-.288-.012-1.244-.018-2.254-3.338.725-4.042-1.608-4.042-1.608-.546-1.387-1.333-1.756-1.333-1.756-1.09-.744.083-.729.083-.729 1.205.084 1.84 1.236 1.84 1.236 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.304.762-1.604-2.665-.305-5.466-1.333-5.466-5.933 0-1.31.468-2.38 1.236-3.22-.124-.303-.536-1.527.117-3.176 0 0 1.008-.322 3.3 1.23a11.52 11.52 0 013.003-.404c1.02.004 2.045.138 3.003.404 2.292-1.552 3.297-1.23 3.297-1.23.655 1.649.243 2.873.12 3.176.77.84 1.236 1.91 1.236 3.22 0 4.61-2.804 5.625-5.475 5.922.43.37.815 1.096.815 2.21 0 1.596-.014 2.884-.014 3.273 0 .322.216.7.825.581C20.565 21.796 24 17.296 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span className="text-sm font-medium">Sign in with GitHub</span>
          </button>
        </div>

        <div className="mt-6 text-center text-xs text-gray-500">
          By signing in, you agree to our <span className="underline">Terms of Use</span>.
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
