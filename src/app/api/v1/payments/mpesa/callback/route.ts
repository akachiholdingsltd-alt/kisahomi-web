import { NextResponse } from 'next/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

interface CallbackItem {
  Name: string;
  Value?: string | number;
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const stkCallback = payload?.Body?.stkCallback;

    if (!stkCallback) {
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Ignored' });
    }

    const resultCode = Number(stkCallback.ResultCode);
    const checkoutRequestId = String(stkCallback.CheckoutRequestID || '');
    const items: CallbackItem[] = stkCallback.CallbackMetadata?.Item || [];
    const receipt = items.find((i) => i.Name === 'MpesaReceiptNumber')?.Value;

    if (isAdminSupabaseConfigured() && checkoutRequestId) {
      const admin = createAdminClient();
      const { data: ledgerRows } = await admin
        .from('payments_ledger')
        .select('id, reference_id, raw_callback')
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(30);

      const match = (ledgerRows || []).find(
        (r) =>
          (r.raw_callback as { checkout_request_id?: string } | null)?.checkout_request_id ===
          checkoutRequestId
      );

      if (match) {
        if (resultCode === 0) {
          await admin
            .from('payments_ledger')
            .update({
              status: 'confirmed',
              mpesa_receipt_code: receipt ? String(receipt) : null,
              raw_callback: stkCallback,
            })
            .eq('id', match.id);

          if (match.reference_id) {
            await admin
              .from('orders')
              .update({ status: 'paid' })
              .eq('id', match.reference_id);
          }
        } else {
          await admin
            .from('payments_ledger')
            .update({
              status: 'reversed',
              raw_callback: stkCallback,
            })
            .eq('id', match.id);
        }
      }
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch {
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
}
