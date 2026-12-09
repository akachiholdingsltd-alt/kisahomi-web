import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';

/**
 * Returns Farm Issues & Daily Activity Logs strictly for:
 * - The specific farm owner (matching owner_email), OR
 * - Management / Super Admins.
 * Consumers, retailers, wholesalers, partners, and other farmers receive empty arrays.
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email) {
      return NextResponse.json({ issues: [], dailyLogs: [] }, { status: 401 });
    }
    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ issues: [], dailyLogs: [] });
    }

    const admin = createAdminClient();
    const userEmail = user.email.toLowerCase();

    const { data: prof } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const isManagement = prof?.is_active ? canSeePrivateFarmDetails(prof.app_role) : false;

    if (isManagement) {
      const [issuesRes, logsRes] = await Promise.all([
        admin.from('farm_issue_reports').select('*').order('created_at', { ascending: false }).limit(20),
        admin.from('farm_daily_activity_logs').select('*').order('log_date', { ascending: false }).order('created_at', { ascending: false }).limit(20),
      ]);
      return NextResponse.json({
        issues: issuesRes.data || [],
        dailyLogs: logsRes.data || [],
      });
    }

    const [issuesRes, logsRes] = await Promise.all([
      admin
        .from('farm_issue_reports')
        .select('*')
        .ilike('owner_email', userEmail)
        .order('created_at', { ascending: false })
        .limit(30),
      admin
        .from('farm_daily_activity_logs')
        .select('*')
        .ilike('owner_email', userEmail)
        .order('log_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

    return NextResponse.json({
      issues: issuesRes.data || [],
      dailyLogs: logsRes.data || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
