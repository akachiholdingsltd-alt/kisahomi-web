import { NextResponse } from 'next/server';
import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next');

  if (!code || !isServerSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  const user = data.user;

  const { data: profile } = await supabase
    .from('profiles')
    .select('app_role, must_change_password')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.must_change_password) {
    return NextResponse.redirect(`${origin}/auth/change-password`);
  }

  if (profile?.app_role) {
    return NextResponse.redirect(`${origin}${next && next.startsWith('/ops') ? next : '/ops'}`);
  }

  // Provision or sync buyer account preserving exact signup tier (consumer / retailer / wholesaler)
  if (isAdminSupabaseConfigured()) {
    const admin = createAdminClient();
    const meta = (user.user_metadata || {}) as Record<string, string | undefined>;
    const rawTier = meta.buyer_tier;
    const validTier: 'consumer' | 'retailer' | 'wholesaler' =
      rawTier === 'retailer' || rawTier === 'wholesaler' ? rawTier : 'consumer';

    const displayName =
      meta.full_name || meta.name || user.email?.split('@')[0] || 'KISAHOMI Member';

    const approvalStatus = meta.account_kind === 'outgrower' ? 'pending_review' : 'approved';

    const { data: existingCust } = await admin
      .from('customer_accounts')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!existingCust) {
      await admin.from('customer_accounts').insert({
        user_id: user.id,
        tier: validTier,
        business_name: meta.business_name || null,
        contact_name: displayName,
        phone: meta.phone || 'Not set',
        email: user.email || null,
        delivery_county: meta.delivery_county || 'Nairobi',
        approval_status: approvalStatus,
      });
    }
  }

  const destination = next && next.startsWith('/') ? next : '/account';
  return NextResponse.redirect(`${origin}${destination}`);
}
