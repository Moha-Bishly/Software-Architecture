import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FolderOpen, X, ArrowRight } from 'lucide-react';
import { pmApi } from '@/api/pm';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SkeletonProjectCard } from '@/components/Skeleton';
import type { Project } from '@/types';

export function PMDashboard() {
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

  return (
    <div className="space-y-6 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Projects</h1>
          <p className="mt-1 text-sm text-slate-500">Projects you own and manage.</p>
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

      <ErrorBanner message={err} />

      {showForm && (
        <div className="card border-brand-200 bg-brand-50/30 animate-fade-in">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Create new project</h2>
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

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <SkeletonProjectCard key={i} />)}
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
            <FolderOpen className="h-7 w-7 text-slate-400" />
          </div>
          <div>
            <p className="font-medium text-slate-700">No projects yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Create your first project or wait for an Admin to assign you one.
            </p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" /> Create project
          </button>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ProjectCard({ project: p }: { project: Project }) {
  return (
    <li className="card-hover flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to={`/pm/projects/${p.id}`}
            className="font-semibold text-slate-900 hover:text-brand-600 transition-colors line-clamp-1"
          >
            {p.name}
          </Link>
          <p className="mt-1 text-xs text-slate-500 line-clamp-2">{p.description || 'No description.'}</p>
        </div>
        <span className={p.status === 'Active' ? 'badge-active shrink-0' : 'badge-archived shrink-0'}>
          {p.status}
        </span>
      </div>

      <div className="mt-auto flex items-center justify-between pt-2 border-t border-slate-100">
        <span className="text-xs text-slate-400">Project #{p.id}</span>
        <Link
          to={`/pm/projects/${p.id}`}
          className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 transition-colors"
        >
          Open <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </li>
  );
}
