import { jwtDecode } from 'jwt-decode';
import type { UserRole } from '../store/auth/auth.types';

interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  exp: number;
}

export const decodeToken = (token: string): JwtPayload | null => {
  try {
    return jwtDecode<JwtPayload>(token);
  } catch {
    return null;
  }
};

export const getRoleFromToken = (token: string): UserRole | null => {
  const payload = decodeToken(token);
  return payload?.role ?? null;
};

export const getDashboardByRole = (role: UserRole | null): string => {
  switch (role) {
    case 'MANAGER':
      return '/manager/dashboard';
    case 'HR':
      return '/hr/dashboard';
    case 'ACCOUNTANT':
      return '/accountant/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
    default:
      return '/dashboard';
  }
};
