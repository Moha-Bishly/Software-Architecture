import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Mail,
  Clock,
  Search,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { useAuth, defaultRouteForRole } from '@/auth/AuthContext';
import type { Project, Role } from '@/types';
import { pmApi } from '@/api/pm';
import { LogoMark, Wordmark } from './Logo';
import { Avatar, hueForName } from './Avatar';

interface NavItem {
  icon: typeof LayoutDashboard;
  label: string;
  to: string;
  shortcut?: string;
  badge?: number;
  match?: (path: string, search: string) => boolean;
}

function navForRole(role: Role, companyId: number | null): NavItem[] {
  if (role === 'Admin') {
    return [
      {
        icon: LayoutDashboard, label: 'Overview', to: '/admin/dashboard', shortcut: 'D',
        match: (p, s) =>
          p === '/admin/dashboard' && (!s || s === '?tab=overview' || !s.includes('tab=')),
      },
      {
        icon: FolderKanban, label: 'Projects', to: '/admin/dashboard?tab=projects', shortcut: 'P',
        match: (p, s) => s === '?tab=projects' || p.startsWith('/pm/projects/'),
      },
      {
        icon: CheckSquare, label: 'My Work', to: '/member/dashboard', shortcut: 'M',
        match: (p) => p === '/member/dashboard',
      },
      {
        icon: Users, label: 'Members', to: '/admin/dashboard?tab=users', shortcut: 'U',
        match: (_, s) => s === '?tab=users',
      },
      {
        icon: Mail, label: 'Invites', to: '/admin/dashboard?tab=invites', shortcut: 'I',
        match: (_, s) => s === '?tab=invites',
      },
    ];
  }
  if (role === 'PM') {
    return [
      {
        icon: FolderKanban, label: 'Projects', to: '/pm/dashboard', shortcut: 'P',
        match: (p) => p === '/pm/dashboard' || p.startsWith('/pm/projects/'),
      },
      {
        icon: CheckSquare, label: 'My Work', to: '/member/dashboard', shortcut: 'M',
        match: (p) => p === '/member/dashboard',
      },
    ];
  }
  if (role === 'TeamMember' && companyId === null) {
    return [
      { icon: Clock, label: 'Waiting', to: '/waiting' },
    ];
  }
  return [
    { icon: CheckSquare, label: 'My Work', to: '/member/dashboard', shortcut: 'M' },
  ];
}

interface Props {
  onOpenSearch?: () => void;
}

export function Sidebar({ onOpenSearch }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const navRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{ top: number; height: number; opacity: number }>({
    top: 0, height: 36, opacity: 0,
  });

  // Pinned projects: first 3 active projects this user can see (PM only).
  // Best-effort; silently no-op for other roles.
  const [pinned, setPinned] = useState<Project[]>([]);
  useEffect(() => {
    if (!user) return;
    if (user.role !== 'PM' && user.role !== 'Admin') { setPinned([]); return; }
    let mounted = true;
    pmApi.listProjects()
      .then((ps) => {
        if (!mounted) return;
        setPinned(ps.filter((p) => p.status === 'Active').slice(0, 3));
      })
      .catch(() => { /* ignore */ });
    return () => { mounted = false; };
  }, [user]);

  if (!user) return null;

  const items = navForRole(user.role, user.companyId);

  const isActive = useCallback(
    (it: NavItem) => {
      if (it.match) return it.match(pathname, search);
      return pathname === it.to || pathname.startsWith(it.to + '/');
    },
    [pathname, search]
  );

  useLayoutEffect(() => {
    const root = navRef.current;
    if (!root) { return; }
    const idx = items.findIndex(isActive);
    if (idx === -1) { setIndicator((s) => ({ ...s, opacity: 0 })); return; }
    const btn = root.querySelectorAll<HTMLElement>('[data-nav]')[idx];
    if (!btn) return;
    setIndicator({ top: btn.offsetTop, height: btn.offsetHeight, opacity: 1 });
  }, [pathname, search, items.length, collapsed, isActive]);

  const home = defaultRouteForRole(user.role, user.companyId);
  const W = collapsed ? 64 : 244;

  return (
    <aside
      className="sticky top-0 flex h-screen shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-gradient-to-b from-sidebar-bg to-[#16182a] text-sidebar-fg transition-[width] duration-300 ease-out-expo"
      style={{ width: W }}
    >
      {/* ── Logo + collapse ───────────────────────── */}
      <div className={`flex min-h-[60px] items-center justify-between border-b border-sidebar-border ${collapsed ? 'px-0 justify-center' : 'px-4'}`}>
        <Link to={home} className="flex items-center gap-2.5 overflow-hidden">
          <LogoMark size={30} />
          {!collapsed && <Wordmark size={15} className="text-white animate-fade-in" />}
        </Link>
        {!collapsed && (
          <button
            type="button"
            aria-label="Collapse sidebar"
            onClick={() => setCollapsed(true)}
            className="btn-icon h-6 w-6 text-sidebar-fg-mute hover:bg-sidebar-bg-2"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* ── Quick find ────────────────────────────── */}
      {!collapsed && onOpenSearch && (
        <button
          type="button"
          onClick={onOpenSearch}
          className="mx-3 mt-2.5 flex items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-bg px-2.5 py-1.5 text-[12px] text-sidebar-fg-mute transition-colors duration-150 hover:border-white/10 hover:text-white"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="flex-1 text-left">Quick find</span>
          <span className="rounded border border-sidebar-border bg-sidebar-bg-2 px-1.5 py-0.5 font-mono text-[9.5px]">⌘K</span>
        </button>
      )}

      {/* ── Workspace nav ─────────────────────────── */}
      <nav ref={navRef} className="relative mt-3 flex flex-col gap-px px-2">
        {!collapsed && <SectionLabel>Workspace</SectionLabel>}

        {/* Sliding active pill */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-2 right-2 z-0 rounded-lg bg-gradient-to-b from-sidebar-active to-[#26244a] transition-[top,opacity] duration-[420ms] ease-out-expo"
          style={{
            top: indicator.top,
            height: indicator.height,
            opacity: indicator.opacity,
            boxShadow: 'inset 0 0 0 1px rgba(99,79,242,.45), inset 0 1px 0 rgba(255,255,255,.04)',
          }}
        >
          <span
            aria-hidden
            className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-brand-400 shadow-[0_0_8px_theme(colors.brand.400)]"
          />
        </div>

        {items.map((it) => {
          const active = isActive(it);
          const Icon = it.icon;
          return (
            <Link
              key={it.to}
              to={it.to}
              data-nav
              title={collapsed ? it.label : undefined}
              className={`relative z-10 flex h-[34px] items-center gap-2.5 rounded-lg text-[13px] transition-colors duration-200 ease-out-expo
                ${collapsed ? 'justify-center px-0' : 'px-2.5'}
                ${active ? 'font-medium text-white' : 'text-sidebar-fg hover:text-white'}`}
            >
              <Icon className={`h-4 w-4 transition-colors ${active ? 'text-brand-400' : ''}`} />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate">{it.label}</span>
                  {it.badge ? (
                    <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-500 px-1.5 text-[10.5px] font-semibold text-white shadow-[0_2px_4px_rgba(83,70,245,.5)]">
                      {it.badge}
                    </span>
                  ) : it.shortcut ? (
                    <span
                      className={`rounded border border-sidebar-border bg-sidebar-bg-2 px-1.5 py-0.5 font-mono text-[9.5px] text-sidebar-fg-mute transition-opacity duration-200 ${
                        active ? 'opacity-0' : 'opacity-100'
                      }`}
                    >
                      G {it.shortcut}
                    </span>
                  ) : null}
                </>
              )}
            </Link>
          );
        })}

        {/* Pinned projects */}
        {!collapsed && pinned.length > 0 && (
          <>
            <SectionLabel>Pinned</SectionLabel>
            {pinned.map((p) => {
              const h = hueForName(p.name) % 360;
              return (
                <Link
                  key={p.id}
                  to={`/pm/projects/${p.id}`}
                  className="flex h-[30px] items-center gap-2.5 rounded-lg px-2.5 text-[12.5px] text-sidebar-fg transition-colors duration-150 hover:bg-sidebar-bg-2 hover:text-white"
                >
                  <span
                    className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[9px] font-bold text-white shadow-inset-soft"
                    style={{
                      background: `linear-gradient(135deg, hsl(${h} 65% 55%), hsl(${(h + 50) % 360} 70% 45%))`,
                    }}
                  >
                    {p.name[0]?.toUpperCase()}
                  </span>
                  <span className="truncate">{p.name.split('—')[0].trim()}</span>
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* ── User card / collapse toggle ───────────── */}
      <div className="mt-auto flex flex-col gap-2 border-t border-sidebar-border p-3">
        {collapsed ? (
          <>
            <div className="flex justify-center">
              <Avatar name={user.name || user.email} size={30} presence="online" />
            </div>
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="btn-icon mx-auto h-7 w-7 rounded-md border border-sidebar-border bg-sidebar-bg-2 text-sidebar-fg-mute"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2.5 rounded-lg px-1 py-1">
            <Avatar name={user.name || user.email} size={30} presence="online" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12.5px] font-semibold text-white">{user.name || user.email}</div>
              <div className="mt-0.5 text-[10.5px] text-sidebar-fg-mute">
                {user.role === 'PM' ? 'Project Manager' : user.role === 'TeamMember' ? 'Team Member' : 'Administrator'}
              </div>
            </div>
            <button
              type="button"
              className="btn-icon h-7 w-7 text-sidebar-fg-mute hover:bg-sidebar-bg-2 hover:text-white"
              title="Sign out"
              onClick={async () => {
                await logout();
                navigate('/login', { replace: true });
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-3 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-[0.08em] text-sidebar-fg-mute">
      <span>{children}</span>
      {action}
    </div>
  );
}
