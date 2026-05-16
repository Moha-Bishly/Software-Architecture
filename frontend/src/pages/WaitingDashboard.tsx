import { useCallback, useEffect, useState } from 'react';
import { Clock, Mail, RefreshCw } from 'lucide-react';
import { tmApi } from '@/api/tm';
import { useAuth } from '@/auth/AuthContext';
import { ErrorBanner } from '@/components/ErrorBanner';
import type { Invite } from '@/types';

export function WaitingDashboard() {
  const { refresh } = useAuth();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setErr(null);
    try {
      setInvites(await tmApi.myInvites());
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load invites');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function accept(id: number) {
    try { await tmApi.acceptInvite(id); await refresh(); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Failed to accept'); }
  }

  async function reject(id: number) {
    try { await tmApi.rejectInvite(id); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Failed to reject'); }
  }

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 page-enter">
      <ErrorBanner message={err} />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <RefreshCw className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : invites.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center gap-6 text-center max-w-sm">
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-brand-50">
            <Clock className="h-9 w-9 text-brand-500" />
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-white">
              <Mail className="h-3 w-3" />
            </span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Waiting for an invite</h1>
            <p className="mt-2 text-sm text-slate-500">
              You're registered but not part of any workspace yet. Ask an Admin or Project Manager
              to send you an invite — it will appear here.
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => { setLoading(true); void load(); }}
          >
            <RefreshCw className="h-4 w-4" /> Check for invites
          </button>
        </div>
      ) : (
        /* Invite list */
        <div className="w-full max-w-lg space-y-4">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold text-slate-900">You have {invites.length} pending invite{invites.length > 1 ? 's' : ''}</h1>
            <p className="mt-1 text-sm text-slate-500">Accept to join a workspace.</p>
          </div>
          {invites.map((inv) => (
            <div key={inv.id} className="card flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50">
                  <Mail className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{inv.companyName}</p>
                  <p className="text-xs text-slate-500">
                    From <span className="font-medium">{inv.fromUserName}</span>
                    {' · '}Invited as{' '}
                    <span className="font-medium">
                      {inv.role === 'PM' ? 'Project Manager' : 'Team Member'}
                    </span>
                    {inv.projectName && <> · {inv.projectName}</>}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button className="btn-primary text-sm py-1.5 px-4" onClick={() => accept(inv.id)}>Accept</button>
                <button className="btn-ghost text-sm py-1.5 px-4" onClick={() => reject(inv.id)}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
