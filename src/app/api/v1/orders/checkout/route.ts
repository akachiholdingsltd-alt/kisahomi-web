import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const CheckoutSchema = z.object({
  contact_name: z.string().min(2),
  business_name: z.string().optional(),
  phone: z.string().min(7),
  email: z.string().email().optional().or(z.literal('')),
  delivery_county: z.string().min(2),
  delivery_address: z.string().min(2),
  buyer_tier: z.enum(['consumer', 'retailer', 'wholesaler']),
  payment_method: z.enum(['mpesa_stk', 'card']).default('mpesa_stk'),
  notes: z.string().optional(),
  idempotency_key: z.string().uuid(),
  items: z
    .array(
      z.object({
        product_id: z.string(),
        sku: z.string(),
        name: z.string(),
        qty: z.number().positive(),
        unit_price_kes: z.number().positive(),
      })
    )
    .min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please fill in all required checkout fields.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const subtotal = input.items.reduce((sum, item) => sum + item.qty * item.unit_price_kes, 0);
    const orderNumber = `KSH-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        order_number: orderNumber,
        total_kes: subtotal,
        payment_method: input.payment_method,
      });
    }

    const admin = createAdminClient();
    let signedInUserId: string | null = null;
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase.auth.getUser();
      signedInUserId = data.user?.id ?? null;
    } catch {
      signedInUserId = null;
    }

    let customerId: string | null = null;

    if (signedInUserId) {
      const { data: existing } = await admin
        .from('customer_accounts')
        .select('id')
        .eq('user_id', signedInUserId)
        .maybeSingle();

      if (existing) {
        customerId = existing.id;
        await admin
          .from('customer_accounts')
          .update({
            contact_name: input.contact_name,
            business_name: input.business_name || null,
            phone: input.phone,
            delivery_county: input.delivery_county,
            delivery_address: input.delivery_address,
          })
          .eq('id', existing.id);
      } else {
        const { data: created } = await admin
          .from('customer_accounts')
          .insert({
            user_id: signedInUserId,
            tier: input.buyer_tier,
            business_name: input.business_name || null,
            contact_name: input.contact_name,
            phone: input.phone,
            email: input.email || null,
            delivery_county: input.delivery_county,
            delivery_address: input.delivery_address,
          })
          .select('id')
          .single();
        customerId = created?.id ?? null;
      }
    }

    if (!customerId) {
      const { data: customer, error: custErr } = await admin
        .from('customer_accounts')
        .insert({
          tier: input.buyer_tier,
          business_name: input.business_name || null,
          contact_name: input.contact_name,
          phone: input.phone,
          email: input.email || null,
          delivery_county: input.delivery_county,
          delivery_address: input.delivery_address,
        })
        .select('id')
        .single();

      if (custErr || !customer) {
        return NextResponse.json(
          { error: custErr?.message || 'Customer creation failed.' },
          { status: 500 }
        );
      }
      customerId = customer.id;
    }

    let { data: order, error: orderErr } = await admin
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_id: customerId,
        buyer_tier_snapshot: input.buyer_tier,
        status: 'pending_payment',
        subtotal_kes: subtotal,
        delivery_fee_kes: 0,
        total_kes: subtotal,
        payment_method: input.payment_method,
        notes: input.notes || null,
        idempotency_key: input.idempotency_key,
      })
      .select('id, order_number')
      .single();

    // Graceful fallback if migration 016 hasn't been applied to Postgres yet for 'card'
    if (orderErr && input.payment_method === 'card' && orderErr.code === '23514') {
      const taggedNotes = input.notes
        ? `[Card Payment] ${input.notes}`
        : '[Card Payment] Customer selected Card at checkout';
      const retry = await admin
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_id: customerId,
          buyer_tier_snapshot: input.buyer_tier,
          status: 'pending_payment',
          subtotal_kes: subtotal,
          delivery_fee_kes: 0,
          total_kes: subtotal,
          payment_method: 'mpesa_stk',
          notes: taggedNotes,
          idempotency_key: input.idempotency_key,
        })
        .select('id, order_number')
        .single();
      order = retry.data;
      orderErr = retry.error;
    }

    if (orderErr || !order) {
      return NextResponse.json(
        { error: orderErr?.message || 'Order creation failed.' },
        { status: 500 }
      );
    }

    const skus = input.items.map((i) => i.sku);
    const { data: dbProducts } = await admin.from('products').select('id, sku').in('sku', skus);
    const skuMap = new Map((dbProducts || []).map((p) => [p.sku, p.id]));

    const itemRows = input.items
      .filter((i) => skuMap.has(i.sku))
      .map((i) => ({
        order_id: order.id,
        product_id: skuMap.get(i.sku)!,
        qty: i.qty,
        unit_price_kes: i.unit_price_kes,
        line_total_kes: i.qty * i.unit_price_kes,
      }));

    if (itemRows.length > 0) {
      await admin.from('order_items').insert(itemRows);
    }

    return NextResponse.json({
      ok: true,
      order_id: order.id,
      order_number: order.order_number,
      total_kes: subtotal,
      payment_method: input.payment_method,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Checkout error' },
      { status: 500 }
    );
  }
}
