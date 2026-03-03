import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { useNavigate } from 'react-router-dom';
import { SquareArrowRight } from 'lucide-react';
import { api } from '@/shared/api/axios';
import { API_ROUTES } from '@/shared/config/api-routes';
import { ROUTES } from '@/shared/config/routes';
import { Avatar, AvatarImage, AvatarFallback } from '@/shared/components/ui/avatar';

interface NavItem {
  label: string;
  to: string;
}

const Sidebar = () => {
  const navigate = useNavigate();
  const clear = useAuthStore(state => state.clear);
  const user = useAuthStore(state => state.user);

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: ROUTES.DASHBOARD },
    { label: 'My projects', to: ROUTES.PROJECTS },
    { label: 'AI Assistant', to: ROUTES.AI_ASSISTANT },
  ];

  if (user?.role === 'MANAGER') {
    navItems.push({ label: 'Manager Dashboard', to: ROUTES.MANAGER.DASHBOARD });
  }

  const handleLogout = async () => {
    try {
      await api.post(API_ROUTES.AUTH.LOGOUT);
    } catch (error) {
      console.error('Logout failed', error);
    } finally {
      clear();
      navigate(ROUTES.LOGIN);
    }
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-xl font-bold" style={{ color: '#4E916B' }}>
          Time Tracking
        </h1>
      </div>

      <nav className="flex-1 p-4 flex flex-col gap-1">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive ? 'bg-green-50 text-green-700' : 'text-gray-600 hover:bg-gray-50'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="flex justify-start gap-4 p-4 border-t border-gray-200">
        <Avatar className="h-10 w-10">
          <AvatarImage src={user?.avatarUrl ?? undefined} alt={user?.realName ?? user?.email} />
          <AvatarFallback>{(user?.realName ?? user?.email)?.[0]?.toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col min-w-0">
          <p className="text-sm font-medium text-gray-800 truncate">{user?.realName ?? 'User'}</p>
          <p className="text-xs text-gray-500 truncate">{user?.position}</p>
        </div>
      </div>
      <button
        onClick={handleLogout}
        className="flex items-centerw-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors text-left cursor-pointer"
      >
        <SquareArrowRight className=" w-4 h-4 mr-2 inline" /> Logout
      </button>
    </aside>
  );
};

export default Sidebar;
