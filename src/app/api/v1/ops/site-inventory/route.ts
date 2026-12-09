import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const CORE_SITES_LIST = [
  { code: 'KSH-AK-WPF', name: 'WPF Seed & Seedling Centre (Mutumbu, Gem)', isSeedCentre: true, ownerEmail: 'akachiholdingsltd@gmail.com', managerName: 'Ezekiel' },
  { code: 'KSH-AK-ORANGO', name: "Orango's Farm Seed & Seedling Centre (Ahono, Gem)", isSeedCentre: true, ownerEmail: 'akachiholdingsltd@gmail.com', managerName: 'Victor' },
  { code: 'KSH-AGG-SYA', name: 'KISAHOMI HQ & Siaya Seed/Aggregation Centre', isSeedCentre: true, ownerEmail: 'akachiholdingsltd@gmail.com', managerName: 'Mr. Audi' },
  { code: 'KSH-AK-NYARKISII', name: 'Nyar-Kisii Farm (Ahono, Gem)', isSeedCentre: false, ownerEmail: 'akachiholdingsltd@gmail.com', managerName: 'Moraa' },
  { code: 'KSH-AK-YALA-SCH', name: 'Yala Township Primary School (Buzzing Safari)', isSeedCentre: false, ownerEmail: 'akachiholdingsltd@gmail.com', managerName: 'Mr. Odinga' },
  { code: 'KSH-OUT-ECHO', name: 'EchoFruits Farm (Kentice — Abom, Bondo)', isSeedCentre: false, ownerEmail: 'ktikolo@gmail.com', managerName: 'Hilary' },
  { code: 'KSH-OUT-REGINA', name: 'Regina Akinyi Farm (Gombe, Bondo)', isSeedCentre: false, ownerEmail: 'ojalare063@gmail.com', managerName: 'Grivine' },
  { code: 'KSH-OUT-DORCAS', name: 'Dorcas Ayodo Farm (Uriri, Migori)', isSeedCentre: false, ownerEmail: null, managerName: 'Dorcas' },
  { code: 'KSH-OUT-DOROTHY', name: 'Dorothy Adega Farm (Uriri, Migori)', isSeedCentre: false, ownerEmail: 'dorothy.adega@gmail.com', managerName: 'Dorothy' },
  { code: 'KSH-HUB-NBO', name: 'Nairobi Hub (Ruai — Packaging & Dispatch)', isSeedCentre: false, ownerEmail: 'akachiholdingsltd@gmail.com', managerName: 'Brenda' },
];

function getSiteOwnerEmail(siteCode: string): string | null {
  const found = CORE_SITES_LIST.find((s) => s.code === siteCode);
  return found?.ownerEmail || null;
}

async function getCaller() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, status: 401, error: 'Unauthorized' };
  if (!isAdminSupabaseConfigured()) return { ok: false as const, status: 500, error: 'DB not configured' };

  const admin = createAdminClient();
  const { data: prof } = await admin
    .from('profiles')
    .select('app_role, is_active, display_name')
    .eq('id', user.id)
    .maybeSingle();

  const role = prof?.is_active ? prof.app_role : null;
  const isManagement = canSeePrivateFarmDetails(role);
  const isFarmManager =
    role === 'site_supervisor' ||
    role === 'aggregation_admin' ||
    role === 'storekeeper' ||
    role === 'livestock_officer';

  if (!isManagement && !isFarmManager) {
    return { ok: false as const, status: 403, error: 'Staff or Farm Manager access required.' };
  }

  return {
    ok: true as const,
    user,
    admin,
    role: role || 'site_supervisor',
    isManagement,
    displayName: prof?.display_name || user.email || 'Staff',
  };
}

export async function GET() {
  try {
    const gate = await getCaller();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const [itemsRes, logsRes, otherRes, issuesRes, dailyRes, dbSitesRes] = await Promise.all([
      gate.admin
        .from('site_inventory_items')
        .select('*')
        .order('site_code', { ascending: true })
        .order('item_name', { ascending: true }),
      gate.admin.from('site_inventory_logs').select('*').order('created_at', { ascending: false }).limit(80),
      gate.admin.from('site_other_crops').select('*').order('created_at', { ascending: false }).limit(120),
      gate.admin.from('farm_issue_reports').select('*').order('created_at', { ascending: false }).limit(80),
      gate.admin
        .from('farm_daily_activity_logs')
        .select('*')
        .order('log_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(80),
      gate.admin.from('sites').select('code, name, farm_manager_name').limit(100),
    ]);

    const otherCrops = otherRes.data || [];
    const clusterMap = new Map<
      string,
      { crop_name: string; total_qty: number; unit: string; site_count: number; sites: string[]; total_acreage: number }
    >();
    for (const row of otherCrops) {
      const key = `${String(row.crop_name).trim().toLowerCase()}__${String(row.unit).trim().toLowerCase()}`;
      const existing = clusterMap.get(key);
      if (existing) {
        existing.total_qty += Number(row.estimated_qty || 0);
        existing.total_acreage += Number(row.acreage || 0);
        if (!existing.sites.includes(row.site_name)) {
          existing.sites.push(row.site_name);
          existing.site_count += 1;
        }
      } else {
        clusterMap.set(key, {
          crop_name: row.crop_name,
          total_qty: Number(row.estimated_qty || 0),
          unit: row.unit,
          site_count: 1,
          sites: [row.site_name],
          total_acreage: Number(row.acreage || 0),
        });
      }
    }

    const userEmail = (gate.user.email || '').toLowerCase();

    // STRICT FARM ISSUE PRIVACY:
    // Management & Super Admins see all issues.
    // Non-management staff / farm managers ONLY see issues they reported themselves or for their own farm.
    const visibleIssues = (issuesRes.data || []).filter((iss) => {
      if (gate.isManagement) return true;
      return (
        String(iss.reported_by_email || '').toLowerCase() === userEmail ||
        String(iss.owner_email || '').toLowerCase() === userEmail
      );
    });

    // Daily Activity Logs: Management sees all; Farm managers see their own or owned farm logs.
    const visibleDailyLogs = (dailyRes.data || []).filter((dl) => {
      if (gate.isManagement) return true;
      return (
        String(dl.opened_by_email || '').toLowerCase() === userEmail ||
        String(dl.owner_email || '').toLowerCase() === userEmail
      );
    });

    return NextResponse.json({
      items: itemsRes.data || [],
      logs: logsRes.data || [],
      otherCrops,
      cropClusters: Array.from(clusterMap.values()).sort(
        (a, b) => b.site_count - a.site_count || b.total_qty - a.total_qty
      ),
      issues: visibleIssues,
      dailyLogs: visibleDailyLogs,
      isManagement: gate.isManagement,
      appRole: gate.role,
      displayName: gate.displayName,
      sites: CORE_SITES_LIST.map((s) => {
        const dbMatch = (dbSitesRes.data || []).find(
          (row) => row.code === s.code || (s.code === 'KSH-AGG-SYA' && row.code === 'KSH-HQ-OGERO')
        );
        return {
          ...s,
          managerName: dbMatch?.farm_manager_name || s.managerName,
        };
      }),
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const gate = await getCaller();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    const kind = body.kind;

    // A. Log / Add Inventory Item to a Site
    if (kind === 'inventory_item') {
      const siteCode = String(body.site_code || '').trim();
      const siteName = String(body.site_name || siteCode).trim();
      const itemCode = String(body.item_code || '').trim().toUpperCase();
      const itemName = String(body.item_name || '').trim();
      const itemCategory = String(body.item_category || 'seedling');
      const qty = Math.max(0, Number(body.quantity || 0));
      const unit = String(body.unit || 'units').trim();

      if (!siteCode || !itemCode || !itemName) {
        return NextResponse.json({ error: 'Site, item code, and item name are required.' }, { status: 400 });
      }

      const { data: inserted, error } = await gate.admin
        .from('site_inventory_items')
        .insert({
          site_code: siteCode,
          site_name: siteName,
          item_code: itemCode,
          item_name: itemName,
          item_category: itemCategory,
          quantity: qty,
          unit,
          min_threshold: Number(body.min_threshold || 0),
          notes: body.notes || null,
          updated_by_email: gate.user.email || 'staff@kisahomi.com',
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await gate.admin.from('site_inventory_logs').insert({
        inventory_item_id: inserted.id,
        site_code: siteCode,
        item_name: itemName,
        action_type: 'add_in',
        qty_delta: qty,
        reason: body.notes || 'Initial stock logged into site',
        actor_email: gate.user.email || 'staff@kisahomi.com',
        actor_role: gate.role,
      });

      await logAuditEvent({
        actorId: gate.user.id,
        actorEmail: gate.user.email || 'staff',
        actorRole: gate.role,
        action: 'site_inventory_add',
        resourceType: 'site_inventory_items',
        resourceId: inserted.id,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: { site_code: siteCode, item_name: itemName, qty, unit },
      });

      return NextResponse.json({ ok: true, item: inserted });
    }

    // B. Log Other Crop / Plant Grown on Site (Market Demand Discovery)
    if (kind === 'other_crop') {
      const siteCode = String(body.site_code || '').trim();
      const siteName = String(body.site_name || siteCode).trim();
      const cropName = String(body.crop_name || '').trim();
      if (!siteCode || !cropName) {
        return NextResponse.json({ error: 'Site and crop/plant name are required.' }, { status: 400 });
      }

      const { data: inserted, error } = await gate.admin
        .from('site_other_crops')
        .insert({
          site_code: siteCode,
          site_name: siteName,
          crop_name: cropName,
          variety_or_notes: body.variety_or_notes || null,
          estimated_qty: Math.max(0, Number(body.estimated_qty || 0)),
          unit: String(body.unit || 'kg').trim(),
          acreage: body.acreage ? Number(body.acreage) : null,
          expected_harvest_date: body.expected_harvest_date || null,
          logged_by_email: gate.user.email || 'staff@kisahomi.com',
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, crop: inserted });
    }

    // C. Report a Farm Issue (STRICTLY visible only to Management, Super Admins & the Specific Farm Owner!)
    if (kind === 'farm_issue') {
      const siteCode = String(body.site_code || '').trim();
      const siteName = String(body.site_name || siteCode).trim();
      const title = String(body.title || '').trim();
      const description = String(body.description || '').trim();
      if (!siteCode || !title || !description) {
        return NextResponse.json({ error: 'Site, issue title, and description are required.' }, { status: 400 });
      }

      const ownerEmail = getSiteOwnerEmail(siteCode);
      const insertPayload: Record<string, unknown> = {
        site_code: siteCode,
        site_name: siteName,
        owner_email: ownerEmail,
        category: body.category || 'agronomy',
        severity: body.severity || 'medium',
        title,
        description,
        status: 'open',
        reported_by_email: gate.user.email || 'staff@kisahomi.com',
      };

      let { data: inserted, error } = await gate.admin
        .from('farm_issue_reports')
        .insert(insertPayload)
        .select('*')
        .single();

      // Safe fallback if migration 009 hasn't added owner_email column yet
      if (error && error.message.includes('owner_email')) {
        delete insertPayload.owner_email;
        const retry = await gate.admin.from('farm_issue_reports').insert(insertPayload).select('*').single();
        inserted = retry.data;
        error = retry.error;
      }

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      // 1. Alert Management & Super Admins
      await gate.admin.from('app_notifications').insert({
        notification_type: 'farm_issue',
        title: `Farm Issue (${String(body.severity || 'medium').toUpperCase()}): ${title}`,
        message: `${siteName} — Reported by ${gate.displayName}: ${description.slice(0, 140)}`,
        link_href: '/ops/inventory',
        target_audience: 'management',
      });

      // 2. Alert ONLY the Specific Owner of that farm (if an outgrower/external owner email is linked)
      if (ownerEmail && ownerEmail.toLowerCase() !== 'akachiholdingsltd@gmail.com') {
        await gate.admin.from('app_notifications').insert({
          notification_type: 'farm_issue',
          title: `Your Farm Alert (${String(body.severity || 'medium').toUpperCase()}): ${title}`,
          message: `${siteName} — Reported by ${gate.displayName}: ${description.slice(0, 140)}`,
          link_href: '/account#farm-alerts',
          target_audience: 'user',
          target_email: ownerEmail.toLowerCase(),
        });
      }

      return NextResponse.json({ ok: true, issue: inserted });
    }

    // D. Open a Daily Farm Activity Log (Starts OPEN; cannot be closed until photo evidence is uploaded!)
    if (kind === 'daily_activity_log') {
      const siteCode = String(body.site_code || '').trim();
      const siteName = String(body.site_name || siteCode).trim();
      const workerName = String(body.worker_name || gate.displayName).trim();
      const activitiesSummary = String(body.activities_summary || '').trim();
      const logDate = String(body.log_date || new Date().toISOString().slice(0, 10));

      if (!siteCode || !activitiesSummary) {
        return NextResponse.json(
          { error: 'Site and daily activities summary are required.' },
          { status: 400 }
        );
      }

      const ownerEmail = getSiteOwnerEmail(siteCode);
      const imageDataUrl = String(body.evidence_image_data_url || '').trim();
      let finalImageUrl: string | null = null;
      let initialStatus: 'open' | 'closed' = 'open';

      if (imageDataUrl && imageDataUrl.startsWith('data:image/')) {
        if (imageDataUrl.length > 850_000) {
          return NextResponse.json(
            { error: 'Image is too large after compression. Please choose a smaller photo.' },
            { status: 400 }
          );
        }
        finalImageUrl = imageDataUrl;
        try {
          const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
          if (match) {
            const mime = match[1];
            const ext = mime.includes('webp') ? 'webp' : 'jpg';
            const buffer = Buffer.from(match[2], 'base64');
            const storagePath = `daily-logs/${siteCode}-${Date.now()}.${ext}`;
            const { error: upErr } = await gate.admin.storage
              .from('kisahomi-media')
              .upload(storagePath, buffer, { contentType: mime, upsert: true });
            if (!upErr) {
              const { data: pub } = gate.admin.storage.from('kisahomi-media').getPublicUrl(storagePath);
              if (pub?.publicUrl) finalImageUrl = pub.publicUrl;
            }
          }
        } catch {
          // Safe fallback to compact WebP dataUrl
        }
        initialStatus = 'closed';
      }

      const { data: inserted, error } = await gate.admin
        .from('farm_daily_activity_logs')
        .insert({
          site_code: siteCode,
          site_name: siteName,
          owner_email: ownerEmail,
          log_date: logDate,
          worker_name: workerName,
          activities_summary: activitiesSummary,
          notes: body.notes || null,
          status: initialStatus,
          evidence_image_url: finalImageUrl,
          evidence_caption: body.evidence_caption || null,
          opened_by_email: gate.user.email || 'staff@kisahomi.com',
          closed_by_email: initialStatus === 'closed' ? gate.user.email || 'staff@kisahomi.com' : null,
          closed_at: initialStatus === 'closed' ? new Date().toISOString() : null,
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, dailyLog: inserted });
    }

    return NextResponse.json({ error: 'Unsupported kind.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const gate = await getCaller();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();

    // Close a Daily Activity Log — REQUIRES current farm status photo evidence!
    if (body.kind === 'close_daily_activity_log' && body.id) {
      const imageDataUrl = String(body.evidence_image_data_url || '').trim();
      if (!imageDataUrl || !imageDataUrl.startsWith('data:image/')) {
        return NextResponse.json(
          {
            error:
              'Photo evidence required: A daily activity log can ONLY be closed after uploading an image of the current farm status.',
          },
          { status: 400 }
        );
      }

      // Limit payload size (~600 KB base64 after client-side WebP compression)
      if (imageDataUrl.length > 850_000) {
        return NextResponse.json(
          { error: 'Image is still too large after compression. Please select a smaller photo.' },
          { status: 400 }
        );
      }

      let finalImageUrl = imageDataUrl;
      // Attempt to upload compressed WebP to Supabase Storage for lightweight DB storage
      try {
        const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (match) {
          const mime = match[1];
          const ext = mime.includes('webp') ? 'webp' : 'jpg';
          const buffer = Buffer.from(match[2], 'base64');
          const storagePath = `daily-logs/${body.id}-${Date.now()}.${ext}`;
          const { error: upErr } = await gate.admin.storage
            .from('kisahomi-media')
            .upload(storagePath, buffer, { contentType: mime, upsert: true });
          if (!upErr) {
            const { data: pub } = gate.admin.storage.from('kisahomi-media').getPublicUrl(storagePath);
            if (pub?.publicUrl) finalImageUrl = pub.publicUrl;
          }
        }
      } catch {
        // Fallback safely to compact WebP dataUrl if storage bucket is not configured
      }

      const { data: updated, error } = await gate.admin
        .from('farm_daily_activity_logs')
        .update({
          status: 'closed',
          evidence_image_url: finalImageUrl,
          evidence_caption: body.evidence_caption || null,
          closed_by_email: gate.user.email || 'staff@kisahomi.com',
          closed_at: new Date().toISOString(),
        })
        .eq('id', body.id)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, dailyLog: updated });
    }

    // Update Farm Issue status (Management only)
    if (body.kind === 'farm_issue' && body.id) {
      if (!gate.isManagement) {
        return NextResponse.json(
          { error: 'Only Management can resolve or update farm issue status.' },
          { status: 403 }
        );
      }
      const { error } = await gate.admin
        .from('farm_issue_reports')
        .update({
          status: body.status || 'resolved',
          resolved_by_email: gate.user.email || 'management@kisahomi.com',
        })
        .eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    // Inventory Movement: Add In / Farm Dispatch / Management Deduct
    const id = body.id;
    const action = body.action as 'add_in' | 'farm_dispatch' | 'deduct';
    const qty = Math.abs(Number(body.qty || 0));
    if (!id || !action || qty <= 0) {
      return NextResponse.json(
        { error: 'Valid item ID, action, and positive quantity are required.' },
        { status: 400 }
      );
    }

    if (action === 'deduct' && !gate.isManagement) {
      return NextResponse.json(
        {
          error:
            'Restricted: Farm Managers can only Log In stock or Dispatch from the farm. Manual deductions require Super Admin or Management rights.',
        },
        { status: 403 }
      );
    }

    const { data: existing } = await gate.admin
      .from('site_inventory_items')
      .select('*')
      .eq('id', id)
      .single();

    if (!existing) return NextResponse.json({ error: 'Inventory item not found.' }, { status: 404 });

    const delta = action === 'add_in' ? qty : -qty;
    const nextQty = Math.max(0, Number(existing.quantity) + delta);

    const { error: upErr } = await gate.admin
      .from('site_inventory_items')
      .update({
        quantity: nextQty,
        updated_by_email: gate.user.email || 'staff@kisahomi.com',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    await gate.admin.from('site_inventory_logs').insert({
      inventory_item_id: id,
      site_code: existing.site_code,
      item_name: existing.item_name,
      action_type: action,
      qty_delta: delta,
      destination: body.destination || null,
      reason: body.reason || null,
      actor_email: gate.user.email || 'staff@kisahomi.com',
      actor_role: gate.role,
    });

    await logAuditEvent({
      actorId: gate.user.id,
      actorEmail: gate.user.email || 'staff',
      actorRole: gate.role,
      action: `site_inventory_${action}`,
      resourceType: 'site_inventory_items',
      resourceId: id,
      severity: action === 'deduct' ? 'warning' : 'info',
      ipAddress: getClientIp(request),
      metadata: {
        site_code: existing.site_code,
        item_name: existing.item_name,
        delta,
        nextQty,
        destination: body.destination,
      },
    });

    return NextResponse.json({ ok: true, quantity: nextQty });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const gate = await getCaller();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
    if (!gate.isManagement) {
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins and Management can delete inventory entries.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const kind = searchParams.get('kind') || 'inventory_item';
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID required.' }, { status: 400 });

    const table = kind === 'other_crop' ? 'site_other_crops' : 'site_inventory_items';
    const { error } = await gate.admin.from(table).delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}
