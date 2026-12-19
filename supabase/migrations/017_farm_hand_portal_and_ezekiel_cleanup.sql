-- Migration 017: Dedicated Farm Hand Role, Daily Photo Updates, Shift Attendance, Crop Care Checklist, Supply Requests, Owner/Admin Messaging & Ezekiel Cleanup
-- Run in Supabase SQL Editor. Idempotent and safe to re-run.

-- 1. Add 'farm_hand' to app_role enum (completely separate from site_supervisor & /ops)
DO $$ BEGIN
  ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'farm_hand';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Assign WPF Farm owner to Benjamin (ywalgwe@gmail.com)
UPDATE public.sites
SET owner_email = 'ywalgwe@gmail.com',
    farm_manager_name = 'Ezekiel'
WHERE code = 'KSH-AK-WPF';

UPDATE public.farm_hands
SET owner_email = 'ywalgwe@gmail.com'
WHERE site_code = 'KSH-AK-WPF';

-- 3. Clean up Ezekiel accounts:
--    Keep ONLY the WPF farm hand account, lock its role to 'farm_hand',
--    and remove any duplicate/extra Ezekiel accounts in farm_hands, customer_accounts, profiles, and auth.users.
DO $$
DECLARE
  v_keep_hand_id uuid;
  v_keep_user_id uuid;
  v_extra RECORD;
BEGIN
  SELECT id, user_id
  INTO v_keep_hand_id, v_keep_user_id
  FROM public.farm_hands
  WHERE (site_code = 'KSH-AK-WPF' OR LOWER(site_name) LIKE '%wpf%')
    AND (LOWER(full_name) LIKE '%ezekiel%' OR LOWER(COALESCE(email, '')) LIKE '%ezekiel%')
  ORDER BY (user_id IS NOT NULL) DESC, created_at ASC
  LIMIT 1;

  IF v_keep_user_id IS NULL THEN
    SELECT id INTO v_keep_user_id
    FROM public.profiles
    WHERE LOWER(COALESCE(display_name, '')) LIKE '%ezekiel%'
       OR LOWER(COALESCE(email, '')) LIKE '%ezekiel%'
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_keep_user_id IS NOT NULL THEN
    UPDATE public.profiles
    SET app_role = 'farm_hand'::app_role,
        department = 'production',
        is_active = true
    WHERE id = v_keep_user_id;

    IF v_keep_hand_id IS NOT NULL THEN
      UPDATE public.farm_hands
      SET user_id = v_keep_user_id,
          owner_email = 'ywalgwe@gmail.com',
          status = 'active'
      WHERE id = v_keep_hand_id;
    END IF;
  END IF;

  IF v_keep_hand_id IS NOT NULL THEN
    DELETE FROM public.farm_hands
    WHERE id <> v_keep_hand_id
      AND (LOWER(full_name) LIKE '%ezekiel%' OR LOWER(COALESCE(email, '')) LIKE '%ezekiel%');
  END IF;

  FOR v_extra IN
    SELECT DISTINCT id FROM (
      SELECT id FROM public.profiles
      WHERE (LOWER(COALESCE(display_name, '')) LIKE '%ezekiel%' OR LOWER(COALESCE(email, '')) LIKE '%ezekiel%')
      UNION
      SELECT id FROM auth.users
      WHERE (LOWER(COALESCE(email, '')) LIKE '%ezekiel%' OR LOWER(COALESCE(raw_user_meta_data->>'full_name', '')) LIKE '%ezekiel%')
    ) candidates
    WHERE v_keep_user_id IS NULL OR id <> v_keep_user_id
  LOOP
    DELETE FROM public.customer_accounts WHERE user_id = v_extra.id;
    DELETE FROM public.profiles WHERE id = v_extra.id;
    DELETE FROM auth.users WHERE id = v_extra.id;
  END LOOP;

  DELETE FROM public.customer_accounts
  WHERE (LOWER(COALESCE(contact_name, '')) LIKE '%ezekiel%' OR LOWER(COALESCE(email, '')) LIKE '%ezekiel%')
    AND (user_id IS NULL OR (v_keep_user_id IS NOT NULL AND user_id <> v_keep_user_id));
END $$;

-- 4. Farm Hand Daily Activity & Progress Photo Logs
CREATE TABLE IF NOT EXISTS public.farm_hand_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_hand_id uuid REFERENCES public.farm_hands(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  farm_hand_name text NOT NULL,
  site_code text NOT NULL,
  site_name text NOT NULL,
  owner_email text,
  activity_date date NOT NULL DEFAULT CURRENT_DATE,
  activity_type text NOT NULL DEFAULT 'daily_photo_update' CHECK (
    activity_type IN (
      'daily_photo_update',
      'watering_irrigation',
      'weeding_mulching',
      'planting_transplanting',
      'fertilizer_compost',
      'pest_disease_check',
      'harvesting',
      'general_maintenance',
      'issue_alert'
    )
  ),
  title text NOT NULL,
  notes text,
  weather_note text,
  photo_data_url text,
  photo_size_kb integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fha_site_date ON public.farm_hand_activities (site_code, activity_date DESC);
CREATE INDEX IF NOT EXISTS idx_fha_owner ON public.farm_hand_activities (LOWER(owner_email), created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fha_user ON public.farm_hand_activities (user_id, created_at DESC);

ALTER TABLE public.farm_hand_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "farm_hand_own_activities" ON public.farm_hand_activities;
CREATE POLICY "farm_hand_own_activities" ON public.farm_hand_activities
  FOR ALL TO authenticated
  USING (
    user_id = auth.uid()
    OR LOWER(COALESCE(owner_email, '')) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.app_role IN ('super_admin', 'director', 'operations_manager', 'field_officer', 'processing_manager')
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.farm_hands fh
      WHERE fh.user_id = auth.uid() AND fh.status = 'active'
    )
  );

-- 5. Direct Owner / Admin Notifications to Farm Hands
CREATE TABLE IF NOT EXISTS public.farm_hand_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_hand_id uuid NOT NULL REFERENCES public.farm_hands(id) ON DELETE CASCADE,
  farm_hand_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  site_code text NOT NULL,
  site_name text NOT NULL,
  sender_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name text NOT NULL,
  sender_email text NOT NULL,
  sender_role text NOT NULL DEFAULT 'Farm Owner',
  subject text NOT NULL,
  body text NOT NULL,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'urgent')),
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fhm_hand ON public.farm_hand_messages (farm_hand_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fhm_hand_user ON public.farm_hand_messages (farm_hand_user_id, is_read, created_at DESC);

ALTER TABLE public.farm_hand_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "farm_hand_messages_access" ON public.farm_hand_messages;
CREATE POLICY "farm_hand_messages_access" ON public.farm_hand_messages
  FOR ALL TO authenticated
  USING (
    farm_hand_user_id = auth.uid()
    OR LOWER(sender_email) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    OR EXISTS (
      SELECT 1 FROM public.farm_hands fh
      WHERE fh.id = farm_hand_id
        AND LOWER(COALESCE(fh.owner_email, '')) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.app_role IN ('super_admin', 'director', 'operations_manager', 'field_officer', 'processing_manager')
    )
  );

-- 6. Daily Shift Check-In / Check-Out (with optional GPS pin)
CREATE TABLE IF NOT EXISTS public.farm_hand_shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_hand_id uuid NOT NULL REFERENCES public.farm_hands(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  farm_hand_name text NOT NULL,
  site_code text NOT NULL,
  site_name text NOT NULL,
  owner_email text,
  shift_date date NOT NULL DEFAULT CURRENT_DATE,
  check_in_at timestamptz NOT NULL DEFAULT now(),
  check_in_lat double precision,
  check_in_lng double precision,
  check_out_at timestamptz,
  check_out_lat double precision,
  check_out_lng double precision,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fhs_hand_date ON public.farm_hand_shifts (farm_hand_id, shift_date DESC);
CREATE INDEX IF NOT EXISTS idx_fhs_owner ON public.farm_hand_shifts (LOWER(owner_email), shift_date DESC);

ALTER TABLE public.farm_hand_shifts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "farm_hand_shifts_access" ON public.farm_hand_shifts;
CREATE POLICY "farm_hand_shifts_access" ON public.farm_hand_shifts
  FOR ALL TO authenticated
  USING (
    user_id = auth.uid()
    OR LOWER(COALESCE(owner_email, '')) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.app_role IN ('super_admin', 'director', 'operations_manager', 'field_officer', 'processing_manager')
    )
  );

-- 7. Input & Tool Supply Requests (Farm Hand -> Farm Owner / Admins)
CREATE TABLE IF NOT EXISTS public.farm_hand_supply_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_hand_id uuid NOT NULL REFERENCES public.farm_hands(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  farm_hand_name text NOT NULL,
  site_code text NOT NULL,
  site_name text NOT NULL,
  owner_email text,
  item_name text NOT NULL,
  quantity_needed text,
  urgency text NOT NULL DEFAULT 'normal' CHECK (urgency IN ('normal', 'urgent')),
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'fulfilled', 'declined')),
  resolved_by_email text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fhsr_hand ON public.farm_hand_supply_requests (farm_hand_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fhsr_owner ON public.farm_hand_supply_requests (LOWER(owner_email), status, created_at DESC);

ALTER TABLE public.farm_hand_supply_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "farm_hand_supply_requests_access" ON public.farm_hand_supply_requests;
CREATE POLICY "farm_hand_supply_requests_access" ON public.farm_hand_supply_requests
  FOR ALL TO authenticated
  USING (
    user_id = auth.uid()
    OR LOWER(COALESCE(owner_email, '')) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.app_role IN ('super_admin', 'director', 'operations_manager', 'field_officer', 'processing_manager')
    )
  );

-- 8. Owner-Assigned Crop Care Checklist (Daily Tasks)
CREATE TABLE IF NOT EXISTS public.farm_hand_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_hand_id uuid NOT NULL REFERENCES public.farm_hands(id) ON DELETE CASCADE,
  farm_hand_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  site_code text NOT NULL,
  site_name text NOT NULL,
  owner_email text,
  assigned_by_name text NOT NULL,
  assigned_by_email text NOT NULL,
  task_title text NOT NULL,
  scheduled_time text,
  due_date date NOT NULL DEFAULT CURRENT_DATE,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fht_hand_date ON public.farm_hand_tasks (farm_hand_id, due_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fht_owner ON public.farm_hand_tasks (LOWER(owner_email), due_date DESC);

ALTER TABLE public.farm_hand_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "farm_hand_tasks_access" ON public.farm_hand_tasks;
CREATE POLICY "farm_hand_tasks_access" ON public.farm_hand_tasks
  FOR ALL TO authenticated
  USING (
    farm_hand_user_id = auth.uid()
    OR LOWER(COALESCE(owner_email, '')) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    OR LOWER(assigned_by_email) = LOWER(COALESCE(auth.jwt()->>'email', ''))
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.app_role IN ('super_admin', 'director', 'operations_manager', 'field_officer', 'processing_manager')
    )
  );
