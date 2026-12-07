import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const RegisterSchema = z.object({
  contact_name: z.string().min(2),
  tier: z.enum(['consumer', 'retailer', 'wholesaler']),
  business_name: z.string().optional(),
  phone: z.string().min(7),
  delivery_county: z.string().min(2),
});

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: true, pendingEmailConfirm: true });
    }

    const body = await request.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid account details.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();
    const d = parsed.data;

    const { error } = await admin.from('customer_accounts').upsert(
      {
        user_id: user.id,
        tier: d.tier,
        business_name: d.business_name || null,
        contact_name: d.contact_name,
        phone: d.phone,
        email: user.email || null,
        delivery_county: d.delivery_county,
        approval_status: 'approved',
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
