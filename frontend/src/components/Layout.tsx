import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { ProfileModal } from './ProfileModal';
import { Sidebar } from './Sidebar';

export function Layout() {
  const { user } = useAuth();
  const [showProfile, setShowProfile] = useState(false);

  if (!user) return <Outlet />;

  const initials = (user.name || user.email)
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-surface-50">
      <Sidebar />

      <div className="flex flex-1 flex-col min-w-0">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center justify-end gap-2 border-b border-slate-200 bg-white px-6">
          <button type="button" className="btn-icon" aria-label="Notifications">
            <Bell className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="My profile"
            aria-label="Open profile"
            onClick={() => setShowProfile(true)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600
                       text-white text-xs font-semibold hover:bg-brand-700 transition-colors"
          >
            {initials}
          </button>
        </header>

        <main className="flex-1 p-8 page-enter">
          <Outlet />
        </main>
      </div>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </div>
  );
}
