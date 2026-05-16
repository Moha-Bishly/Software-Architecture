import { useCallback, useEffect, useState } from 'react';
import { Mail, X } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { ErrorBanner } from '@/components/ErrorBanner';
import type { Invite } from '@/types';

function InviteStatusBadge({ status }: { status: string }) {
  if (status === 'Pending')  return <span className="badge-pending">{status}</span>;
  if (status === 'Accepted') return <span className="badge-accepted">{status}</span>;
  return <span className="badge-rejected">{status}</span>;
}

export function InvitesPanel() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setInvites(await adminApi.listInvites());
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load invites');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function cancel(id: number) {
    try { await adminApi.cancelInvite(id); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Cancel failed'); }
  }

  return (
    <section className="space-y-4">
      <ErrorBanner message={err} />
      <div className="card overflow-hidden p-0">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50">
            <Mail className="h-4 w-4 text-amber-600" />
          </div>
          <h2 className="text-sm font-semibold text-slate-900">All invites</h2>
        </div>

        {invites.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
              <Mail className="h-5 w-5 text-slate-400" />
            </div>
            <p className="text-sm text-slate-500">No invites sent yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Role</th>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Sent</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {invites.map((i) => (
                  <tr key={i.id}>
                    <td className="font-medium text-slate-900">User #{i.toUserId}</td>
                    <td>
                      {i.role === 'PM'
                        ? <span className="badge-pm">PM</span>
                        : <span className="badge-member">Member</span>
                      }
                    </td>
                    <td className="text-slate-500">{i.projectId ? `#${i.projectId}` : '—'}</td>
                    <td><InviteStatusBadge status={i.status} /></td>
                    <td className="text-slate-500">{new Date(i.sentAt).toLocaleDateString()}</td>
                    <td className="text-right">
                      {i.status === 'Pending' && (
                        <button
                          className="btn-icon text-slate-400 hover:text-rose-500 hover:bg-rose-50"
                          title="Cancel invite"
                          onClick={() => cancel(i.id)}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
