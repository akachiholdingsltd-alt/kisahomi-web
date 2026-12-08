import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const ProductSchema = z.object({
  kind: z.literal('product'),
  id: z.string().uuid().optional(),
  sku: z.string().min(3),
  name: z.string().min(2),
  catalog_group: z.enum(['produce', 'input', 'seedling']),
  category: z.string().min(2),
  unit: z.string().min(1),
  description: z.string().min(2),
  base_retail_price_kes: z.number().min(0),
  image_url: z.string().nullable().optional(),
  member_discount_pct: z.number().min(0).max(100).nullable().optional(),
  qr_batch_code: z.string().nullable().optional(),
  is_published: z.boolean().optional(),
});

const CouponSchema = z.object({
  kind: z.literal('coupon'),
  id: z.string().uuid().optional(),
  code: z.string().min(3),
  description: z.string().optional(),
  discount_type: z.enum(['percent', 'fixed_kes']),
  discount_value: z.number().positive(),
  min_order_kes: z.number().min(0).optional(),
  valid_until: z.string().nullable().optional(),
  max_uses: z.number().int().positive().nullable().optional(),
  is_active: z.boolean().optional(),
});

async function requireSuperAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, status: 401, error: 'Unauthorized', user: null, role: null };

  const { data: prof } = await supabase
    .from('profiles')
    .select('app_role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (!prof?.is_active || (prof.app_role !== 'super_admin' && prof.app_role !== 'director')) {
    return {
      ok: false as const,
      status: 403,
      error: 'Super Admin or Director access required to manage catalog, images, discounts & coupons.',
      user,
      role: prof?.app_role || null,
    };
  }
  return { ok: true as const, user, role: prof.app_role };
}

export async function GET() {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ products: [], coupons: [] });
    }

    const admin = createAdminClient();
    const [prodRes, coupRes] = await Promise.all([
      admin.from('products').select('*').order('catalog_group', { ascending: true }).order('name', { ascending: true }),
      admin.from('coupons').select('*').order('created_at', { ascending: false }),
    ]);

    return NextResponse.json({
      products: prodRes.data || [],
      coupons: coupRes.data || [],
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
    const gate = await requireSuperAdmin();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();

    if (body.kind === 'product') {
      const parsed = ProductSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all product fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const slug = d.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const payload: Record<string, unknown> = {
        sku: d.sku.toUpperCase().trim(),
        slug: `${slug}-${Math.floor(100 + Math.random() * 900)}`,
        name: d.name.trim(),
        catalog_group: d.catalog_group,
        category: d.category.trim(),
        unit: d.unit.trim(),
        description: d.description.trim(),
        base_retail_price_kes: d.base_retail_price_kes,
        image_url: d.image_url || null,
        member_discount_pct: d.member_discount_pct ?? null,
        qr_batch_code: d.qr_batch_code || null,
        is_published: d.is_published ?? true,
      };

      const { data, error } = await admin.from('products').insert(payload).select('id, sku').single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: gate.user.id,
        actorEmail: gate.user.email || 'admin',
        actorRole: gate.role,
        action: 'cms_create_product',
        resourceType: 'products',
        resourceId: data?.sku || d.sku,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: { name: d.name, price_kes: d.base_retail_price_kes },
      });

      return NextResponse.json({ ok: true, id: data?.id });
    }

    if (body.kind === 'coupon') {
      const parsed = CouponSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all coupon fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const { error } = await admin.from('coupons').insert({
        code: d.code.toUpperCase().trim(),
        description: d.description || null,
        discount_type: d.discount_type,
        discount_value: d.discount_value,
        min_order_kes: d.min_order_kes ?? 0,
        valid_until: d.valid_until || null,
        max_uses: d.max_uses ?? null,
        is_active: d.is_active ?? true,
        created_by_email: gate.user.email || 'admin',
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: gate.user.id,
        actorEmail: gate.user.email || 'admin',
        actorRole: gate.role,
        action: 'cms_create_coupon',
        resourceType: 'coupons',
        resourceId: d.code.toUpperCase().trim(),
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: { discount_type: d.discount_type, discount_value: d.discount_value },
      });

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

export async function PATCH(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();

    if (body.kind === 'product' && body.id) {
      const updates: Record<string, unknown> = {};
      for (const k of [
        'sku',
        'catalog_group',
        'name',
        'category',
        'unit',
        'description',
        'base_retail_price_kes',
        'image_url',
        'member_discount_pct',
        'qr_batch_code',
        'is_published',
      ]) {
        if (k in body) {
          updates[k] = k === 'sku' && typeof body[k] === 'string' ? body[k].toUpperCase().trim() : body[k];
        }
      }

      const { error } = await admin.from('products').update(updates).eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: gate.user.id,
        actorEmail: gate.user.email || 'admin',
        actorRole: gate.role,
        action: 'cms_update_product',
        resourceType: 'products',
        resourceId: body.id,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: updates,
      });

      return NextResponse.json({ ok: true });
    }

    if (body.kind === 'coupon' && body.id) {
      const updates: Record<string, unknown> = {};
      for (const k of [
        'code',
        'description',
        'discount_type',
        'discount_value',
        'min_order_kes',
        'valid_until',
        'max_uses',
        'is_active',
      ]) {
        if (k in body) {
          updates[k] = k === 'code' && typeof body[k] === 'string' ? body[k].toUpperCase().trim() : body[k];
        }
      }

      const { error } = await admin.from('coupons').update(updates).eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: gate.user.id,
        actorEmail: gate.user.email || 'admin',
        actorRole: gate.role,
        action: 'cms_update_coupon',
        resourceType: 'coupons',
        resourceId: body.id,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: updates,
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Invalid update request.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const { searchParams } = new URL(request.url);
    const kind = searchParams.get('kind');
    const id = searchParams.get('id');
    if (!kind || !id) return NextResponse.json({ error: 'kind and id required.' }, { status: 400 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();

    const table = kind === 'coupon' ? 'coupons' : 'products';
    const { error } = await admin.from(table).delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: gate.user.id,
      actorEmail: gate.user.email || 'admin',
      actorRole: gate.role,
      action: `cms_delete_${kind}`,
      resourceType: table,
      resourceId: id,
      severity: 'warning',
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
