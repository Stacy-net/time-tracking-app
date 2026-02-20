import { Navigate, Outlet } from 'react-router-dom';
import { useRole } from '@/shared/store/auth/auth.selectors';
import { ROUTES } from '@/shared/config/routes';

const ManagerLayout = () => {
  const role = useRole();

  if (role && role !== 'MANAGER') {
    return <Navigate to={`${ROUTES.DASHBOARD}?error=access_denied`} replace />;
  }

  if (!role) return null;

  return <Outlet />;
};

export default ManagerLayout;
