import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, CheckSquare, Loader2 } from 'lucide-react';
import { defaultRouteForRole, useAuth } from '@/auth/AuthContext';
import { ErrorBanner } from '@/components/ErrorBanner';

export function Register() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const r = await register(name, email, password);
      navigate(defaultRouteForRole(r.role, r.companyId), { replace: true });
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Registration failed');
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 shadow-glow-brand">
            <CheckSquare className="h-6 w-6 text-white" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
            <p className="mt-1 text-sm text-slate-500">
              You'll join as a Team Member. An Admin or PM will invite you to a project.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="card space-y-5">
          <div>
            <label className="label">Full name</label>
            <input
              type="text"
              required
              className="input"
              placeholder="Ahmed Al-Rashid"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="label">Email address</label>
            <input
              type="email"
              required
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="label">Password</label>
            <input
              type="password"
              required
              minLength={8}
              className="input"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account…
              </>
            ) : (
              'Create account'
            )}
          </button>

          <div className="text-center text-sm">
            <Link to="/login" className="flex items-center justify-center gap-1 text-slate-500 hover:text-slate-700 transition-colors">
              <ChevronLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </div>
        </form>
      </div>

      <ErrorBanner message={err} />
    </div>
  );
}
