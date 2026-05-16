import { FormEvent, useCallback, useEffect, useState } from 'react';
import { FolderPlus, Archive, Trash2, MessageSquare } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { ChatBox } from '@/components/ChatBox';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SkeletonProjectCard } from '@/components/Skeleton';
import type { Project, User } from '@/types';

export function ProjectManagement() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [chatProjectId, setChatProjectId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [pmId, setPmId] = useState('');

  const load = useCallback(async () => {
    try {
      const [p, u] = await Promise.all([adminApi.listProjects(), adminApi.listUsers()]);
      setProjects(p);
      setUsers(u);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function create(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await adminApi.createProject(name, description || null, Number(pmId));
      setName(''); setDescription(''); setPmId('');
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed');
    }
  }

  async function archive(id: number) {
    try { await adminApi.archiveProject(id); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Archive failed'); }
  }

  async function remove(id: number) {
    if (!confirm('Delete project permanently?')) return;
    try { await adminApi.deleteProject(id); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Delete failed'); }
  }

  async function reassign(id: number, newPmId: number) {
    try { await adminApi.reassignProject(id, newPmId); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Reassign failed'); }
  }

  const pmCandidates = users.filter((u) => u.role === 'PM' && u.isActive);

  return (
    <section className="space-y-6">
      <ErrorBanner message={err} />

      {/* Create form */}
      <div className="card space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50">
            <FolderPlus className="h-4 w-4 text-brand-600" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">New project</h2>
            <p className="text-xs text-slate-500">Assign a Project Manager to get started.</p>
          </div>
        </div>
        <form onSubmit={create} className="grid gap-3 md:grid-cols-3">
          <input className="input" placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="input" placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <select className="input" value={pmId} onChange={(e) => setPmId(e.target.value)} required>
            <option value="">Assign PM…</option>
            {pmCandidates.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.email})</option>
            ))}
          </select>
          <button type="submit" className="btn-primary md:col-span-3 w-fit">Create project</button>
        </form>
      </div>

      {/* Projects table */}
      <div className="card overflow-hidden p-0">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">All projects</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Project</th>
                <th>Project Manager</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={4}><div className="py-2"><SkeletonProjectCard /></div></td>
                  </tr>
                ))
              ) : projects.map((p) => (
                <tr key={p.id}>
                  <td>
                    <p className="font-medium text-slate-900">{p.name}</p>
                    {p.description && <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{p.description}</p>}
                  </td>
                  <td>
                    <select
                      className="input w-auto"
                      value={p.pmId}
                      onChange={(e) => reassign(p.id, Number(e.target.value))}
                    >
                      {pmCandidates.map((u) => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className={p.status === 'Active' ? 'badge-active' : 'badge-archived'}>
                      {p.status}
                    </span>
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        className={`btn-icon ${chatProjectId === p.id ? 'text-brand-600 bg-brand-50' : ''}`}
                        title="Chat"
                        onClick={() => setChatProjectId(chatProjectId === p.id ? null : p.id)}
                      >
                        <MessageSquare className="h-4 w-4" />
                      </button>
                      {p.status === 'Active' && (
                        <button type="button" className="btn-icon" title="Archive" onClick={() => archive(p.id)}>
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                      <button type="button" className="btn-icon text-rose-500 hover:bg-rose-50 hover:text-rose-600" title="Delete" onClick={() => remove(p.id)}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {chatProjectId !== null && (
        <ChatBox
          projectId={chatProjectId}
          title={`Chat — ${projects.find((p) => p.id === chatProjectId)?.name ?? `Project #${chatProjectId}`}`}
        />
      )}
    </section>
  );
}
