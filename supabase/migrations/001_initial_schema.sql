-- Enable pg_cron and pg_net extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Patients table
CREATE TABLE patients (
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
CREATE TABLE medications (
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
CREATE TABLE reminders (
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
CREATE TABLE reminder_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reminder_id UUID REFERENCES reminders(id),
  patient_id UUID REFERENCES patients(id),
  triggered_at TIMESTAMPTZ DEFAULT now(),
  acknowledged_at TIMESTAMPTZ,
  snoozed_until TIMESTAMPTZ,
  channel TEXT DEFAULT 'push',
  status TEXT DEFAULT 'sent'
);
