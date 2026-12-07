import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const ContactSchema = z.object({
  full_name: z.string().min(2),
  organization: z.string().optional(),
  email: z.string().email(),
  phone: z.string().optional(),
  county_or_country: z.string().optional(),
  category: z.enum([
    'wholesale_produce',
    'retailer_account',
    'farm_inputs_seedlings',
    'agronomy_services',
    'academy_training',
    'outgrower_partnership',
    'export_eudr',
    'general',
  ]),
  subject: z.string().min(2),
  message: z.string().min(5),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please complete all required fields.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('contact_inquiries')
      .insert({
        full_name: parsed.data.full_name,
        organization: parsed.data.organization || null,
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        county_or_country: parsed.data.county_or_country || null,
        category: parsed.data.category,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: 'new',
      })
      .select('id')
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || 'Could not save inquiry.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, inquiryId: data.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
