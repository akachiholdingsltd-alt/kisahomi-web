import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

export interface AuditEventInput {
  actorId?: string | null;
  actorEmail: string;
  actorRole?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  severity?: 'info' | 'warning' | 'critical';
  ipAddress?: string | null;
  metadata?: Record<string, unknown>;
}

export async function logAuditEvent(input: AuditEventInput): Promise<void> {
  if (!isAdminSupabaseConfigured()) return;
  try {
    const admin = createAdminClient();
    await admin.from('audit_logs').insert({
      actor_id: input.actorId || null,
      actor_email: input.actorEmail,
      actor_role: input.actorRole || 'unknown',
      action: input.action,
      resource_type: input.resourceType,
      resource_id: input.resourceId || null,
      severity: input.severity || 'info',
      ip_address: input.ipAddress || null,
      metadata: input.metadata || {},
    });
  } catch {
    // Non-blocking so core operational writes succeed even before migration 003 is executed
  }
}
