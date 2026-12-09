import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp, verifyHumanCheck } from '@/lib/rate-limit';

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
  human_check: z
    .object({
      a: z.number(),
      b: z.number(),
      answer: z.union([z.string(), z.number()]),
      honeypot: z.string().optional(),
    })
    .optional(),
});

function routeDepartment(category: string, subject: string, message: string): string {
  const combined = `${subject} ${message}`.toLowerCase();
  if (combined.includes('soil') || combined.includes('leaf') || combined.includes('brix') || combined.includes('lab')) {
    return 'soil_leaf_lab';
  }
  if (category === 'agronomy_services' || category === 'outgrower_partnership') {
    return 'production';
  }
  if (category === 'export_eudr') {
    return 'processing_analytics';
  }
  return 'operations_sales';
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`contact:${ip}`, 8, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Please wait ${limit.retryAfterSec}s and try again.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = ContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please complete all required fields.', details: parsed.error.flatten() },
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
      return NextResponse.json({ ok: true });
    }

    const routed = routeDepartment(parsed.data.category, parsed.data.subject, parsed.data.message);
    const admin = createAdminClient();
    const payload = {
      full_name: parsed.data.full_name,
      organization: parsed.data.organization || null,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      county_or_country: parsed.data.county_or_country || null,
      category: parsed.data.category,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: 'new',
      routed_department: routed,
    };

    let { data, error } = await admin.from('contact_inquiries').insert(payload).select('id').single();

    if (error && error.message.includes('routed_department')) {
      const { routed_department: _ignored, ...fallbackPayload } = payload;
      void _ignored;
      const retry = await admin.from('contact_inquiries').insert(fallbackPayload).select('id').single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      return NextResponse.json({ error: error?.message || 'Could not save inquiry.' }, { status: 500 });
    }

    try {
      await admin.from('app_notifications').insert({
        notification_type: 'inbox_message',
        title: `New Inbox Message: ${parsed.data.subject}`,
        message: `${parsed.data.full_name} (${parsed.data.email}) — ${parsed.data.message.slice(0, 130)}`,
        link_href: '/ops/inquiries',
        target_audience: 'staff',
      });
    } catch {
      // ignore if notifications table not migrated yet
    }

    return NextResponse.json({ ok: true, inquiryId: data.id, routedDepartment: routed });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
