-- =========================================================
-- MEDI-MATE AI: CONSOLIDATED DATABASE SETUP
-- Includes Migrations 001 - 005
-- =========================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- 2. CORE TABLES
-- Patients table
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT NOT NULL,
  phone TEXT,
  date_of_birth DATE,
  preferred_language TEXT DEFAULT 'tamil',
  caregiver_id UUID REFERENCES patients(id),
  push_subscription JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Medications table
CREATE TABLE IF NOT EXISTS medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand_name TEXT,
  generic_name TEXT,
  ocr_raw_text TEXT,
  strip_image_url TEXT,
  ai_explanation_english TEXT,
  ai_explanation_tamil TEXT,
  purpose TEXT,
  dosage_instructions TEXT,
  side_effects TEXT,
  warnings TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Reminders table
CREATE TABLE IF NOT EXISTS reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medication_id UUID REFERENCES medications(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
  scheduled_time TIMETZ NOT NULL,
  days_of_week INT[] DEFAULT '{1,2,3,4,5,6,7}',
  label TEXT,
  is_active BOOLEAN DEFAULT true,
  snooze_minutes INT DEFAULT 10,
  last_triggered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Reminder logs table
CREATE TABLE IF NOT EXISTS reminder_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reminder_id UUID REFERENCES reminders(id),
  patient_id UUID REFERENCES patients(id),
  triggered_at TIMESTAMPTZ DEFAULT now(),
  acknowledged_at TIMESTAMPTZ,
  snoozed_until TIMESTAMPTZ,
  channel TEXT DEFAULT 'push',
  status TEXT DEFAULT 'sent'
);

-- 3. CAREGIVER UPDATES (Migration 005)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('elder', 'caregiver');
    END IF;
END $$;

ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS role user_role DEFAULT 'elder',
ADD COLUMN IF NOT EXISTS family_code TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS linked_caregiver_id UUID REFERENCES patients(id);

CREATE TABLE IF NOT EXISTS medication_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medication_id UUID REFERENCES medications(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('taken', 'missed', 'snoozed')),
    logged_at TIMESTAMPTZ DEFAULT now(),
    caregiver_notified BOOLEAN DEFAULT false
);

-- 4. RLS POLICIES
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE medication_logs ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    -- Patients: own data
    IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'patients_own') THEN
        CREATE POLICY "patients_own" ON patients FOR ALL USING (id = auth.uid());
    END IF;
    
    -- Medications: own data
    IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'medications_own') THEN
        CREATE POLICY "medications_own" ON medications FOR ALL USING (patient_id = auth.uid());
    END IF;
    
    -- Reminders: own data
    IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'reminders_own') THEN
        CREATE POLICY "reminders_own" ON reminders FOR ALL USING (patient_id = auth.uid());
    END IF;
    
    -- Reminder logs: own data
    IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'logs_own') THEN
        CREATE POLICY "logs_own" ON reminder_logs FOR ALL USING (patient_id = auth.uid());
    END IF;

    -- Caregiver Policies (005)
    IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'Caregivers can view linked elder logs') THEN
        CREATE POLICY "Caregivers can view linked elder logs" ON medication_logs
        FOR SELECT USING (
            auth.uid() = patient_id OR 
            auth.uid() IN (SELECT linked_caregiver_id FROM patients WHERE id = medication_logs.patient_id)
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'Caregivers can manage linked elder meds') THEN
        CREATE POLICY "Caregivers can manage linked elder meds" ON medications
        FOR ALL USING (
            auth.uid() = patient_id OR 
            auth.uid() IN (SELECT linked_caregiver_id FROM patients WHERE id = medications.patient_id)
        );
    END IF;
END $$;

-- 5. INDEXES
CREATE INDEX IF NOT EXISTS idx_reminders_patient_time ON reminders(patient_id, scheduled_time, is_active);
CREATE INDEX IF NOT EXISTS idx_reminder_logs_reminder ON reminder_logs(reminder_id, triggered_at);
CREATE INDEX IF NOT EXISTS idx_medications_patient ON medications(patient_id, is_active);
CREATE INDEX IF NOT EXISTS idx_medication_logs_patient_date ON medication_logs(patient_id, logged_at);

-- 6. AUTOMATED JOB (pg_cron)
-- NOTE: This relies on Supabase secrets. If it fails, you can skip this part.
DO $$
BEGIN
    -- Only try to schedule if we are in a Supabase environment that supports this
    PERFORM cron.schedule(
      'trigger-reminders',
      '* * * * *',
      $job$
        SELECT net.http_post(
          url := current_setting('app.supabase_url') || '/functions/v1/trigger-reminders',
          headers := json_build_object('Authorization', 'Bearer ' || current_setting('app.service_role_key'))::jsonb,
          body := '{}'::jsonb
        );
      $job$
    );
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Skipping cron schedule as app.supabase_url is not set or extensions are unavailable.';
END $$;
