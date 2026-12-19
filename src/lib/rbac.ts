export type AppRole =
  | 'super_admin'
  | 'director'
  | 'operations_manager'
  | 'field_officer'
  | 'processing_manager'
  | 'aggregation_admin'
  | 'storekeeper'
  | 'sales_marketing'
  | 'site_supervisor'
  | 'livestock_officer'
  | 'finance_reviewer'
  | 'auditor'
  | 'read_only'
  | 'farm_hand';

export const EXECUTIVE_PRIVACY_ROLES: readonly string[] = [
  'super_admin',
  'director',
  'operations_manager', // Ms. Otieno — Head of Operations
  'field_officer',      // Mr. Walgwe — Head of Production
  'processing_manager', // Mr. Audi — Head of Processing & Data Analytics
];

export function canSeePrivateFarmDetails(role?: string | null): boolean {
  if (!role || role === 'farm_hand') return false;
  return EXECUTIVE_PRIVACY_ROLES.includes(role);
}

export function canUploadFarmerDocuments(role?: string | null): boolean {
  // Super Admin, Director, Operations (Ms. Otieno), Production (Mr. Walgwe), Data Analytics (Mr. Audi)
  return canSeePrivateFarmDetails(role);
}

export function canManageTeam(role?: string | null): boolean {
  return role === 'super_admin' || role === 'director';
}

export function canViewAuditLogs(role?: string | null): boolean {
  return role === 'super_admin' || role === 'director' || role === 'auditor';
}

export function canAddressSoilAndLeafQueries(role?: string | null): boolean {
  return canSeePrivateFarmDetails(role);
}

export const ROLE_NAV_ACCESS: Record<string, string[]> = {
  super_admin: ['*'],
  director: ['*'],
  operations_manager: [
    '/ops',
    '/ops/notices',
    '/ops/partners',
    '/ops/orders',
    '/ops/inquiries',
    '/ops/aggregation',
    '/ops/dispatch',
    '/ops/sites',
    '/ops/farmer-journey',
    '/ops/documents',
    '/ops/field',
    '/ops/inventory',
    '/ops/payouts',
    '/ops/traceability',
  ],
  field_officer: [
    '/ops',
    '/ops/notices',
    '/ops/partners',
    '/ops/inventory',
    '/ops/sites',
    '/ops/farmer-journey',
    '/ops/documents',
    '/ops/aggregation',
    '/ops/dispatch',
    '/ops/field',
    '/ops/livestock',
    '/ops/inquiries',
    '/ops/traceability',
  ],
  processing_manager: [
    '/ops',
    '/ops/notices',
    '/ops/partners',
    '/ops/processing',
    '/ops/aggregation',
    '/ops/dispatch',
    '/ops/documents',
    '/ops/field',
    '/ops/traceability',
    '/ops/inventory',
    '/ops/sites',
    '/ops/farmer-journey',
    '/ops/inquiries',
    '/ops/governance',
  ],
  aggregation_admin: ['/ops', '/ops/notices', '/ops/aggregation', '/ops/dispatch', '/ops/inventory', '/ops/traceability', '/ops/sites'],
  storekeeper: ['/ops', '/ops/notices', '/ops/orders', '/ops/inventory', '/ops/aggregation', '/ops/dispatch', '/ops/traceability'],
  sales_marketing: ['/ops', '/ops/notices', '/ops/orders', '/ops/inquiries'],
  site_supervisor: ['/ops', '/ops/notices', '/ops/inventory', '/ops/sites', '/ops/field', '/ops/aggregation', '/ops/dispatch'],
  livestock_officer: ['/ops', '/ops/notices', '/ops/inventory', '/ops/livestock', '/ops/field', '/ops/sites'],
  finance_reviewer: ['/ops', '/ops/notices', '/ops/finance', '/ops/payouts', '/ops/governance', '/ops/orders'],
  auditor: ['/ops', '/ops/notices', '/ops/audit', '/ops/finance', '/ops/governance', '/ops/inventory', '/ops/payouts'],
  read_only: ['/ops', '/ops/notices', '/ops/sites'],
  farm_hand: [],
};

export function canAccessOpsRoute(role: string | null | undefined, href: string): boolean {
  if (!role) return false;
  const allowed = ROLE_NAV_ACCESS[role] || ['/ops'];
  if (allowed.includes('*')) return true;
  return allowed.includes(href);
}

export interface RoleRestrictionSpec {
  role: AppRole;
  label: string;
  department: string;
  canDo: string;
  cannotDo: string;
}

export const ROLE_RESTRICTIONS: RoleRestrictionSpec[] = [
  {
    role: 'super_admin',
    label: 'Super Admin',
    department: 'executive',
    canDo: 'Full ERP access, catalog/coupon editing, farmer document uploads, team provisioning, private farm/manager directory, financial ledgers, and immutable audit logs.',
    cannotDo: 'Cannot delete or edit immutable security audit log entries.',
  },
  {
    role: 'director',
    label: 'Director (JSC)',
    department: 'executive',
    canDo: 'Full visibility across operations, settlements, farmer documents, private farm/manager directory, and audit logs.',
    cannotDo: 'Cannot alter immutable audit history.',
  },
  {
    role: 'operations_manager',
    label: 'Head of Operations (Ms. Otieno)',
    department: 'operations_sales',
    canDo: 'Triages all incoming inquiries & orders, uploads farmer documents, views private farm/manager names, oversees aggregation, GPS dispatch, soil/leaf queries, inventory, and payouts.',
    cannotDo: 'Cannot create/delete super admin users or modify JSC profit-share governance.',
  },
  {
    role: 'field_officer',
    label: 'Head of Production (Mr. Walgwe)',
    department: 'production',
    canDo: 'Views private farm/manager directory, uploads farmer documents, manages field logs, auto-captured soil/Brix readings, livestock, and farm-to-aggregation schedules.',
    cannotDo: 'Cannot access financial accounts, payout approvals, or team role provisioning.',
  },
  {
    role: 'processing_manager',
    label: 'Head of Processing & Analytics (Mr. Audi)',
    department: 'processing_analytics',
    canDo: 'Views private farm/manager directory, uploads farmer documents, manages HQ multi-unit processing, QR traceability, soil/leaf lab data analysis, aggregation intake, and JSC reports.',
    cannotDo: 'Cannot edit financial bank ledgers or delete audit trails.',
  },
  {
    role: 'aggregation_admin',
    label: 'County Aggregation Centre Admin',
    department: 'operations_sales',
    canDo: 'Logs farm receiving, produce quality photos, QC grading, weighing, storage bays, and GPS transport dispatches to KISAHOMI HQ.',
    cannotDo: 'Cannot view private farm manager names, financial ledgers, payouts, or other users’ personal data.',
  },
  {
    role: 'storekeeper',
    label: 'Nairobi Hub Packaging & Dispatch (Brenda)',
    department: 'operations_sales',
    canDo: 'Manages Nairobi hub inventory, live GPS receiving/delivery notes, order fulfilment, export dispatch, and QR lot verification.',
    cannotDo: 'Cannot view private farm/manager names, farmer payouts, finance periods, or team settings.',
  },
  {
    role: 'sales_marketing',
    label: 'Sales & Buyer Accounts (Nympha / Ettah)',
    department: 'operations_sales',
    canDo: 'Manages customer orders and sales inquiries routed from Operations.',
    cannotDo: 'Cannot view private farm/manager identities, soil lab records, payouts, finance, or audit logs.',
  },
  {
    role: 'site_supervisor',
    label: 'Farm Manager / Outgrower Supervisor',
    department: 'production',
    canDo: 'Logs in site inventory, dispatches stock from the farm, logs other crops for market demand discovery, reports farm issues, views Notice Board & Calendar, and logs field activities.',
    cannotDo: 'Cannot deduct or delete site inventory, view other farms’ private names or manager names, orders, finance, or team settings.',
  },
  {
    role: 'livestock_officer',
    label: 'Livestock & Circular Officer',
    department: 'production',
    canDo: 'Logs poultry/hatchery, apiary, vermiculture, BSF, and rabbitry metrics.',
    cannotDo: 'Cannot view private farm manager identities, orders, payouts, or finance.',
  },
  {
    role: 'finance_reviewer',
    label: 'Finance Reviewer',
    department: 'executive',
    canDo: 'Reviews finance periods, order job profitability, unit production cost sheets, farmer payout statements, and JSC profit-share ledgers.',
    cannotDo: 'Cannot alter field data, private farm directories, or user roles.',
  },
  {
    role: 'auditor',
    label: 'Internal / External Auditor',
    department: 'executive',
    canDo: 'Read-only inspection of immutable audit trails, financial periods, payouts, and inventory.',
    cannotDo: 'Cannot create, edit, or delete any operational or financial record.',
  },
];

export const STAFF_PRESET_TEMPLATES = [
  { label: 'Ms. Otieno (Head of Ops)', display_name: 'Ms. Otieno', app_role: 'operations_manager', department: 'operations_sales', org_entity: 'joint' },
  { label: 'Mr. Walgwe (Head of Production)', display_name: 'Mr. Walgwe', app_role: 'field_officer', department: 'production', org_entity: 'joint' },
  { label: 'Mr. Audi (Processing & Analytics)', display_name: 'Mr. Audi', app_role: 'processing_manager', department: 'processing_analytics', org_entity: 'joint' },
  { label: 'Brenda (Nairobi Hub Dispatch)', display_name: 'Brenda', app_role: 'storekeeper', department: 'operations_sales', org_entity: 'joint' },
  { label: 'Nympha (Sales & Marketing)', display_name: 'Nympha', app_role: 'sales_marketing', department: 'operations_sales', org_entity: 'joint' },
  { label: 'Ettah (Sales & Buyer Accounts)', display_name: 'Ettah', app_role: 'sales_marketing', department: 'operations_sales', org_entity: 'joint' },
  { label: 'Migori Aggregation Admin (Uriri)', display_name: 'Migori Aggregation Admin', app_role: 'aggregation_admin', department: 'operations_sales', org_entity: 'joint' },
  { label: 'Farm Manager (Restricted)', display_name: 'Outgrower Site Supervisor', app_role: 'site_supervisor', department: 'production', org_entity: 'joint' },
];
