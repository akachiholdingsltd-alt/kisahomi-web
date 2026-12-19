import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';
import { getStageServiceFee } from '@/lib/farmer-journey';

const StageUpdateSchema = z.object({
  id: z.string().min(1),
  current_stage: z.number().int().min(1).max(6),
  acreage: z.number().min(0).optional(),
  farmer_email: z.string().email().nullable().optional(),
  notes: z.string().max(400).nullable().optional(),
  auto_log_service_fee: z.boolean().optional(),
  transport_kes: z.number().min(0).optional(),
});

const AdminExpenseSchema = z.object({
  action: z.literal('add_expense'),
  site_code: z.string().min(2),
  farmer_email: z.string().nullable().optional(),
  expense_date: z.string().optional(),
  stage_number: z.number().int().min(1).max(6),
  category: z.string().min(2),
  description: z.string().min(2).max(240),
  amount_kes: z.number().min(0),
  paid_to: z.string().optional(),
  payment_status: z.enum(['paid', 'pending', 'partial']).default('paid'),
  is_kisahomi_service: z.boolean().default(true),
});

const AdminAddFarmSchema = z.object({
  action: z.literal('add_farm'),
  site_code: z.string().min(3),
  farmer_name: z.string().min(2),
  farmer_email: z.string().email().nullable().optional(),
  acreage: z.number().min(0),
  current_stage: z.number().int().min(1).max(6).default(1),
  notes: z.string().max(400).optional(),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ farms: [], expenditures: [] });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canSeePrivateFarmDetails(role)) {
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins and Management can view all farmer stages and expenditures.' },
        { status: 403 }
      );
    }

    const [farmsRes, expRes] = await Promise.all([
      admin.from('farmer_journey_stages').select('*').order('current_stage', { ascending: false }).order('farmer_name', { ascending: true }),
      admin.from('farmer_expenditures').select('*').order('expense_date', { ascending: false }).order('created_at', { ascending: false }).limit(250),
    ]);

    if (farmsRes.error) {
      return NextResponse.json({
        farms: [],
        expenditures: [],
        notice: 'Run Migration 012 in Supabase SQL Editor to activate Farmer Stages & Expenditures.',
      });
    }

    return NextResponse.json({
      farms: farmsRes.data || [],
      expenditures: expRes.data || [],
    });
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
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canSeePrivateFarmDetails(role)) {
      return NextResponse.json({ error: 'Restricted to Super Admins and Management.' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = StageUpdateSchema.safeParse({
      ...body,
      current_stage: Number(body.current_stage),
      acreage: body.acreage !== undefined && body.acreage !== '' ? Number(body.acreage) : undefined,
      transport_kes: body.transport_kes !== undefined && body.transport_kes !== '' ? Number(body.transport_kes) : undefined,
    });

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid stage update payload.' }, { status: 400 });
    }

    const d = parsed.data;
    const { data: existing } = await admin
      .from('farmer_journey_stages')
      .select('*')
      .eq('id', d.id)
      .maybeSingle();

    if (!existing) return NextResponse.json({ error: 'Farmer record not found.' }, { status: 404 });

    const today = new Date().toISOString().slice(0, 10);
    const updatePayload: Record<string, unknown> = {
      current_stage: d.current_stage,
      updated_at: new Date().toISOString(),
    };
    if (d.acreage !== undefined) updatePayload.acreage = d.acreage;
    if (d.farmer_email !== undefined) updatePayload.farmer_email = d.farmer_email;
    if (d.notes !== undefined) updatePayload.notes = d.notes;

    const stageCol = `stage_${d.current_stage}_completed_at`;
    if (!existing[stageCol]) {
      updatePayload[stageCol] = today;
    }

    const { error } = await admin.from('farmer_journey_stages').update(updatePayload).eq('id', d.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Sync email onto existing expenditures if email was newly linked
    if (d.farmer_email && d.farmer_email !== existing.farmer_email) {
      await admin
        .from('farmer_expenditures')
        .update({ farmer_email: d.farmer_email })
        .eq('site_code', existing.site_code);
    }

    // Optionally auto-log standard KISAHOMI service fee for Stage 1 or Stage 2
    const effectiveAcreage = d.acreage !== undefined ? d.acreage : Number(existing.acreage || 1);
    const effectiveEmail = d.farmer_email !== undefined ? d.farmer_email : existing.farmer_email;

    if (d.auto_log_service_fee && (d.current_stage === 1 || d.current_stage === 2)) {
      const fee = getStageServiceFee(d.current_stage, effectiveAcreage);
      if (fee) {
        const category = d.current_stage === 1 ? 'site_visit_soil_leaf' : 'design_mapping_pegging';
        const description =
          d.current_stage === 1
            ? `Site Visit — Soil Test & Leaf Brix Test (${fee.label})`
            : `Site Design, Mapping & Pegging (${fee.label})`;

        const { data: dup } = await admin
          .from('farmer_expenditures')
          .select('id')
          .eq('site_code', existing.site_code)
          .eq('stage_number', d.current_stage)
          .eq('category', category)
          .eq('is_kisahomi_service', true)
          .maybeSingle();

        if (!dup) {
          await admin.from('farmer_expenditures').insert({
            site_code: existing.site_code,
            farmer_email: effectiveEmail,
            expense_date: today,
            stage_number: d.current_stage,
            category,
            description,
            amount_kes: fee.amountKes,
            paid_to: 'KISAHOMI',
            payment_status: 'paid',
            is_kisahomi_service: true,
            created_by_email: user.email || 'admin',
          });
        }
      }
    }

    if (d.transport_kes && d.transport_kes > 0) {
      await admin.from('farmer_expenditures').insert({
        site_code: existing.site_code,
        farmer_email: effectiveEmail,
        expense_date: today,
        stage_number: d.current_stage,
        category: 'transport',
        description: `Site Visit Transport (Stage ${d.current_stage})`,
        amount_kes: d.transport_kes,
        paid_to: 'KISAHOMI / Transport',
        payment_status: 'paid',
        is_kisahomi_service: true,
        created_by_email: user.email || 'admin',
      });
    }

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'admin',
      actorRole: role,
      action: 'update_farmer_journey_stage',
      resourceType: 'farmer_journey_stages',
      resourceId: existing.site_code,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: { current_stage: d.current_stage, auto_log_service_fee: Boolean(d.auto_log_service_fee) },
    });

    return NextResponse.json({ ok: true });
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
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canSeePrivateFarmDetails(role)) {
      return NextResponse.json({ error: 'Restricted to Super Admins and Management.' }, { status: 403 });
    }

    const body = await request.json();

    if (body.action === 'add_farm') {
      const parsed = AdminAddFarmSchema.safeParse({
        ...body,
        acreage: Number(body.acreage || 0),
        current_stage: Number(body.current_stage || 1),
      });
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all farm journey fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const today = new Date().toISOString().slice(0, 10);
      const { error } = await admin.from('farmer_journey_stages').insert({
        site_code: d.site_code.trim().toUpperCase(),
        farmer_name: d.farmer_name.trim(),
        farmer_email: d.farmer_email || null,
        acreage: d.acreage,
        current_stage: d.current_stage,
        stage_1_completed_at: d.current_stage >= 1 ? today : null,
        stage_2_completed_at: d.current_stage >= 2 ? today : null,
        notes: d.notes || null,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'add_expense') {
      const parsed = AdminExpenseSchema.safeParse({
        ...body,
        stage_number: Number(body.stage_number || 1),
        amount_kes: Number(body.amount_kes),
      });
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please enter a valid expense description and amount.' }, { status: 400 });
      }
      const d = parsed.data;
      const { error } = await admin.from('farmer_expenditures').insert({
        site_code: d.site_code,
        farmer_email: d.farmer_email || null,
        expense_date: d.expense_date || new Date().toISOString().slice(0, 10),
        stage_number: d.stage_number,
        category: d.category,
        description: d.description.trim(),
        amount_kes: d.amount_kes,
        paid_to: (d.paid_to || 'KISAHOMI').trim(),
        payment_status: d.payment_status,
        is_kisahomi_service: d.is_kisahomi_service,
        created_by_email: user.email || 'admin',
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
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
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canSeePrivateFarmDetails(role)) {
      return NextResponse.json({ error: 'Restricted to Super Admins and Management.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const expenseId = searchParams.get('expense_id');
    if (!expenseId) return NextResponse.json({ error: 'Missing expense_id.' }, { status: 400 });

    const { error } = await admin.from('farmer_expenditures').delete().eq('id', expenseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
