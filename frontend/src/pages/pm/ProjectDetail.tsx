import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, UserPlus, Plus, Trash2, LayoutList, Columns3 } from 'lucide-react';
import { pmApi } from '@/api/pm';
import { ChatBox } from '@/components/ChatBox';
import { ErrorBanner } from '@/components/ErrorBanner';
import { CompletionRing } from '@/components/CompletionRing';
import type { Project, Task, TaskStatus, User } from '@/types';

const STATUS_ORDER: TaskStatus[] = ['ToDo', 'InProgress', 'Done'];
const STATUS_LABELS: Record<TaskStatus, string> = { ToDo: 'To Do', InProgress: 'In Progress', Done: 'Done' };
const COLUMN_COLORS: Record<TaskStatus, string> = {
  ToDo: 'border-t-slate-400',
  InProgress: 'border-t-blue-500',
  Done: 'border-t-emerald-500',
};

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [progress, setProgress] = useState<{ completion: number; done: number; total: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'board'>('board');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteResult, setInviteResult] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, t, m, pr] = await Promise.all([
        pmApi.getProject(projectId),
        pmApi.listProjectTasks(projectId),
        pmApi.listMembers(projectId),
        pmApi.progress(projectId),
      ]);
      setProject(p); setTasks(t); setMembers(m); setProgress(pr);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load project');
    }
  }, [projectId]);

  useEffect(() => { void load(); }, [load]);

  async function createTask(e: FormEvent) {
    e.preventDefault(); setErr(null);
    try {
      await pmApi.createTask(projectId, title, description || null, assigneeId ? Number(assigneeId) : null, null);
      setTitle(''); setDescription(''); setAssigneeId('');
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : 'Task create failed'); }
  }

  async function setStatus(taskId: number, status: TaskStatus) {
    try { await pmApi.updateTask(taskId, { status }); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Update failed'); }
  }

  async function reassign(taskId: number, newAssignee: number | null) {
    try { await pmApi.updateTask(taskId, { assigneeId: newAssignee }); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Reassign failed'); }
  }

  async function delTask(taskId: number) {
    if (!confirm('Delete this task?')) return;
    try { await pmApi.deleteTask(taskId); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Delete failed'); }
  }

  async function searchAndInvite(e: FormEvent) {
    e.preventDefault(); setErr(null); setInviteResult(null);
    try {
      const r = await pmApi.searchUser(inviteEmail);
      if (r.status === 'available' && r.user) {
        await pmApi.sendInvite(r.user.email, projectId);
        setInviteResult(`Invite sent to ${r.user.email}.`);
        setInviteEmail('');
      } else if (r.status === 'not_found') {
        setInviteResult('That email is not registered.');
      } else if (r.status === 'in_workspace') {
        setInviteResult('That user is already in this workspace.');
      } else {
        setInviteResult('User unavailable (belongs to another company).');
      }
    } catch (e) { setErr(e instanceof Error ? e.message : 'Invite failed'); }
  }

  async function removeMember(userId: number) {
    if (!confirm('Remove this member from the project?')) return;
    try { await pmApi.removeMember(projectId, userId); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Remove failed'); }
  }

  if (!project) {
    return (
      <div className="space-y-4 page-enter">
        <ErrorBanner message={err} />
        <p className="text-sm text-slate-500">Loading project…</p>
      </div>
    );
  }

  const completionPct = progress ? Math.round((progress.completion ?? 0) * 100) : 0;

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link to="/pm/dashboard" className="flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600 mb-2 transition-colors">
            <ChevronLeft className="h-4 w-4" /> Back to projects
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
          <p className="mt-1 text-sm text-slate-500">{project.description || 'No description.'}</p>
        </div>
        {progress && (
          <div className="flex items-center gap-3 shrink-0">
            <CompletionRing percent={completionPct} size={64} strokeWidth={6} label={`${completionPct}%`} />
            <div className="text-right">
              <p className="text-xs text-slate-400">Progress</p>
              <p className="text-sm font-semibold text-slate-700">{progress.done}/{progress.total} done</p>
            </div>
          </div>
        )}
      </div>

      <ErrorBanner message={err} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column: members + invite */}
        <div className="space-y-4">
          <div className="card space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-brand-500" /> Invite member
            </h2>
            <p className="text-xs text-slate-500">PM invites always set role to Team Member.</p>
            <form onSubmit={searchAndInvite} className="space-y-2">
              <input type="email" className="input" placeholder="user@example.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required />
              <button className="btn-primary w-full" type="submit">Send invite</button>
            </form>
            {inviteResult && <p className="text-xs text-slate-600">{inviteResult}</p>}
          </div>

          <div className="card">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Members ({members.length})</h2>
            <ul className="space-y-2">
              {members.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                      {m.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-800 truncate">{m.name}</p>
                      <p className="text-xs text-slate-400 truncate">{m.email}</p>
                    </div>
                  </div>
                  {m.id !== project.pmId && (
                    <button className="btn-icon shrink-0 text-slate-300 hover:text-rose-500 hover:bg-rose-50" onClick={() => removeMember(m.id)} title="Remove">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right column: tasks */}
        <div className="space-y-4 lg:col-span-2">
          {/* Add task form */}
          <div className="card space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Plus className="h-4 w-4 text-brand-500" /> Add task
            </h2>
            <form onSubmit={createTask} className="grid gap-2 md:grid-cols-4">
              <input className="input md:col-span-2" placeholder="Task title *" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <input className="input" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
              <select className="input" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                <option value="">Unassigned</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <button type="submit" className="btn-primary md:col-span-4 w-fit">Add task</button>
            </form>
          </div>

          {/* View toggle */}
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Tasks ({tasks.length})</h2>
            <div className="flex rounded-lg border border-slate-200 overflow-hidden">
              <button
                type="button"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${view === 'list' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                onClick={() => setView('list')}
              >
                <LayoutList className="h-3.5 w-3.5" /> List
              </button>
              <button
                type="button"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${view === 'board' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                onClick={() => setView('board')}
              >
                <Columns3 className="h-3.5 w-3.5" /> Board
              </button>
            </div>
          </div>

          {/* List view */}
          {view === 'list' && (
            <div className="card overflow-hidden p-0">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Assignee</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.length === 0 ? (
                    <tr><td colSpan={4} className="py-8 text-center text-sm text-slate-400">No tasks yet. Add one above.</td></tr>
                  ) : tasks.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <p className="font-medium text-slate-900">{t.title}</p>
                        {t.description && <p className="text-xs text-slate-400 mt-0.5">{t.description}</p>}
                      </td>
                      <td>
                        <select className="input w-auto" value={t.assigneeId ?? ''} onChange={(e) => reassign(t.id, e.target.value ? Number(e.target.value) : null)}>
                          <option value="">Unassigned</option>
                          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      </td>
                      <td>
                        <select className="input w-auto" value={t.status} onChange={(e) => setStatus(t.id, e.target.value as TaskStatus)}>
                          <option value="ToDo">To Do</option>
                          <option value="InProgress">In Progress</option>
                          <option value="Done">Done</option>
                        </select>
                      </td>
                      <td className="text-right">
                        <button className="btn-icon text-slate-400 hover:text-rose-500 hover:bg-rose-50" onClick={() => delTask(t.id)}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Board view */}
          {view === 'board' && (
            <div className="grid grid-cols-3 gap-3">
              {STATUS_ORDER.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col);
                return (
                  <div key={col} className={`rounded-xl border-t-4 border border-slate-200 bg-white ${COLUMN_COLORS[col]} overflow-hidden`}>
                    <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{STATUS_LABELS[col]}</span>
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                        {colTasks.length}
                      </span>
                    </div>
                    <div className="space-y-2 p-2 min-h-[120px]">
                      {colTasks.map((t) => (
                        <div key={t.id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-card hover:shadow-card-hover transition-shadow group">
                          <div className="flex items-start justify-between gap-1">
                            <p className="text-xs font-semibold text-slate-800 leading-snug">{t.title}</p>
                            <button
                              className="shrink-0 opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-500 transition-all"
                              onClick={() => delTask(t.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          {t.description && <p className="mt-1 text-xs text-slate-400 line-clamp-2">{t.description}</p>}
                          <div className="mt-2 flex items-center justify-between gap-1">
                            <select
                              className="text-xs border-0 bg-transparent text-slate-500 p-0 focus:outline-none focus:ring-0 cursor-pointer w-full truncate"
                              value={t.status}
                              onChange={(e) => setStatus(t.id, e.target.value as TaskStatus)}
                            >
                              {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                            </select>
                          </div>
                          {t.assigneeId && (
                            <div className="mt-1.5 flex items-center gap-1">
                              <div className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-100 text-[9px] font-bold text-brand-700">
                                {members.find((m) => m.id === t.assigneeId)?.name?.[0]?.toUpperCase() ?? '?'}
                              </div>
                              <span className="text-xs text-slate-400 truncate">
                                {members.find((m) => m.id === t.assigneeId)?.name ?? 'Unknown'}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                      {colTasks.length === 0 && (
                        <p className="py-4 text-center text-xs text-slate-300">No tasks</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ChatBox projectId={projectId} title="Project Chat" />
    </div>
  );
}
