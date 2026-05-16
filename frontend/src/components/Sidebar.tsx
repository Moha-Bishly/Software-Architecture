import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, FolderKanban, Mail, LogOut,
  ChevronLeft, ChevronRight, CheckSquare, Briefcase, Clock,
} from 'lucide-react';
import { useAuth, defaultRouteForRole } from '@/auth/AuthContext';
import type { Role } from '@/types';

interface NavItem {
  icon: React.ElementType;
  label: string;
  to: string;
  match?: (path: string, search: string) => boolean;
}

function roleItems(role: Role, companyId: number | null): NavItem[] {
  if (role === 'Admin') {
    return [
      {
        icon: LayoutDashboard, label: 'Overview', to: '/admin/dashboard',
        match: (p, s) => p === '/admin/dashboard' && (!s || s === '?tab=overview' || !s.includes('tab=')),
      },
      {
        icon: Users, label: 'Users', to: '/admin/dashboard?tab=users',
        match: (_, s) => s === '?tab=users',
      },
      {
        icon: FolderKanban, label: 'Projects', to: '/admin/dashboard?tab=projects',
        match: (_, s) => s === '?tab=projects',
      },
      {
        icon: Mail, label: 'Invites', to: '/admin/dashboard?tab=invites',
        match: (_, s) => s === '?tab=invites',
      },
    ];
  }
  if (role === 'PM') {
    return [
      { icon: Briefcase, label: 'My Projects', to: '/pm/dashboard' },
    ];
  }
  if (role === 'TeamMember' && companyId === null) {
    return [
      { icon: Clock, label: 'Waiting', to: '/waiting' },
    ];
  }
  return [
    { icon: CheckSquare, label: 'My Work', to: '/member/dashboard' },
  ];
}

export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  if (!user) return null;

  const items = roleItems(user.role, user.companyId);
  const initials = (user.name || user.email)
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const home = defaultRouteForRole(user.role, user.companyId);

  function isActive(item: NavItem) {
    if (item.match) return item.match(pathname, search);
    return pathname === item.to || pathname.startsWith(item.to + '/');
  }

  return (
    <aside
      className={`relative flex flex-col bg-slate-900 transition-all duration-300 ease-in-out shrink-0 ${
        collapsed ? 'w-16' : 'w-56'
      }`}
      style={{ minHeight: '100vh' }}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-slate-800 ${collapsed ? 'justify-center' : ''}`}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 shadow-glow-brand">
          <CheckSquare className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <Link to={home} className="text-sm font-bold text-white tracking-tight">
            Task Flow
          </Link>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              className={active ? 'sidebar-item-active' : 'sidebar-item'}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User + logout */}
      <div className="border-t border-slate-800 px-2 py-3 space-y-1">
        <div
          className={`flex items-center gap-3 px-3 py-2 rounded-lg ${collapsed ? 'justify-center' : ''}`}
          title={collapsed ? (user.name || user.email) : undefined}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white text-xs font-semibold">
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-white">{user.name || user.email}</p>
              <p className="truncate text-xs text-slate-400">{user.role}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          className="sidebar-item w-full"
          title={collapsed ? 'Log out' : undefined}
          onClick={async () => {
            await logout();
            navigate('/login', { replace: true });
          }}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        type="button"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        onClick={() => setCollapsed((c) => !c)}
        className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center
                   rounded-full bg-slate-700 border border-slate-600 text-slate-300
                   hover:bg-slate-600 hover:text-white transition-colors shadow-sm z-10"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>
    </aside>
  );
}
