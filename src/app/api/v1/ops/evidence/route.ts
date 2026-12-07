import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const recordTable = String(formData.get('record_table') || 'field_records');
    const recordId = String(formData.get('record_id') || '00000000-0000-0000-0000-000000000000');
    const caption = String(formData.get('caption') || '');

    if (!file) return NextResponse.json({ error: 'No image file uploaded.' }, { status: 400 });
    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });

    const admin = createAdminClient();
    const bucket = 'field-evidence';

    // Ensure storage bucket exists
    const { data: buckets } = await admin.storage.listBuckets();
    if (!buckets?.some((b) => b.name === bucket)) {
      await admin.storage.createBucket(bucket, { public: true });
    }

    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${new Date().getFullYear()}/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
    const bytes = await file.arrayBuffer();

    const { error: upErr } = await admin.storage.from(bucket).upload(path, bytes, {
      contentType: file.type || 'image/jpeg',
      upsert: false,
    });
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    const { data: urlData } = admin.storage.from(bucket).getPublicUrl(path);

    await admin.from('evidence_files').insert({
      record_table: recordTable,
      record_id: recordId,
      storage_path: urlData.publicUrl,
      mime_type: file.type || 'image/jpeg',
      caption: caption || file.name,
      uploaded_by: user.id,
    });

    return NextResponse.json({ ok: true, url: urlData.publicUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
