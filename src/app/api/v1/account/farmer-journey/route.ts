import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';
import { isCustomPlanEligible } from '@/lib/farmer-journey';

const CreateExpenseSchema = z.object({
  expense_date: z.string().min(8).max(20).optional(),
  stage_number: z.number().int().min(1).max(6).default(1),
  category: z.string().min(2).max(60),
  description: z.string().min(2).max(240),
  amount_kes: z.number().min(0),
  paid_to: z.string().max(120).optional(),
  payment_status: z.enum(['paid', 'pending', 'partial']).default('paid'),
});

const CustomPlanSubmissionSchema = z.object({
  long_term_goal: z.string().min(4).max(600),
  crop_wishlist: z.array(z.string().min(1).max(80)).max(40),
  outside_scope_crops: z.array(z.string().min(1).max(80)).max(40),
  custom_wants: z.string().max(1000).optional(),
});

export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ journey: null, expenditures: [], benchmark: null });
    }

    const admin = createAdminClient();
    const { searchParams } = new URL(request.url);
    const requestedSiteCode = searchParams.get('site_code');

    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    const isExecutive = canSeePrivateFarmDetails(role);

    const { data: allStages, error: stageErr } = await admin
      .from('farmer_journey_stages')
      .select('*')
      .order('current_stage', { ascending: false });

    if (stageErr) {
      return NextResponse.json({
        journey: null,
        expenditures: [],
        benchmark: null,
        notice: 'Run Migration 012 & 013 in Supabase to activate Farmer Journey & Custom Plans.',
      });
    }

    const stages = allStages || [];
    const userEmail = (user.email || '').toLowerCase();

    const myJourney =
      requestedSiteCode && isExecutive
        ? stages.find((s) => s.site_code === requestedSiteCode) || null
        : stages.find((s) => (s.farmer_email || '').toLowerCase() === userEmail) || null;

    if (!myJourney) {
      return NextResponse.json({ journey: null, expenditures: [], benchmark: null });
    }

    // Strictly anonymized network benchmark (never exposes other farmers' names or private spend)
    const totalFarms = stages.length;
    const stageCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const s of stages) {
      for (let st = 1; st <= 6; st++) {
        if (Number(s.current_stage || 1) >= st) {
          stageCounts[st] += 1;
        }
      }
    }

    const myStage = Number(myJourney.current_stage || 1);
    const peers = stages.filter((s) => s.site_code !== myJourney.site_code);
    const farmsBehind = peers.filter((p) => Number(p.current_stage || 1) < myStage).length;
    const farmsSameStage = peers.filter((p) => Number(p.current_stage || 1) === myStage).length;
    const farmsAhead = peers.filter((p) => Number(p.current_stage || 1) > myStage).length;
    const aheadPercent = peers.length > 0 ? Math.round((farmsBehind / peers.length) * 100) : 100;

    const { data: expenses } = await admin
      .from('farmer_expenditures')
      .select('*')
      .eq('site_code', myJourney.site_code)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false });

    return NextResponse.json({
      journey: myJourney,
      expenditures: expenses || [],
      benchmark: {
        totalFarms,
        stageCounts,
        farmsBehind,
        farmsSameStage,
        farmsAhead,
        aheadPercent,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const userEmail = (user.email || '').toLowerCase();

    const { data: myJourney } = await admin
      .from('farmer_journey_stages')
      .select('site_code, farmer_email')
      .ilike('farmer_email', userEmail)
      .maybeSingle();

    if (!myJourney) {
      return NextResponse.json(
        { error: 'No outgrower farm profile is linked to this account yet.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = CreateExpenseSchema.safeParse({
      ...body,
      stage_number: Number(body.stage_number || 1),
      amount_kes: Number(body.amount_kes),
    });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete description and a valid KES amount.' }, { status: 400 });
    }

    const d = parsed.data;
    const { data: inserted, error } = await admin
      .from('farmer_expenditures')
      .insert({
        site_code: myJourney.site_code,
        farmer_email: myJourney.farmer_email,
        expense_date: d.expense_date || new Date().toISOString().slice(0, 10),
        stage_number: d.stage_number,
        category: d.category,
        description: d.description.trim(),
        amount_kes: d.amount_kes,
        paid_to: (d.paid_to || '').trim() || 'Farm Vendor / Self',
        payment_status: d.payment_status,
        is_kisahomi_service: false,
        created_by_email: userEmail,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: userEmail,
      actorRole: 'outgrower',
      action: 'farmer_log_expenditure',
      resourceType: 'farmer_expenditures',
      resourceId: inserted.id,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: { site_code: myJourney.site_code, amount_kes: d.amount_kes, category: d.category },
    });

    return NextResponse.json({ ok: true, expenditure: inserted });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const userEmail = (user.email || '').toLowerCase();

    const { data: myJourney } = await admin
      .from('farmer_journey_stages')
      .select('id, site_code, farmer_name, acreage, program_track')
      .ilike('farmer_email', userEmail)
      .maybeSingle();

    if (!myJourney) {
      return NextResponse.json({ error: 'No outgrower farm profile linked to this account.' }, { status: 403 });
    }

    if (!isCustomPlanEligible(Number(myJourney.acreage || 0), myJourney.program_track)) {
      return NextResponse.json(
        { error: 'Farms 2 acres and below follow the Standard KISAHOMI Program.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = CustomPlanSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter your long-term farm goal and crop wishlist.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { error } = await admin
      .from('farmer_journey_stages')
      .update({
        program_track: 'custom_plan',
        long_term_goal: d.long_term_goal.trim(),
        crop_wishlist: d.crop_wishlist,
        outside_scope_crops: d.outside_scope_crops,
        custom_wants: (d.custom_wants || '').trim() || null,
        wishlist_submitted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', myJourney.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Notify KISAHOMI Management to review wishlist & set custom fee quote
    await admin.from('notifications').insert({
      title: `Custom Farm Plan & Crop Wishlist Submitted — ${myJourney.farmer_name}`,
      body: `${myJourney.farmer_name} (${myJourney.site_code}, ${Number(myJourney.acreage).toFixed(2)} ac) updated their farm goals & crop wishlist. Review in Ops Hub → Farmer Stages & Spend to set their custom fee quote.`,
      kind: 'alert',
      link_href: '/ops/farmer-journey',
      target_audience: 'management',
    });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: userEmail,
      actorRole: 'outgrower',
      action: 'farmer_submit_custom_plan_wishlist',
      resourceType: 'farmer_journey_stages',
      resourceId: myJourney.site_code,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: {
        crop_wishlist: d.crop_wishlist,
        outside_scope_crops: d.outside_scope_crops,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const userEmail = (user.email || '').toLowerCase();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing expense id.' }, { status: 400 });

    const { data: row } = await admin
      .from('farmer_expenditures')
      .select('id, farmer_email, is_kisahomi_service')
      .eq('id', id)
      .maybeSingle();

    if (!row) return NextResponse.json({ error: 'Expense not found.' }, { status: 404 });
    if ((row.farmer_email || '').toLowerCase() !== userEmail) {
      return NextResponse.json({ error: 'You can only remove your own logged expenses.' }, { status: 403 });
    }
    if (row.is_kisahomi_service) {
      return NextResponse.json(
        { error: 'Verified KISAHOMI service invoices can only be adjusted by KISAHOMI Management.' },
        { status: 403 }
      );
    }

    const { error } = await admin.from('farmer_expenditures').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
