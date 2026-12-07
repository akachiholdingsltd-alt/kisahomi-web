'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import PasswordInput from '@/components/PasswordInput';
import { UserPlus, CheckCircle2 } from 'lucide-react';

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    contact_name: '',
    tier: 'consumer' as 'consumer' | 'retailer' | 'wholesaler',
    business_name: '',
    phone: '',
    delivery_county: 'Nairobi',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);

  async function handleGoogleSignUp() {
    setError(null);
    if (!isSupabaseConfigured()) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (oauthErr) throw new Error(oauthErr.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-up failed.');
      setGoogleLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!isSupabaseConfigured()) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: form.contact_name,
            phone: form.phone,
            buyer_tier: form.tier,
          },
        },
      });

      if (signUpError) throw new Error(signUpError.message);

      if (data.session) {
        await fetch('/api/v1/auth/register-customer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contact_name: form.contact_name,
            tier: form.tier,
            business_name: form.business_name,
            phone: form.phone,
            delivery_county: form.delivery_county,
          }),
        });
        router.push('/account');
        router.refresh();
      } else {
        setEmailSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-lg flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-kisahomi-forest/15 bg-white p-8 shadow-sm">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-kisahomi-forest">
            Create Your KISAHOMI Account
          </h1>
          <p className="mt-1 text-xs text-kisahomi-muted">
            Track orders, unlock Retailer &amp; Wholesaler pricing, and access regenerative tools.
          </p>
        </div>

        {emailSent ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-5 text-sm text-kisahomi-forest">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
            <div>
              <p className="font-bold">Check your email to confirm your account</p>
              <p className="mt-1 text-xs text-kisahomi-muted">
                We sent a confirmation link to <strong>{form.email}</strong>. Click it to sign in
                automatically.
              </p>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={googleLoading}
              onClick={handleGoogleSignUp}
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
              {googleLoading ? 'Connecting to Google...' : 'Sign up with Google'}
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-kisahomi-forest/10" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-kisahomi-muted">
                or register with email
              </span>
              <div className="h-px flex-1 bg-kisahomi-forest/10" />
            </div>

            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-kisahomi-ink">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.contact_name}
                    onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-kisahomi-ink">
                    Account Type
                  </label>
                  <select
                    value={form.tier}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tier: e.target.value as 'consumer' | 'retailer' | 'wholesaler',
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                  >
                    <option value="consumer">Consumer / Household</option>
                    <option value="retailer">Retailer (10+ MOQ)</option>
                    <option value="wholesaler">Wholesaler / Bulk (50+ MOQ)</option>
                  </select>
                </div>
              </div>

              {form.tier !== 'consumer' && (
                <div>
                  <label className="block text-xs font-semibold text-kisahomi-ink">
                    Business / Store / Hotel Name
                  </label>
                  <input
                    type="text"
                    value={form.business_name}
                    onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2 text-sm"
                  />
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-kisahomi-ink">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+254 7XX XXX XXX"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-kisahomi-ink">County</label>
                  <select
                    value={form.delivery_county}
                    onChange={(e) => setForm({ ...form, delivery_county: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Nairobi">Nairobi</option>
                    <option value="Siaya">Siaya</option>
                    <option value="Kisumu">Kisumu</option>
                    <option value="Homa Bay">Homa Bay</option>
                    <option value="Migori">Migori</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-kisahomi-ink">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2 text-sm"
                />
              </div>

              <PasswordInput
                id="signup-password"
                name="password"
                label="Password (min 8 characters)"
                value={form.password}
                onChange={(v) => setForm({ ...form, password: v })}
                autoComplete="new-password"
              />

              <PasswordInput
                id="signup-confirm"
                name="confirmPassword"
                label="Confirm Password"
                value={form.confirmPassword}
                onChange={(v) => setForm({ ...form, confirmPassword: v })}
                autoComplete="new-password"
              />

              <button type="submit" disabled={loading} className="kisahomi-btn-primary w-full py-3">
                <UserPlus className="h-4 w-4" />
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-xs text-kisahomi-muted">
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-kisahomi-forest hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
