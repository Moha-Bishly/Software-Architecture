import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, CheckSquare, Loader2 } from 'lucide-react';
import { useAuth, defaultRouteForRole } from '@/auth/AuthContext';
import { ErrorBanner } from '@/components/ErrorBanner';

interface Props {
  title: string;
  subtitle: string;
  expectedRoleHint?: 'Admin' | 'NormalUser';
}

export function LoginForm({ title, subtitle, expectedRoleHint }: Props) {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const result = await login(email, password);
      if (expectedRoleHint === 'Admin' && result.role !== 'Admin') {
        setErr('This account is not an Admin. Redirecting to the correct dashboard.');
      }
      navigate(defaultRouteForRole(result.role, result.companyId), { replace: true });
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Login failed');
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
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="card space-y-5">
          <div>
            <label className="label" htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              className="input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in…
              </>
            ) : (
              'Sign in'
            )}
          </button>

          <div className="flex items-center justify-between text-sm">
            <Link to="/login" className="flex items-center gap-1 text-slate-500 hover:text-slate-700 transition-colors">
              <ChevronLeft className="h-3.5 w-3.5" />
              Back
            </Link>
            {expectedRoleHint !== 'Admin' && (
              <Link to="/register" className="text-brand-600 hover:underline font-medium">
                Create an account
              </Link>
            )}
          </div>
        </form>
      </div>

      <ErrorBanner message={err} />
    </div>
  );
}
