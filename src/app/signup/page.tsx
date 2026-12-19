'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import {
  KENYA_47_COUNTIES,
  KISAHOMI_FOUR_COUNTIES,
  isWithinKisahomiFourCounties,
} from '@/lib/kenya-counties';
import PasswordInput from '@/components/PasswordInput';
import HumanCheck, { type HumanCheckValue } from '@/components/HumanCheck';
import { UserPlus, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';

type AccountMode = 'consumer' | 'retailer' | 'wholesaler' | 'outgrower';

export default function SignUpPage() {
  const router = useRouter();
  const [accountMode, setAccountMode] = useState<AccountMode>('consumer');

  const [form, setForm] = useState({
    contact_name: '',
    business_name: '',
    phone: '',
    delivery_county: 'Nairobi',
    outgrower_county: 'Siaya',
    sub_county: '',
    village: '',
    id_or_passport: '',
    acreage: '0.5',
    focus_crops: 'Hibiscus, Moringa, Indigenous Vegetables',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [idFile, setIdFile] = useState<File | null>(null);
  const [gps, setGps] = useState<{ lat: number; lng: number; valid: boolean } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [humanCheck, setHumanCheck] = useState<HumanCheckValue>({ a: 4, b: 3, answer: '', honeypot: '', verified: false });
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function verifyFarmGps() {
    if (!navigator.geolocation) {
      setError('Location services are not available on this device.');
      return;
    }
    setGpsLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const valid = isWithinKisahomiFourCounties(lat, lng);
        setGps({ lat, lng, valid });
        setGpsLoading(false);
        if (!valid) {
          setError(
            'Your current GPS location is outside Siaya, Kisumu, Homa Bay, and Migori Counties. Outgrower onboarding is geo-locked to farms inside these 4 counties.'
          );
        }
      },
      () => {
        setGpsLoading(false);
        setError('Could not read GPS location. Please allow location access and try again.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleGoogleSignUp() {
    setError(null);
    if (!isSupabaseConfigured()) {
      setError('Authentication is currently unavailable.');
      return;
    }
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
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
      setError(err instanceof Error ? err.message : 'Google sign-up failed.');
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (accountMode === 'outgrower') {
      if (gps && !gps.valid) {
        setError(
          'Your GPS coordinates are outside the four KISAHOMI counties (Siaya, Kisumu, Homa Bay, Migori).'
        );
        return;
      }
      setLoading(true);
      try {
        const fd = new FormData();
        fd.append('full_name', form.contact_name);
        fd.append('email', form.email.trim());
        fd.append('phone', form.phone);
        fd.append('county', form.outgrower_county);
        fd.append('sub_county', form.sub_county);
        fd.append('village', form.village);
        fd.append('id_or_passport', form.id_or_passport);
        fd.append('acreage', form.acreage);
        fd.append('focus_crops', form.focus_crops);
        if (gps) {
          fd.append('lat', String(gps.lat));
          fd.append('lng', String(gps.lng));
        }
        if (idFile) fd.append('id_document', idFile);

        const res = await fetch('/api/v1/auth/outgrower-apply', {
          method: 'POST',
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Application could not be submitted.');

        setSuccessMsg(
          `Your KISAHOMI Member Farmer Application for ${form.village}, ${form.sub_county} (${form.outgrower_county} County) has been received for ID & village verification. Our Operations team will vet your details and contact you once approved.`
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not submit application.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!isSupabaseConfigured()) {
      setError('Authentication is currently unavailable.');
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
            buyer_tier: accountMode,
            business_name: form.business_name,
            phone: form.phone,
            delivery_county: form.delivery_county,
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
            tier: accountMode,
            business_name: form.business_name,
            phone: form.phone,
            delivery_county: form.delivery_county,
          }),
        });
        router.push('/account');
        router.refresh();
      } else {
        setSuccessMsg(
          `We sent a confirmation link to ${form.email}. Click it to activate your ${accountMode.toUpperCase()} account automatically.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-xl flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-kisahomi-forest/15 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-kisahomi-forest">
            Join KISAHOMI
          </h1>
          <p className="mt-1 text-xs text-kisahomi-muted">
            Buyers welcome from all 47 Counties of Kenya &bull; Member Farmers geo-locked to
            Siaya, Kisumu, Homa Bay &amp; Migori.
          </p>
        </div>

        {successMsg ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-5 text-sm text-kisahomi-forest">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
            <div>
              <p className="font-bold">Submission Received</p>
              <p className="mt-1 text-xs leading-relaxed text-kisahomi-muted">{successMsg}</p>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Account Role Selector */}
            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { id: 'consumer', label: 'Consumer' },
                  { id: 'retailer', label: 'Retailer' },
                  { id: 'wholesaler', label: 'Wholesaler' },
                  { id: 'outgrower', label: 'Member Farmer' },
                ] as { id: AccountMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setAccountMode(m.id);
                    setError(null);
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    accountMode === m.id
                      ? 'border-kisahomi-forest bg-kisahomi-forest text-kisahomi-cream'
                      : 'border-kisahomi-forest/20 bg-white text-kisahomi-forest hover:bg-kisahomi-sand/50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {accountMode !== 'outgrower' && (
              <>
                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleSignUp}
                  className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-kisahomi-forest/20 bg-white px-4 py-2.5 text-sm font-semibold text-kisahomi-ink transition hover:bg-kisahomi-cream"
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

                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-kisahomi-forest/10" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-kisahomi-muted">
                    or register with email
                  </span>
                  <div className="h-px flex-1 bg-kisahomi-forest/10" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {accountMode === 'outgrower' && (
                <div className="rounded-2xl border border-kisahomi-gold/40 bg-kisahomi-sand/60 p-4 text-xs text-kisahomi-forest">
                  <p className="flex items-center gap-1.5 font-bold">
                    <ShieldCheck className="h-4 w-4 text-kisahomi-leaf" />
                    KISAHOMI Member Farmer Application (4-County Vetting)
                  </p>
                  <p className="mt-1 text-kisahomi-muted">
                    Only farms located in <strong>Siaya, Kisumu, Homa Bay, or Migori</strong>{' '}
                    qualify. Our Operations team verifies your National ID / Passport, village, and
                    farm GPS before approval. Note: KISAHOMI Outgrower supply accounts cannot self-register — their logins are pre-created by KISAHOMI Admin.
                  </p>
                </div>
              )}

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
              </div>

              {(accountMode === 'retailer' || accountMode === 'wholesaler') && (
                <div>
                  <label className="block text-xs font-semibold text-kisahomi-ink">
                    Business / Store / Hotel Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.business_name}
                    onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3.5 py-2 text-sm"
                  />
                </div>
              )}

              {accountMode !== 'outgrower' ? (
                <div>
                  <label className="block text-xs font-semibold text-kisahomi-ink">
                    County (All 47 Counties of Kenya)
                  </label>
                  <select
                    value={form.delivery_county}
                    onChange={(e) => setForm({ ...form, delivery_county: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                  >
                    {KENYA_47_COUNTIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-kisahomi-ink">
                        Farm County (Locked)
                      </label>
                      <select
                        value={form.outgrower_county}
                        onChange={(e) => setForm({ ...form, outgrower_county: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                      >
                        {KISAHOMI_FOUR_COUNTIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-kisahomi-ink">
                        Sub-County
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Gem / Bondo / Uriri"
                        value={form.sub_county}
                        onChange={(e) => setForm({ ...form, sub_county: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-kisahomi-ink">
                        Village / Ward
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Mutumbu / Abom"
                        value={form.village}
                        onChange={(e) => setForm({ ...form, village: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-kisahomi-ink">
                        National ID or Passport Number
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="ID / Passport No."
                        value={form.id_or_passport}
                        onChange={(e) => setForm({ ...form, id_or_passport: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-kisahomi-ink">
                        Farm Acreage
                      </label>
                      <input
                        type="number"
                        step="0.125"
                        min="0.125"
                        required
                        value={form.acreage}
                        onChange={(e) => setForm({ ...form, acreage: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-kisahomi-ink">
                      Upload National ID or Passport Photo (For Village &amp; County Vetting)
                    </label>
                    <input
                      type="file"
                      required
                      accept="image/*,.pdf"
                      onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                      className="mt-1 block w-full text-xs text-kisahomi-muted file:mr-3 file:rounded-lg file:border-0 file:bg-kisahomi-sand file:px-3 py-1.5 file:font-semibold file:text-kisahomi-forest"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream px-3.5 py-2.5">
                    <div className="text-xs">
                      <p className="font-semibold text-kisahomi-forest">Farm GPS Geo-Verification</p>
                      <p className="text-[11px] text-kisahomi-muted">
                        {gps
                          ? gps.valid
                            ? `Verified inside 4-county zone (${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)})`
                            : 'Outside 4-county zone'
                          : 'Tap to verify your farm location'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={verifyFarmGps}
                      disabled={gpsLoading}
                      className="inline-flex items-center gap-1 rounded-lg bg-kisahomi-forest px-3 py-1.5 text-xs font-semibold text-kisahomi-cream"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      {gpsLoading ? 'Checking...' : 'Verify GPS'}
                    </button>
                  </div>
                </>
              )}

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

              {accountMode !== 'outgrower' && (
                <>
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
                </>
              )}

              <HumanCheck onChange={setHumanCheck} />
            <button type="submit" disabled={loading || !humanCheck.verified} className="kisahomi-btn-primary w-full py-3">
                <UserPlus className="h-4 w-4" />
                {loading
                  ? 'Submitting...'
                  : accountMode === 'outgrower'
                  ? 'Submit Member Farmer Application'
                  : `Create ${accountMode.charAt(0).toUpperCase() + accountMode.slice(1)} Account`}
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
