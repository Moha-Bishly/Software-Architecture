import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { ProfileModal } from './ProfileModal';
import { Sidebar } from './Sidebar';
import { CommandPalette } from './CommandPalette';
import { Avatar } from './Avatar';

export function Layout() {
  const { user } = useAuth();
  const [showProfile, setShowProfile] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // ⌘K / Ctrl+K to open the command palette
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((p) => !p);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!user) return <Outlet />;

  return (
    <div className="flex min-h-screen bg-surface-50">
      <Sidebar onOpenSearch={() => setPaletteOpen(true)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header
          className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-surface-200 px-6 backdrop-blur"
          style={{ background: 'rgba(255,255,255,.65)' }}
        >
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-[34px] min-w-[300px] items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 px-2.5 text-[12.5px] text-ink-3 transition-colors duration-150 hover:border-ink-4/40 hover:text-ink-1"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="flex-1 text-left">Search projects, tasks, members…</span>
            <span className="rounded border border-surface-200 bg-white px-1.5 py-0.5 font-mono text-[10.5px] text-ink-4">
              ⌘K
            </span>
          </button>

          <button
            type="button"
            title="My profile"
            aria-label="Open profile"
            onClick={() => setShowProfile(true)}
            className="rounded-full ring-offset-2 transition-shadow duration-150 hover:ring-2 hover:ring-brand-500/30"
          >
            <Avatar name={user.name || user.email} size={32} presence="online" />
          </button>
        </header>

        <main className="flex-1 px-7 py-7 animate-fade-in">
          <Outlet />
        </main>
      </div>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
