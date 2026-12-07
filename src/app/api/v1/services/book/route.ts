import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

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
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = BookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide valid booking details.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        bookingId: `SRV-${Math.floor(10000 + Math.random() * 90000)}`,
      });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('service_bookings')
      .insert({
        customer_name: parsed.data.customer_name,
        phone: parsed.data.phone,
        email: parsed.data.email || null,
        service_type: parsed.data.service_type,
        county_name: parsed.data.county_name || null,
        acreage: parsed.data.acreage ?? null,
        preferred_date: parsed.data.preferred_date || null,
        notes: parsed.data.notes || null,
        status: 'requested',
      })
      .select('id')
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || 'Booking failed.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, bookingId: data.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
