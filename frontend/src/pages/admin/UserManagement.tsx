import { useCallback, useEffect, useState } from 'react';
import { ChevronRight, UserMinus, UserX } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { useAuth } from '@/auth/AuthContext';
import { Avatar } from '@/components/Avatar';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SkeletonRow } from '@/components/Skeleton';
import type { Role, User } from '@/types';

export function UserManagement() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [changingRole, setChangingRole] = useState<number | null>(null);
  const [actingOn, setActingOn] = useState<number | null>(null);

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

  async function changeRole(userId: number, role: Role) {
    setChangingRole(userId);
    try {
      await adminApi.changeRole(userId, role);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Role change failed');
    } finally {
      setChangingRole(null);
    }
  }

  async function deactivate(userId: number, isActive: boolean) {
    if (!confirm(isActive ? 'Deactivate this user?' : 'Reactivate this user?')) return;
    setActingOn(userId);
    try {
      await adminApi.deactivateUser(userId);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setActingOn(null);
    }
  }

  async function remove(userId: number) {
    if (!confirm('Remove this user from the workspace? This cannot be undone.')) return;
    setActingOn(userId);
    try {
      await adminApi.removeUser(userId);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Remove failed');
    } finally {
      setActingOn(null);
    }
  }

  return (
    <section className="space-y-4">
      <ErrorBanner message={err} />

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(3)].map((_, i) => <SkeletonRow key={i} />)
              ) : users.map((u) => {
                const isSelf = u.id === me?.userId;
                const isAdmin = u.role === 'Admin';
                const canChangeRole = !isAdmin && !isSelf;
                return (
                  <tr key={u.id} className="group">
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} size={32} />
                        <span className="font-medium text-ink-1">
                          {u.name}
                          {isSelf && <span className="ml-1.5 text-[11px] font-normal text-ink-4">(you)</span>}
                        </span>
                      </div>
                    </td>
                    <td className="text-ink-3">{u.email}</td>
                    <td>
                      {canChangeRole ? (
                        <select
                          title="Change role"
                          value={u.role}
                          disabled={changingRole === u.id}
                          onChange={(e) => changeRole(u.id, e.target.value as Role)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-brand-400/40 ${
                            u.role === 'PM'
                              ? 'border-brand-200 bg-brand-50 text-brand-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          } ${changingRole === u.id ? 'opacity-50' : ''}`}
                        >
                          <option value="PM">Project Manager</option>
                          <option value="TeamMember">Team Member</option>
                        </select>
                      ) : (
                        <span className={isAdmin ? 'chip-brand' : u.role === 'PM' ? 'chip-brand' : 'chip-done'}>
                          {isAdmin ? 'Admin' : u.role === 'PM' ? 'Project Manager' : 'Team Member'}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={u.isActive ? 'badge-accepted' : 'badge-rejected'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-right">
                      {!isSelf && !isAdmin && (
                        <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            title={u.isActive ? 'Deactivate user' : 'Reactivate user'}
                            disabled={actingOn === u.id}
                            onClick={() => deactivate(u.id, u.isActive)}
                            className={`btn-icon h-7 w-7 ${u.isActive ? 'hover:text-amber-600 hover:bg-amber-50' : 'hover:text-emerald-600 hover:bg-emerald-50'}`}
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Remove from workspace"
                            disabled={actingOn === u.id}
                            onClick={() => remove(u.id)}
                            className="btn-icon h-7 w-7 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <UserX className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      {(isSelf || isAdmin) && (
                        <ChevronRight className="h-4 w-4 text-ink-4 opacity-0 transition-opacity group-hover:opacity-100" />
                      )}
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
