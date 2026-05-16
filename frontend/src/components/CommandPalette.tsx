import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Mail,
  Folder,
} from 'lucide-react';
import { useAuth, defaultRouteForRole } from '@/auth/AuthContext';
import { pmApi } from '@/api/pm';
import { adminApi } from '@/api/admin';
import { tmApi } from '@/api/tm';
import type { Project } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Item {
  id: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  onSelect: () => void;
  group: 'Navigate' | 'Projects';
}

export function CommandPalette({ open, onClose }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);

  // Reset query and load projects when opened
  useEffect(() => {
    if (!open) return;
    setQ('');

    const fetcher =
      user?.role === 'Admin' ? adminApi.listProjects
      : user?.role === 'PM' ? pmApi.listProjects
      : user?.role === 'TeamMember' ? tmApi.myProjects
      : null;

    if (!fetcher) return;
    let alive = true;
    fetcher()
      .then((ps) => { if (alive) setProjects(ps); })
      .catch(() => { /* ignore */ });
    return () => { alive = false; };
  }, [open, user?.role]);

  // ESC to close
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const items: Item[] = useMemo(() => {
    if (!user) return [];
    const nav: Item[] = [
      {
        id: 'home',
        label: 'Go home',
        hint: 'Dashboard',
        icon: <LayoutDashboard className="h-4 w-4" />,
        onSelect: () => navigate(defaultRouteForRole(user.role, user.companyId)),
        group: 'Navigate',
      },
    ];
    if (user.role === 'Admin') {
      nav.push(
        { id: 'a-proj',    label: 'Projects',  icon: <FolderKanban className="h-4 w-4" />, onSelect: () => navigate('/admin/dashboard?tab=projects'), group: 'Navigate' },
        { id: 'a-users',   label: 'Members',   icon: <Users        className="h-4 w-4" />, onSelect: () => navigate('/admin/dashboard?tab=users'),    group: 'Navigate' },
        { id: 'a-invites', label: 'Invites',   icon: <Mail         className="h-4 w-4" />, onSelect: () => navigate('/admin/dashboard?tab=invites'),  group: 'Navigate' },
      );
    } else if (user.role === 'PM') {
      nav.push(
        { id: 'pm-proj', label: 'My Projects', icon: <FolderKanban className="h-4 w-4" />, onSelect: () => navigate('/pm/dashboard'),        group: 'Navigate' },
      );
    } else {
      nav.push(
        { id: 'm-work', label: 'My Work', icon: <CheckSquare className="h-4 w-4" />, onSelect: () => navigate('/member/dashboard'), group: 'Navigate' },
      );
    }
    const proj: Item[] = projects.map((p) => ({
      id: `p-${p.id}`,
      label: p.name,
      hint: `#${p.id}`,
      icon: <Folder className="h-4 w-4" />,
      onSelect: () => navigate(`/pm/projects/${p.id}`),
      group: 'Projects',
    }));
    return [...nav, ...proj];
  }, [user, projects, navigate]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((it) => it.label.toLowerCase().includes(needle));
  }, [q, items]);

  if (!open) return null;

  const groups: Item['group'][] = ['Navigate', 'Projects'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center animate-fade-in pt-24"
      style={{ background: 'rgba(20,20,30,.4)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[560px] mx-4 overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-dropdown animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-surface-200 px-4 py-3.5">
          <Search className="h-4 w-4 text-ink-3" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to anything…"
            className="flex-1 border-0 bg-transparent text-[14px] outline-none placeholder:text-ink-4"
          />
          <span className="font-mono text-[10.5px] text-ink-4">ESC</span>
        </div>
        <div className="max-h-[400px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-3">No matches.</p>
          ) : (
            groups.map((g) => {
              const inGroup = filtered.filter((it) => it.group === g);
              if (inGroup.length === 0) return null;
              return (
                <div key={g} className="mb-2 last:mb-0">
                  <div className="px-2.5 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-4">
                    {g}
                  </div>
                  <div className="flex flex-col gap-px">
                    {inGroup.slice(0, 6).map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => { it.onSelect(); onClose(); }}
                        className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] text-ink-1 transition-colors duration-150 hover:bg-surface-100"
                      >
                        <span className="text-ink-3">{it.icon}</span>
                        <span className="flex-1 truncate">{it.label}</span>
                        {it.hint && <span className="font-mono text-[11px] text-ink-4">{it.hint}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
