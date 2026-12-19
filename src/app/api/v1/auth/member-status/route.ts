import { NextResponse } from 'next/server';
import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';

export async function GET() {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({
      signedIn: false,
      isInternalMember: false,
      appRole: null,
      department: null,
      displayName: null,
      canSeePrivateFarms: false,
      seedlingDiscountPct: 0,
      productServiceDiscountPct: 0,
    });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        signedIn: false,
        isInternalMember: false,
        appRole: null,
        department: null,
        displayName: null,
        canSeePrivateFarms: false,
        seedlingDiscountPct: 0,
        productServiceDiscountPct: 0,
      });
    }

    let isInternalMember = false;
    let memberRole = 'buyer';
    let appRole: string | null = null;
    let department: string | null = null;
    let displayName: string | null = null;

    // Check 1: KISAHOMI staff / farm manager in profiles
    const { data: profile } = await supabase
      .from('profiles')
      .select('app_role, department, display_name, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.is_active && profile?.app_role) {
      appRole = profile.app_role;
      department = profile.department || null;
      displayName = profile.display_name || user.email || null;
      if (profile.app_role === 'farm_hand') {
        isInternalMember = false;
        memberRole = 'Farm Hand';
      } else {
        isInternalMember = true;
        memberRole = 'KISAHOMI Network Member';
      }
    }

    // Check 2: Verified outgrower farmer in outgrowers or user_metadata
    if (!isInternalMember && isAdminSupabaseConfigured()) {
      const admin = createAdminClient();
      const meta = (user.user_metadata || {}) as Record<string, string | undefined>;
      if (meta.account_kind === 'outgrower' && meta.outgrower_verified === 'true') {
        isInternalMember = true;
        memberRole = 'Verified KISAHOMI Outgrower Farmer';
      } else {
        if (meta.phone) {
          const { data: outgrower } = await admin
            .from('outgrowers')
            .select('id, full_name')
            .eq('phone', meta.phone)
            .maybeSingle();
          if (outgrower) {
            isInternalMember = true;
            memberRole = 'Verified KISAHOMI Outgrower Farmer';
          }
        }
        if (!isInternalMember && user.email) {
          const { data: txMatch } = await admin
            .from('outgrower_payout_transactions')
            .select('id')
            .ilike('outgrower_email', user.email)
            .limit(1)
            .maybeSingle();
          if (txMatch) {
            isInternalMember = true;
            memberRole = 'Verified KISAHOMI Outgrower Farmer';
          }
        }
      }
    }

    return NextResponse.json({
      signedIn: true,
      isInternalMember,
      memberLabel: memberRole,
      appRole,
      isFarmHand: appRole === 'farm_hand',
      department,
      displayName,
      canSeePrivateFarms: canSeePrivateFarmDetails(appRole),
      seedlingDiscountPct: isInternalMember ? 30 : 0,
      productServiceDiscountPct: isInternalMember ? 15 : 0,
    });
  } catch {
    return NextResponse.json({
      signedIn: false,
      isInternalMember: false,
      appRole: null,
      department: null,
      displayName: null,
      canSeePrivateFarms: false,
      seedlingDiscountPct: 0,
      productServiceDiscountPct: 0,
    });
  }
}
