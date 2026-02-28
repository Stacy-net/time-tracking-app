export type UserRole = 'EMPLOYEE' | 'MANAGER' | 'HR' | 'ACCOUNTANT' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  realName: string | null;
  username: string | null;
  discordId: string | null;
  role: UserRole;
  status: string;
  isActive: boolean;
  workFormat: string;
  createdAt: string;
  updatedAt: string;
  avatarUrl: string | null;
  position: string | null;
}

export interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
}

export interface AuthActions {
  setAccessToken: (token: string | null) => void;
  setUser: (user: AuthUser | null) => void;
  clear: () => void;
}

export type AuthStore = AuthState & AuthActions;
