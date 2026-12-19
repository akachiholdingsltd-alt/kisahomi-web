import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const OwnerBlockEnum = z.enum([
  'kisahomi_hq',
  'kisahomi_farm_sites',
  'outgrower',
  'county_hub',
  'distribution_hub',
]);

const SiteTypeEnum = z.enum([
  'hq_hub',
  'farm_block',
  'county_hub',
  'outgrower_farm',
  'sub_outgrower',
  'institutional_school',
  'packaging_distribution_hub',
]);

const FarmerProgramTierEnum = z.enum(['member_farmer', 'kisahomi_outgrower', 'hq_hub']);

const SiteSchema = z.object({
  kind: z.literal('site'),
  code: z.string().min(3),
  name: z.string().min(2),
  county_name: z.string().min(2),
  sub_county: z.string().min(2),
  locality: z.string().min(2),
  owner_block: OwnerBlockEnum,
  site_type: SiteTypeEnum,
  acreage: z.number().min(0).nullable(),
  include_in_cultivated_totals: z.boolean(),
  farm_manager_name: z.string().min(2),
  farmer_program_tier: FarmerProgramTierEnum.default('kisahomi_outgrower'),
  is_institutional: z.boolean().default(false),
  owner_email: z.string().email().optional().or(z.literal('')).nullable(),
  provision_login: z.boolean().optional(),
});

const SiteUpdateSchema = SiteSchema.extend({
  id: z.string().min(1),
});

const OutgrowerSchema = z.object({
  kind: z.literal('outgrower'),
  site_code: z.string().min(2),
  farmer_code: z.string().min(3),
  full_name: z.string().min(2),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')).nullable(),
  acreage: z.number().min(0),
  focus_crops: z.array(z.string()),
  farmer_program_tier: z.enum(['member_farmer', 'kisahomi_outgrower']).default('kisahomi_outgrower'),
  is_institutional: z.boolean().default(false),
  provision_login: z.boolean().optional(),
});

const OutgrowerUpdateSchema = OutgrowerSchema.extend({
  id: z.string().min(1),
});

const SeedlingDispatchSchema = z.object({
  kind: z.literal('seedling_dispatch'),
  source_site_code: z.string().min(2).default('KSH-AK-WPF'),
  recipient_site_code: z.string().optional().nullable(),
  recipient_name: z.string().min(2),
  recipient_tier: z.enum(['member_farmer', 'kisahomi_outgrower']).default('kisahomi_outgrower'),
  crop_name: z.string().min(2),
  quantity: z.number().int().positive(),
  dispatch_date: z.string().optional(),
  notes: z.string().max(400).optional(),
});

async function provisionFarmerLogin(
  admin: ReturnType<typeof createAdminClient>,
  params: {
    email: string;
    fullName: string;
    phone?: string | null;
    county?: string;
    tier: 'member_farmer' | 'kisahomi_outgrower';
  }
): Promise<{ password: string | null; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const tempPassword = params.tier === 'member_farmer' ? 'Member2027@' : 'Outgrower2027@';
  const customerTier = params.tier === 'member_farmer' ? 'outgrower' : 'outgrower_supply';

  const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existing = listData?.users?.find((u) => (u.email || '').toLowerCase() === email);
  let userId: string | null = existing?.id || null;

  if (!existing) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        display_name: params.fullName,
        farmer_program_tier: params.tier,
        must_change_password: true,
      },
    });
    if (createErr || !created.user) {
      return { password: null, error: createErr?.message || 'Could not create farmer login.' };
    }
    userId = created.user.id;
  } else {
    await admin.auth.admin.updateUserById(existing.id, {
      email_confirm: true,
      user_metadata: {
        ...(existing.user_metadata || {}),
        display_name: params.fullName,
        farmer_program_tier: params.tier,
      },
    });
  }

  if (userId) {
    await admin.from('customer_accounts').upsert(
      {
        user_id: userId,
        contact_name: params.fullName,
        tier: customerTier,
        delivery_county: params.county || 'Siaya',
        phone: params.phone || '',
      },
      { onConflict: 'user_id' }
    );
  }

  return { password: existing ? null : tempPassword };
}

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ sites: [], outgrowers: [], seedlingDispatches: [], canSeePrivate: false });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    const canSeePrivate = canSeePrivateFarmDetails(role);

    const [sitesRes, outRes, dispatchRes] = await Promise.all([
      admin
        .from('sites')
        .select('* , counties(name)')
        .eq('is_active', true)
        .order('owner_block', { ascending: true }),
      admin
        .from('outgrowers')
        .select('*, sites(code, name)')
        .order('created_at', { ascending: false })
        .limit(150),
      admin
        .from('seedling_dispatches')
        .select('*')
        .order('dispatch_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    const rawSites = sitesRes.data || [];
    const sites = canSeePrivate
      ? rawSites
      : rawSites.map((s) => ({
          ...s,
          name:
            s.owner_block === 'kisahomi_hq'
              ? 'KISAHOMI HQ'
              : s.owner_block === 'distribution_hub'
                ? 'Nairobi Distribution & Export Hub'
                : s.owner_block === 'county_hub'
                  ? s.name
                  : 'KISAHOMI OUTGROWER',
          locality: s.owner_block === 'kisahomi_hq' ? 'Siaya County' : s.sub_county || 'Network Zone',
          farm_manager_name: 'Private (Executive Eyes Only)',
          owner_email: null,
        }));

    const rawOutgrowers = outRes.data || [];
    const outgrowers = canSeePrivate
      ? rawOutgrowers
      : rawOutgrowers.map((o) => ({
          ...o,
          full_name: 'KISAHOMI OUTGROWER',
          phone: null,
          email: null,
          sites: Array.isArray(o.sites)
            ? o.sites.map((item: Record<string, unknown>) => ({ ...item, name: 'KISAHOMI OUTGROWER' }))
            : o.sites && typeof o.sites === 'object'
              ? { ...(o.sites as unknown as Record<string, unknown>), name: 'KISAHOMI OUTGROWER' }
              : null,
        }));

    return NextResponse.json({
      sites,
      outgrowers,
      seedlingDispatches: canSeePrivate ? dispatchRes.data || [] : [],
      canSeePrivate,
      appRole: role,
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
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canSeePrivateFarmDetails(role)) {
      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'blocked_unauthorized_site_write',
        resourceType: 'sites',
        severity: 'warning',
        ipAddress: getClientIp(request),
      });
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins and Department Heads can register farm sites or outgrowers.' },
        { status: 403 }
      );
    }

    const body = await request.json();

    if (body.kind === 'site') {
      const parsed = SiteSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all farm site fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const cleanEmail = (d.owner_email || '').trim().toLowerCase() || null;
      const { data: county } = await admin
        .from('counties')
        .select('id')
        .eq('name', d.county_name)
        .maybeSingle();

      const insertPayload = {
        code: d.code.toUpperCase(),
        name: d.name,
        county_id: county?.id ?? null,
        owner_block: d.owner_block,
        site_type: d.site_type,
        sub_county: d.sub_county,
        locality: d.locality,
        acreage: d.acreage,
        include_in_cultivated_totals: d.include_in_cultivated_totals,
        farm_manager_name: d.farm_manager_name,
        farmer_program_tier: d.farmer_program_tier,
        is_institutional: d.is_institutional,
        owner_email: cleanEmail,
        is_active: true,
      };

      const { error } = await admin.from('sites').insert(insertPayload);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      // If onboarding a Member Farmer, automatically add them to the Farmer Journey & Expenditure tracker
      if (d.farmer_program_tier === 'member_farmer') {
        await admin.from('farmer_journey_stages').upsert(
          {
            site_code: d.code.toUpperCase(),
            farmer_name: d.name,
            farmer_email: cleanEmail,
            acreage: d.acreage ?? 1.0,
            program_track: (d.acreage ?? 1.0) > 2 ? 'custom_plan' : 'standard_program',
            current_stage: 1,
          },
          { onConflict: 'site_code' }
        );
      }

      let provisionedPassword: string | null = null;
      if (d.provision_login && cleanEmail && d.farmer_program_tier !== 'hq_hub') {
        const prov = await provisionFarmerLogin(admin, {
          email: cleanEmail,
          fullName: d.name,
          county: d.county_name,
          tier: d.farmer_program_tier,
        });
        if (prov.error) return NextResponse.json({ error: prov.error }, { status: 500 });
        provisionedPassword = prov.password;
      }

      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'create_site',
        resourceType: 'sites',
        resourceId: d.code.toUpperCase(),
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: {
          county: d.county_name,
          farmer_program_tier: d.farmer_program_tier,
          is_institutional: d.is_institutional,
        },
      });

      return NextResponse.json({ ok: true, provisionedPassword });
    }

    if (body.kind === 'outgrower') {
      const parsed = OutgrowerSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all farmer fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const cleanEmail = (d.email || '').trim().toLowerCase() || null;
      const { data: site } = await admin
        .from('sites')
        .select('id')
        .eq('code', d.site_code)
        .maybeSingle();

      let provisionedPassword: string | null = null;
      if (d.provision_login && cleanEmail) {
        const prov = await provisionFarmerLogin(admin, {
          email: cleanEmail,
          fullName: d.full_name,
          phone: d.phone,
          tier: d.farmer_program_tier,
        });
        if (prov.error) return NextResponse.json({ error: prov.error }, { status: 500 });
        provisionedPassword = prov.password;
      }

      const { error } = await admin.from('outgrowers').insert({
        site_id: site?.id ?? null,
        farmer_code: d.farmer_code.toUpperCase(),
        full_name: d.full_name,
        phone: d.phone || null,
        email: cleanEmail,
        acreage: d.acreage,
        focus_crops: d.focus_crops,
        farmer_program_tier: d.farmer_program_tier,
        is_institutional: d.is_institutional,
        login_provisioned: Boolean(d.provision_login && cleanEmail),
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      if (d.farmer_program_tier === 'member_farmer') {
        await admin.from('farmer_journey_stages').upsert(
          {
            site_code: d.farmer_code.toUpperCase(),
            farmer_name: d.full_name,
            farmer_email: cleanEmail,
            acreage: d.acreage,
            program_track: d.acreage > 2 ? 'custom_plan' : 'standard_program',
            current_stage: 1,
          },
          { onConflict: 'site_code' }
        );
      }

      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'create_outgrower',
        resourceType: 'outgrowers',
        resourceId: d.farmer_code.toUpperCase(),
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: {
          site_code: d.site_code,
          farmer_program_tier: d.farmer_program_tier,
          is_institutional: d.is_institutional,
          login_provisioned: Boolean(d.provision_login && cleanEmail),
        },
      });

      return NextResponse.json({ ok: true, provisionedPassword });
    }

    if (body.kind === 'seedling_dispatch') {
      const parsed = SeedlingDispatchSchema.safeParse({
        ...body,
        quantity: Number(body.quantity || 0),
      });
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please enter recipient, crop name, and quantity.' }, { status: 400 });
      }
      const d = parsed.data;
      const { error } = await admin.from('seedling_dispatches').insert({
        source_site_code: d.source_site_code,
        recipient_site_code: d.recipient_site_code || null,
        recipient_name: d.recipient_name.trim(),
        recipient_tier: d.recipient_tier,
        crop_name: d.crop_name.trim(),
        quantity: d.quantity,
        dispatch_date: d.dispatch_date || new Date().toISOString().slice(0, 10),
        notes: (d.notes || '').trim() || null,
        recorded_by_email: user.email || 'admin',
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      // Auto-deduct from source seed centre stock if matching seedling item exists
      let stockDeducted = false;
      const { data: stockItems } = await admin
        .from('site_inventory_items')
        .select('id, item_name, quantity')
        .eq('site_code', d.source_site_code)
        .ilike('item_name', `%${d.crop_name.trim()}%`)
        .limit(1);

      if (stockItems && stockItems.length > 0) {
        const matched = stockItems[0];
        const nextQty = Math.max(0, Number(matched.quantity || 0) - d.quantity);
        await admin
          .from('site_inventory_items')
          .update({ quantity: nextQty, updated_at: new Date().toISOString() })
          .eq('id', matched.id);
        stockDeducted = true;
      }

      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'record_seedling_dispatch',
        resourceType: 'seedling_dispatches',
        resourceId: d.source_site_code,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: {
          recipient: d.recipient_name,
          crop: d.crop_name,
          quantity: d.quantity,
          stockDeducted,
        },
      });

      return NextResponse.json({ ok: true, stockDeducted });
    }

    return NextResponse.json({ error: 'Unsupported kind.' }, { status: 400 });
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
      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'blocked_unauthorized_site_edit',
        resourceType: 'sites',
        severity: 'warning',
        ipAddress: getClientIp(request),
      });
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins and Department Heads can edit farm sites or outgrowers.' },
        { status: 403 }
      );
    }

    const body = await request.json();

    if (body.kind === 'site') {
      const parsed = SiteUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all required farm site fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const cleanEmail = (d.owner_email || '').trim().toLowerCase() || null;
      const { data: county } = await admin
        .from('counties')
        .select('id')
        .eq('name', d.county_name)
        .maybeSingle();

      const { error } = await admin
        .from('sites')
        .update({
          code: d.code.toUpperCase(),
          name: d.name,
          county_id: county?.id ?? null,
          owner_block: d.owner_block,
          site_type: d.site_type,
          sub_county: d.sub_county,
          locality: d.locality,
          acreage: d.acreage,
          include_in_cultivated_totals: d.include_in_cultivated_totals,
          farm_manager_name: d.farm_manager_name,
          farmer_program_tier: d.farmer_program_tier,
          is_institutional: d.is_institutional,
          owner_email: cleanEmail,
        })
        .eq('id', d.id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      let provisionedPassword: string | null = null;
      if (d.provision_login && cleanEmail && d.farmer_program_tier !== 'hq_hub') {
        const prov = await provisionFarmerLogin(admin, {
          email: cleanEmail,
          fullName: d.name,
          county: d.county_name,
          tier: d.farmer_program_tier,
        });
        if (prov.error) return NextResponse.json({ error: prov.error }, { status: 500 });
        provisionedPassword = prov.password;
      }

      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'update_site',
        resourceType: 'sites',
        resourceId: d.id,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: {
          code: d.code.toUpperCase(),
          farmer_program_tier: d.farmer_program_tier,
          is_institutional: d.is_institutional,
        },
      });

      return NextResponse.json({ ok: true, provisionedPassword });
    }

    if (body.kind === 'outgrower') {
      const parsed = OutgrowerUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all required outgrower farmer fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const cleanEmail = (d.email || '').trim().toLowerCase() || null;
      const { data: site } = await admin
        .from('sites')
        .select('id')
        .eq('code', d.site_code)
        .maybeSingle();

      let provisionedPassword: string | null = null;
      if (d.provision_login && cleanEmail) {
        const prov = await provisionFarmerLogin(admin, {
          email: cleanEmail,
          fullName: d.full_name,
          phone: d.phone,
          tier: d.farmer_program_tier,
        });
        if (prov.error) return NextResponse.json({ error: prov.error }, { status: 500 });
        provisionedPassword = prov.password;
      }

      const { error } = await admin
        .from('outgrowers')
        .update({
          site_id: site?.id ?? null,
          farmer_code: d.farmer_code.toUpperCase(),
          full_name: d.full_name,
          phone: d.phone || null,
          email: cleanEmail,
          acreage: d.acreage,
          focus_crops: d.focus_crops,
          farmer_program_tier: d.farmer_program_tier,
          is_institutional: d.is_institutional,
          ...(d.provision_login && cleanEmail ? { login_provisioned: true } : {}),
        })
        .eq('id', d.id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'update_outgrower',
        resourceType: 'outgrowers',
        resourceId: d.id,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: {
          farmer_code: d.farmer_code.toUpperCase(),
          farmer_program_tier: d.farmer_program_tier,
          is_institutional: d.is_institutional,
        },
      });

      return NextResponse.json({ ok: true, provisionedPassword });
    }

    return NextResponse.json({ error: 'Unsupported kind.' }, { status: 400 });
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
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins and Department Heads can remove farm sites or outgrowers.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const kind = searchParams.get('kind');
    const id = searchParams.get('id');

    if (!id || !kind) {
      return NextResponse.json({ error: 'Missing kind or id parameter.' }, { status: 400 });
    }

    if (kind === 'site') {
      const { error } = await admin.from('sites').update({ is_active: false }).eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (kind === 'outgrower') {
      const { error } = await admin.from('outgrowers').delete().eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (kind === 'seedling_dispatch') {
      const { error } = await admin.from('seedling_dispatches').delete().eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unsupported kind.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
