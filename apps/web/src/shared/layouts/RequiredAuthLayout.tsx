import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAccessToken } from '@/shared/store/auth/auth.selectors';
import { ROUTES } from '@/shared/config/routes';

const RequiredAuthLayout = () => {
  const accessToken = useAccessToken();
  const location = useLocation();

  if (!accessToken) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
};

export default RequiredAuthLayout;
