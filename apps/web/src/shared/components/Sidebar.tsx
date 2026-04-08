import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/auth/auth.store';
import { useNavigate } from 'react-router-dom';
import {
  SquareArrowRight,
  LayoutDashboard,
  SquareChartGantt,
  Bot,
  ClockCheck,
  ClockPlus,
  X,
} from 'lucide-react';
import { Separator } from '@/shared/components/ui/separator';
import { api } from '@/shared/api/axios';
import { API_ROUTES } from '@/shared/config/api-routes';
import { ROUTES } from '@/shared/config/routes';
import { Avatar, AvatarImage, AvatarFallback } from '@/shared/components/ui/avatar';

interface NavItem {
  label: string;
  to: string;
  icon?: React.ReactNode;
}

interface SidebarProps {
  onClose?: () => void;
}

const Sidebar = ({ onClose }: SidebarProps) => {
  const navigate = useNavigate();
  const clear = useAuthStore(state => state.clear);
  const user = useAuthStore(state => state.user);

  const mainNav: NavItem[] = [
    { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'My projects', to: ROUTES.PROJECTS, icon: <SquareChartGantt className="w-4 h-4" /> },
    { label: 'My Tracker', to: ROUTES.TRACKER, icon: <ClockPlus className="w-4 h-4" /> },
  ];

  const managerNav: NavItem[] = [
    {
      label: 'Manager Dashboard',
      to: ROUTES.MANAGER.DASHBOARD,
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      label: 'Time Tracking',
      to: ROUTES.MANAGER.TIME_TRACKING,
      icon: <ClockCheck className="w-4 h-4" />,
    },
    {
      label: 'AI Assistant',
      to: ROUTES.MANAGER.AI_ASSISTANT,
      icon: <Bot className="w-4 h-4" />,
    },
  ];

  const isManager = user?.role === 'MANAGER';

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

  const renderNavItems = (items: NavItem[]) =>
    items.map(item => (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onClose}
        className={({ isActive }) =>
          `flex items-center gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
            isActive ? 'bg-green-50 text-green-700' : 'text-gray-600 hover:bg-gray-50'
          }`
        }
      >
        {item.icon}
        {item.label}
      </NavLink>
    ));

  return (
    <aside
      className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0"
      style={{ height: 'var(--app-height)' }}
    >
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <div className="flex items-center">
          <ClockCheck className="w-6 h-6 text-gray-600 inline mr-2" />
          <h1 className="text-xl font-bold text-gray-600">Time Tracking</h1>
        </div>
        <button className="lg:hidden" onClick={onClose}>
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      <nav className="flex-1 p-4 flex flex-col gap-1">
        {renderNavItems(mainNav)}

        {isManager && (
          <>
            <div className="my-2 px-3">
              <Separator />
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-2">
                Management
              </p>
            </div>
            {renderNavItems(managerNav)}
          </>
        )}
      </nav>

      <div className="flex justify-start gap-4 p-4 border-t border-gray-200">
        <Avatar className="h-10 w-10">
          <AvatarImage src={user?.avatarUrl ?? undefined} alt={user?.realName ?? user?.email} />
          <AvatarFallback>{(user?.realName ?? user?.email)?.[0]?.toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col min-w-0">
          <p className="text-sm font-medium text-gray-800 truncate">{user?.realName ?? 'User'}</p>
          <p className="text-xs text-gray-500 truncate">{user?.role}</p>
        </div>
      </div>

      <button
        onClick={handleLogout}
        className="flex items-center w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors text-left cursor-pointer"
      >
        <SquareArrowRight className="w-4 h-4 mr-2 inline" /> Logout
      </button>
    </aside>
  );
};

export default Sidebar;
