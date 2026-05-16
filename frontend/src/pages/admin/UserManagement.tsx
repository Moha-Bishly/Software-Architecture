import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Search, UserPlus, ShieldAlert } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { useAuth } from '@/auth/AuthContext';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SkeletonRow } from '@/components/Skeleton';
import type { Role, User, UserSearchResponse } from '@/types';

function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
      {initials}
    </div>
  );
}

export function UserManagement() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [searchEmail, setSearchEmail] = useState('');
  const [searchResult, setSearchResult] = useState<UserSearchResponse | null>(null);
  const [inviteRole, setInviteRole] = useState<Role>('TeamMember');
  const [inviteProjectId, setInviteProjectId] = useState('');

  const load = useCallback(async () => {
    try {
      setUsers(await adminApi.listUsers());
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function search(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setSearchResult(null);
    try {
      setSearchResult(await adminApi.searchUser(searchEmail));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Search failed');
    }
  }

  async function sendInvite() {
    if (!searchResult?.user) return;
    try {
      await adminApi.sendInvite(searchResult.user.email, inviteRole, inviteProjectId ? Number(inviteProjectId) : null);
      setSearchResult({ status: 'unavailable' });
      setSearchEmail('');
      setInviteProjectId('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Invite failed');
    }
  }

  async function changeRole(id: number, role: Role) {
    try {
      await adminApi.changeRole(id, role);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Role change failed');
    }
  }

  async function deactivate(id: number) {
    try {
      await adminApi.deactivateUser(id);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Deactivate failed');
    }
  }

  async function remove(id: number) {
    if (!confirm('Remove this user from the workspace?')) return;
    try {
      await adminApi.removeUser(id);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Remove failed');
    }
  }

  return (
    <section className="space-y-6">
      <ErrorBanner message={err} />

      {/* Invite card */}
      <div className="card space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50">
            <UserPlus className="h-4 w-4 text-brand-600" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Invite a registered user</h2>
            <p className="text-xs text-slate-500">Search by email, then choose a role.</p>
          </div>
        </div>

        <form onSubmit={search} className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[16rem]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              placeholder="user@example.com"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="input pl-9"
              required
            />
          </div>
          <button className="btn-primary" type="submit">Search</button>
        </form>

        {searchResult && (
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-sm">
            {searchResult.status === 'not_found' && (
              <p className="text-slate-500">No registered user has that email. They must register first.</p>
            )}
            {searchResult.status === 'unavailable' && (
              <p className="text-slate-500">That user already belongs to another company — cannot invite.</p>
            )}
            {searchResult.status === 'in_workspace' && (
              <p className="text-slate-500">{searchResult.user?.name} is already in your workspace.</p>
            )}
            {searchResult.status === 'available' && searchResult.user && (
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex items-center gap-2">
                  <Avatar name={searchResult.user.name} />
                  <div>
                    <p className="font-semibold text-slate-900">{searchResult.user.name}</p>
                    <p className="text-xs text-slate-500">{searchResult.user.email}</p>
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="invite-role">Role to offer</label>
                  <select id="invite-role" className="input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as Role)}>
                    <option value="TeamMember">Team Member</option>
                    <option value="PM">Project Manager</option>
                  </select>
                </div>
                <div>
                  <label className="label">Project (optional)</label>
                  <input className="input" placeholder="Project ID" value={inviteProjectId} onChange={(e) => setInviteProjectId(e.target.value)} />
                </div>
                <button type="button" className="btn-primary" onClick={sendInvite}>Send invite</button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Members table */}
      <div className="card overflow-hidden p-0">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Workspace members</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(3)].map((_, i) => <SkeletonRow key={i} />)
              ) : users.map((u) => {
                const isSelf = u.id === me?.userId;
                const isAdmin = u.role === 'Admin';
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} />
                        <div>
                          <p className="font-medium text-slate-900">
                            {u.name}
                            {isSelf && <span className="ml-1.5 text-xs font-normal text-slate-400">(you)</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-500">{u.email}</td>
                    <td>
                      {isAdmin ? (
                        <span className="badge-admin flex items-center gap-1 w-fit">
                          <ShieldAlert className="h-3 w-3" />Admin
                        </span>
                      ) : (
                        <select
                          aria-label={`Role for ${u.name}`}
                          className="input w-auto"
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => changeRole(u.id, e.target.value as Role)}
                        >
                          <option value="PM">PM</option>
                          <option value="TeamMember">Team Member</option>
                        </select>
                      )}
                    </td>
                    <td>
                      <span className={u.isActive ? 'badge-accepted' : 'badge-rejected'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {u.isActive && !isAdmin && !isSelf && (
                          <button type="button" className="btn-ghost text-xs py-1 px-2" onClick={() => deactivate(u.id)}>
                            Deactivate
                          </button>
                        )}
                        {!isAdmin && !isSelf && (
                          <button type="button" className="btn-danger text-xs py-1 px-2" onClick={() => remove(u.id)}>
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
