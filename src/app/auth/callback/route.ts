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

  // Check if user is KISAHOMI staff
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

  // Otherwise ensure a buyer customer_accounts row exists for Google Sign-In users
  if (isAdminSupabaseConfigured()) {
    const admin = createAdminClient();
    const { data: existingCust } = await admin
      .from('customer_accounts')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!existingCust) {
      const displayName =
        (user.user_metadata?.full_name as string) ||
        (user.user_metadata?.name as string) ||
        user.email?.split('@')[0] ||
        'KISAHOMI Member';

      await admin.from('customer_accounts').insert({
        user_id: user.id,
        tier: 'consumer',
        contact_name: displayName,
        phone: (user.user_metadata?.phone as string) || 'Not set',
        email: user.email || null,
        delivery_county: 'Nairobi',
        approval_status: 'approved',
      });
    }
  }

  const destination = next && next.startsWith('/') ? next : '/account';
  return NextResponse.redirect(`${origin}${destination}`);
}
