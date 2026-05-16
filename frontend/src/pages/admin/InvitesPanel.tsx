import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Mail, Plus, Search, X } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { ErrorBanner } from '@/components/ErrorBanner';
import type { Invite, Role, UserSearchResponse } from '@/types';

function InviteStatusBadge({ status }: { status: string }) {
  if (status === 'Pending')  return <span className="badge-pending">{status}</span>;
  if (status === 'Accepted') return <span className="badge-accepted">{status}</span>;
  return <span className="badge-rejected">{status}</span>;
}

export function InvitesPanel() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [searchEmail, setSearchEmail] = useState('');
  const [searchResult, setSearchResult] = useState<UserSearchResponse | null>(null);
  const [inviteRole, setInviteRole] = useState<Role>('TeamMember');
  const [inviteProjectId, setInviteProjectId] = useState('');
  const [searching, setSearching] = useState(false);

  const load = useCallback(async () => {
    try {
      setInvites(await adminApi.listInvites());
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load invites');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function search(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setSearchResult(null);
    setSearching(true);
    try {
      setSearchResult(await adminApi.searchUser(searchEmail));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Search failed');
    } finally {
      setSearching(false);
    }
  }

  async function sendInvite() {
    if (!searchResult?.user) return;
    try {
      await adminApi.sendInvite(searchResult.user.email, inviteRole, inviteProjectId ? Number(inviteProjectId) : null);
      setSearchResult(null);
      setSearchEmail('');
      setInviteProjectId('');
      setShowForm(false);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Invite failed');
    }
  }

  async function cancel(id: number) {
    try { await adminApi.cancelInvite(id); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Cancel failed'); }
  }

  const pending = invites.filter((i) => i.status === 'Pending');

  return (
    <section className="space-y-4">
      <ErrorBanner message={err} />

      {showForm && (
        <div className="card animate-slide-up border-brand-200 bg-brand-50/30 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink-1">Send invite</h2>
            <button type="button" className="btn-icon h-6 w-6" onClick={() => { setShowForm(false); setSearchResult(null); setSearchEmail(''); }}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <form onSubmit={search} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
              <input
                type="email"
                placeholder="user@example.com"
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                className="input pl-9"
                required
                autoFocus
              />
            </div>
            <button className="btn-primary" type="submit" disabled={searching}>Search</button>
          </form>

          {searchResult && (
            <div className="rounded-xl bg-white border border-surface-100 p-4 text-sm">
              {searchResult.status === 'not_found' && (
                <p className="text-ink-3">No registered user with that email.</p>
              )}
              {searchResult.status === 'unavailable' && (
                <p className="text-ink-3">That user belongs to another company.</p>
              )}
              {searchResult.status === 'in_workspace' && (
                <p className="text-ink-3">{searchResult.user?.name} is already in your workspace.</p>
              )}
              {searchResult.status === 'available' && searchResult.user && (
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <p className="font-semibold text-ink-1">{searchResult.user.name}</p>
                    <p className="text-xs text-ink-3">{searchResult.user.email}</p>
                  </div>
                  <div>
                    <label className="label" htmlFor="invite-role">Role</label>
                    <select id="invite-role" className="input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as Role)}>
                      <option value="TeamMember">Team Member</option>
                      <option value="PM">Project Manager</option>
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="invite-project">Project (optional)</label>
                    <input id="invite-project" className="input" placeholder="Project ID" value={inviteProjectId} onChange={(e) => setInviteProjectId(e.target.value)} />
                  </div>
                  <button type="button" className="btn-primary" onClick={sendInvite}>Send invite</button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {!showForm && (
        <div className="flex justify-end">
          <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" /> Send invite
          </button>
        </div>
      )}

      {invites.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-100">
            <Mail className="h-5 w-5 text-ink-4" />
          </div>
          <p className="text-[14px] font-medium text-ink-2">All caught up — no pending invites.</p>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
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
                    <td>
                      <div className="font-medium text-ink-1">{i.toUserName}</div>
                      <div className="text-xs text-ink-4">{i.toUserEmail}</div>
                    </td>
                    <td>
                      {i.role === 'PM'
                        ? <span className="chip-brand">PM</span>
                        : <span className="chip-done">Member</span>
                      }
                    </td>
                    <td className="text-ink-3">{i.projectId ? `#${i.projectId}` : '—'}</td>
                    <td><InviteStatusBadge status={i.status} /></td>
                    <td className="text-ink-3">{new Date(i.sentAt).toLocaleDateString()}</td>
                    <td className="text-right">
                      {i.status === 'Pending' && (
                        <button
                          className="btn-icon text-ink-4 hover:text-rose-500 hover:bg-rose-50"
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
        </div>
      )}
    </section>
  );
}
