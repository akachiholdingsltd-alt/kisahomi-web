import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ costSheets: [], jobExpenses: [] });
    }
    const admin = createAdminClient();
    const [sheetsRes, jobsRes] = await Promise.all([
      admin.from('production_cost_sheets').select('*').order('created_at', { ascending: false }).limit(100),
      admin.from('order_job_expenses').select('*').order('created_at', { ascending: false }).limit(100),
    ]);

    return NextResponse.json({
      costSheets: sheetsRes.data || [],
      jobExpenses: jobsRes.data || [],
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

    const body = await request.json();
    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();

    if (body.kind === 'cost_sheet') {
      const batchUnits = Math.max(1, Number(body.batch_units || 1));
      const monthlySalary = Math.max(0, Number(body.monthly_salary_kes || 0));
      const workingDays = Math.max(1, Number(body.working_days_per_month || 26));
      const daysSpent = Math.max(0, Number(body.days_spent || 0));
      const sellingPrice = Math.max(0, Number(body.selling_price_kes || 0));
      const materials: Array<{ label: string; amount_kes: number }> = Array.isArray(body.materials_breakdown)
        ? body.materials_breakdown.map((m: { label?: string; amount_kes?: number }) => ({
            label: String(m.label || 'Input'),
            amount_kes: Math.max(0, Number(m.amount_kes || 0)),
          }))
        : [];

      const dailyWage = monthlySalary / workingDays;
      const labourCost = Number((dailyWage * daysSpent).toFixed(2));
      const totalMaterials = Number(
        materials.reduce((sum, m) => sum + m.amount_kes, 0).toFixed(2)
      );
      const totalBatchCost = Number((labourCost + totalMaterials).toFixed(2));
      const costPerUnit = Number((totalBatchCost / batchUnits).toFixed(4));
      const grossProfitPerUnit = Number((sellingPrice - costPerUnit).toFixed(4));
      const marginPct =
        sellingPrice > 0 ? Number(((grossProfitPerUnit / sellingPrice) * 100).toFixed(2)) : 0;

      const { data: inserted, error } = await admin
        .from('production_cost_sheets')
        .insert({
          item_code: String(body.item_code || 'KSH-SDL-HIB').toUpperCase(),
          item_name: String(body.item_name || 'Hibiscus Seedlings'),
          site_label: String(body.site_label || 'KISAHOMI Core Block'),
          batch_units: batchUnits,
          unit_label: String(body.unit_label || 'seedlings'),
          monthly_salary_kes: monthlySalary,
          working_days_per_month: workingDays,
          days_spent: daysSpent,
          labour_cost_kes: labourCost,
          materials_breakdown: materials,
          total_materials_kes: totalMaterials,
          total_batch_cost_kes: totalBatchCost,
          cost_per_unit_kes: costPerUnit,
          selling_price_kes: sellingPrice,
          gross_profit_per_unit_kes: grossProfitPerUnit,
          margin_pct: marginPct,
          created_by_email: user.email || 'staff@kisahomi.com',
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        action: 'create_production_cost_sheet',
        resourceType: 'production_cost_sheets',
        resourceId: inserted?.id || String(body.item_code),
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: { item_code: body.item_code, cost_per_unit_kes: costPerUnit, margin_pct: marginPct },
      });

      return NextResponse.json({ ok: true, sheet: inserted });
    }

    if (body.kind === 'order_job') {
      const revenue = Math.max(0, Number(body.revenue_kes || 0));
      const prodCost = Math.max(0, Number(body.production_cost_kes || 0));
      const aggTransport = Math.max(0, Number(body.aggregation_transport_kes || 0));
      const packaging = Math.max(0, Number(body.packaging_kes || 0));
      const delivery = Math.max(0, Number(body.delivery_kes || 0));
      const other = Math.max(0, Number(body.other_expenses_kes || 0));
      const grossProfit = Number((revenue - prodCost).toFixed(2));
      const netProfit = Number((revenue - prodCost - aggTransport - packaging - delivery - other).toFixed(2));

      const { data: inserted, error } = await admin
        .from('order_job_expenses')
        .insert({
          job_ref: String(body.job_ref || `JOB-${Date.now().toString().slice(-6)}`).toUpperCase(),
          item_code: body.item_code ? String(body.item_code).toUpperCase() : null,
          item_name: String(body.item_name || 'Order Item'),
          quantity: Math.max(1, Number(body.quantity || 1)),
          revenue_kes: revenue,
          production_cost_kes: prodCost,
          aggregation_transport_kes: aggTransport,
          packaging_kes: packaging,
          delivery_kes: delivery,
          other_expenses_kes: other,
          gross_profit_kes: grossProfit,
          net_profit_kes: netProfit,
          status: body.status === 'delivered_closed' ? 'delivered_closed' : 'open',
          logged_by_email: user.email || 'staff@kisahomi.com',
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, job: inserted });
    }

    return NextResponse.json({ error: 'Unsupported costing kind.' }, { status: 400 });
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

    const body = await request.json();
    if (!body.id) return NextResponse.json({ error: 'Job ID required.' }, { status: 400 });
    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });

    const admin = createAdminClient();
    const { data: existing } = await admin
      .from('order_job_expenses')
      .select('*')
      .eq('id', body.id)
      .single();

    if (!existing) return NextResponse.json({ error: 'Job not found.' }, { status: 404 });

    const revenue = Number(body.revenue_kes ?? existing.revenue_kes);
    const prodCost = Number(body.production_cost_kes ?? existing.production_cost_kes);
    const aggTransport = Number(body.aggregation_transport_kes ?? existing.aggregation_transport_kes);
    const packaging = Number(body.packaging_kes ?? existing.packaging_kes);
    const delivery = Number(body.delivery_kes ?? existing.delivery_kes);
    const other = Number(body.other_expenses_kes ?? existing.other_expenses_kes);
    const grossProfit = Number((revenue - prodCost).toFixed(2));
    const netProfit = Number((revenue - prodCost - aggTransport - packaging - delivery - other).toFixed(2));

    const { error } = await admin
      .from('order_job_expenses')
      .update({
        revenue_kes: revenue,
        production_cost_kes: prodCost,
        aggregation_transport_kes: aggTransport,
        packaging_kes: packaging,
        delivery_kes: delivery,
        other_expenses_kes: other,
        gross_profit_kes: grossProfit,
        net_profit_kes: netProfit,
        status: body.status || existing.status,
      })
      .eq('id', body.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
