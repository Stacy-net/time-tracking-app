import { useGoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@hooks/use-toast';

const LoginPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const sendTokenToBackend = async (token: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_PUBLIC_API_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      if (data.token) localStorage.setItem('authToken', data.token);

      navigate('/dashboard');

      toast({
        title: 'Welcome!',
        description: 'You have successfully signed in to Time Tracking System.',
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Login failed',
        description: 'Could not authenticate. Please try again.',
      });
    }
  };

  const login = useGoogleLogin({
    onSuccess: res => sendTokenToBackend(res.access_token),
    onError: () =>
      toast({
        variant: 'destructive',
        title: 'Authorization cancelled',
        description: 'You closed the login popup or authorization failed.',
      }),
    onNonOAuthError: () =>
      toast({
        variant: 'destructive',
        title: 'Authorization cancelled',
        description: 'You closed the login popup or authorization failed.',
      }),
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-10 bg-white rounded-xl shadow-lg">
        <div className="text-center">
          <h1
            className="text-3xl font-extrabold  mb-2"
            style={{ color: '#4E916B', fontFamily: "'Inter', sans-serif" }}
          >
            Time Tracking System
          </h1>
          <p className="text-sm text-gray-600">Sign in with your Google account to continue</p>
        </div>

        <div className="flex justify-center mt-8">
          <button
            onClick={() => login()}
            className="flex items-center gap-3 px-6 py-3 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition-colors cursor-pointer"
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
        </div>

        <div className="mt-6 text-center text-xs text-gray-500">
          By signing in, you agree to our <span className="underline">Terms of Use</span>.
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
