import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canViewAuditLogs } from '@/lib/rbac';

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ logs: [], authorized: true });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canViewAuditLogs(role)) {
      return NextResponse.json(
        { error: 'Forbidden: Only Super Admins, Directors, and Auditors may inspect security audit logs.' },
        { status: 403 }
      );
    }

    const { data, error } = await admin
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(150);

    if (error) {
      return NextResponse.json({ logs: [], notice: 'Run Migration 003 in Supabase to activate audit_logs.' });
    }

    return NextResponse.json({ logs: data || [], authorized: true, appRole: role });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
