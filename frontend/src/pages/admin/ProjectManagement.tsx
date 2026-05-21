import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, X } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { pmApi } from '@/api/pm';
import { Avatar, hueForName } from '@/components/Avatar';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SkeletonProjectCard } from '@/components/Skeleton';
import type { Project, User } from '@/types';

type Filter = 'Active' | 'Archived' | 'All';

export function ProjectManagement() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [progress, setProgress] = useState<Record<number, { done: number; total: number }>>({});
  const [members, setMembers] = useState<Record<number, User[]>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('Active');
  const [showForm, setShowForm] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [pmId, setPmId] = useState('');

  const load = useCallback(async () => {
    try {
      const [ps, us] = await Promise.all([adminApi.listProjects(), adminApi.listUsers()]);
      setProjects(ps);
      setUsers(us);
      const progMap: Record<number, { done: number; total: number }> = {};
      const memMap: Record<number, User[]> = {};
      await Promise.all(ps.map(async (p) => {
        try {
          const [pr, ms] = await Promise.all([pmApi.progress(p.id), pmApi.listMembers(p.id)]);
          progMap[p.id] = { done: pr.done, total: pr.total };
          memMap[p.id] = ms;
        } catch { /* best effort */ }
      }));
      setProgress(progMap);
      setMembers(memMap);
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
      setShowForm(false);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed');
    }
  }

  const pmCandidates = users.filter((u) => u.role === 'PM' && u.isActive);
  const filtered = projects.filter((p) => filter === 'All' || p.status === filter);

  return (
    <section className="space-y-5">
      <ErrorBanner message={err} />

      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-surface-200 bg-surface-50 p-0.5">
          {(['Active', 'Archived', 'All'] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-md px-4 py-1.5 text-[13px] font-medium transition-all ${
                filter === f ? 'bg-white text-ink-1 shadow-card' : 'text-ink-3 hover:text-ink-1'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setShowForm((s) => !s)}
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? 'Cancel' : 'New project'}
        </button>
      </div>

      {showForm && (
        <div className="card animate-slide-up border-brand-200 bg-brand-50/30">
          <h2 className="mb-4 text-sm font-semibold text-ink-1">Create new project</h2>
          <form onSubmit={create} className="grid gap-3 md:grid-cols-3">
            <input className="input" placeholder="Project name *" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
            <input className="input" placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
            <select className="input" title="Assign Project Manager" value={pmId} onChange={(e) => setPmId(e.target.value)} required>
              <option value="">Assign PM…</option>
              {pmCandidates.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div className="flex gap-2 md:col-span-3">
              <button type="submit" className="btn-primary">Create project</button>
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <SkeletonProjectCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-[14px] font-medium text-ink-2">No {filter.toLowerCase()} projects.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p, i) => {
            const h = hueForName(p.name) % 360;
            const prog = progress[p.id];
            const done = prog?.done ?? 0;
            const total = prog?.total ?? 0;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const mems = members[p.id] ?? [];
            return (
              <Link
                key={p.id}
                to={`/pm/projects/${p.id}`}
                className="card-hover relative flex flex-col gap-3 overflow-hidden animate-fade-in"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="flex items-start justify-between">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[14px] font-bold text-white shadow-inset-soft"
                    style={{ background: `linear-gradient(135deg, hsl(${h} 65% 55%), hsl(${(h+50)%360} 70% 45%))` }}
                  >
                    {p.name[0]?.toUpperCase()}
                  </span>
                  <span className={p.status === 'Active' ? 'chip-done badge-dot' : 'chip-todo badge-dot'}>
                    {p.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-[15px] font-semibold tracking-[-0.005em] text-ink-1 line-clamp-1">{p.name}</h3>
                  <p className="mt-1 text-[12px] leading-snug text-ink-3 line-clamp-2">
                    {p.description || 'No description.'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11.5px] text-ink-3">
                    <span>{done}/{total} tasks</span>
                    <span className="font-semibold">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-200">
                    <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-surface-100 pt-3">
                  <div className="flex items-center">
                    {mems.slice(0, 4).map((m, mi) => (
                      <span key={m.id} style={{ marginLeft: mi === 0 ? 0 : -8, zIndex: 10 - mi }} className="relative">
                        <Avatar name={m.name} size={24} className="ring-[2px] ring-white" />
                      </span>
                    ))}
                    {mems.length > 4 && (
                      <span
                        className="relative flex h-6 w-6 items-center justify-center rounded-full bg-surface-100 text-[9.5px] font-semibold text-ink-3 ring-[2px] ring-white"
                        style={{ marginLeft: -8, zIndex: 0 }}
                      >
                        +{mems.length - 4}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-700">
                    Open <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
