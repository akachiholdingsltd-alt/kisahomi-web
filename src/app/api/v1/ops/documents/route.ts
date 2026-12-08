import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canUploadFarmerDocuments } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const BLOCKED_EXTENSIONS = [
  '.mp4', '.mov', '.avi', '.mkv', '.webm', '.wmv', '.flv', '.m4v', '.3gp',
  '.mp3', '.wav', '.m4a', '.ogg', '.aac', '.flac', '.wma', '.opus',
];

function isBlockedMedia(fileName: string, mimeType: string): boolean {
  const lowerMime = (mimeType || '').toLowerCase();
  const lowerName = (fileName || '').toLowerCase();
  if (lowerMime.startsWith('video/') || lowerMime.startsWith('audio/')) return true;
  return BLOCKED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope'); // 'mine' for /account, default all for authorized staff

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ documents: [], canUpload: false });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    const canUpload = canUploadFarmerDocuments(role);

    if (scope === 'mine' || !canUpload) {
      const userEmail = (user.email || '').toLowerCase();
      const { data, error } = await admin
        .from('farmer_documents')
        .select('*')
        .or(`farmer_email.ilike.${userEmail},farm_manager_email.ilike.${userEmail}`)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ documents: data || [], canUpload });
    }

    const { data, error } = await admin
      .from('farmer_documents')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ documents: data || [], canUpload, appRole: role });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canUploadFarmerDocuments(role)) {
      return NextResponse.json(
        {
          error:
            'Restricted: Only Super Admins, Operations (Ms. Otieno), Production (Mr. Walgwe), and Data Analytics (Mr. Audi) can upload documents to farmer accounts.',
        },
        { status: 403 }
      );
    }

    const contentType = request.headers.get('content-type') || '';
    let farmer_code = '';
    let farmer_name = '';
    let farmer_email: string | null = null;
    let farm_manager_email: string | null = null;
    let doc_type = 'soil_brix_report';
    let title = '';
    let notes: string | null = null;
    let auto_shared = false;
    let file_url = '';
    let file_mime = 'application/pdf';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      farmer_code = String(formData.get('farmer_code') || '').trim().toUpperCase();
      farmer_name = String(formData.get('farmer_name') || '').trim();
      farmer_email = String(formData.get('farmer_email') || '').trim() || null;
      farm_manager_email = String(formData.get('farm_manager_email') || '').trim() || null;
      doc_type = String(formData.get('doc_type') || 'soil_brix_report').trim();
      title = String(formData.get('title') || '').trim();
      notes = String(formData.get('notes') || '').trim() || null;
      auto_shared = formData.get('auto_shared') === 'true';

      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json({ error: 'Please select a document file to upload.' }, { status: 400 });
      }
      if (isBlockedMedia(file.name, file.type)) {
        return NextResponse.json(
          { error: 'Video and audio files are strictly blocked. Upload PDF, Word, Excel, CSV, or Image files only.' },
          { status: 400 }
        );
      }
      if (file.size > 15 * 1024 * 1024) {
        return NextResponse.json({ error: 'File exceeds 15 MB maximum upload limit.' }, { status: 400 });
      }

      file_mime = file.type || 'application/octet-stream';
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `farmer-docs/${farmer_code || 'GENERAL'}/${Date.now()}-${safeName}`;

      const { error: upErr } = await admin.storage
        .from('kisahomi-evidence')
        .upload(storagePath, buffer, { contentType: file_mime, upsert: true });

      if (!upErr) {
        const { data: pub } = admin.storage.from('kisahomi-evidence').getPublicUrl(storagePath);
        file_url = pub.publicUrl;
      } else {
        // Fallback if storage bucket isn't provisioned yet (only for files <= 2MB)
        if (buffer.length <= 2 * 1024 * 1024) {
          file_url = `data:${file_mime};base64,${buffer.toString('base64')}`;
        } else {
          return NextResponse.json(
            { error: `Storage upload failed: ${upErr.message}` },
            { status: 500 }
          );
        }
      }
    } else {
      const body = await request.json();
      farmer_code = String(body.farmer_code || '').trim().toUpperCase();
      farmer_name = String(body.farmer_name || '').trim();
      farmer_email = body.farmer_email ? String(body.farmer_email).trim() : null;
      farm_manager_email = body.farm_manager_email ? String(body.farm_manager_email).trim() : null;
      doc_type = String(body.doc_type || 'soil_brix_report');
      title = String(body.title || '').trim();
      notes = body.notes ? String(body.notes).trim() : null;
      auto_shared = Boolean(body.auto_shared);
      file_url = String(body.file_url || '').trim();
      file_mime = String(body.file_mime || 'application/pdf');

      if (isBlockedMedia(file_url, file_mime)) {
        return NextResponse.json(
          { error: 'Video and audio files are strictly blocked.' },
          { status: 400 }
        );
      }
    }

    if (!farmer_code || !farmer_name || !title || !file_url) {
      return NextResponse.json(
        { error: 'Farmer code, farmer name, document title, and file are required.' },
        { status: 400 }
      );
    }

    const { data: inserted, error } = await admin
      .from('farmer_documents')
      .insert({
        farmer_code,
        farmer_name,
        farmer_email,
        farm_manager_email,
        doc_type,
        title,
        file_url,
        file_mime,
        auto_shared,
        uploaded_by_email: user.email || 'staff@kisahomi.com',
        uploaded_by_role: role || 'staff',
        notes,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'unknown',
      actorRole: role,
      action: 'upload_farmer_document',
      resourceType: 'farmer_documents',
      resourceId: inserted?.id || farmer_code,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: { farmer_code, title, doc_type, auto_shared },
    });

    return NextResponse.json({ ok: true, document: inserted });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canUploadFarmerDocuments(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    if (!body.id) return NextResponse.json({ error: 'Document ID required.' }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if ('farmer_email' in body) updates.farmer_email = body.farmer_email || null;
    if ('farm_manager_email' in body) updates.farm_manager_email = body.farm_manager_email || null;
    if ('title' in body) updates.title = body.title;
    if ('notes' in body) updates.notes = body.notes || null;

    const { error } = await admin.from('farmer_documents').update(updates).eq('id', body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
