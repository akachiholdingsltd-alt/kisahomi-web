'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import PasswordInput from '@/components/PasswordInput';
import { Lock } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setError(null);
    if (!isSupabaseConfigured()) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      // Clear any previous local session and force Google to show the account picker
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      await fetch('/api/v1/auth/signout', { method: 'POST', credentials: 'include', cache: 'no-store' }).catch(() => {});
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            prompt: 'select_account consent',
            access_type: 'offline',
          },
        },
      });
      if (oauthErr) throw new Error(oauthErr.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      setGoogleLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      await fetch('/api/v1/auth/signout', { method: 'POST', credentials: 'include', cache: 'no-store' }).catch(() => {});
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        throw new Error(signInError.message);
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('must_change_password, app_role, is_active')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile && profile.is_active === false) {
          await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
          throw new Error('Your account has been suspended. Please contact your farm owner or KISAHOMI management.');
        }

        if (profile?.must_change_password) {
          window.location.href = '/auth/change-password';
          return;
        }

        if (profile?.app_role === 'farm_hand') {
          window.location.href = '/farm-hand';
          return;
        }

        if (profile?.app_role) {
          window.location.href = '/ops';
          return;
        }

        if (data.user.user_metadata?.account_kind === 'ngo_partner') {
          window.location.href = '/partner';
          return;
        }

        const partnerCheck = await fetch('/api/v1/partner/portal');
        if (partnerCheck.ok) {
          window.location.href = '/partner';
          return;
        }
      }

      window.location.href = '/account';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-kisahomi-forest/15 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border border-kisahomi-forest/15 bg-white p-4 shadow-sm">
            <img loading="lazy" decoding="async"
              src="/brand/kisahomi-logo.webp"
              alt="KISAHOMI"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-bold text-kisahomi-forest">
            Sign In to KISAHOMI
          </h1>
          <p className="mt-1 text-xs text-kisahomi-muted">
            Access your buyer orders, trade account, or KISAHOMI Operations Hub.
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Continue with Google */}
        <button
          type="button"
          disabled={googleLoading}
          onClick={handleGoogleSignIn}
          className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl border border-kisahomi-forest/20 bg-white px-4 py-2.5 text-sm font-semibold text-kisahomi-ink transition hover:bg-kisahomi-cream"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.48-1.12 2.74-2.38 3.58v2.98h3.85c2.25-2.07 3.57-5.13 3.57-8.59z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.98c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.27v3.08C3.24 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.25 14.29A7.18 7.18 0 0 1 4.87 12c0-.79.14-1.56.38-2.29V6.63H1.27A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l3.98-3.08z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.7 1.27 6.63l3.98 3.08C6.2 6.87 8.86 4.75 12 4.75z"
            />
          </svg>
          {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-kisahomi-forest/10" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kisahomi-muted">
            or with email
          </span>
          <div className="h-px flex-1 bg-kisahomi-forest/10" />
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-kisahomi-ink">
              Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 w-full rounded-xl border border-kisahomi-forest/20 px-4 py-2.5 text-sm outline-none focus:border-kisahomi-forest focus:ring-2 focus:ring-kisahomi-gold/40"
            />
          </div>

          <PasswordInput
            id="password"
            name="password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />

          <button type="submit" disabled={loading} className="kisahomi-btn-primary w-full py-3">
            <Lock className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In with Email'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-kisahomi-muted">
          New to KISAHOMI?{' '}
          <Link href="/signup" className="font-bold text-kisahomi-forest hover:underline">
            Create a free account
          </Link>
        </p>

        <div className="mt-3 text-center">
          <Link href="/" className="text-xs font-semibold text-kisahomi-muted hover:underline">
            &larr; Return to KISAHOMI Home
          </Link>
        </div>
      </div>
    </div>
  );
}
