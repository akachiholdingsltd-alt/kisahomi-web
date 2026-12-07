import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp, verifyHumanCheck } from '@/lib/rate-limit';

const BookingSchema = z.object({
  customer_name: z.string().min(2),
  phone: z.string().min(7),
  email: z.string().email().optional().or(z.literal('')),
  service_type: z.enum([
    'soil_test',
    'surveying',
    'farm_design',
    'training_permaculture',
    'training_syntropic_regenerative',
    'crop_advisory',
    'mechanised_land_prep',
    'circular_apiary',
    'farm_management',
    'buzzing_safari_school',
  ]),
  county_name: z.string().optional(),
  acreage: z.number().positive().optional(),
  preferred_date: z.string().optional(),
  notes: z.string().optional(),
  human_check: z
    .object({
      a: z.number(),
      b: z.number(),
      answer: z.union([z.string(), z.number()]),
      honeypot: z.string().optional(),
    })
    .optional(),
});

function routeServiceDepartment(serviceType: string): string {
  if (serviceType === 'soil_test') return 'soil_leaf_lab';
  if (
    ['farm_design', 'surveying', 'crop_advisory', 'mechanised_land_prep', 'circular_apiary', 'farm_management'].includes(
      serviceType
    )
  ) {
    return 'production';
  }
  return 'operations_sales';
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`book:${ip}`, 8, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Please wait ${limit.retryAfterSec}s and try again.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = BookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide valid booking details.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.human_check) {
      const check = verifyHumanCheck(parsed.data.human_check);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        bookingId: `SRV-${Math.floor(10000 + Math.random() * 90000)}`,
      });
    }

    const routed = routeServiceDepartment(parsed.data.service_type);
    const admin = createAdminClient();
    const payload = {
      customer_name: parsed.data.customer_name,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      service_type: parsed.data.service_type,
      county_name: parsed.data.county_name || null,
      acreage: parsed.data.acreage ?? null,
      preferred_date: parsed.data.preferred_date || null,
      notes: parsed.data.notes || null,
      status: 'requested',
      routed_department: routed,
    };

    let { data, error } = await admin.from('service_bookings').insert(payload).select('id').single();

    if (error && error.message.includes('routed_department')) {
      const { routed_department: _ignored, ...fallbackPayload } = payload;
      void _ignored;
      const retry = await admin.from('service_bookings').insert(fallbackPayload).select('id').single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      return NextResponse.json({ error: error?.message || 'Booking failed.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, bookingId: data.id, routedDepartment: routed });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
