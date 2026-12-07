'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import PasswordInput from '@/components/PasswordInput';
import { Lock } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError('Supabase environment variables are not configured yet. Add them in Vercel or .env.local.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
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
          .select('must_change_password')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile?.must_change_password) {
          router.push('/auth/change-password');
          router.refresh();
          return;
        }
      }

      router.push('/ops');
      router.refresh();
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
            <img
              src="/brand/kisahomi-logo.webp"
              alt="KISAHOMI"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-bold text-kisahomi-forest">
            KISAHOMI Operations Login
          </h1>
          <p className="mt-1 text-xs text-kisahomi-muted">
            Sign in with your KISAHOMI staff, director, or partner account.
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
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
              placeholder="name@kisahomi.com"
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
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-kisahomi-muted">
          First time signing in with a temporary password? You will be prompted to create a
          personal password immediately after login.
        </p>

        <div className="mt-4 text-center">
          <Link href="/" className="text-xs font-semibold text-kisahomi-forest hover:underline">
            &larr; Return to KISAHOMI Home
          </Link>
        </div>
      </div>
    </div>
  );
}
