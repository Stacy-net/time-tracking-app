export type UserRole = 'EMPLOYEE' | 'MANAGER' | 'HR' | 'ACCOUNTANT' | 'ADMIN';

export interface AuthState {
  accessToken: string | null;
  role: UserRole | null;
}

export interface AuthActions {
  setAccessToken: (token: string | null) => void;
  setRole: (role: UserRole | null) => void;
  clear: () => void;
}

export type AuthStore = AuthState & AuthActions;
