'use client';

import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

/**
 * Performs a complete client + server sign-out so a user can immediately
 * switch to a different account (e.g. Retailer -> Consumer or Staff -> Farmer)
 * without stale Supabase cookies or localStorage bouncing them back.
 */
export async function performFullSignOut(redirectTo = '/login?signed_out=1') {
  try {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: 'global' }).catch(() => {});
    }
  } catch {
    // continue cleanup
  }

  // Clear any Supabase localStorage / sessionStorage keys
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      const toRemove: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k && (k.startsWith('sb-') || k.includes('supabase'))) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => store.removeItem(k));
    }
  } catch {
    // ignore storage errors
  }

  // Expire any accessible sb-* cookies on the client
  try {
    document.cookie.split(';').forEach((c) => {
      const name = c.split('=')[0]?.trim();
      if (name && (name.startsWith('sb-') || name.includes('supabase'))) {
        document.cookie = `${name}=; Max-Age=0; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      }
    });
  } catch {
    // ignore
  }

  // Also clear httpOnly/server cookies via API
  try {
    await fetch('/api/v1/auth/signout', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    });
  } catch {
    // ignore
  }

  window.location.replace(redirectTo);
}
