import { Navigate, Outlet } from 'react-router-dom';
import { useAccessToken } from '@/shared/store/auth/auth.selectors';
import { useRole } from '@/shared/store/auth/auth.selectors';
import { getDashboardByRole } from '@/shared/utils/token.utils';

const GuestLayout = () => {
  const accessToken = useAccessToken();
  const role = useRole();

  if (accessToken) {
    return <Navigate to={getDashboardByRole(role)} replace />;
  }

  return <Outlet />;
};

export default GuestLayout;
