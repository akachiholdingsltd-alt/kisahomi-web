/**
 * KISAHOMI One-Time Founding Super Admin Bootstrap Script
 *
 * Usage (run locally on your Mac, never commit secrets to Git):
 *   NEXT_PUBLIC_SUPABASE_URL="https://xxxx.supabase.co" \
 *   SUPABASE_SERVICE_ROLE_KEY="eyJ..." \
 *   INITIAL_ADMIN_TEMP_PASSWORD="YourTempPasswordHere" \
 *   node scripts/bootstrap-admins.mjs
 */

import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const tempPassword = process.env.INITIAL_ADMIN_TEMP_PASSWORD;

if (!url || !serviceKey || !tempPassword) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or INITIAL_ADMIN_TEMP_PASSWORD.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const FOUNDING_ADMINS = [
  {
    email: 'akachiholdingsltd@gmail.com',
    display_name: 'Akachi Ventures Director',
    organization_name: 'Akachi Ventures Ltd',
    org_entity: 'akachi',
    app_role: 'super_admin',
    department: 'executive',
  },
  {
    email: 'churchil.audi@gmail.com',
    display_name: 'Mr. Audi (Lacamo Organics Director)',
    organization_name: 'Lacamo Organics Ltd',
    org_entity: 'lacamo',
    app_role: 'super_admin',
    department: 'processing_analytics',
  },
];

async function run() {
  for (const admin of FOUNDING_ADMINS) {
    const { data: created, error } = await supabase.auth.admin.createUser({
      email: admin.email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { display_name: admin.display_name },
    });

    if (error && !error.message.toLowerCase().includes('already')) {
      console.error(`Failed creating ${admin.email}:`, error.message);
      continue;
    }

    let userId = created?.user?.id;
    if (!userId) {
      const { data: list } = await supabase.auth.admin.listUsers();
      userId = list?.users?.find((u) => u.email === admin.email)?.id;
    }

    if (!userId) {
      console.error(`Could not resolve user ID for ${admin.email}`);
      continue;
    }

    const { error: profErr } = await supabase.from('profiles').upsert({
      id: userId,
      email: admin.email,
      display_name: admin.display_name,
      organization_name: admin.organization_name,
      org_entity: admin.org_entity,
      app_role: admin.app_role,
      department: admin.department,
      must_change_password: true,
      is_active: true,
    });

    if (profErr) {
      console.error(`Profile upsert failed for ${admin.email}:`, profErr.message);
    } else {
      console.log(`Provisioned super_admin: ${admin.email} (must_change_password = true)`);
    }
  }
}

run();
