import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderKanban, Plus, X } from 'lucide-react';
import { pmApi } from '@/api/pm';
import { useAuth } from '@/auth/AuthContext';
import { hueForName } from '@/components/Avatar';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SkeletonProjectCard } from '@/components/Skeleton';
import type { Project } from '@/types';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'evening' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
}

export function PMDashboard() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const load = useCallback(async () => {
    try {
      setProjects(await pmApi.listProjects());
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function create(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await pmApi.createProject(name, description || null);
      setName(''); setDescription('');
      setShowForm(false);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed');
    }
  }

  const active = projects.filter((p) => p.status === 'Active');

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Header */}
      <header className="flex items-end justify-between gap-4">
        <div>
          {user && (
            <div className="mb-1 text-[12px] text-ink-3">
              Good {greeting()}, {(user.name || user.email).split(' ')[0]}
            </div>
          )}
          <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink-1">
            {active.length === 0 ? 'No active projects yet.' :
              active.length === 1 ? 'One project in motion.' :
              `${active.length} projects in motion.`}
          </h1>
          <p className="mt-2 max-w-[640px] text-[14px] text-ink-3">
            Projects you own and manage.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowForm((s) => !s)}
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? 'Cancel' : 'New project'}
          </button>
        </div>
      </header>

      <ErrorBanner message={err} />

      {/* Create form */}
      {showForm && (
        <div className="card animate-slide-up border-brand-200 bg-brand-50/30">
          <h2 className="mb-4 text-sm font-semibold text-ink-1">Create new project</h2>
          <form onSubmit={create} className="grid gap-3 md:grid-cols-2">
            <input
              className="input"
              placeholder="Project name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
            <input
              className="input"
              placeholder="Short description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex gap-2 md:col-span-2">
              <button className="btn-primary" type="submit">Create project</button>
              <button className="btn-ghost" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Project grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <SkeletonProjectCard key={i} />)}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState onCreate={() => setShowForm(true)} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p, i) => (
            <ProjectTile key={p.id} project={p} delay={i * 0.06} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectTile({ project: p, delay = 0 }: { project: Project; delay?: number }) {
  const h = hueForName(p.name) % 360;
  return (
    <Link
      to={`/pm/projects/${p.id}`}
      className="card-hover relative flex flex-col gap-3 overflow-hidden animate-fade-in"
      style={{ animationDelay: `${delay}s` }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          background: `radial-gradient(380px circle at 100% 0%, hsl(${h} 70% 50%), transparent 60%)`,
        }}
      />
      <div className="relative flex items-start justify-between">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[14px] font-bold text-white shadow-inset-soft"
          style={{
            background: `linear-gradient(135deg, hsl(${h} 65% 55%), hsl(${(h + 50) % 360} 70% 45%))`,
          }}
        >
          {p.name[0]?.toUpperCase()}
        </span>
        <span className={p.status === 'Active' ? 'chip-done badge-dot' : 'chip-todo badge-dot'}>
          {p.status}
        </span>
      </div>
      <div className="relative">
        <h3 className="text-[15px] font-semibold tracking-[-0.005em] text-ink-1 line-clamp-1">{p.name}</h3>
        <p className="mt-1 text-[12px] leading-snug text-ink-3 line-clamp-2">
          {p.description || 'No description.'}
        </p>
      </div>
      <div className="relative mt-auto flex items-center justify-between border-t border-surface-100 pt-3">
        <span className="font-mono text-[11px] text-ink-4">Project #{p.id}</span>
        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-700">
          Open <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center animate-fade-in">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-100">
        <FolderKanban className="h-7 w-7 text-ink-4" />
      </div>
      <div>
        <p className="font-medium text-ink-2">No projects yet</p>
        <p className="mt-1 text-sm text-ink-3">
          Create your first project or wait for an Admin to assign you one.
        </p>
      </div>
      <button className="btn-primary" onClick={onCreate}>
        <Plus className="h-4 w-4" /> Create project
      </button>
    </div>
  );
}
