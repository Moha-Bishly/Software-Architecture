import { Link } from 'react-router-dom';
import { ShieldCheck, User, CheckSquare, ArrowRight } from 'lucide-react';

export function LoginSplit() {
  return (
    <div className="flex min-h-screen">
      {/* Left brand panel */}
      <div className="hidden md:flex md:w-[55%] flex-col justify-between bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-12 relative overflow-hidden">
        {/* Decorative grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        {/* Decorative circles */}
        <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
            <CheckSquare className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white">Task Flow</span>
        </div>

        {/* Middle content */}
        <div className="relative space-y-6">
          <h1 className="text-4xl font-bold text-white leading-tight">
            Manage projects<br />the smart way.
          </h1>
          <p className="text-lg text-brand-200 max-w-sm">
            Multi-tenant task management with role-based access control for teams of any size.
          </p>
          <div className="space-y-3">
            {['Role-based workspaces', 'Real-time team chat', 'Progress tracking'].map((f) => (
              <div key={f} className="flex items-center gap-2.5 text-brand-100">
                <div className="h-1.5 w-1.5 rounded-full bg-brand-300" />
                <span className="text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-brand-300">
          © {new Date().getFullYear()} Task Flow · Software Architecture Project
        </p>
      </div>

      {/* Right login options */}
      <div className="flex flex-1 flex-col items-center justify-center bg-white px-8 py-12">
        {/* Mobile logo */}
        <div className="mb-8 flex items-center gap-2 md:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600">
            <CheckSquare className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-bold text-slate-900">Task Flow</span>
        </div>

        <div className="w-full max-w-sm">
          <h2 className="mb-1 text-2xl font-bold text-slate-900">Welcome back</h2>
          <p className="mb-8 text-sm text-slate-500">Choose how you'd like to sign in.</p>

          <div className="space-y-4">
            <LoginCard
              icon={ShieldCheck}
              title="Sign in as Admin"
              description="Manage your company workspace, users, and projects."
              to="/login/admin"
              primary
            />
            <LoginCard
              icon={User}
              title="Sign in as User"
              description="For Project Managers and Team Members."
              to="/login/user"
            />
          </div>

          <p className="mt-8 text-center text-sm text-slate-500">
            Don't have an account?{' '}
            <Link className="font-medium text-brand-600 hover:underline" to="/register">
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function LoginCard({
  icon: Icon,
  title,
  description,
  to,
  primary = false,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  to: string;
  primary?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`group flex items-center gap-4 rounded-xl border p-4 transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 ${
        primary
          ? 'border-brand-200 bg-brand-50 hover:border-brand-400'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
        primary ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
      }`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold ${primary ? 'text-brand-900' : 'text-slate-900'}`}>{title}</p>
        <p className="text-xs text-slate-500 mt-0.5">{description}</p>
      </div>
      <ArrowRight className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
        primary ? 'text-brand-600' : 'text-slate-400'
      }`} />
    </Link>
  );
}
