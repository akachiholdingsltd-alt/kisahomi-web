'use client';

import { useEffect, useState } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { Lock, CheckCircle2, AlertTriangle, Eye, EyeOff } from 'lucide-react';

const TEMP_PASSWORDS = ['Kisahomi2026@', 'Success2027@'];

export default function FirstLoginPasswordPrompt() {
  const [mustChange, setMustChange] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();

    async function checkUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setMustChange(false);
        return;
      }
      setUserEmail(user.email || '');

      const metaFlag = Boolean(user.user_metadata?.must_change_password);
      if (metaFlag) {
        setMustChange(true);
        return;
      }

      const { data: prof } = await supabase
        .from('profiles')
        .select('must_change_password')
        .eq('id', user.id)
        .maybeSingle();

      if (prof?.must_change_password) {
        setMustChange(true);
      } else {
        setMustChange(false);
      }
    }

    checkUser();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        checkUser();
      } else {
        setMustChange(false);
      }
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('Your new password must be at least 8 characters long.');
      return;
    }
    if (TEMP_PASSWORDS.includes(newPassword.trim())) {
      setError('Please choose a new personal password different from your temporary initial password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter carefully.');
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error: upErr } = await supabase.auth.updateUser({
      password: newPassword,
      data: { must_change_password: false },
    });

    if (upErr) {
      setSaving(false);
      setError(upErr.message || 'Could not update password. Please try again.');
      return;
    }

    await fetch('/api/v1/auth/clear-password-flag', { method: 'POST' }).catch(() => {});

    setSaving(false);
    setSuccess(true);
    setTimeout(() => {
      setMustChange(false);
      setSuccess(false);
      setNewPassword('');
      setConfirmPassword('');
      window.dispatchEvent(new Event('kisahomi:password-changed'));
    }, 1200);
  }

  if (!mustChange) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-kisahomi-gold/40 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-kisahomi-forest text-kisahomi-gold">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-leaf">
              First-Login Security Step
            </p>
            <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
              Set Your Private Password
            </h2>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-kisahomi-muted">
          Welcome to KISAHOMI (<strong className="text-kisahomi-ink">{userEmail}</strong>). For your
          account security, please replace your temporary initial password with your own private
          password before continuing.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {success ? (
          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Password updated! Opening your KISAHOMI dashboard...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-kisahomi-forest">
                New Private Password (min 8 characters)
              </label>
              <div className="relative mt-1">
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter a strong personal password"
                  className="w-full rounded-xl border border-kisahomi-forest/25 px-3.5 py-2.5 pr-10 text-sm focus:border-kisahomi-forest focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-kisahomi-muted hover:text-kisahomi-forest"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-kisahomi-forest">
                Confirm New Password
              </label>
              <input
                type={showPwd ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/25 px-3.5 py-2.5 text-sm focus:border-kisahomi-forest focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-2 w-full rounded-full bg-kisahomi-forest py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-kisahomi-forest-light disabled:opacity-50"
            >
              {saving ? 'Updating Password...' : 'Save New Password & Continue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
