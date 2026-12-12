import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  Bus,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Users,
  MapPin,
  CalendarClock,
  Ticket,
  BarChart3,
  Search,
  UserCircle,
  Navigation,
  QrCode,
  Map,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const NAV_BY_ROLE = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/buses', label: 'Buses', icon: Bus },
    { to: '/admin/drivers', label: 'Drivers', icon: Users },
    { to: '/admin/routes', label: 'Routes & Stops', icon: MapPin },
    { to: '/admin/schedules', label: 'Schedules', icon: CalendarClock },
    { to: '/admin/bookings', label: 'Bookings & Verify', icon: Ticket },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  ],
  passenger: [
    { to: '/passenger', label: 'Search Buses', icon: Search, end: true },
    { to: '/passenger/routes', label: 'Routes & Map', icon: Map },
    { to: '/passenger/tickets', label: 'My Tickets', icon: Ticket },
    { to: '/passenger/profile', label: 'Profile', icon: UserCircle },
  ],
  driver: [
    { to: '/driver', label: 'My Trips & GPS', icon: Navigation, end: true },
    { to: '/driver/verify', label: 'Verify Ticket', icon: QrCode },
  ],
};

export default function DashboardLayout({ role }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const items = NAV_BY_ROLE[role] || [];

  const handleLogout = async () => {
    await logout();
    toast.info('You have been logged out');
    navigate('/login');
  };

  const renderLinks = () => (
    <nav className="space-y-1 px-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200 shrink-0 no-print">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-600 text-white">
              <Bus className="w-5 h-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900 leading-tight">Durgapur Transit</div>
              <div className="text-[11px] font-medium text-indigo-600 uppercase tracking-wider">
                {role} Portal
              </div>
            </div>
          </Link>
        </div>

        <div className="flex-1 py-5 overflow-y-auto">{renderLinks()}</div>

        <div className="p-4 border-t border-slate-200">
          <div className="mb-3 px-2">
            <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-64 bg-white shadow-xl z-50 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-sm font-bold text-slate-900">Durgapur Transit</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="text-slate-500 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 py-4 overflow-y-auto">{renderLinks()}</div>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-700 capitalize">
              {role} Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700">
              {user?.name}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
