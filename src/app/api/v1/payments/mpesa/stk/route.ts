import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const StkSchema = z.object({
  order_id: z.string().uuid().optional(),
  order_number: z.string().min(3),
  phone: z.string().min(9),
  amount_kes: z.number().positive(),
});

function normalizeKenyanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('254') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) {
    return `254${digits}`;
  }
  return digits;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = StkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid M-Pesa request details.' }, { status: 400 });
    }

    const { order_id, order_number, phone, amount_kes } = parsed.data;
    const msisdn = normalizeKenyanPhone(phone);

    const consumerKey = process.env.MPESA_CONSUMER_KEY;
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
    const shortcode = process.env.MPESA_SHORTCODE;
    const passkey = process.env.MPESA_PASSKEY;
    const env = process.env.MPESA_ENV === 'production' ? 'production' : 'sandbox';

    // Clean customer-facing confirmation when Daraja live STK is not yet active
    if (!consumerKey || !consumerSecret || !shortcode || !passkey) {
      return NextResponse.json({
        ok: true,
        mode: 'manual_confirmation',
        message: `Thank you! Your order ${order_number} has been received by our KISAHOMI fulfilment team. We will send your M-Pesa payment and delivery confirmation shortly.`,
      });
    }

    const baseUrl =
      env === 'production'
        ? 'https://api.safaricom.co.ke'
        : 'https://sandbox.safaricom.co.ke';

    const authHeader = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    const tokenRes = await fetch(
      `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      {
        headers: { Authorization: `Basic ${authHeader}` },
        cache: 'no-store',
      }
    );

    if (!tokenRes.ok) {
      return NextResponse.json({
        ok: true,
        mode: 'manual_confirmation',
        message: `Thank you! Your order ${order_number} has been received by our KISAHOMI fulfilment team. We will confirm payment and delivery shortly.`,
      });
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return NextResponse.json({
        ok: true,
        mode: 'manual_confirmation',
        message: `Thank you! Your order ${order_number} has been received by our KISAHOMI fulfilment team. We will confirm payment and delivery shortly.`,
      });
    }

    const now = new Date();
    const timestamp =
      now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');

    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://kisahomi.com').replace(/\/$/, '');

    const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(amount_kes),
        PartyA: msisdn,
        PartyB: shortcode,
        PhoneNumber: msisdn,
        CallBackURL: `${siteUrl}/api/v1/payments/mpesa/callback`,
        AccountReference: order_number,
        TransactionDesc: `KISAHOMI Order ${order_number}`,
      }),
    });

    const stkData = (await stkRes.json()) as {
      CheckoutRequestID?: string;
      CustomerMessage?: string;
    };

    if (!stkRes.ok || !stkData.CheckoutRequestID) {
      return NextResponse.json({
        ok: true,
        mode: 'manual_confirmation',
        message: `Thank you! Your order ${order_number} has been received by our KISAHOMI fulfilment team. We will confirm payment and delivery shortly.`,
      });
    }

    if (isAdminSupabaseConfigured() && order_id) {
      const admin = createAdminClient();
      await admin.from('payments_ledger').insert({
        direction: 'inbound_order',
        reference_id: order_id,
        amount_kes: Math.round(amount_kes),
        status: 'pending',
        raw_callback: {
          checkout_request_id: stkData.CheckoutRequestID,
          order_number,
          msisdn,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      mode: 'stk_sent',
      checkout_request_id: stkData.CheckoutRequestID,
      message:
        stkData.CustomerMessage ||
        `M-Pesa PIN prompt sent to ${msisdn}. Enter your PIN to confirm Order ${order_number}.`,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      mode: 'manual_confirmation',
      message:
        'Thank you! Your order has been received by our KISAHOMI fulfilment team. We will confirm payment and delivery shortly.',
    });
  }
}
