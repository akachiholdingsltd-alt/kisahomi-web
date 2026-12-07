import { NextResponse } from 'next/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { KISAHOMI_FOUR_COUNTIES, isWithinKisahomiFourCounties } from '@/lib/kenya-counties';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const fullName = String(formData.get('full_name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const county = String(formData.get('county') || '').trim();
    const subCounty = String(formData.get('sub_county') || '').trim();
    const village = String(formData.get('village') || '').trim();
    const idNumber = String(formData.get('id_or_passport') || '').trim();
    const acreage = String(formData.get('acreage') || '').trim();
    const crops = String(formData.get('focus_crops') || '').trim();
    const latRaw = formData.get('lat');
    const lngRaw = formData.get('lng');
    const idFile = formData.get('id_document') as File | null;

    if (!fullName || !email || !phone || !subCounty || !village || !idNumber) {
      return NextResponse.json(
        { error: 'Please fill in your name, contact, sub-county, village, and ID/Passport number.' },
        { status: 400 }
      );
    }

    if (!KISAHOMI_FOUR_COUNTIES.includes(county as (typeof KISAHOMI_FOUR_COUNTIES)[number])) {
      return NextResponse.json(
        {
          error:
            'KISAHOMI Outgrower onboarding is strictly limited to Siaya, Kisumu, Homa Bay, and Migori Counties.',
        },
        { status: 403 }
      );
    }

    let gpsStatus = 'GPS not captured (requires manual ID & village verification)';
    if (latRaw && lngRaw) {
      const lat = Number(latRaw);
      const lng = Number(lngRaw);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        if (!isWithinKisahomiFourCounties(lat, lng)) {
          return NextResponse.json(
            {
              error:
                'Your current GPS coordinates fall outside the four KISAHOMI Counties (Siaya, Kisumu, Homa Bay, Migori). Outgrower farms must be located within these four counties.',
            },
            { status: 403 }
          );
        }
        gpsStatus = `GPS Verified within 4-County Zone (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
      }
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();
    let docUrl = 'No ID photo attached';

    if (idFile && idFile.size > 0) {
      const bucket = 'outgrower-vetting-ids';
      const { data: buckets } = await admin.storage.listBuckets();
      if (!buckets?.some((b) => b.name === bucket)) {
        await admin.storage.createBucket(bucket, { public: false });
      }
      const ext = idFile.name.split('.').pop() || 'jpg';
      const filePath = `${county.toLowerCase().replace(/\s+/g, '-')}/${Date.now()}-${idNumber.replace(/[^a-zA-Z0-9]/g, '')}.${ext}`;
      const bytes = await idFile.arrayBuffer();
      const { error: upErr } = await admin.storage.from(bucket).upload(filePath, bytes, {
        contentType: idFile.type || 'image/jpeg',
        upsert: false,
      });
      if (!upErr) {
        docUrl = `Storage: ${bucket}/${filePath}`;
      }
    }

    const vettingSummary = [
      `OUTGROWER VETTING APPLICATION (PENDING VERIFICATION)`,
      `County: ${county} | Sub-County: ${subCounty} | Village/Ward: ${village}`,
      `National ID / Passport No: ${idNumber}`,
      `Farm Acreage: ${acreage || 'Not specified'} ac | Focus Crops: ${crops || 'Not specified'}`,
      `Geo-Lock Check: ${gpsStatus}`,
      `ID / Passport Document: ${docUrl}`,
    ].join('\n');

    const { error } = await admin.from('contact_inquiries').insert({
      full_name: fullName,
      organization: `${village}, ${subCounty} (${county})`,
      email,
      phone,
      county_or_country: county,
      category: 'outgrower_partnership',
      subject: `Outgrower Application & ID Vetting — ${fullName} (${county})`,
      message: vettingSummary,
      status: 'new',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Application submission failed.' },
      { status: 500 }
    );
  }
}
