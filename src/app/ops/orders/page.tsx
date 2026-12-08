'use client';

import { useEffect, useState } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { Radio, RefreshCw } from 'lucide-react';

interface OrderRow {
  id: string;
  order_number: string;
  buyer_tier_snapshot: string;
  status: string;
  total_kes: number;
  payment_method: string;
  created_at: string;
  customer_accounts?: {
    contact_name?: string;
    business_name?: string | null;
    phone?: string;
    delivery_county?: string;
  } | null;
}

const STATUS_OPTIONS = [
  'pending_payment',
  'paid',
  'packing',
  'dispatched',
  'delivered',
  'cancelled',
];

export default function OpsOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveConnected, setLiveConnected] = useState(false);

  async function fetchOrders() {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from('orders')
      .select(
        'id, order_number, buyer_tier_snapshot, status, total_kes, payment_method, created_at, customer_accounts(contact_name, business_name, phone, delivery_county)'
      )
      .order('created_at', { ascending: false })
      .limit(50);

    setOrders((data as unknown as OrderRow[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    fetchOrders();
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    const channel = supabase
      .channel('kisahomi-orders-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        fetchOrders();
      })
      .subscribe((status) => {
        setLiveConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function updateStatus(orderId: string, newStatus: string) {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-kisahomi-forest">
            Real-Time Order Dashboard
          </h1>
          <p className="mt-1 text-sm text-kisahomi-muted">
            Live Consumer, Retailer, and Wholesaler orders routed for KISAHOMI HQ (Siaya) &amp; Nairobi Ruai
            fulfilment.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              liveConnected
                ? 'bg-kisahomi-leaf/15 text-kisahomi-leaf'
                : 'bg-kisahomi-sand text-kisahomi-muted'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            {liveConnected ? 'Realtime Live' : 'Polling Ready'}
          </span>
          <button
            type="button"
            onClick={fetchOrders}
            className="kisahomi-btn-secondary px-3.5 py-1.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
            <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Total (KES)</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kisahomi-forest/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-kisahomi-muted">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-kisahomi-muted">
                    No storefront orders yet. Orders submitted from /shop will appear here in real
                    time.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-kisahomi-cream/40">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-kisahomi-forest">
                      {order.order_number}
                      <span className="block font-sans text-[11px] font-normal text-kisahomi-muted">
                        {new Date(order.created_at).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-kisahomi-ink">
                        {order.customer_accounts?.business_name ||
                          order.customer_accounts?.contact_name ||
                          'Guest Buyer'}
                      </p>
                      <p className="text-xs text-kisahomi-muted">
                        {order.customer_accounts?.phone} &bull;{' '}
                        {order.customer_accounts?.delivery_county}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize">{order.buyer_tier_snapshot}</td>
                    <td className="px-4 py-3 text-xs uppercase text-kisahomi-muted">
                      {order.payment_method.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-kisahomi-forest">
                      {Number(order.total_kes).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        onChange={(e) => updateStatus(order.id, e.target.value)}
                        className="rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1 text-xs font-semibold text-kisahomi-forest"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
